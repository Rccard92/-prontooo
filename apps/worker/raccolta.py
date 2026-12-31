"""Riempie il catalogo di ricette senza che nessuno debba incollare link.

Scopre le sitemap dal robots.txt di ogni fonte, tiene gli indirizzi che
possono essere ricette, scarta quelli gia' in database e passa i rimanenti al
servizio web, che e' l'unico posto dove vive il parser JSON-LD.

Non prova a indovinare quali indirizzi siano ricette con una regola precisa:
scarta solo quello che di sicuro non lo e' (categorie, tag, allegati) e lascia
decidere al parser. Una pagina senza ricetta torna 422 e si va avanti. E'
meno efficiente di un filtro esatto, ma non si rompe quando un sito cambia
la forma dei suoi indirizzi.

Va piano di proposito: i siti da cui leggiamo non ci devono rimettere niente.
"""

from __future__ import annotations

import os
import random
import re
import time
import xml.etree.ElementTree as ET
from collections.abc import Callable
from dataclasses import dataclass
from urllib.parse import urlparse

import httpx
import psycopg

from fonti import FONTI, NON_E_UNA_RICETTA, Fonte

AGENTE = "Mozilla/5.0 (compatible; eProntoooBot/0.1; progetto personale)"
SPAZIO_SITEMAP = "{http://www.sitemaps.org/schemas/sitemap/0.9}"

TETTO_PER_GIRO = int(os.environ.get("RICETTE_PER_GIRO", "150"))
PAUSA = float(os.environ.get("PAUSA_FRA_RICETTE", "0.8"))
CATALOGO_OBIETTIVO = int(os.environ.get("CATALOGO_OBIETTIVO", "400"))
# Quante sotto-sitemap aprire per fonte: sono tante, ne bastano poche.
SOTTO_SITEMAP = int(os.environ.get("SOTTO_SITEMAP", "12"))

# Oltre questo numero non si raccoglie piu' niente, qualunque obiettivo manchi:
# ogni ricetta nuova si paga una lettura, e questo e' il freno alla spesa.
CATALOGO_TETTO = int(os.environ.get("CATALOGO_TETTO", "6000"))

# Con piu' di queste ricette ancora da leggere non se ne prendono altre. Se la
# chiave non va, il conto dei contorni resta fermo e si raccoglierebbe per sempre.
CODA_MASSIMA = 200

# Quello che i siti hanno poco e una dieta usa tanto. Si cerca apposta, a
# catalogo gia' pieno, con un traguardo per ognuno: altrimenti "obiettivo
# raggiunto" li terrebbe fuori per sempre.
#
# Dall'indirizzo si capisce quasi sempre se vale la pena aprire la pagina. Chi
# decide davvero resta il web, che legge la categoria e gli ingredienti: questo
# serve solo a non aprire duemila lasagne per trovare le zucchine trifolate.
# Un contorno si riconosce da come **comincia** il nome del piatto: "zucchine
# trifolate" lo e', "pasta e zucchine" e "torta di carote" no. Cercare la verdura
# in qualunque punto dell'indirizzo faceva aprire cento pagine per tenerne sei.
_COMINCIA_DA_CONTORNO = re.compile(
    r"(?:contorn|insalat|verdur|pure-|purea-|caponat|peperonat|ratatouille|parmigiana-(?:di|bianca)"
    r"|chips-di|zucchin|melanzan|peperon[ei]-|friggitell|carciof|finocch|broccol|cavol|cavolett|verz|spinac"
    r"|biet|cicori|fagiolin|asparag|agrett|carot|zucca|patat|radicchi|scarol|indivi|funghi|champignon"
    r"|porcini|pisell|cipoll|porri|cardi|puntarell|topinambur|barbabietol|pomodori-|rape|cime-di-rapa"
    r"|fave|sedano|lattug|crauti|taccole)",
    re.IGNORECASE,
)
# Comincia bene ma e' altro: un primo, un secondo, un dolce, una conserva.
_NON_E_UN_CONTORNO = re.compile(
    r"(?<![a-z])(?:past[ae]|spaghett\w*|penne|lasagn\w*|gnocch\w*|zupp\w*|minestr\w*|vellutat\w*|fusilli|risoni|pastina|spatzle|grano"
    r"|ripien[eaio]|crosta|carne|pancetta|macinato|salsiccia|salsicce|prosciutto|speck|wurstel|bistecc\w*|cotolett\w*|polpett\w*|burger"
    r"|cozze-e|acciughe|alici|surimi|tort[ae]|crostat\w*|quiche|sformat\w*|muffin|plumcake|dolce|cioccolato"
    r"|marmellata|biscott\w*|pizz(?:a|e|ette)|panin\w*|focacc\w*|sugo|sott-?olio|sottolio|sott-?aceto"
    r"|sottaceto|conserva|congelar\w*|come)(?![a-z])",
    re.IGNORECASE,
)

