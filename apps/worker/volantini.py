"""Scarica da solo i volantini dei supermercati che qualcuno ha scelto.

Quali guardare lo dice il web (`GET /api/interno/supermercati`): solo i negozi
scelti nell'app. Se nessuno ha scelto niente non si scarica e non si spende.

Dalla pagina dell'insegna si seguono i link che parlano di volantini, e dentro
si cercano due cose:

- un **PDF**
- una **serie di immagini numerate**: e' come sono fatti i volantini che si
  sfogliano e basta

Si cercano su tutto il testo, anche dentro i blob JSON, perche' molte pagine
l'elenco se lo costruiscono in JavaScript.

Poi le pagine vanno al web qualcuna per volta, e li' le guarda il modello.
Leggere un volantino costa, quindi ogni freno sta qui:

- un'insegna si riguarda una volta ogni `ORE_FRA_I_CONTROLLI`
- un volantino gia' passato non si rilegge mai (`volantini.chiave`)
- per ogni insegna non piu' di `VALIDI_INSIEME` volantini alla volta
- di ognuno non piu' di `PAGINE_MASSIME` pagine

Senza la chiave Anthropic si manda il PDF intero e il web ne cava il testo che
c'e'. Dove un sito non si lascia leggere i log lo dicono, e resta il
caricamento a mano.
"""

from __future__ import annotations

import io
import ipaddress
import json
import os
import re
import socket
from collections.abc import Callable, Iterator
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from urllib.parse import urljoin, urlparse

import httpx
import psycopg
from pypdf import PdfReader, PdfWriter

AGENTE = "Mozilla/5.0 (compatible; eProntoooBot/0.1; progetto personale)"

ORE_FRA_I_CONTROLLI = 20

# Con la chiave Anthropic ferma si riprova prima: appena la rinnovano deve
# ripartire da solo, non il giorno dopo.
ORE_SENZA_CHIAVE = 2
VALIDI_INSIEME = 2
PAGINE_MASSIME = int(os.environ.get("VOLANTINI_PAGINE", "32"))

# Un PDF letto solo dal testo, a chiave ferma, porta questo davanti: quando la
# chiave torna quel volantino e' ancora da leggere davvero.
SOLO_TESTO = "testo:"

# Quante pagine web aprire per un'insegna: il volantino sta a due passi dalla
# home, oltre si girerebbe per il sito di qualcun altro senza motivo.
PAGINE_WEB = 10

# Sopra questa soglia non e' il volantino della settimana, e' un catalogo.
MASSIMO_BYTE = 60 * 1024 * 1024

# Quante pagine viaggiano insieme, e quanto possono pesare: il web ne accetta
# venti mega per volta.
PAGINE_INSIEME = 4
MASSIMO_BLOCCO = 18 * 1024 * 1024

# Quanti blocchi si leggono nello stesso momento: ognuno dura un minuto.
BLOCCHI_INSIEME = 3

# Sotto le quattro immagini in fila non e' un volantino, e' una galleria.
PAGINE_MINIME = 4


@dataclass(frozen=True)
class Fonte:
    insegna: str
    radice: str
    punto_vendita: str | None = None


@dataclass(frozen=True)
class Volantino:
    # Lo riconosce la volta dopo: l'indirizzo del PDF, o la cartella delle pagine.
    chiave: str
    pdf: str | None = None
    immagini: tuple[str, ...] = ()


@dataclass
class Trovati:
    volantini: list[Volantino] = field(default_factory=list)
    viste: list[str] = field(default_factory=list)
    # Come sono fatte le pagine che parlano di volantini, per i log: i siti
    # cambiano, e senza questo non si sa da dove cominciare.
    assaggi: list[str] = field(default_factory=list)


# --- Cosa cercare in una pagina ---------------------------------------------

# Da alzare quando si migliora il modo di cercare: chi l'altra volta non ha
# trovato niente si riguarda subito, invece che il giorno dopo.
LETTORE = "lettore-3"

# Un PDF che non e' il volantino: regolamenti, informative, moduli, bilanci. E
# i volantini che non sono di spesa: Lidl pubblica anche quello dei viaggi.
NON_E_UN_VOLANTINO = re.compile(
    r"(privacy|cookie|informativ|regolament|condizioni|termini|modulo|contratt"
    r"|accessibilit|bilanci|certificat|allergen|nutrizional|etic[oa]|sostenibil|lavora"
    r"|fiscal|strateg|governance|modello-?231|statuto|assicura|garanzi|manual"
    r"|viaggi|vacanz|crociere|fotovolt|luce-e-gas)",
    re.IGNORECASE,
)

