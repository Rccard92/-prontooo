/**
 * I primi del pranzo della domenica: sugo e ragu'. Vedi `index.ts` per come si
 * scrivono.
 *
 * Dopo arriva il secondo, quindi qui le proteine possono essere poche: e'
 * l'unica cosa in cui non fanno quello che i test chiedono alle altre.
 */
export const DOMENICA = `
# pasta-sugo-basilico | primo | 30 | Pasta al sugo di pomodoro e basilico
Pasta di semola 80, Passata di pomodoro 200, Cipolla 30, Parmigiano Reggiano 8, Olio 8 + basilico, sale
Appassisci la cipolla tritata nell'olio con un goccio d'acqua.
Aggiungi la passata e cuoci 20 minuti a fuoco basso.
Scola la pasta nel sugo e finisci con basilico e parmigiano.

# pasta-ragu-manzo | primo | 45 | Pasta al ragù di manzo
Pasta di semola 75, Macinato di manzo 80, Passata di pomodoro 150, Carote 40, Cipolla 30, Olio 6 + sedano, alloro, sale
Appassisci cipolla, carote e sedano tritati con l'olio.
Rosola il macinato, aggiungi passata e alloro e cuoci almeno mezz'ora: più va piano, meglio viene.
Scola la pasta e saltala nel ragù.

# pasta-ragu-manzo-maiale | primo | 45 | Tagliatelle al ragù di manzo e maiale
Pasta all'uovo 70, Macinato di manzo 50, Filetto di maiale 40, Passata di pomodoro 130, Carote 50, Cipolla 30, Olio 6 + sedano, alloro, sale
Trita il maiale col coltello e rosolalo con il macinato nell'olio.
Aggiungi le verdure tritate, poi passata e alloro, e cuoci almeno mezz'ora.
Cuoci le tagliatelle e condiscile col ragù.

# pasta-ragu-verdure | primo | 35 | Pasta al ragù di verdure
Pasta di semola 80, Passata di pomodoro 130, Carote 70, Funghi 80, Sedano 40, Cipolla 30, Olio 9 + rosmarino, sale
Taglia tutte le verdure a dadini piccolissimi.
Falle andare nell'olio 10 minuti, poi aggiungi la passata e cuoci altri 15.
Condisci la pasta e lasciala un minuto nel ragù.

# pasta-pomodoro-olive | primo | 25 | Pasta al pomodoro con olive e capperi
Pasta di semola 80, Passata di pomodoro 200, Olive nere 20, Cipolla 30, Olio 6 + capperi, origano, sale
Appassisci la cipolla nell'olio, poi aggiungi olive e capperi.
Unisci la passata e cuoci 15 minuti.
Scola la pasta nel sugo e finisci con l'origano.

# gnocchi-pomodoro | primo | 25 | Gnocchi al pomodoro e basilico
Gnocchi di patate 200, Passata di pomodoro 200, Cipolla 30, Parmigiano Reggiano 8, Olio 8 + basilico, sale
Appassisci la cipolla nell'olio, aggiungi la passata e cuoci 15 minuti.
Cuoci gli gnocchi e tirali su appena vengono a galla.
Saltali nel sugo con basilico e parmigiano.

# pasta-forno-melanzane | primo | 45 | Pasta al forno con melanzane e mozzarella
Pasta di semola 75, Melanzane 130, Passata di pomodoro 150, Mozzarella 40, Olio 7 + basilico, sale
Scalda il forno a 200 °C e cuoci le melanzane a cubetti con l'olio per 15 minuti.
Scola la pasta a metà cottura e mescolala con passata, melanzane e basilico.
Copri con la mozzarella e inforna 15 minuti.

# polenta-ragu | primo | 40 | Polenta al ragù di manzo
Polenta 60, Macinato di manzo 90, Passata di pomodoro 160, Carote 50, Cipolla 30, Olio 6 + alloro, sale
Rosola il macinato con olio, carote e cipolla tritate.
Aggiungi passata e alloro e cuoci mezz'ora a fuoco basso.
Prepara la polenta come dice la confezione e coprila di ragù.

# risotto-pomodoro | primo | 30 | Risotto al pomodoro e basilico
Riso Carnaroli 75, Passata di pomodoro 200, Cipolla 30, Parmigiano Reggiano 8, Olio 8 + brodo vegetale, basilico, sale
Appassisci la cipolla nell'olio e tosta il riso.
Aggiungi la passata e porta a cottura col brodo, un mestolo alla volta.
Spegni, manteca col parmigiano e finisci col basilico.
`

/** Le pizze: escono solo la sera della pizza, la prima che si puo' mangiare. */
export const PIZZE = `
# pizza-margherita | pizza | 20 | Pizza margherita
Pizza margherita 300
Ordinala, oppure falla in casa: nella lista della spesa non la metto.
Una pizza intera, non due: il resto della giornata l'ho già alleggerito io.

# pizza-margherita-senza-lattosio | pizza | 20 | Pizza margherita senza lattosio
Pizza margherita senza lattosio 300
Chiedi la mozzarella senza lattosio, quasi tutte le pizzerie ce l'hanno.
Una pizza intera, non due: il resto della giornata l'ho già alleggerito io.

# pizza-margherita-senza-glutine | pizza | 20 | Pizza margherita senza glutine
Pizza margherita senza glutine 300
Se sei celiaco vai solo in una pizzeria attrezzata: il forno in comune non va bene.
Una pizza intera, non due: il resto della giornata l'ho già alleggerito io.

# pizza-marinara | pizza | 20 | Pizza marinara
Pizza marinara 300 + aglio, origano
Pomodoro, aglio e origano: ordinala, oppure falla in casa.
Una pizza intera, non due: il resto della giornata l'ho già alleggerito io.

# pizza-marinara-senza-glutine | pizza | 20 | Pizza marinara senza glutine
Pizza marinara senza glutine 300 + aglio, origano
Se sei celiaco vai solo in una pizzeria attrezzata: il forno in comune non va bene.
Una pizza intera, non due: il resto della giornata l'ho già alleggerito io.
`
