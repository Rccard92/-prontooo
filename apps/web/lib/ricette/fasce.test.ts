import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { RUOLI_IN_CATALOGO, classifica, daTenereInCatalogo, eCercato, haTuttoDentro, nominaPasta, ruoloDaIngredienti } from './fasce'

describe('classifica', () => {
  it('riconosce i primi e li mette a pranzo e a cena', () => {
    const esito = classifica('Primi piatti', 'https://x.it/ricette/pasta-alla-norma')
    assert.equal(esito.ruolo, 'primo')
    assert.deepEqual(esito.fasce, ['pranzo', 'cena'])
  })

  it('riconosce i secondi', () => {
    assert.equal(classifica('Secondi piatti', 'https://x.it/r/1').ruolo, 'secondo')
    assert.equal(classifica('Carne', 'https://x.it/r/1').ruolo, 'secondo')
  })

  it('manda i dolci a colazione e merenda, non a cena', () => {
    const esito = classifica('Dolci', 'https://x.it/r/torta-di-mele')
    assert.equal(esito.ruolo, 'dolce')
    assert.deepEqual(esito.fasce, ['colazione', 'merenda'])
  })

  it('le torte salate sono secondi, non dolci', () => {
    assert.equal(classifica('Torte salate', 'https://x.it/r/1').ruolo, 'secondo')
  })

  it('antipasti e contorni restano fuori dal piano', () => {
    assert.deepEqual(classifica('Antipasti', 'https://x.it/r/1').fasce, [])
    assert.deepEqual(classifica('Contorni', 'https://x.it/r/1').fasce, [])
  })

  it('usa l indirizzo quando la categoria manca', () => {
    assert.equal(classifica(null, 'https://x.it/ricette/primi-piatti/carbonara').ruolo, 'primo')
    assert.equal(classifica(null, 'https://x.it/ricette/dolci/tiramisu').ruolo, 'dolce')
  })

  it('non inventa un ruolo quando non capisce', () => {
    const esito = classifica('Ricette della nonna', 'https://x.it/r/4231')
    assert.equal(esito.ruolo, null)
    assert.deepEqual(esito.fasce, [])
  })
})

describe('cosa tiene il catalogo', () => {
  it('tiene solo quello che puo’ reggere un pranzo o una cena', () => {
    // La regola che deve valere sempre: se una ricetta entra in catalogo deve
    // poter finire in un pasto vero. Altrimenti e' peso morto che occupa il
    // budget del catalogo e che poi si paga per leggerlo.
    for (const categoria of ['Primi piatti', 'Secondi piatti', 'Piatti unici', 'Torte salate']) {
      const esito = classifica(categoria, '')

      assert.ok(RUOLI_IN_CATALOGO.includes(esito.ruolo!), `${categoria} resta fuori dal catalogo`)
      assert.ok(
        esito.fasce.includes('pranzo') || esito.fasce.includes('cena'),
        `${categoria} e' in catalogo ma non va ne' a pranzo ne' a cena`,
      )
    }
  })

  it('lascia fuori i dolci', () => {
    // Scelta esplicita: la colazione l'app la compone dai tuoi alimenti, e un
    // catalogo di crostate erano soldi da leggere per ricette mai proposte.
    assert.equal(daTenereInCatalogo(classifica('Dolci', '').ruolo), false)
    assert.equal(daTenereInCatalogo(classifica('Torte', '').ruolo), false)
    assert.equal(daTenereInCatalogo(classifica('Biscotti', '').ruolo), false)
  })

  it('lascia fuori anche quello che un pasto non lo fa da solo', () => {
    assert.equal(daTenereInCatalogo(classifica('Antipasti', '').ruolo), false)
    assert.equal(daTenereInCatalogo(classifica('Contorni', '').ruolo), true)
    assert.equal(daTenereInCatalogo(classifica('Bevande', '').ruolo), false)
    assert.equal(daTenereInCatalogo(null), false)
  })

  it('tiene primi, secondi e piatti unici', () => {
    assert.equal(daTenereInCatalogo(classifica('Primi piatti', '').ruolo), true)
    assert.equal(daTenereInCatalogo(classifica('Secondi piatti', '').ruolo), true)
    assert.equal(daTenereInCatalogo(classifica('Piatti unici', '').ruolo), true)
    assert.equal(daTenereInCatalogo(classifica('Torte salate', '').ruolo), true)
  })
})