_CEREALE = re.compile(
    r"(?<![a-z])(?:riso|risi|risott\w*|basmati|farro|orzo|orzott\w*|cous-?cous|cuscus|quinoa|bulgur"
    r"|miglio|amaranto|grano-saraceno|polenta|patat[ae]|teglia)(?![a-z])",
    re.IGNORECASE,
)
_PROTEINA = re.compile(
    r"(?<![a-z])(?:poll[oi]|tacchino|manzo|vitello|maiale|agnello|coniglio|carne|salmone|tonno"
    r"|merluzzo|pesce|orata|branzino|platessa|sgombro|baccala|gamber\w+|mazzancolle|calamar\w+"
    r"|sepp\w+|polpo|cozze|vongole|frutti-di-mare|uov[ao]|tofu|tempeh|seitan|edamame|ceci"
    r"|fagioli|lenticchie|fave|piselli|legumi)(?![a-z])",
    re.IGNORECASE,
)
_CARNE_O_PESCE = re.compile(
    r"(?<![a-z])(?:poll[oi]|tacchino|manzo|vitello|maiale|agnello|coniglio|salmone|tonno|merluzzo"
    r"|pesce|orata|branzino|platessa|sgombro|baccala|gamber\w+|mazzancolle|calamar\w+|sepp\w+"
    r"|polpo|cozze|vongole|mare|uov[ao]|tofu|tempeh|seitan)(?![a-z])",
    re.IGNORECASE,
)
_CHICCHI = re.compile(
    r"(?<![a-z])(?:riso|farro|orzo|cous-?cous|cuscus|quinoa|bulgur|miglio|amaranto|polenta|cereali)(?![a-z])",
    re.IGNORECASE,
)
_GIA_INTERO = re.compile(
    r"piatt[oi]-unic|paella|(?<![a-z])(?:poke|bowl|biryani|bibimbap|jambalaya|chirashi|taboul\w*|tabul\w*)(?![a-z])"
    r"|insalata-(?:di|d)-?(?:riso|farro|orzo|quinoa|cous-?cous|bulgur|cereali)|riso-alla-cantonese",
    re.IGNORECASE,
)


def sembra_un_contorno(percorso: str) -> bool:
    """Comincia con una verdura, e nel resto non c'e' quello che la fa diventare altro."""
    nome = percorso.rstrip("/").rsplit("/", 1)[-1]

    if not _COMINCIA_DA_CONTORNO.match(nome) or _NON_E_UN_CONTORNO.search(nome):
        return False

    # Con una proteina e' un secondo, con un cereale un piatto unico. I legumi no:
    # "insalata di ceci" e "patate e piselli" sono contorni.
    return not (_CARNE_O_PESCE.search(nome) or _CHICCHI.search(nome))


def nome_del_piatto(url: str) -> str:
    """Il nome in fondo all'indirizzo, uguale fra un sito e l'altro."""
    nome = urlparse(url).path.rstrip("/").rsplit("/", 1)[-1].lower()

    return re.sub(r"(?:-\d+)?(?:\.html?)?$", "", nome)


def sembra_un_piatto_unico(percorso: str) -> bool:
    """Riso, cereali o patate insieme a una proteina, oppure un nome che lo dice."""
    if _GIA_INTERO.search(percorso):
        return True

    return bool(_CEREALE.search(percorso) and _PROTEINA.search(percorso))


@dataclass(frozen=True)
class Ricerca:
    ruolo: str
    nome: str
    obiettivo: int
    per_giro: int
    sembra: Callable[[str], bool]


RICERCHE = [
    Ricerca(
        ruolo="contorno",
        nome="contorni",
        obiettivo=int(os.environ.get("CONTORNI_OBIETTIVO", "400")),
        per_giro=int(os.environ.get("CONTORNI_PER_GIRO", "60")),
        sembra=sembra_un_contorno,
    ),
    Ricerca(
        ruolo="piatto_unico",
        nome="piatti unici",
        # Raggiunto: a fine dicembre 2026 sui siti erano finiti, e quello che
        # mancava lo abbiamo scritto noi. Si riapre solo se il numero scende.
        obiettivo=int(os.environ.get("UNICI_OBIETTIVO", "250")),
        per_giro=int(os.environ.get("UNICI_PER_GIRO", "60")),
        sembra=sembra_un_piatto_unico,
    ),
]

# Quello che si e' gia' provato da quando il processo e' vivo, ricerca per
# ricerca: un'insalata di patate col tonno puo' non essere un contorno ed essere
# un piatto unico. Una pagina che il web ha rifiutato non e' in database, e
# senza questo tornerebbe a ogni giro.
_PROVATI: set[tuple[str, str]] = set()
# Gli indirizzi di tutte le fonti: le sitemap si leggono una volta per processo.
_INDIRIZZI: list[str] | None = None


