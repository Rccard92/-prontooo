import { etichetteDi } from './allergeni'
import type { VoceAlimento } from './tipi'

/**
 * Il vocabolario degli alimenti.
 *
 * Non e' un database nutrizionale: e' l'elenco di quello che si compra al
 * supermercato e si mette in tavola, con la porzione tipica di una persona.
 * Le quantita' sono a crudo salvo dove ovvio, e sono il punto di partenza:
 * l'impostazione del profilo le scala.
 *
 * Le etichette servono alle esclusioni. Vanno curate a mano, perche' e' qui
 * che si nascondono i casi sporchi: il pesto ha latte e frutta a guscio, la
 * salsa di soia ha glutine, il wurstel ha lattosio.
 *
 * Crostacei, soia, sesamo e gli altri non si scrivono qui: stanno tutti in
 * `allergeni.ts`, che le aggiunge in fondo a questo file.
 */
const VOCI: VoceAlimento[] = [
  // ---------- Basi: cereali, tuberi, pane ----------
  { nome: 'Pasta di semola', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pasta di semola integrale', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pasta di lenticchie', gruppo: 'legume', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico'] },
  { nome: 'Pasta di ceci', gruppo: 'legume', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico'] },
  { nome: 'Riso basmati', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Riso integrale', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Riso Carnaroli', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Orzo perlato', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Farro perlato', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Cous cous', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Quinoa', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Polenta', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Gnocchi di patate', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['glutine'] },
  { nome: 'Patate', gruppo: 'tubero', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Patate dolci', gruppo: 'tubero', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Pane integrale', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pane di segale', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pane senza glutine', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['pane'] },
  { nome: 'Piadina integrale', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['glutine', 'pane'] },

  // ---------- Proteine: carne ----------
  { nome: 'Petto di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Fusi di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 180, unita: 'g', etichette: ['proteico'] },
  { nome: 'Petto di tacchino', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Fettina di vitello', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Fettina di manzo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Macinato di manzo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Fettina di cavallo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Lonza di maiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'maiale', 'carne_rossa'] },
  { nome: 'Prosciutto cotto', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico', 'maiale', 'lattosio'] },
  { nome: 'Prosciutto crudo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 70, unita: 'g', etichette: ['proteico', 'maiale'] },
  { nome: 'Bresaola', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico', 'carne_rossa'] },

  // ---------- Proteine: pesce ----------
  { nome: 'Salmone fresco', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 180, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Spigola', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 250, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Orata', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 250, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Merluzzo', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Pesce azzurro', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Tonno al naturale', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Gamberi', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 180, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Calamari', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },

  // ---------- Proteine: uova, latticini, legumi ----------
  { nome: 'Uova', gruppo: 'uova', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g', etichette: ['proteico', 'uova'] },
  { nome: 'Albume', gruppo: 'uova', ruoli: ['proteina'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'uova'] },
  { nome: 'Mozzarella', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 125, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Mozzarella senza lattosio', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 125, unita: 'g', etichette: ['proteico'] },
  { nome: 'Ricotta senza lattosio', gruppo: 'latticino', ruoli: ['proteina', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Ricotta vaccina', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Parmigiano Reggiano', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['proteico'] },
  { nome: 'Feta', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Ceci lessati', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico'] },
  { nome: 'Lenticchie lessate', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico'] },
  { nome: 'Fagioli cannellini', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico'] },
  { nome: 'Fave', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico'] },
  { nome: 'Tofu', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },

  // ---------- Verdure ----------
  { nome: 'Zucchine', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Melanzane', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Peperoni', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Pomodori', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Pomodorini', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Fagiolini', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Spinaci', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cicoria', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Broccoli', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cavolfiore', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Zucca', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Finocchi', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Carciofi', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Asparagi', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Carote', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Insalata mista', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g' },
  { nome: 'Rucola', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Valeriana', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Verdure grigliate miste', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Piselli', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Cime di rapa', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },

  // ---------- Grassi da condimento ----------
  { nome: 'Olio extravergine di oliva', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g' },
  { nome: 'Olive nere', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g' },
  { nome: 'Avocado', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 80, unita: 'g' },

  // ---------- Colazione: latticini e bevande ----------
  { nome: 'Yogurt greco 0%', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Yogurt greco 5%', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Yogurt bianco senza lattosio', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Yogurt greco senza lattosio', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Skyr', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Latte intero', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione'], quantita: 200, unita: 'ml', etichette: ['lattosio'] },
  { nome: 'Latte senza lattosio', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione'], quantita: 200, unita: 'ml' },
  { nome: 'Bevanda di avena', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione'], quantita: 200, unita: 'ml', etichette: ['glutine'] },
  { nome: 'Bevanda di mandorla', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione'], quantita: 200, unita: 'ml', etichette: ['frutta_guscio'] },
  { nome: 'Bevanda di soia', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione'], quantita: 200, unita: 'ml' },

  // ---------- Colazione: cereali ----------
  { nome: "Fiocchi d'avena", gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 40, unita: 'g', etichette: ['glutine'] },
  { nome: 'Corn flakes', gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 30, unita: 'g' },
  { nome: 'Muesli', gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 40, unita: 'g', etichette: ['glutine', 'frutta_guscio'] },
  { nome: 'Farro soffiato', gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 30, unita: 'g', etichette: ['glutine'] },
  { nome: 'Fette biscottate integrali', gruppo: 'pane', ruoli: ['cereale_colazione', 'base'], fasce: ['colazione'], quantita: 30, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pane integrale tostato', gruppo: 'pane', ruoli: ['cereale_colazione', 'base'], fasce: ['colazione'], quantita: 50, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Biscotti secchi', gruppo: 'dolce', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 40, unita: 'g', etichette: ['glutine', 'zuccheri'] },

  // ---------- Colazione: spalmabili e semi ----------
  { nome: 'Marmellata senza zuccheri aggiunti', gruppo: 'dolce', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 30, unita: 'g' },
  { nome: 'Miele', gruppo: 'dolce', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 15, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Zucchero', gruppo: 'dolce', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 10, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Crema di nocciole 100%', gruppo: 'frutta_secca', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 20, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Burro di arachidi', gruppo: 'frutta_secca', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 20, unita: 'g', etichette: ['proteico'] },
  { nome: 'Ricotta spalmabile', gruppo: 'latticino', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 50, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Semi di chia', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione'], quantita: 10, unita: 'g' },
  { nome: 'Semi di lino', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione'], quantita: 10, unita: 'g' },
  { nome: 'Mandorle', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 20, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Noci', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 20, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Gocce di cioccolato fondente', gruppo: 'dolce', ruoli: ['semi'], fasce: ['colazione'], quantita: 10, unita: 'g', etichette: ['zuccheri'] },

  // ---------- Frutta ----------
  { nome: 'Mela', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Pera', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Banana', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 130, unita: 'g' },
  { nome: 'Kiwi', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Arance', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 200, unita: 'g' },
  { nome: 'Fragole', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 200, unita: 'g' },
  { nome: 'Mirtilli', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 125, unita: 'g' },
  { nome: 'Pesche', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 180, unita: 'g' },
  { nome: 'Albicocche', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Uva', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Anguria', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 300, unita: 'g' },
  { nome: 'Melone', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 250, unita: 'g' },
  { nome: 'Ananas', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 200, unita: 'g' },

  // ---------- Spuntini ----------
  { nome: 'Gallette di mais', gruppo: 'cereale', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g' },
  { nome: 'Gallette di grano saraceno', gruppo: 'cereale', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g' },
  { nome: 'Crackers integrali', gruppo: 'pane', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Grissini integrali', gruppo: 'pane', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Cioccolato fondente 70%', gruppo: 'dolce', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 20, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Barretta proteica', gruppo: 'dolce', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 50, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Budino proteico', gruppo: 'latticino', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 200, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Cubetti di Parmigiano', gruppo: 'latticino', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g', etichette: ['proteico'] },
  { nome: 'Frutta secca mista', gruppo: 'frutta_secca', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 25, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Popcorn non salati', gruppo: 'cereale', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 25, unita: 'g' },
  { nome: 'Bresaola a fette', gruppo: 'carne', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 50, unita: 'g', etichette: ['proteico', 'carne_rossa'] },

  // ---------- Aggiunti dopo il confronto con le diete vere ----------
  { nome: 'Cous cous integrale', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Passata di pomodoro', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Mais in scatola', gruppo: 'cereale', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g' },
  { nome: 'Crostini integrali', gruppo: 'pane', ruoli: ['base', 'snack'], fasce: ['pranzo', 'cena', 'spuntino'], quantita: 30, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Hummus di ceci', gruppo: 'legume', ruoli: ['proteina', 'spalmabile'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico'] },
  { nome: 'Edamame', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Vellutata di legumi', gruppo: 'legume', ruoli: ['proteina', 'base'], fasce: ['cena'], quantita: 300, unita: 'g', etichette: ['proteico'] },

  { nome: 'Straccetti di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Straccetti di tacchino', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Coscia di pollo senza pelle', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 180, unita: 'g', etichette: ['proteico'] },
  { nome: 'Hamburger di manzo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Lacerto di vitello', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },

  { nome: 'Nasello', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Lampuga', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 250, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Polpo', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },

  { nome: 'Scamorza affumicata', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Scaglie di Parmigiano', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 20, unita: 'g', etichette: ['proteico'] },

  { nome: 'Scarola', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Lattuga', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g' },
  { nome: 'Verza', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Bietola', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Crescione', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Cipolla', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Limone', gruppo: 'frutta', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g' },
  { nome: 'Aceto balsamico', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g' },

  { nome: 'Tè verde', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione'], quantita: 250, unita: 'ml' },
  { nome: "Spremuta d'arancia", gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione'], quantita: 200, unita: 'ml' },
  { nome: 'Pancarrè integrale', gruppo: 'pane', ruoli: ['cereale_colazione', 'base'], fasce: ['colazione'], quantita: 50, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Cornetto', gruppo: 'dolce', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 60, unita: 'g', etichette: ['glutine', 'zuccheri', 'lattosio'] },
  { nome: 'Brioche col tuppo', gruppo: 'dolce', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 80, unita: 'g', etichette: ['glutine', 'zuccheri', 'lattosio'] },
  { nome: 'Granita siciliana', gruppo: 'dolce', ruoli: ['snack'], fasce: ['colazione', 'merenda'], quantita: 200, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Gelato', gruppo: 'dolce', ruoli: ['snack'], fasce: ['merenda', 'spuntino'], quantita: 100, unita: 'g', etichette: ['zuccheri', 'lattosio'] },
  { nome: 'Macedonia', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 200, unita: 'g' },
  { nome: 'Cocomero', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['spuntino', 'merenda'], quantita: 300, unita: 'g' },
  { nome: 'Mousse proteica', gruppo: 'latticino', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 100, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Yogurt da bere probiotico', gruppo: 'latticino', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 100, unita: 'ml', etichette: ['lattosio'] },
  { nome: 'Cereali da colazione', gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 30, unita: 'g', etichette: ['glutine', 'zuccheri'] },
  { nome: 'Pizza margherita', gruppo: 'pane', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 300, unita: 'g', etichette: ['glutine', 'pane', 'lattosio'] },
  { nome: 'Pizza margherita senza lattosio', gruppo: 'pane', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 300, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pizza margherita senza glutine', gruppo: 'pane', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 300, unita: 'g', etichette: ['pane', 'lattosio'] },
  { nome: 'Pizza marinara', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 300, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pizza marinara senza glutine', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 300, unita: 'g', etichette: ['pane'] },
  { nome: 'Sugo di pomodoro', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g' },
  { nome: 'Ragù di carne', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Cotoletta di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'fritto', 'glutine', 'uova'] },
  { nome: 'Involtini di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Hamburger di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Filetto di cavallo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Gamberetti', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Sgombro al naturale', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Totani', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Stracciatella vaccina', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Cheddar', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['proteico', 'lattosio'] },
  { nome: 'Tortellini di carne', gruppo: 'cereale', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['glutine', 'uova', 'carne_rossa'] },
  { nome: 'Minestrone di verdure', gruppo: 'verdura', ruoli: ['verdura', 'base'], fasce: ['cena'], quantita: 350, unita: 'g' },
  { nome: 'Cetrioli', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Indivia', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Songino', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Pesto alla genovese', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 25, unita: 'g', etichette: ['lattosio', 'frutta_guscio'] },
  { nome: 'Guacamole', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g' },
  { nome: 'Pinoli', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: "Farina d'avena", gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 40, unita: 'g', etichette: ['glutine'] },
  { nome: 'All-bran', gruppo: 'cereale', ruoli: ['cereale_colazione'], fasce: ['colazione'], quantita: 30, unita: 'g', etichette: ['glutine'] },
  { nome: "Sciroppo d'acero", gruppo: 'dolce', ruoli: ['spalmabile'], fasce: ['colazione'], quantita: 15, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Muffin', gruppo: 'dolce', ruoli: ['cereale_colazione', 'snack'], fasce: ['colazione', 'merenda'], quantita: 60, unita: 'g', etichette: ['glutine', 'zuccheri', 'uova'] },
  { nome: 'Plumcake', gruppo: 'dolce', ruoli: ['cereale_colazione', 'snack'], fasce: ['colazione', 'merenda'], quantita: 60, unita: 'g', etichette: ['glutine', 'zuccheri', 'uova'] },
  { nome: 'Torta fatta in casa', gruppo: 'dolce', ruoli: ['cereale_colazione', 'snack'], fasce: ['colazione', 'merenda'], quantita: 80, unita: 'g', etichette: ['glutine', 'zuccheri', 'uova'] },
  { nome: 'Chips proteici', gruppo: 'dolce', ruoli: ['snack'], fasce: ['spuntino', 'merenda'], quantita: 30, unita: 'g', etichette: ['proteico'] },
  { nome: 'More', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 125, unita: 'g' },

  // ---------- I buchi colmati dopo ----------
  // Il vocabolario di partenza veniva in buona parte dalle diete su cui ho
  // tarato il lettore, e quelle diete erano estive: mancavano i fichi, i
  // cachi, i mandarini, le castagne, i funghi, il radicchio, i porri. Cioe'
  // proprio quello che si mangia da ottobre a marzo, che con le stagioni
  // accese vorrebbe dire mezzo anno senza frutta e verdura da proporre.
  { nome: 'Cachi', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Castagne', gruppo: 'frutta', ruoli: ['frutta', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 100, unita: 'g' },
  { nome: 'Ciliegie', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Clementine', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Fichi', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Lamponi', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 125, unita: 'g' },
  { nome: 'Mandarini', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Nespole', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Prugne', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Agretti', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Barbabietola', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cavolo cappuccio', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cavolo nero', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Funghi', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Porri', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Puntarelle', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Radicchio', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Rape', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Sedano', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Taccole', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Coniglio', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Agnello', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Cozze', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Vongole', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Alici', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Trota', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Pecorino', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Fagioli borlotti', gruppo: 'legume', ruoli: ['proteina', 'base'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Nocciole', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 25, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Pistacchi', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 25, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Semi di zucca', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 20, unita: 'g' },
  { nome: 'Semi di girasole', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 20, unita: 'g' },
  { nome: 'Grano saraceno', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },

  // ---------- Il secondo allargamento ----------
  // Roba di uso comune che semplicemente non era mai capitata nelle diete di
  // partenza: il pane bianco, il burro, il gorgonzola, la salsiccia, la
  // sogliola. Il vocabolario deve reggere quello che si mangia davvero, non
  // solo quello che compariva in cinque documenti.
  { nome: 'Pane comune', gruppo: 'pane', ruoli: ['base'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pane di semola', gruppo: 'pane', ruoli: ['base'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Pane carasau', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Focaccia', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Tortilla di frumento', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Burro', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 10, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Olio di semi di girasole', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g' },
  { nome: 'Olive verdi', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g' },
  { nome: 'Tahina', gruppo: 'grasso', ruoli: ['grasso', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Maionese', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['uova'] },
  { nome: 'Gorgonzola', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Provola', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Caciocavallo', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Fontina', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Grana Padano', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Burrata', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Primo sale', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Fiocchi di latte', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['colazione', 'spuntino', 'pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Kefir', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 200, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Yogurt bianco intero', gruppo: 'latticino', ruoli: ['latticino'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Salsiccia', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g', etichette: ['proteico', 'maiale'] },
  { nome: 'Speck', gruppo: 'carne', ruoli: ['proteina'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['proteico', 'maiale'] },
  { nome: 'Mortadella', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['proteico', 'maiale'] },
  { nome: 'Spezzatino di manzo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Filetto di manzo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },
  { nome: 'Braciola di maiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'maiale'] },
  { nome: 'Macinato di pollo', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Arrosto di tacchino', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico'] },
  { nome: 'Pesce spada', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Sardine', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Sogliola', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Platessa', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Salmone affumicato', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Baccala', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Seppie', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Lenticchie rosse', gruppo: 'legume', ruoli: ['proteina', 'base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico'] },
  { nome: 'Fagioli neri', gruppo: 'legume', ruoli: ['proteina', 'base'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Lupini', gruppo: 'legume', ruoli: ['proteina', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 100, unita: 'g', etichette: ['proteico'] },
  { nome: 'Tempeh', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 120, unita: 'g', etichette: ['proteico'] },
  { nome: 'Piselli spezzati', gruppo: 'legume', ruoli: ['proteina', 'base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico'] },
  { nome: 'Bulgur', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Miglio', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Amaranto', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Riso venere', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: "Pasta all'uovo", gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine', 'uova'] },
  { nome: 'Pompelmo', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 200, unita: 'g' },
  { nome: 'Melagrana', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Mango', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 150, unita: 'g' },
  { nome: 'Ribes', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 125, unita: 'g' },
  { nome: 'Datteri', gruppo: 'frutta', ruoli: ['frutta', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 40, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Albicocche secche', gruppo: 'frutta', ruoli: ['frutta', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 40, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Uvetta', gruppo: 'frutta', ruoli: ['frutta', 'snack'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 30, unita: 'g', etichette: ['zuccheri'] },
  { nome: 'Anacardi', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 25, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Arachidi', gruppo: 'frutta_secca', ruoli: ['semi', 'snack'], fasce: ['spuntino', 'merenda'], quantita: 25, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Semi di sesamo', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Cavolini di Bruxelles', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Ravanelli', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Sedano rapa', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cipollotto', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Germogli di soia', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Bevanda di riso', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione', 'merenda'], quantita: 200, unita: 'ml' },
  { nome: 'Bevanda di cocco', gruppo: 'bevanda', ruoli: ['latticino'], fasce: ['colazione', 'merenda'], quantita: 200, unita: 'ml' },
  { nome: 'Patate novelle', gruppo: 'tubero', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  // Arrivati dai log della normalizzazione: sono le righe che le ricette vere
  // chiedevano e che qui dentro non c'erano. Ci stanno perche' portano
  // un'etichetta - glutine, lattosio, maiale, uova - o perche' reggono un
  // posto del piatto. Quello che insaporisce e basta - vino, aceto, capperi,
  // brodo, concentrato - non sta qui: si scrive e non si pesa.
  { nome: 'Pangrattato', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pane raffermo', gruppo: 'pane', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['glutine', 'pane'] },
  { nome: 'Salsa di soia', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['glutine'] },
  { nome: 'Tuorlo', gruppo: 'uova', ruoli: ['proteina'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 35, unita: 'g', etichette: ['uova', 'proteico'] },
  { nome: 'Pancetta affumicata', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['maiale', 'proteico'] },
  { nome: 'Guanciale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['maiale', 'proteico'] },
  { nome: 'Lardo', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['maiale'] },
  { nome: 'Stracchino', gruppo: 'latticino', ruoli: ['proteina', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Crescenza', gruppo: 'latticino', ruoli: ['proteina', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Brie', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Asiago', gruppo: 'latticino', ruoli: ['proteina', 'latticino'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Formaggio spalmabile', gruppo: 'latticino', ruoli: ['spalmabile'], fasce: ['colazione', 'merenda'], quantita: 40, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Funghi porcini', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Friarielli', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },
  { nome: 'Cipolline borettane', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
  { nome: 'Scalogno', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g' },
  { nome: 'Pomodori secchi', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g' },
  { nome: 'Fagioli di Spagna', gruppo: 'legume', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico'] },
  { nome: 'Frutti di bosco', gruppo: 'frutta', ruoli: ['frutta'], fasce: ['colazione', 'spuntino', 'merenda'], quantita: 120, unita: 'g' },
  // Secondo giro di log: queste tornavano di continuo dentro ricette salate.
  // La farina non e' solo dei dolci - regge lasagne, besciamella e impanature.
  { nome: 'Farina 00', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['glutine'] },
  { nome: 'Semola', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Lasagne secche', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pasta sfoglia', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Besciamella', gruppo: 'latticino', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['glutine', 'lattosio'] },
  { nome: 'Fecola di patate', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 20, unita: 'g' },
  { nome: 'Panna fresca', gruppo: 'latticino', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Panna acida', gruppo: 'latticino', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Mascarpone', gruppo: 'latticino', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio'] },
  { nome: 'Taleggio', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Quartirolo', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Caprino', gruppo: 'latticino', ruoli: ['proteina', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Nduja', gruppo: 'carne', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 25, unita: 'g', etichette: ['maiale'] },
  { nome: 'Cavolo viola', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 200, unita: 'g' },

  // ---------- Quello che le ricette chiedevano davvero ----------
  // Non scelti a tavolino: sono le righe che il catalogo ha bocciato piu'
  // spesso in ottocento letture. Il worker le stampa nei log a ogni giro, e
  // questa e' la lista di quelle che tornavano - tagli di maiale, pesce di
  // banco, farine, formaggi da grattugiare. Ognuna di queste mancanze faceva
  // cadere una ricetta intera, perche' una riga non capita toglie la garanzia
  // a tutte le altre.

  // Carne: i tagli che le ricette usano e il vocabolario non aveva.
  { nome: 'Costine di maiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 250, unita: 'g', etichette: ['proteico', 'maiale', 'carne_rossa'] },
  { nome: 'Macinato di maiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'maiale', 'carne_rossa'] },
  { nome: 'Filetto di maiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'maiale', 'carne_rossa'] },
  { nome: 'Cotechino', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico', 'maiale', 'carne_rossa'] },
  { nome: 'Cinghiale', gruppo: 'carne', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'carne_rossa'] },

  // Pesce di banco: erano quasi tutti fra le righe bocciate.
  { nome: 'Pesce persico', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Rana pescatrice', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Triglie', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Gallinella', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Moscardini', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Scampi', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['proteico', 'pesce'] },
  { nome: 'Polpa di granchio', gruppo: 'pesce', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['proteico', 'pesce'] },

  // Formaggi: quelli da grattugiare e quelli da farcire.
  { nome: 'Robiola', gruppo: 'latticino', ruoli: ['proteina', 'spalmabile'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 60, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Ricotta salata', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Ricotta di pecora', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 100, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Emmental', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Groviera', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['lattosio', 'proteico'] },
  { nome: 'Formaggio a fette', gruppo: 'latticino', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 40, unita: 'g', etichette: ['lattosio', 'proteico'] },

  // Farine e impasti. Qui l'etichetta conta piu' del resto: erano righe che
  // portavano glutine e che, restando sconosciute, lasciavano la ricetta
  // senza garanzia proprio su quello.
  { nome: 'Farina di mais', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Farina di riso', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Farina di castagne', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Farina di farro', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Farina di ceci', gruppo: 'legume', ruoli: ['base', 'proteina'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['proteico'] },
  { nome: 'Farina di mandorle', gruppo: 'frutta_secca', ruoli: ['base'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['frutta_guscio'] },
  { nome: 'Amido di mais', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g' },
  { nome: 'Panko', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 30, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pasta fillo', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 50, unita: 'g', etichette: ['glutine'] },
  { nome: 'Pasta brisee', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine', 'lattosio'] },
  { nome: 'Ravioli', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['glutine', 'uova', 'lattosio'] },
  { nome: 'Fregola', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g', etichette: ['glutine'] },
  { nome: 'Noodles di riso', gruppo: 'cereale', ruoli: ['base'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Seitan', gruppo: 'cereale', ruoli: ['proteina'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g', etichette: ['glutine', 'proteico'] },

  // Condimenti che non potevano restare fuori, e non per gusto: la
  // Worcestershire ha dentro le acciughe e la teriyaki la soia. Chiamarle
  // "libere" avrebbe voluto dire garantire a una cena senza pesce che il
  // pesce non c'era.
  { nome: 'Olio di semi di arachide', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g' },
  { nome: 'Strutto', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g', etichette: ['maiale'] },
  { nome: 'Salsa Worcestershire', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g', etichette: ['pesce', 'glutine'] },
  { nome: 'Salsa teriyaki', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 10, unita: 'g', etichette: ['glutine'] },
  { nome: 'Miso', gruppo: 'grasso', ruoli: ['grasso'], fasce: ['pranzo', 'cena'], quantita: 15, unita: 'g', etichette: ['glutine'] },
  { nome: 'Semi di papavero', gruppo: 'frutta_secca', ruoli: ['semi'], fasce: ['colazione', 'pranzo', 'cena'], quantita: 10, unita: 'g' },

  // Verdure di stagione che mancavano.
  { nome: 'Fiori di zucca', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 80, unita: 'g' },
  { nome: 'Topinambur', gruppo: 'verdura', ruoli: ['verdura'], fasce: ['pranzo', 'cena'], quantita: 150, unita: 'g' },
]

export const VOCABOLARIO: VoceAlimento[] = VOCI.map((v) => ({ ...v, etichette: etichetteDi(v) }))