describe('quando la fonte non dichiara la categoria', () => {
  // I casi veri presi dal sondaggio di Cookaround: indirizzi tipo
  // /ricetta/nome.html, nessuna sezione nel percorso, nessuna categoria.
  // Prima finivano tutti fra le non classificabili e venivano scartati.
  const daTitolo = (titolo: string, url: string) => classifica(null, url, titolo)

  it('riconosce un secondo dal titolo', () => {
    assert.equal(
      daTitolo('Cotolette di cinghiale', 'https://www.cookaround.com/ricetta/cotolette-di-cinghiale.html')
        .ruolo,
      'secondo',
    )
    assert.equal(
      daTitolo('Coda alla vaccinara', 'https://www.cookaround.com/ricetta/coda-alla-vaccinara.html')
        .ruolo,
      'secondo',
    )
    assert.equal(
      daTitolo(
        'Cosce di tacchino al forno con cipolle',
        'https://www.cookaround.com/ricetta/cosce-di-tacchino-al-forno-con-cipolle.html',
      ).ruolo,
      'secondo',
    )
  })

  it('riconosce un primo dal titolo', () => {
    assert.equal(
      daTitolo(
        'Zuppa rustica con misticanza',
        'https://www.cookaround.com/ricetta/Zuppa-rustica-con-misticanza.html',
      ).ruolo,
      'primo',
    )
    assert.equal(
      daTitolo(
        'Pasta risottata asparagi e zafferano',
        'https://www.cookaround.com/ricetta/pasta-risottata-asparagi-zafferano-cremosa.html',
      ).ruolo,
      'primo',
    )
  })

  it('tiene i dolci fuori anche quando arrivano dal titolo', () => {
    assert.equal(daTitolo('Torta di rose', 'https://x.it/ricetta/Torta-di-rose.html').ruolo, 'dolce')
    assert.equal(daTenereInCatalogo(daTitolo('Aspic di frutta', 'https://x.it/r.html').ruolo), false)
  })

  it('prende i singolari, non solo i plurali', () => {
    // "zuppe" c'era, "zuppa" no. "focacce" c'era, "focaccia" no. Erano le
    // parole che i titoli usano davvero.
    assert.equal(classifica(null, '', 'Zuppa di ceci').ruolo, 'primo')
    assert.equal(classifica(null, '', 'Focaccia con formaggio').ruolo, 'lievitato')
    assert.equal(classifica(null, '', 'Frittata di zucchine').ruolo, 'secondo')
  })
})

