"""Si lancia con `uv run python -m unittest`."""

import io
import json
import unittest
from unittest import mock

import httpx
from pypdf import PdfReader, PdfWriter

import volantini as v


class Trovare(unittest.TestCase):
    def test_le_pagine_numerate_sono_un_volantino(self) -> None:
        testo = " ".join(
            f'"https://flyer.eurospin.com/files/abc/{n:02d}-202701it-eit-00.jpg"' for n in range(1, 9)
        )
        [uno] = v.sfogliabili_in(testo, "https://flyer.eurospin.com/it-it/x")

        self.assertEqual(uno.chiave, "https://flyer.eurospin.com/files/abc")
        self.assertEqual(len(uno.immagini), 8)
        self.assertTrue(uno.immagini[0].endswith("01-202701it-eit-00.jpg"))

    def test_fra_miniature_e_pagine_vince_la_pagina(self) -> None:
        testo = " ".join(
            f'"https://a.it/f/thumb-{n}.jpg" "https://a.it/f/page-{n}.jpg"' for n in range(1, 7)
        )
        [uno] = v.sfogliabili_in(testo, "https://a.it/")

        self.assertIn("/page-1.jpg", uno.immagini[0])

    def test_tre_foto_non_sono_un_volantino(self) -> None:
        testo = " ".join(f'"https://a.it/f/{n}-x.jpg"' for n in range(1, 4))

        self.assertEqual(v.sfogliabili_in(testo, "https://a.it/"), [])

    def test_il_pdf_anche_dentro_un_json_e_mai_la_privacy(self) -> None:
        testo = v.in_chiaro(r'{"a":"https:\/\/x.it\/volantino-1.pdf","b":"https:\/\/x.it\/privacy.pdf"}')

        self.assertEqual(v.pdf_in(testo, "https://x.it/"), ["https://x.it/volantino-1.pdf"])

    def test_conad_il_pdf_sta_dentro_l_anteprima(self) -> None:
        testo = '<img src="https://www.conad.it/assets/v/2026-26-integrativa-sicilia.pdf/renditions/previewvol.webp?_u=98">'

        self.assertEqual(
            v.pdf_in(testo, "https://www.conad.it/volantini/x"),
            ["https://www.conad.it/assets/v/2026-26-integrativa-sicilia.pdf"],
        )

    def test_eurospin_l_elenco_sta_in_un_file_di_dati(self) -> None:
        pagina = '<div data-url="/content/eurospin/it/it/home/leaflet/x/flayerlisting.model.json"></div><i data-a="/menu.model.json"></i>'
        base = "https://www.eurospin.com/it-it/volantino/"

        self.assertEqual(
            v.elenchi_in(pagina, base),
            ["https://www.eurospin.com/content/eurospin/it/it/home/leaflet/x/flayerlisting.model.json"],
        )

        dati = '{"img":"https://flyer.eurospin.com/files/a/01.jpg","link":"https://flyer.eurospin.com/it-it/promozioni/p01","f":"https://facebook.com/offerte"}'

        self.assertEqual(v.link_nei_dati(dati, base), ["https://flyer.eurospin.com/it-it/promozioni/p01"])

    def test_eurospin_la_pagina_vuota_dice_dove_sono_i_dati(self) -> None:
        pagina = "https://flyer.eurospin.com/it-it/punti-vendita/eurospin-italia/promozioni/p01-2027"
        guscio = 'x={apiServerUrl:"https://flyer.eurospin.com",apiPath:"api/eurospin/eurospin-italia"}'

        self.assertEqual(
            v.dati_eurospin(guscio, pagina)[0],
            "https://flyer.eurospin.com/api/eurospin/eurospin-italia/stores/eurospin-italia/promotions/p01-2027/contents?typeCode=FLYER",
        )
        self.assertEqual(v.dati_eurospin(guscio.replace("eurospin.com", "altro.it"), pagina), [])

    def test_ogni_pagina_nella_sua_cartella(self) -> None:
        testo = " ".join(
            f'"https://flyer.eurospin.com/files/{n:08x}-1c77-418c-b537-d6b5632211a1/01-202701it-eit-{n:02d}.jpg"'
            for n in range(8)
        )
        [uno] = v.sfogliabili_in(testo, "https://flyer.eurospin.com/")

        self.assertEqual(len(uno.immagini), 8)
        self.assertIn("01-202701it-eit-#.jpg", uno.chiave)

    def test_ne_il_fisco_ne_i_viaggi(self) -> None:
        for nome in ("TCF%20CONAD%20-%20Strategia%20fiscale", "I-viaggi-del-mese-Lidl-Viaggi-00"):
            self.assertEqual(v.pdf_in(f'"https://www.conad.it/{nome}.pdf"', "https://www.conad.it/"), [])

    def test_l_assaggio_dice_dove_stanno_le_immagini(self) -> None:
        riga = v.assaggio('<img src="https://x.it/volantino/pagina.jpg"><script src="/a/app.js"></script>', "text/html")

        self.assertIn("1 img", riga)
        self.assertIn("https://x.it/volantino/pagina.jpg", riga)

    def test_il_link_di_lidl_porta_ai_dati(self) -> None:
        testo = '<a href="/l/it/volantini/volantino-dal-04-01/ar/0">Volantino</a><a href="https://facebook.com/offerte">Offerte</a>'
        [uno] = v.link_in(testo, "https://www.lidl.it/c/volantino-lidl/s1")

        self.assertIn("flyer_identifier=volantino-dal-04-01", uno)

    def test_eurospin_ha_due_domini_ma_e_una_casa(self) -> None:
        testo = '<a href="https://flyer.eurospin.com/it-it/promozioni/p01">Sfoglia</a>'

        self.assertEqual(len(v.link_in(testo, "https://www.eurospin.it/")), 1)

    def test_i_dati_di_un_volantino(self) -> None:
        col_pdf = json.dumps({"flyer": {"pdfUrl": "https://o.it/a.pdf?x=1"}})
        a_pagine = json.dumps({"flyer": {"pages": [{"image": f"https://i.it/{n}"} for n in range(5)]}})

        self.assertEqual(v.dentro_un_volantino(col_pdf)[0].chiave, "https://o.it/a.pdf")
        self.assertEqual(len(v.dentro_un_volantino(a_pagine)[0].immagini), 5)
        self.assertEqual(v.dentro_un_volantino("<html>"), [])

    def test_dalla_home_al_volantino(self) -> None:
        pagine = {
            "/": '<a href="/volantino/">Volantini</a>',
            "/volantino/": '<a href="/doc/volantino-sett.pdf">Scarica</a>',
        }
        cliente = httpx.Client(
            transport=httpx.MockTransport(lambda r: httpx.Response(200, html=pagine.get(r.url.path, "")))
        )

        self.assertEqual(
            [x.pdf for x in v.cerca(cliente, "https://www.a.it/").volantini],
            ["https://www.a.it/doc/volantino-sett.pdf"],
        )