PARLA_DI_VOLANTINI = re.compile(r"volantin|flyer|leaflet|offerte|promozion|catalog", re.IGNORECASE)

UN_INDIRIZZO = r"""(?:https?:)?/?/?[^"'()\s<>\\,]+?"""
UN_PDF = re.compile(rf"""["'(=]({UN_INDIRIZZO}\.pdf(?:\?[^"'()\s<>\\]*)?)["')]""", re.IGNORECASE)
UN_IMMAGINE = re.compile(
    rf"""["'(=,\s]({UN_INDIRIZZO}\.(?:jpe?g|png|webp)(?:\?[^"'()\s<>\\,]*)?)""", re.IGNORECASE
)

# Conad mostra solo l'anteprima, ma l'anteprima sta "dentro" l'indirizzo del PDF:
# .../2026-26-integrativa-sicilia.pdf/renditions/previewvol.webp
UN_PDF_CON_ANTEPRIMA = re.compile(rf"""["'(=]({UN_INDIRIZZO}\.pdf)/renditions/""", re.IGNORECASE)

# Eurospin l'elenco lo carica dopo, da un file di dati.
UN_ELENCO = re.compile(rf"""["'(=]({UN_INDIRIZZO}\.json(?:\?[^"'()\s<>\\]*)?)["')]""", re.IGNORECASE)
UN_TESTO_LINK = re.compile(rf"""["']((?:https:)?//?{UN_INDIRIZZO})["']""")
NON_E_UNA_PAGINA = re.compile(r"\.(?:css|js|mjs|svg|ico|woff2?|jpe?g|png|webp|avif|gif)(?:$|\?)", re.IGNORECASE)

# Lidl serve i volantini da qui, col nome che sta nell'indirizzo della pagina.
VOLANTINO_LIDL = re.compile(r"/l/it/volantini/([a-z0-9-]+)", re.IGNORECASE)


def in_chiaro(testo: str) -> str:
    """Toglie gli escape del JSON e dell'HTML dagli indirizzi."""
    return testo.replace("\\/", "/").replace("\\u002F", "/").replace("&amp;", "&").replace("&quot;", '"')


def pdf_in(testo: str, base: str) -> list[str]:
    visti: list[str] = []

    for grezzo in UN_PDF.findall(testo) + UN_PDF_CON_ANTEPRIMA.findall(testo):
        intero = urljoin(base, grezzo)

        if not NON_E_UN_VOLANTINO.search(intero) and intero not in visti:
            visti.append(intero)

    # Chi ha "volantino" nell'indirizzo passa davanti: e' quasi sempre lui.
    visti.sort(key=lambda u: 0 if PARLA_DI_VOLANTINI.search(u) else 1)

    return visti


def sfogliabili_in(testo: str, base: str) -> list[Volantino]:
    """Le serie di immagini numerate: stessa cartella, stesso nome, numero diverso.

    Il numero di pagina puo' stare all'inizio del nome o alla fine, e lo stesso
    volantino puo' avere le miniature accanto. Quindi si raggruppa per "nome
    senza il numero" e per ogni cartella si tiene la serie piu' lunga; a parita'
    vince quella che non si dichiara piccola.
    """
    serie: dict[tuple[str, str], dict[int, str]] = {}

    for grezzo in UN_IMMAGINE.findall(testo):
        intero = urljoin(base, grezzo)
        pezzi = urlparse(intero)
        cartella, _, nome = pezzi.path.rpartition("/")

        for modello in (r"^(\d{1,3})(?=[-_.])", r"(?<=[-_])(\d{1,3})(?=\.[a-z]+$)", r"(\d{1,3})(?=\.[a-z]+$)"):
            numero = re.search(modello, nome, re.IGNORECASE)

            if numero is None:
                continue

            stampo = nome[: numero.start()] + "#" + nome[numero.end() :]
            serie.setdefault((f"{pezzi.scheme}://{pezzi.netloc}{cartella}", stampo), {}).setdefault(
                int(numero.group(1)), intero
            )

    migliori: dict[str, tuple[int, int, dict[int, str]]] = {}

    for (cartella, stampo), pagine in serie.items():
        if len(pagine) < PAGINE_MINIME:
            continue

        piccola = 0 if re.search(r"thumb|small|mini|preview", cartella + stampo, re.IGNORECASE) else 1
        voto = (len(pagine), piccola)

        if cartella not in migliori or voto > migliori[cartella][:2]:
            migliori[cartella] = (*voto, pagine)

    return [
        Volantino(chiave=cartella, immagini=tuple(p[n] for n in sorted(p)))
        for cartella, (_, _, p) in migliori.items()
    ]


