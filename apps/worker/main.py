"""Punto di ingresso del worker.

Il worker non espone HTTP: legge fonti esterne e scrive su Postgres. A ogni
giro fa cinque cose:

1. riempie il catalogo raccogliendo ricette dalle sitemap delle fonti
2. fa leggere al web un blocco di ricette non ancora normalizzate
3. scarica i volantini dei supermercati che qualcuno ha scelto, e mentre dorme
   ogni due minuti guarda se qualcuno ne ha scelti di nuovi
4. bussa alla rotta dei promemoria del web, che decide se ne va mandato uno
5. lascia un battito, cosi' la pagina di stato sa che e' vivo

Poi dorme e ricomincia. Il ciclo sta qui dentro invece che nel cron di Railway
di proposito: un servizio a cron con restart NEVER viene creato ma non avviato
finche' non scatta l'orario, e quando l'orario e' l'unica leva non c'e' modo di
far partire un giro adesso. Un processo che dorme si avvia al deploy, si vede
nei log e si puo' forzare con un redeploy.

Quando il catalogo e' pieno il giro costa quasi niente: un conteggio sul
database, una query sui volantini e via. Non ci sono altri servizi e non ci
sono cron: un processo solo che dorme, e fa tutto lui.
"""

from __future__ import annotations

import os
import sys
import time
from collections.abc import Callable

import psycopg

from normalizza import bussa as normalizza_un_blocco
from promemoria import bussa
from raccolta import raccogli
from sonda import acceso as sonda_accesa, sonda
from volantini import raccogli_volantini

SERVIZIO = "worker"

# Quanto dorme fra un giro e l'altro.
INTERVALLO = int(os.environ.get("INTERVALLO_SECONDI", "1800"))

# Chi sceglie i supermercati guarda le offerte subito dopo, non fra mezz'ora.
FRA_I_VOLANTINI = 120


def batti(url: str, messaggio: str) -> None:
    """Registra un battito. Se le migrazioni non sono ancora passate lo dice e basta."""
    with psycopg.connect(url, connect_timeout=15) as connessione:
        with connessione.cursor() as cursore:
            cursore.execute(
                "insert into battiti (servizio, messaggio) values (%s, %s) returning id, registrato_il",
                (SERVIZIO, messaggio),
            )
            riga = cursore.fetchone()

    if riga is None:
        raise RuntimeError("insert del battito non ha restituito nulla")

    identificativo, istante = riga
    print(f"battito {identificativo} registrato alle {istante.isoformat()}", flush=True)


def volantini(url: str) -> None:
    """Costano una domanda al web e una query, se li ho visti da poco."""
    try:
        raccogli_volantini(url)
    except Exception as errore:
        print(f"raccolta volantini fallita: {errore}", file=sys.stderr, flush=True)


def dormi(url: str, secondi: int, pausa: Callable[[float], None] = time.sleep) -> None:
    """Dorme a tratti, e a ogni tratto guarda se c'e' un supermercato nuovo."""
    mancano = secondi

    while mancano > 0:
        tratto = min(mancano, FRA_I_VOLANTINI)
        pausa(tratto)
        mancano -= tratto

        if mancano > 0:
            volantini(url)


def un_giro(url: str) -> None:
    try:
        importate = raccogli(url)
        messaggio = f"raccolta ricette: {importate} nuove in catalogo"
    except psycopg.errors.UndefinedTable:
        print(
            "le tabelle non esistono ancora: le migrazioni girano al deploy del web, riprovo al prossimo giro.",
            file=sys.stderr,
            flush=True,
        )
        return
    except Exception as errore:  # la raccolta non deve impedire il battito
        print(f"raccolta fallita: {errore}", file=sys.stderr, flush=True)
        messaggio = f"raccolta fallita: {errore}"

    # Il sondaggio delle fonti candidate e' un attrezzo da officina: si accende
    # con SONDA_FONTI, si legge il verdetto nei log, si spegne.
    if sonda_accesa():
        try:
            for riga in sonda():
                print(f"sonda | {riga}", flush=True)
        except Exception as errore:
            print(f"sondaggio fallito: {errore}", file=sys.stderr, flush=True)

    # La normalizzazione non deve far cadere il giro: senza la chiave non
    # parte, e il catalogo resta sfogliabile com'era.
    try:
        print(normalizza_un_blocco(), flush=True)
    except Exception as errore:
        print(f"normalizzazione fallita: {errore}", file=sys.stderr, flush=True)

    volantini(url)

    # I promemoria non devono far cadere il giro: sono un di piu'.
    try:
        print(bussa(), flush=True)
    except Exception as errore:
        print(f"promemoria falliti: {errore}", file=sys.stderr, flush=True)

    try:
        batti(url, messaggio)
    except psycopg.errors.UndefinedTable:
        print("la tabella battiti non esiste ancora, riprovo al prossimo giro.", file=sys.stderr)


def main() -> int:
    url = os.environ.get("DATABASE_URL")

    if not url:
        print("DATABASE_URL non impostata: il worker non sa a quale database parlare.", file=sys.stderr)
        return 1

    print(f"worker avviato, un giro ogni {INTERVALLO} secondi", flush=True)

    while True:
        un_giro(url)
        print(f"dormo {INTERVALLO} secondi", flush=True)
        dormi(url, INTERVALLO)


if __name__ == "__main__":
    raise SystemExit(main())