describe('gli impasti non sono primi piatti', () => {
  // Tutti casi veri, presi dal log delle ricette che il catalogo aveva
  // accettato e pagato per leggere. La parola "pasta" vinceva prima che
  // "crostata" potesse dire la sua.
  const daTitolo = (titolo: string) => classifica(null, '', titolo)

  it('tiene fuori i dolci fatti con la pasta sfoglia o la frolla', () => {
    for (const titolo of [
      'Calze della befana di pasta sfoglia',
      'Fiore di pasta sfoglia alla Nutella',
      'Crostata di mele con pasta sfoglia',
      'Pasta frolla al cacao e nocciole',
      'Pasta di zucchero',
      'Treccine di pasta frolla',
    ]) {
      assert.equal(daTenereInCatalogo(daTitolo(titolo).ruolo), false, `${titolo} e' entrata in catalogo`)
    }
  })

  it('tiene fuori i dolci che si riconoscono da un ingrediente, non dalla categoria', () => {
    for (const titolo of [
      'Gnocchi al cacao',
      'Tagliatelle al cacao',
      'Ravioli al cacao',
      'Torta charlotte alla zuppa inglese',
      'Cupcake carnevaleschi',
    ]) {
      assert.equal(daTenereInCatalogo(daTitolo(titolo).ruolo), false, `${titolo} e' entrata in catalogo`)
    }
  })

  it('ma i primi veri restano primi', () => {
    // La prova che il veto non ha tagliato troppo largo.
    assert.equal(daTitolo('Pasta alla Norma in bianco').ruolo, 'primo')
    assert.equal(daTitolo('Pasta e patate al forno').ruolo, 'primo')
    assert.equal(daTitolo('Pasta fredda con tonno').ruolo, 'primo')
    assert.equal(daTitolo('Zuppa di ceci').ruolo, 'primo')
    assert.equal(daTitolo('Ravioli alla caprese').ruolo, 'primo')
  })

  it('e i piatti salati si riconoscono lo stesso, quando il titolo lo dice', () => {
    assert.equal(daTitolo('Torta salata con carciofi').ruolo, 'secondo')
    assert.equal(daTitolo('Quiche alle cipolle').ruolo, 'secondo')
    assert.equal(daTitolo('Cestini di pasta fillo con cotechino').ruolo, 'secondo')
  })

  it('quello che resta senza nome non entra, ed e’ la scelta prudente', () => {
    // "Chiocciole di pasta fillo ai funghi" prima era un primo, e lo era solo
    // per la parola "pasta". Adesso non e' niente: nel titolo non c'e'
    // nessuna parola che dica che pranzo o cena e'. Meglio perdere una
    // ricetta salata che pagarne dieci di pasta frolla - e il giorno che una
    // parola nuova entra nella tabella, la riclassificazione la ripesca senza
    // che nessuno debba ricordarsene.
    assert.equal(daTenereInCatalogo(daTitolo('Chiocciole di pasta fillo ai funghi').ruolo), false)
  })
})

describe('il condimento non cambia cos’e’ il piatto', () => {
  // Correzione di un errore introdotto allargando le parole della carne:
  // "salame" e "prosciutto" facevano diventare secondi le pizze, e da li'
  // entravano in catalogo e si pagavano per leggerle.
  const daTitolo = (titolo: string) => classifica(null, '', titolo)

  it('una pizza resta una pizza anche col salame sopra', () => {
    assert.equal(daTitolo('Pizza ripiena mascarpone e salame').ruolo, 'lievitato')
    assert.equal(daTitolo('Pizza con crema di tartufo e prosciutto').ruolo, 'lievitato')
    assert.equal(daTenereInCatalogo(daTitolo('Pizza ripiena mascarpone e salame').ruolo), false)
  })

  it('e il pane resta pane anche col farro dentro', () => {
    // "Pane al farro" finiva fra i primi, perche' "farro" e' una parola dei
    // primi e arrivava prima.
    assert.equal(daTitolo('Pane al farro').ruolo, 'lievitato')
    assert.equal(daTitolo('Pane con farina di semola e pasta madre').ruolo, 'lievitato')
  })

  it('ma i secondi di carne e di pesce passano', () => {
    // La prova che spostare i lievitati non ha rotto quello che serviva.
    assert.equal(daTitolo('Cestini di pasta fillo con cotechino').ruolo, 'secondo')
    assert.equal(daTitolo('Tagliata di tonno con pesto di menta').ruolo, 'secondo')
    assert.equal(daTitolo('Costine con piselli e patate').ruolo, 'secondo')
    assert.equal(daTitolo('Fegato alla veneziana').ruolo, 'secondo')
  })
})

describe('un participio non fa un dolce', () => {
  it('le costine glassate restano un secondo', () => {
    // Avevo messo "glassa" fra le parole dei dolci, e prendeva "glassate":
    // le costine diventavano un dolce, e i dolci vanno a colazione e merenda.
    // E' cosi' che e' arrivato un piatto di costine cinesi alle cinque del
    // pomeriggio.
    assert.equal(classifica(null, '', 'Costine di maiale glassate cinesi').ruolo, 'secondo')
    assert.equal(classifica(null, '', 'Alette di pollo glassate con salsa di soia').ruolo, 'secondo')
  })

  it('ma la glassa vera resta un dolce', () => {
    assert.equal(daTenereInCatalogo(classifica(null, '', 'Glassa reale per biscotti').ruolo), false)
    assert.equal(daTenereInCatalogo(classifica(null, '', 'Glassatura al cioccolato').ruolo), false)
  })
})