def dentro_un_volantino(dati: str) -> list[Volantino]:
    """La risposta di Schwarz per un volantino solo: un PDF, o l'elenco pagine.

    La forma esatta non e' documentata, quindi si cerca per nome del campo
    dovunque stia, e se non c'e' si torna a guardare il testo.
    """
    try:
        radice = json.loads(dati)
    except ValueError:
        return []

    def cammina(nodo: object) -> Iterator[tuple[str, object]]:
        if isinstance(nodo, dict):
            for nome, valore in nodo.items():
                yield nome, valore
                yield from cammina(valore)
        elif isinstance(nodo, list):
            for valore in nodo:
                yield from cammina(valore)

    campi = list(cammina(radice))

    for voluto in ("hiResPdfUrl", "pdfUrl"):
        for nome, valore in campi:
            if nome == voluto and isinstance(valore, str) and valore.startswith("https://"):
                return [Volantino(chiave=valore.split("?")[0], pdf=valore)]

    for nome, valore in campi:
        if nome != "pages" or not isinstance(valore, list):
            continue

        immagini = [
            next(
                (p[c] for c in ("zoom", "image") if isinstance(p.get(c), str) and p[c].startswith("https://")),
                None,
            )
            for p in valore
            if isinstance(p, dict)
        ]
        buone = tuple(i for i in immagini if i)

        if len(buone) >= PAGINE_MINIME:
            return [Volantino(chiave=buone[0].split("?")[0], immagini=buone)]

    return []