class Rete(unittest.TestCase):
    def test_non_si_esce_verso_la_rete_privata(self) -> None:
        for ip in ("127.0.0.1", "10.0.0.4", "fd12::1", "169.254.169.254"):
            with mock.patch("socket.getaddrinfo", return_value=[(0, 0, 0, "", (ip, 443))]):
                with self.assertRaises(httpx.HTTPError):
                    v.solo_pubblici(httpx.Request("GET", "https://postgres.interno/"))

    def test_solo_https(self) -> None:
        with self.assertRaises(httpx.HTTPError):
            v.solo_pubblici(httpx.Request("GET", "http://www.lidl.it/"))


class Pagine(unittest.TestCase):
    def test_un_pdf_si_spezza_e_si_ferma_al_tetto(self) -> None:
        scrittore = PdfWriter()

        for _ in range(v.PAGINE_MASSIME + 6):
            scrittore.add_blank_page(200, 200)

        uscita = io.BytesIO()
        scrittore.write(uscita)
        pezzi = v.a_pezzi(uscita.getvalue())
        conto = [len(PdfReader(io.BytesIO(p.dati)).pages) for p in pezzi]

        self.assertEqual(sum(conto), v.PAGINE_MASSIME)
        self.assertLessEqual(max(conto), v.PAGINE_INSIEME)

    def test_un_riavvio_a_meta_riprende_da_dove_era(self) -> None:
        mandati: list[str] = []
        segnati: list[int] = []

        class Web:
            def manda(self, fonte, chiave, campo, pagine):
                mandati.append(pagine[0].nome)
                return 5

        class Database:
            def execute(self, comando, valori):
                if "blocchi_letti = %s" in comando:
                    segnati.append(valori[0])
                # Sette blocchi, quattro gia' passati prima del riavvio.
                return mock.Mock(fetchone=lambda: (1, 7, 4))

        volantino = v.Volantino("https://x.it/v", immagini=tuple(f"https://x.it/v/{n}.jpg" for n in range(28)))

        with mock.patch.object(v, "scarica", lambda c, u, m=0: (b"\xff\xd8\xff", "image/jpeg", u)):
            esito = v.leggi(None, Database(), Web(), v.Fonte("X", "https://x.it/"), volantino, True)

        self.assertEqual(sorted(mandati), ["16.jpg", "20.jpg", "24.jpg"])
        self.assertEqual(segnati, [7])
        self.assertIn("15 offerte", esito)


class Sonno(unittest.TestCase):
    def test_mentre_dorme_guarda_i_supermercati(self) -> None:
        import main

        tratti: list[float] = []

        with mock.patch.object(main, "raccogli_volantini") as raccolta:
            main.dormi("db", 300, tratti.append)

        self.assertEqual(tratti, [120, 120, 60])
        self.assertEqual(raccolta.call_count, 2)


if __name__ == "__main__":
    unittest.main()