def sitemap_dichiarate(cliente: httpx.Client, fonte: Fonte) -> list[str]:
    """Le sitemap che il sito dichiara nel suo robots.txt."""
    url = f"{fonte.radice}/robots.txt"

    try:
        risposta = cliente.get(url, timeout=20)
        risposta.raise_for_status()
    except Exception as errore:
        print(f"{fonte.nome}: robots.txt non leggibile ({errore})", flush=True)
        return list(fonte.ripiego)

    dichiarate = [
        riga.split(":", 1)[1].strip()
        for riga in risposta.text.splitlines()
        if riga.lower().startswith("sitemap:")
    ]

    if not dichiarate:
        print(f"{fonte.nome}: robots.txt non dichiara sitemap, uso il ripiego", flush=True)
        return list(fonte.ripiego)

    print(f"{fonte.nome}: {len(dichiarate)} sitemap dichiarate nel robots.txt", flush=True)

    return dichiarate


def _indirizzi(cliente: httpx.Client, url: str, profondita: int = 0) -> list[str]:
    """Gli indirizzi di una sitemap, scendendo negli indici annidati."""
    if profondita > 2:
        return []

    try:
        risposta = cliente.get(url, timeout=40)
        risposta.raise_for_status()
        radice = ET.fromstring(risposta.content)
    except Exception as errore:
        print(f"  sitemap {url} saltata: {errore}", flush=True)
        return []

    trovati = [nodo.text.strip() for nodo in radice.iter(f"{SPAZIO_SITEMAP}loc") if nodo.text]

    if radice.tag.endswith("sitemapindex"):
        annidati: list[str] = []
        for sotto in trovati[:SOTTO_SITEMAP]:
            annidati.extend(_indirizzi(cliente, sotto, profondita + 1))
        return annidati

    return trovati


def puo_essere_ricetta(url: str, fonte: Fonte) -> bool:
    try:
        pezzi = urlparse(url)
    except Exception:
        return False

    if pezzi.hostname not in fonte.host:
        return False

    if NON_E_UNA_RICETTA.search(pezzi.path):
        return False

    # La home e le pagine di primo livello non sono ricette.
    return len([p for p in pezzi.path.split("/") if p]) >= 1 and pezzi.path not in ("/", "")


def raccogli_indirizzi(cliente: httpx.Client, fonte: Fonte) -> list[str]:
    tutti: list[str] = []

    for sitemap in sitemap_dichiarate(cliente, fonte):
        tutti.extend(_indirizzi(cliente, sitemap))

    candidati = [u for u in tutti if puo_essere_ricetta(u, fonte)]

    print(f"{fonte.nome}: {len(candidati)} candidati su {len(tutti)} indirizzi", flush=True)

    for esempio in candidati[:3]:
        print(f"  esempio: {esempio}", flush=True)

    return candidati


def gia_in_catalogo(connessione: psycopg.Connection) -> set[str]:
    with connessione.cursor() as cursore:
        cursore.execute("select fonte_url from ricette")
        return {riga[0] for riga in cursore.fetchall()}


def quante_ricette(connessione: psycopg.Connection) -> int:
    with connessione.cursor() as cursore:
        cursore.execute("select count(*) from ricette")
        riga = cursore.fetchone()
        return int(riga[0]) if riga else 0


def importa(
    cliente: httpx.Client, base: str, segreto: str, url: str, cerca: str | None = None
) -> bool:
    """Passa un indirizzo al web, che lo parsifica e lo salva.

    Con `cerca` il web tiene la pagina solo se e' quello che stiamo cercando.
    """
    try:
        risposta = cliente.post(
            f"{base}/api/interno/importa",
            json={"url": url, **({"cerca": cerca} if cerca else {})},
            headers={"x-segreto-interno": segreto},
            timeout=45,
        )
    except Exception as errore:
        print(f"importazione fallita per {url}: {errore}", flush=True)
        return False

    if risposta.status_code == 200:
        return True

    if risposta.status_code == 422:
        # Pagina senza ricetta leggibile: e' il filtro vero, non un errore.
        return False

    print(f"il web ha risposto {risposta.status_code} per {url}", flush=True)
    return False