def assaggio(testo: str, tipo: str) -> str:
    """Una pagina in poche righe: quanto pesa, cosa carica, dove tiene i dati."""
    risorse: list[str] = []

    for grezzo in re.findall(
        r"""["'(=]((?:https?:)?/{1,2}[^"'()\s<>\\]{6,240}?(?:\.(?:jpe?g|png|webp|avif|pdf|json|svg|js)\b|/api/|/image)[^"'()\s<>\\]{0,120})""",
        testo,
        re.IGNORECASE,
    ):
        if grezzo not in risorse:
            risorse.append(grezzo)

    # Prima le immagini e i dati, poi il resto.
    risorse.sort(key=lambda u: 0 if re.search(r"\.(jpe?g|png|webp|avif|pdf|json)\b|/api/", u, re.I) else 1)
    dati = [testo[max(0, m.start() - 60) : m.end() + 200] for m in re.finditer(r"(?i)volantin|flyer|leaflet", testo)]
    # Le prime volte e' il menu: si guarda anche in mezzo.
    scelti = [dati[i] for i in sorted({0, len(dati) // 3, 2 * len(dati) // 3, len(dati) - 1})] if dati else []
    stretto = " ¦ ".join(re.sub(r"\s+", " ", d) for d in scelti)

    return f"{tipo}, {len(testo)} caratteri, {testo.lower().count('<img')} img | {' '.join(risorse[:14])} | {stretto}"[:3000]


def elenchi_in(testo: str, base: str) -> list[str]:
    """I file di dati che parlano di volantini, restando in casa."""
    trovati = [urljoin(base, g) for g in UN_ELENCO.findall(testo)]

    return list(dict.fromkeys(u for u in trovati if PARLA_DI_VOLANTINI.search(u) and sito_di(u) == sito_di(base)))


def link_nei_dati(testo: str, base: str) -> list[str]:
    """In un file di dati i link non hanno `href`: sono testi come gli altri."""
    trovati = [urljoin(base, g) for g in UN_TESTO_LINK.findall(testo)]

    return list(
        dict.fromkeys(
            u
            for u in trovati
            if PARLA_DI_VOLANTINI.search(u)
            and sito_di(u) == sito_di(base)
            and not NON_E_UNA_PAGINA.search(u)
            and not NON_E_UN_VOLANTINO.search(u)
        )
    )


def indizi(cliente: httpx.Client, testo: str, base: str) -> str:
    """Una pagina vuota che si riempie da sola: dove va a prendere i dati.

    Si guarda solo quando non s'e' trovato niente, e serve a chi legge i log.
    """
    righe: list[str] = []

    for script in list(dict.fromkeys(re.findall(r"""["'(]([^"'()\s]+?/_nuxt/[^"'()\s]+?\.js)["')]""", testo)))[:14]:
        try:
            codice = scarica(cliente, urljoin(base, script), 3 * 1024 * 1024)[0].decode("utf-8", "replace")
        except httpx.HTTPError:
            continue

        for trovato in re.finditer(r"(?i)[^;]{0,80}[`\"'/](?:promotions?|flyers?|publications?|viewer|pages)\b[^;]{0,120}", codice):
            righe.append(re.sub(r"\s+", " ", trovato.group(0)))

    return " ¦ ".join(list(dict.fromkeys(righe))[:14])[:2800]


def vicine(cliente: httpx.Client, copertina: str) -> str:
    """Se dalla copertina si arriva alle altre pagine cambiando un numero."""
    cartella, _, nome = copertina.rpartition("/")
    radice = nome.rsplit(".", 1)[0]
    prove = [
        re.sub(r"^\d+", lambda m: str(int(m[0]) + 1).zfill(len(m[0])), nome),
        re.sub(r"\d+(?=\.\w+$)", lambda m: str(int(m[0]) + 1).zfill(len(m[0])), nome),
        f"{radice}.pdf",
    ]
    esiti = []

    for prova in dict.fromkeys(p for p in prove if p != nome):
        try:
            _, tipo, _ = scarica(cliente, f"{cartella}/{prova}")
            esiti.append(f"{prova} {tipo}")
        except httpx.HTTPStatusError as errore:
            esiti.append(f"{prova} {errore.response.status_code}")
        except httpx.HTTPError:
            esiti.append(f"{prova} niente")

    return ", ".join(esiti)


def sito_di(indirizzo: str) -> str:
    """ "flyer.eurospin.com" e "www.eurospin.it" sono la stessa casa: "eurospin"."""
    pezzi = (urlparse(indirizzo).hostname or "").split(".")

    return pezzi[-2] if len(pezzi) >= 2 else ""


def link_in(testo: str, base: str) -> list[str]:
    """I link che promettono volantini, restando in casa dell'insegna.

    Si guarda anche il testo del link: un menu scrive spesso
    `href="/c/s10005610"` con dentro la parola "Volantini".
    """
    trovati: list[str] = []

    for collegamento, etichetta in re.findall(
        r"""href=["']([^"'#]+)["'][^>]*>([^<]{0,80})""", testo, re.IGNORECASE
    ):
        if not PARLA_DI_VOLANTINI.search(collegamento) and not PARLA_DI_VOLANTINI.search(etichetta):
            continue

        intero = urljoin(base, collegamento.strip())

        if (
            sito_di(intero) != sito_di(base)
            or NON_E_UN_VOLANTINO.search(intero)
            or NON_E_UNA_PAGINA.search(intero)
        ):
            continue

        lidl = VOLANTINO_LIDL.search(intero)

        if lidl:
            intero = (
                "https://endpoints.leaflets.schwarz/v4/flyer"
                f"?flyer_identifier={lidl.group(1)}&region_id=0&region_code=0"
            )

        if intero not in trovati:
            trovati.append(intero)

    # Prima quello che e' gia' un volantino, poi chi dice "volantino".
    trovati.sort(
        key=lambda u: 0 if "leaflets.schwarz" in u or "flyer." in u else 1 if re.search("volantin", u, re.I) else 2
    )

    return trovati


# --- La rete -----------------------------------------------------------------


def solo_pubblici(richiesta: httpx.Request) -> None:
    """Ferma le richieste che non vanno su internet, anche dopo un redirect.

    Gli indirizzi escono da pagine di altri: uno che puntasse alla rete privata
    di Railway farebbe leggere al worker cose che non deve leggere.
    """
    sito = richiesta.url.host

    if richiesta.url.scheme != "https":
        raise httpx.UnsupportedProtocol(f"solo https: {richiesta.url}", request=richiesta)

    try:
        indirizzi = {i[4][0] for i in socket.getaddrinfo(sito, 443, type=socket.SOCK_STREAM)}
    except OSError as errore:
        raise httpx.ConnectError(f"{sito} non si trova", request=richiesta) from errore

    if not all(ipaddress.ip_address(i).is_global for i in indirizzi):
        raise httpx.ConnectError(f"{sito} non e' un indirizzo pubblico", request=richiesta)


def scarica(cliente: httpx.Client, indirizzo: str, massimo: int = MASSIMO_BYTE) -> tuple[bytes, str, str]:
    """Il contenuto, il tipo e l'indirizzo finale. Si ferma se pesa troppo."""
    with cliente.stream("GET", indirizzo) as risposta:
        risposta.raise_for_status()
        pezzi = bytearray()

        for pezzo in risposta.iter_bytes():
            pezzi += pezzo

            if len(pezzi) > massimo:
                raise httpx.ReadError(f"{indirizzo} pesa piu' di {massimo // 1024 // 1024} MB")

        tipo = risposta.headers.get("content-type", "").split(";")[0].strip().lower()

        return bytes(pezzi), tipo, str(risposta.url)


def cerca(cliente: httpx.Client, radice: str) -> Trovati:
    """Parte dalla pagina dell'insegna e scende finche' trova volantini."""
    esito = Trovati()
    da_vedere = [radice]
    chiavi: set[str] = set()

    while da_vedere and len(esito.viste) < PAGINE_WEB and len(esito.volantini) < VALIDI_INSIEME * 2:
        pagina = da_vedere.pop(0)
        esito.viste.append(pagina)

        try:
            contenuto, tipo, finale = scarica(cliente, pagina)
        except httpx.HTTPError as errore:
            # La prima pagina e' quella che conta: se non si apre lo si dice.
            if pagina == radice:
                raise
            print(f"volantini | {pagina} non aperta ({errore})", flush=True)
            continue

        if contenuto.startswith(b"%PDF"):
            nuovi = [Volantino(chiave=finale.split("?")[0], pdf=finale)]
        else:
            testo = contenuto.decode("utf-8", "replace")
            chiaro = in_chiaro(testo)
            nuovi = (
                (dentro_un_volantino(testo) if "json" in tipo else [])
                or [Volantino(chiave=u.split("?")[0], pdf=u) for u in pdf_in(chiaro, finale)]
                # Sulla home le immagini in fila sono prodotti, non pagine.
                or (sfogliabili_in(chiaro, finale) if PARLA_DI_VOLANTINI.search(finale) else [])
            )

            in_casa = lambda u: u not in esito.viste and u not in da_vedere

            for figlio in link_in(chiaro, finale):
                if in_casa(figlio):
                    da_vedere.append(figlio)

            # L'elenco e quello che c'e' scritto dentro passano davanti a tutto.
            elenco = link_nei_dati(chiaro, finale) if "json" in tipo else elenchi_in(chiaro, finale)
            da_vedere[:0] = [u for u in elenco if in_casa(u)]

            if not nuovi and ("html" in tipo or "json" in tipo) and PARLA_DI_VOLANTINI.search(finale):
                esito.assaggi.append(f"{finale}: {assaggio(chiaro, tipo)}")

                if "json" in tipo:
                    esito.assaggi.append(f"{finale} | dati: {re.sub(r'[ \t\r\n]+', ' ', chiaro)[:2800]}")

                if "/_nuxt/" in chiaro and not any("| codice:" in a for a in esito.assaggi):
                    esito.assaggi.append(f"{finale} | codice: {indizi(cliente, chiaro, finale)}")

                copertina = re.search(r"""https://flyer\.[^"'\s\\]+?/files/[^"'\s\\]+?\.jpe?g""", chiaro)

                if copertina and not any("| vicine:" in a for a in esito.assaggi):
                    esito.assaggi.append(f"{copertina[0]} | vicine: {vicine(cliente, copertina[0])}")

        for volantino in nuovi:
            if volantino.chiave not in chiavi:
                chiavi.add(volantino.chiave)
                esito.volantini.append(volantino)

    return esito


# --- Le pagine ---------------------------------------------------------------


@dataclass(frozen=True)
class Pagina:
    nome: str
    dati: bytes
    tipo: str


def a_pezzi(pdf: bytes) -> list[Pagina]:
    """Un PDF spezzato in PDF piccoli, di `PAGINE_INSIEME` pagine l'uno."""
    lettore = PdfReader(io.BytesIO(pdf))
    quante = min(len(lettore.pages), PAGINE_MASSIME)
    pezzi: list[Pagina] = []

    def ritaglia(da: int, a: int) -> None:
        scrittore = PdfWriter()
        scrittore.append(lettore, pages=(da, a), import_outline=False)
        uscita = io.BytesIO()
        scrittore.write(uscita)
        dati = uscita.getvalue()

        if len(dati) <= MASSIMO_BLOCCO:
            pezzi.append(Pagina(f"{da + 1}-{a}.pdf", dati, "application/pdf"))
        elif a - da > 1:
            meta = (da + a) // 2
            ritaglia(da, meta)
            ritaglia(meta, a)

    for inizio in range(0, quante, PAGINE_INSIEME):
        ritaglia(inizio, min(inizio + PAGINE_INSIEME, quante))

    return pezzi


def tipo_immagine(dati: bytes) -> str | None:
    if dati.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if dati.startswith(b"\x89PNG"):
        return "image/png"
    if dati[:4] == b"RIFF" and dati[8:12] == b"WEBP":
        return "image/webp"
    return None


@dataclass(frozen=True)
class Blocco:
    """Qualche pagina, da scaricare solo quando tocca a lei."""

    nome: str
    pagine: Callable[[], list[Pagina]]


def blocchi(cliente: httpx.Client, volantino: Volantino) -> list[Blocco]:
    """Le pagine a gruppi. Sempre gli stessi: serve a riprendere da meta'."""
    if volantino.pdf:
        dati, _, _ = scarica(cliente, volantino.pdf)

        if not dati.startswith(b"%PDF"):
            raise ValueError("non e' un PDF")

        return [Blocco(p.nome, lambda p=p: [p]) for p in a_pezzi(dati)]

    def scatta(indirizzi: tuple[str, ...]) -> list[Pagina]:
        pagine: list[Pagina] = []

        for indirizzo in indirizzi:
            # Il modello non guarda immagini oltre i cinque mega.
            dati, _, _ = scarica(cliente, indirizzo, 5 * 1024 * 1024)
            tipo = tipo_immagine(dati)

            if tipo is not None:
                pagine.append(Pagina(nome_di(indirizzo), dati, tipo))

        return pagine

    immagini = volantino.immagini[:PAGINE_MASSIME]

    return [
        Blocco(nome_di(immagini[i]), lambda g=immagini[i : i + PAGINE_INSIEME]: scatta(g))
        for i in range(0, len(immagini), PAGINE_INSIEME)
    ]


def nome_di(indirizzo: str) -> str:
    return indirizzo.split("?")[0].rsplit("/", 1)[-1]


# --- Il database -------------------------------------------------------------


def guardata_da_poco(connessione: psycopg.Connection, radice: str) -> bool:
    # La riga senza chiave e' il segno della visita: vedi `segna`.
    riga = connessione.execute(
        "select 1 from volantini where fonte = %s and chiave is null and nome_file = %s"
        " and caricato_il > now() - make_interval(hours => %s)"
        # Uno rimasto a meta' senza un problema scritto: c'e' stato un riavvio,
        # e si riprende subito.
        " and not exists (select 1 from volantini v where v.fonte = %s"
        "                 and v.blocchi_letti < v.blocchi and v.problema is null)"
        " limit 1",
        (radice, LETTORE, ORE_FRA_I_CONTROLLI, radice),
    ).fetchone()

    return riga is not None


def a_che_punto(connessione: psycopg.Connection, fonte: Fonte, chiave: str, quanti: int) -> tuple[int, int]:
    """La riga del volantino e quanti blocchi ne sono gia' passati.

    Se non c'e' si apre qui, vuota: chi guarda l'app vede che la lettura e'
    cominciata, e un riavvio a meta' riprende da dove era invece di lasciare
    un volantino letto per un terzo.
    """
    riga = connessione.execute(
        "select id, blocchi, coalesce(blocchi_letti, 0) from volantini where fonte = %s and chiave = %s",
        (fonte.radice, chiave),
    ).fetchone()

    if riga is None:
        riga = connessione.execute(
            "insert into volantini (insegna, punto_vendita, nome_file, fonte, chiave, blocchi, blocchi_letti)"
            " values (%s, %s, %s, %s, %s, %s, 0) returning id, blocchi, 0",
            (fonte.insegna, fonte.punto_vendita, nome_di(chiave)[:120], fonte.radice, chiave, quanti),
        ).fetchone()
    else:
        connessione.execute(
            "update volantini set blocchi = %s, problema = null where id = %s", (quanti, riga[0])
        )

    return int(riga[0]), int(riga[2])


def ancora_validi(connessione: psycopg.Connection, radice: str, lettura: bool) -> int:
    """Quanti volantini letti di quest'insegna valgono ancora.

    Con la chiave accesa quelli letti dal solo testo non occupano il posto.
    """
    riga = connessione.execute(
        "select count(*) from volantini v where v.fonte = %s"
        " and coalesce(v.valido_al, (v.caricato_il + interval '10 days')::date)"
        "     >= (now() at time zone 'Europe/Rome')::date"
        " and exists (select 1 from offerte o where o.volantino_id = v.id)"
        " and not coalesce(v.blocchi_letti < v.blocchi, false)"
        " and not (%s and starts_with(coalesce(v.chiave, ''), %s))",
        (radice, lettura, SOLO_TESTO),
    ).fetchone()

    return int(riga[0]) if riga else 0


def gia_visti(connessione: psycopg.Connection, radice: str) -> set[str]:
    righe = connessione.execute(
        "select chiave from volantini where fonte = %s and chiave is not null"
        " and not coalesce(blocchi_letti < blocchi, false)",
        (radice,),
    ).fetchall()

    return {r[0] for r in righe}


def segna(
    connessione: psycopg.Connection, fonte: Fonte, ancora_online: list[str], presto: bool = False
) -> None:
    """Scrive che ci siamo passati, cosi' si torna domani e non fra mezz'ora.

    La visita e' una riga vuota, una per insegna: porta quando e con che
    lettore, ed e' lei a dire all'app "ci ho provato".
    """
    # Se siamo qui il giro e' finito: quello che manca non manca per un riavvio.
    connessione.execute(
        "update volantini set problema = 'lettura interrotta'"
        " where fonte = %s and blocchi_letti < blocchi and problema is null",
        (fonte.radice,),
    )

    if ancora_online:
        connessione.execute(
            "update volantini set caricato_il = now() where fonte = %s and chiave = any(%s)",
            (fonte.radice, [*ancora_online, *(SOLO_TESTO + c for c in ancora_online)]),
        )

    # "Presto" si scrive spostando indietro l'orologio di quanto basta.
    indietro = ORE_FRA_I_CONTROLLI - ORE_SENZA_CHIAVE if presto else 0
    toccati = connessione.execute(
        "update volantini set caricato_il = now() - make_interval(hours => %s), nome_file = %s"
        " where fonte = %s and chiave is null",
        (indietro, LETTORE, fonte.radice),
    ).rowcount

    if toccati == 0:
        connessione.execute(
            "insert into volantini (insegna, punto_vendita, nome_file, fonte, caricato_il)"
            " values (%s, %s, %s, %s, now() - make_interval(hours => %s))",
            (fonte.insegna, fonte.punto_vendita, LETTORE, fonte.radice, indietro),
        )


# --- Il web ------------------------------------------------------------------


class ChiaveFerma(Exception):
    """La chiave Anthropic non va: insistere con altre pagine non serve."""


class Web:
    """Le due rotte interne: quali volantini servono, e "ecco le pagine"."""

    def __init__(self, base: str, segreto: str) -> None:
        self.base = base.rstrip("/")
        self.cliente = httpx.Client(headers={"x-segreto-interno": segreto}, timeout=60)

    def cosa_serve(self) -> tuple[str, list[Fonte]]:
        """Lo stato della chiave ("buona", "manca", "rifiutata") e le insegne."""
        risposta = self.cliente.get(f"{self.base}/api/interno/supermercati")
        risposta.raise_for_status()
        dati = risposta.json()

        return str(dati["chiave"]), [
            Fonte(f["insegna"], f["radice"], f.get("puntoVendita")) for f in dati["fonti"]
        ]

    def manda(self, fonte: Fonte, chiave: str, campo: str, pagine: list[Pagina]) -> int:
        """Torna quante offerte ne sono uscite. Leggerle dura minuti."""
        risposta = self.cliente.post(
            f"{self.base}/api/interno/volantino",
            files=[(campo, (p.nome, p.dati, p.tipo)) for p in pagine],
            data={
                "insegna": fonte.insegna,
                "puntoVendita": fonte.punto_vendita or "",
                "nomeFile": chiave.rsplit("/", 1)[-1][:120],
                "fonte": fonte.radice,
                "chiave": chiave,
            },
            timeout=25 * 60,
        )

        if risposta.status_code == 503:
            raise ChiaveFerma(risposta.json().get("motivo", "lettura ferma"))

        # 422: arrivato, ma dentro non c'era niente di leggibile.
        if risposta.status_code != 422:
            risposta.raise_for_status()

        return int(risposta.json().get("quante", 0))


def leggi(
    cliente: httpx.Client,
    connessione: psycopg.Connection,
    web: Web,
    fonte: Fonte,
    volantino: Volantino,
    lettura: bool,
) -> str:
    """Un volantino intero. Torna la riga per i log."""
    if not lettura:
        if volantino.pdf is None:
            return "sono immagini, e senza la chiave non le leggo"

        dati, _, _ = scarica(cliente, volantino.pdf, 38 * 1024 * 1024)

        if not dati.startswith(b"%PDF"):
            return f"{volantino.pdf} non e' un PDF"

        quante = web.manda(
            fonte,
            SOLO_TESTO + volantino.chiave,
            "volantino",
            [Pagina("volantino.pdf", dati, "application/pdf")],
        )

        return f"{quante} offerte dal testo del PDF"

    tutti = blocchi(cliente, volantino)
    riga, passati = a_che_punto(connessione, fonte, volantino.chiave, len(tutti))
    offerte = mandati = falliti = 0

    def manda(blocco: Blocco) -> int | Exception:
        try:
            pagine = blocco.pagine()

            return web.manda(fonte, volantino.chiave, "pagina", pagine) if pagine else 0
        except httpx.HTTPError as errore:
            print(f"volantini | {fonte.insegna}: {blocco.nome} non letta ({errore})", flush=True)

            return errore

    with ThreadPoolExecutor(BLOCCHI_INSIEME) as squadra:
        while passati < len(tutti):
            # I primi due da soli: la copertina porta le date, che valgono per
            # tutti, e dopo otto pagine si sa se e' un volantino di cibo.
            quanti = 1 if passati < 2 else BLOCCHI_INSIEME
            esiti = list(squadra.map(manda, tutti[passati : passati + quanti]))
            buoni = [e for e in esiti if isinstance(e, int)]
            offerte += sum(buoni)
            mandati += len(buoni)
            falliti += len(esiti) - len(buoni)

            # Non ne passa nessuno: il problema non e' la pagina. Si lascia li'
            # e si riprende domani dallo stesso punto.
            if mandati == 0 and falliti >= 2:
                break

            # Otto pagine senza un solo cibo: e' il volantino delle padelle.
            # Si chiude qui, le altre pagine si pagherebbero per niente.
            if offerte == 0 and falliti == 0 and mandati >= 2:
                passati = len(tutti)

            passati = min(len(tutti), passati + len(esiti))
            connessione.execute(
                "update volantini set blocchi_letti = %s, caricato_il = now() where id = %s", (passati, riga)
            )

    return f"{offerte} offerte da {mandati} blocchi di pagine" + (f", {falliti} non letti" if falliti else "")


def raccogli_volantini(url_db: str) -> None:
    """Un giro sulle insegne scelte.

    Ogni riga si stampa subito: leggere un volantino dura minuti, e i log che
    arrivano tutti alla fine non dicono a che punto e'.
    """

    def di(riga: str) -> None:
        print(f"volantini | {riga}", flush=True)

    base = os.environ.get("URL_WEB_INTERNO")
    segreto = os.environ.get("SEGRETO_INTERNO")

    if not base or not segreto:
        di("saltati: manca la configurazione")
        return

    web = Web(base, segreto)
    chiave, fonti = web.cosa_serve()
    lettura = chiave == "buona"
    avvisato = False

    with (
        httpx.Client(
            headers={"user-agent": AGENTE, "accept-language": "it-IT,it;q=0.9"},
            follow_redirects=True,
            timeout=60,
            event_hooks={"request": [solo_pubblici]},
        ) as cliente,
        # Ogni riga si scrive subito: leggere un volantino dura, e una
        # transazione aperta per dieci minuti non serve a nessuno.
        psycopg.connect(url_db, connect_timeout=15, autocommit=True) as connessione,
    ):
        for fonte in fonti:
            if guardata_da_poco(connessione, fonte.radice):
                continue

            if not lettura and not avvisato:
                di(f"la chiave Anthropic e' {chiave}: le immagini non si leggono, provo coi PDF")
                avvisato = True

            online: list[str] = []
            ferma = not lettura

            try:
                trovati = cerca(cliente, fonte.radice)
                online = [v.chiave for v in trovati.volantini]
                visti = gia_visti(connessione, fonte.radice)
                posti = VALIDI_INSIEME - ancora_validi(connessione, fonte.radice, lettura)
                nuovi = [
                    v
                    for v in trovati.volantini
                    if v.chiave not in visti and (lettura or SOLO_TESTO + v.chiave not in visti)
                ][: max(0, posti)]

                di(
                    f"{fonte.insegna}: aperte {len(trovati.viste)} pagine,"
                    f" {len(trovati.volantini)} volantini, {len(nuovi)} da leggere"
                )

                if not trovati.volantini:
                    for vista in trovati.viste:
                        di(f"{fonte.insegna}: vista {vista}")
                    for riga in trovati.assaggi[:9]:
                        di(f"{fonte.insegna}: com'e' fatta {riga}")

                for volantino in nuovi:
                    di(f"{fonte.insegna}: {volantino.chiave}")
                    di(f"{fonte.insegna}: {leggi(cliente, connessione, web, fonte, volantino, lettura)}")

                    # Letto per bene: la versione dal solo testo non serve piu'.
                    if lettura:
                        connessione.execute(
                            "delete from volantini where fonte = %s and chiave = %s",
                            (fonte.radice, SOLO_TESTO + volantino.chiave),
                        )
            except ChiaveFerma as errore:
                ferma = True
                di(f"{fonte.insegna}: {errore}")
            except Exception as errore:  # un'insegna rotta non ferma le altre
                di(f"{fonte.insegna}: {type(errore).__name__}: {errore}")

            segna(connessione, fonte, online, presto=ferma)
