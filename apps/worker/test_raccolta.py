"""Si lancia con `uv run python -m unittest`."""

import unittest
from unittest import mock

import raccolta as r


class Riconoscere(unittest.TestCase):
    def test_un_piatto_unico_dall_indirizzo(self) -> None:
        for percorso in (
            "/Insalata-di-riso-con-tonno-e-verdure.html",
            "/ricetta/Farro-con-pollo-e-zucchine.html",
            "/ricetta/teglia-di-merluzzo-e-patate.html",
            "/paella-di-verdure.htm",
            "/cous-cous-di-pesce.htm",
            "/insalata-di-farro.htm",
            "/ricette/riso-e-lenticchie/",
        ):
            self.assertTrue(r.sembra_un_piatto_unico(percorso), percorso)

    def test_quello_che_non_lo_e(self) -> None:
        for percorso in (
            "/ricetta/pollo-alla-cacciatora.html",
            "/risotto-allo-zafferano.htm",
            "/torta-di-riso.htm",
            "/ricetta/spaghetti-al-tonno.html",
            "/patate-al-forno.htm",
            # "riso" e "ceci" dentro altre parole.
            "/sorriso-di-pollo.htm",
            "/riso-con-le-mandorle-e-cecina.htm",
        ):
            self.assertFalse(r.sembra_un_piatto_unico(percorso), percorso)

    def test_un_contorno_comincia_con_la_verdura(self) -> None:
        for percorso in (
            "/Zucchine-trifolate.html",
            "/ricetta/insalata-di-ceci.htm",
            "/ricette/per-categoria/finocchi-gratinati-light/",
            "/ricetta/pure-di-patate.htm",
            "/Patate-dolci-al-forno.html",
            "/ricetta/contorno-di-pisellini.html",
        ):
            self.assertTrue(r.sembra_un_contorno(percorso), percorso)

    def test_una_verdura_nel_nome_non_basta(self) -> None:
        for percorso in (
            "/pasta-e-zucchine.htm",
            "/torta-di-carote.htm",
            "/pollo-in-padella-con-peperoni.html",
            "/insalata-di-riso.htm",
            "/insalata-di-pollo.htm",
            "/patate-e-cozze.htm",
            "/zucchine-ripiene-di-carne.htm",
            "/melanzane-sott-olio.htm",
            # La cartella non conta, conta il nome del piatto.
            "/verdure/lasagne.htm",
        ):
            self.assertFalse(r.sembra_un_contorno(percorso), percorso)

    def test_lo_stesso_nome_su_due_siti(self) -> None:
        self.assertEqual(
            r.nome_del_piatto("https://a.it/Finocchi-Gratinati.html"),
            r.nome_del_piatto("https://b.it/ricetta/finocchi-gratinati-1.htm"),
        )
        self.assertEqual(r.nome_del_piatto("https://c.it/ricette/verza-stufata/"), "verza-stufata")


class Mirate(unittest.TestCase):
    def setUp(self) -> None:
        r._PROVATI.clear()
        r._INDIRIZZI = [
            "https://a.it/insalata-di-riso-e-tonno.html",
            "https://a.it/zucchine-in-padella.html",
            "https://a.it/lasagne.html",
        ]
        self.addCleanup(setattr, r, "_INDIRIZZI", None)
        self.chieste: list[tuple[str, str | None]] = []

        def finto(cliente, base, segreto, url, cerca=None):
            self.chieste.append((url.rsplit("/", 1)[1], cerca))
            return cerca == "piatto_unico"

        for bersaglio in (
            mock.patch.object(r, "importa", finto),
            mock.patch.object(r.time, "sleep", lambda s: None),
        ):
            bersaglio.start()
            self.addCleanup(bersaglio.stop)

    def test_ognuna_cerca_il_suo_e_non_riprova(self) -> None:
        conosciuti: set[str] = set()

        self.assertEqual(r.raccogli_mirate("b", "s", conosciuti, {}, 100), 1)
        self.assertCountEqual(
            self.chieste,
            [
                ("zucchine-in-padella.html", "contorno"),
                ("insalata-di-riso-e-tonno.html", "piatto_unico"),
            ],
        )

        self.chieste.clear()
        self.assertEqual(r.raccogli_mirate("b", "s", conosciuti, {}, 100), 0)
        self.assertEqual(self.chieste, [])

    def test_un_piatto_che_c_e_gia_non_si_riapre(self) -> None:
        conosciuti = {"https://b.it/ricetta/Zucchine-in-padella-2.htm"}

        r.raccogli_mirate("b", "s", conosciuti, {}, 100)
        self.assertNotIn(("zucchine-in-padella.html", "contorno"), self.chieste)

    def test_a_traguardo_raggiunto_non_si_apre_niente(self) -> None:
        pieni = {x.ruolo: x.obiettivo for x in r.RICERCHE}

        self.assertEqual(r.raccogli_mirate("b", "s", set(), pieni, 100), 0)
        self.assertEqual(self.chieste, [])

    def test_il_tetto_ferma_a_meta(self) -> None:
        self.assertEqual(r.raccogli_mirate("b", "s", set(), {"contorno": 9999}, 0), 0)
        self.assertEqual(self.chieste, [])


if __name__ == "__main__":
    unittest.main()