def raccogli_mirate(
    base: str,
    segreto: str,
    conosciuti: set[str],
    quanti: dict[str, int],
    posto: int,
) -> int:
    """Un blocco per ogni ricerca che non e' ancora al suo traguardo."""
    global _INDIRIZZI

    aperte = [r for r in RICERCHE if quanti.get(r.ruolo, 0) < r.obiettivo]

    if not aperte:
        return 0

    totale = 0

    with httpx.Client(headers={"user-agent": AGENTE}, follow_redirects=True) as cliente:
        if _INDIRIZZI is None:
            trovati = [u for fonte in FONTI for u in raccogli_indirizzi(cliente, fonte)]
            _INDIRIZZI = list(dict.fromkeys(trovati))
            random.shuffle(_INDIRIZZI)

        # Un nome che c'e' gia' e' quasi sempre lo stesso piatto da un altro sito:
        # non conta per il traguardo, e leggerlo si paga lo stesso.
        nomi = {nome_del_piatto(u) for u in conosciuti}

        for ricerca in aperte:
            da_fare = [
                u
                for u in _INDIRIZZI
                if u not in conosciuti
                and nome_del_piatto(u) not in nomi
                and (ricerca.ruolo, u) not in _PROVATI
                and ricerca.sembra(urlparse(u).path)
            ]
            mancano = ricerca.obiettivo - quanti.get(ricerca.ruolo, 0)
            tenute = 0
            provate = 0

            for url in da_fare[: ricerca.per_giro]:
                if tenute >= mancano or totale >= posto:
                    break

                if nome_del_piatto(url) in nomi:
                    continue

                _PROVATI.add((ricerca.ruolo, url))
                provate += 1

                if importa(cliente, base, segreto, url, ricerca.ruolo):
                    conosciuti.add(url)
                    nomi.add(nome_del_piatto(url))
                    tenute += 1
                    totale += 1
                time.sleep(PAUSA)

            print(
                f"{ricerca.nome}: {quanti.get(ricerca.ruolo, 0)} su {ricerca.obiettivo},"
                f" provate {provate} pagine, tenute {tenute},"
                f" {len(da_fare) - provate} ancora da provare",
                flush=True,
            )

    return totale


def quanti_per_ruolo(connessione: psycopg.Connection) -> dict[str, int]:
    """
    I piatti diversi che il piano sa usare. Una ricetta non capita non riempie
    niente, e la quinta insalata di riso nemmeno: il traguardo e' la varieta'.
    """
    with connessione.cursor() as cursore:
        cursore.execute(
            "select ruolo, count(*) from ricette"
            " where creata_da is null and ruolo is not null and jsonb_array_length(posti) > 0"
            " and scarto is null and coalesce(ordine, 0) = 0"
            " group by ruolo"
        )
        return {riga[0]: int(riga[1]) for riga in cursore.fetchall()}


def quante_da_leggere(connessione: psycopg.Connection) -> int:
    with connessione.cursor() as cursore:
        cursore.execute(
            "select count(*) from ricette where normalizzata_il is null"
            " and ruolo in ('primo', 'secondo', 'piatto_unico', 'contorno')"
        )
        riga = cursore.fetchone()
        return int(riga[0]) if riga else 0


def raccogli(url_db: str) -> int:
    base = os.environ.get("URL_WEB_INTERNO")
    segreto = os.environ.get("SEGRETO_INTERNO")

    if not base or not segreto:
        print("URL_WEB_INTERNO o SEGRETO_INTERNO mancanti: salto la raccolta.", flush=True)
        return 0

    with psycopg.connect(url_db, connect_timeout=15) as connessione:
        gia_presenti = quante_ricette(connessione)
        quanti = quanti_per_ruolo(connessione)
        in_coda = quante_da_leggere(connessione)
        conosciuti = gia_in_catalogo(connessione)

    if gia_presenti >= CATALOGO_OBIETTIVO:
        print(f"catalogo a {gia_presenti} ricette: obiettivo raggiunto.", flush=True)

        if gia_presenti >= CATALOGO_TETTO:
            print(f"tetto di {CATALOGO_TETTO} ricette: non ne prendo altre.", flush=True)
            return 0

        if in_coda >= CODA_MASSIMA:
            print(f"{in_coda} ricette ancora da leggere: prima quelle.", flush=True)
            return 0

        return raccogli_mirate(base, segreto, conosciuti, quanti, CATALOGO_TETTO - gia_presenti)

    nuovi: list[str] = []
    quota = TETTO_PER_GIRO // len(FONTI) + 1

    with httpx.Client(headers={"user-agent": AGENTE}, follow_redirects=True) as cliente:
        for fonte in FONTI:
            candidati = [u for u in raccogli_indirizzi(cliente, fonte) if u not in conosciuti]
            random.shuffle(candidati)
            # Un po' per fonte, cosi' il catalogo non diventa monotematico.
            nuovi.extend(candidati[:quota])

        random.shuffle(nuovi)
        da_fare = nuovi[:TETTO_PER_GIRO]

        print(f"provo a importare {len(da_fare)} indirizzi", flush=True)

        importate = 0
        for url in da_fare:
            if importa(cliente, base, segreto, url):
                importate += 1
            time.sleep(PAUSA)

    print(f"raccolta finita: {importate} ricette nuove in catalogo", flush=True)

    return importate