describe('la pasta e’ un primo anche quando il sugo parla d’altro', () => {
  it('dal nome del formato', () => {
    for (const titolo of [
      'Linguine alle vongole',
      'Bucatini con guanciale e pecorino',
      'Trofie al salmone',
      'Calamarata di mare',
      'Pappardelle al cinghiale',
      'Cous cous di pesce',
      'Insalata di riso',
    ]) {
      assert.equal(classifica(null, 'https://x.it/ricetta/1.html', titolo).ruolo, 'primo', titolo)
    }
  })

  it('senza toccare i secondi e i dolci', () => {
    assert.equal(classifica(null, '', 'Calamari ripieni').ruolo, 'secondo')
    assert.equal(classifica(null, '', 'Pollo alla cacciatora').ruolo, 'secondo')
    assert.equal(classifica(null, '', 'Farfalle al cacao').ruolo, 'dolce')
  })

  it('e da quello che c’e’ dentro', () => {
    const con = (nome: string, grammi: number) => ruoloDaIngredienti('secondo', [{ nome, grammi }])

    assert.equal(con('Pasta di semola', 80), 'primo')
    assert.equal(con("Pasta all'uovo", 80), 'primo')
    assert.equal(con('Riso basmati', 70), 'piatto_unico')
    assert.equal(con('Riso basmati', 15), 'secondo')
    assert.equal(con('Pasta sfoglia', 80), 'secondo')
    assert.equal(con('Pasta brisee', 80), 'secondo')
    assert.equal(con('Pangrattato', 60), 'secondo')
    assert.equal(ruoloDaIngredienti('dolce', [{ nome: 'Riso Carnaroli', grammi: 80 }]), 'dolce')
  })
})

describe('il setaccio dei piatti unici, prima di salvare la pagina', () => {
  it('passa chi ha cereale, proteina e verdura', () => {
    for (const righe of [
      ['300 g di riso basmati', '400 g di petto di pollo', '1 broccolo', 'olio, sale'],
      ['Farro 320 g', 'Tonno sott’olio 200 g', 'Pomodorini 250 g', 'Basilico q.b.'],
      ['Patate 800 g', '4 filetti di merluzzo', '2 finocchi'],
      ['Farina di mais per polenta 300 g', 'Spezzatino di manzo 600 g', 'Funghi 300 g'],
    ]) {
      assert.ok(haTuttoDentro(righe), righe.join(', '))
    }
  })

  it('ferma chi ne ha solo il nome', () => {
    for (const righe of [
      // Il brodo di pollo non e' pollo.
      ['Riso Carnaroli 320 g', 'Brodo di pollo 1 l', 'Asparagi 400 g'],
      // L'aceto di riso non e' riso, la farina di ceci non sono ceci.
      ['Pollo 500 g', 'Aceto di riso 2 cucchiai', 'Carote 3'],
      ['Farina di ceci 200 g', 'Zucchine 3', 'Olio'],
      // La pasta resta un primo.
      ['Pasta 320 g', 'Patate 200 g', 'Tonno 160 g', 'Zucchine 2'],
      ['Riso 320 g', 'Zafferano', 'Burro 50 g'],
    ]) {
      assert.ok(!haTuttoDentro(righe), righe.join(', '))
    }
  })

  it('la pasta fatta in casa si riconosce dal titolo', () => {
    // Casi veri, dal primo giro in produzione: dentro hanno patate e farina.
    for (const titolo of [
      'Gnocchi con gamberi e stracciatella',
      'Gnocchetti al nero di seppia con ragù di seppie',
      'Lasagne al radicchio',
      'Spaghetti di soia con vongole e pomodorini',
    ]) {
      assert.ok(nominaPasta(titolo), titolo)
    }
    for (const titolo of [
      'Insalata di farro con pollo e verdure',
      'Baccalà in umido con patate',
      'Risotto alla pescatora',
      'Pasta sfoglia con verdure',
    ]) {
      assert.ok(!nominaPasta(titolo), titolo)
    }
  })

  it('cerca solo le portate che conosce', () => {
    assert.ok(eCercato('contorno'))
    assert.ok(!eCercato('dolce'))
    assert.ok(!eCercato(undefined))
  })
})
