/**
 * Il catalogo letto a mano, ricetta per ricetta, il 31 dicembre 2026.
 *
 * Tremiladuecento ricette. Le regole di `cernita.ts` non bastavano: che le
 * linguine con zucchine e gamberetti e il risotto con zucchine e mazzancolle
 * siano lo stesso pranzo lo vede chi legge, non chi confronta stringhe.
 *
 * La chiave e' l'indirizzo della fonte, che non cambia mai. Una riga
 * sbagliata si toglie o si sposta qui, e al deploy dopo e' corretta.
 */

/**
 * Ogni riga e' un piatto, e dentro ci sono le ricette che lo fanno.
 *
 * Nel mazzo e nella settimana ne esce una sola: la prima che va bene a chi
 * mangia. Stanno in ordine, dalla migliore - si fa in fretta, ha la foto, i
 * conti tornano. Le altre non si buttano: chi non mangia glutine ha quella
 * col riso, e chi ha mezz'ora quella che ci sta in mezz'ora.
 */
export const STESSO_PIATTO: string[][] = [
  // Riso, fagioli neri e peperoni
  [
    'prontooo://ricetta/riso-fagioli-mais',
    'https://www.misya.info/ricetta/moros-y-cristianos.htm',
  ],
  // Polenta, borlotti e cavolo nero
  [
    'prontooo://ricetta/polenta-borlotti-cavolo',
    'https://ricette.giallozafferano.it/Farinata-di-cavolo-nero-e-borlotti.html',
  ],
  // Agnello con carciofi
  [
    'https://www.misya.info/ricetta/agnello-con-carciofi.htm',
    'https://ricette.giallozafferano.it/Agnello-gratinato-con-carciofi-e-piselli.html',
    'https://ricette.giallozafferano.it/Spezzatino-di-agnello-con-carciofi.html',
    'https://www.cookaround.com/ricetta/spezzatino-di-agnellone-con-patate-o-piselli.html',
    'https://www.cookaround.com/ricetta/agnello-arrosto-con-aglio-e-carciofi.html',
  ],
  // Agretti in padella
  [
    'https://www.melarossa.it/ricette/per-categoria/agretti-in-padella/',
    'https://www.misya.info/ricetta/agretti-in-padella.htm',
  ],
  // Ali di pollo al forno
  [
    'https://www.misya.info/ricetta/ali-di-pollo-al-forno.htm',
    'https://www.misya.info/ricetta/cosce-di-pollo-al-limone.htm',
    'prontooo://ricetta/cosce-pollo-forno',
  ],
  // Alici imbottite al forno
  [
    'https://www.cookaround.com/ricetta/Alici-imbottite-al-forno.html',
    'https://www.melarossa.it/ricette/per-categoria/alici-al-forno/',
    'https://www.melarossa.it/ricette/per-categoria/alici-in-tortiera/',
    'https://www.cookaround.com/ricetta/Alici-al-forno-senza-panatura-marinate.html',
    'https://ricette.giallozafferano.it/Alici-ammollicate.html',
    'https://ricette.giallozafferano.it/Alici-al-forno.html',
    'prontooo://ricetta/alici-gratinate',
    'https://ricette.giallozafferano.it/Alici-in-tortiera.html',
  ],
  // Anelli di calamari e patate
  [
    'https://ricette.giallozafferano.it/Anelli-di-calamari-e-patate.html',
    'https://www.misya.info/ricetta/calamari-e-patate.htm',
  ],
  // Arista di maiale
  [
    'https://www.melarossa.it/ricette/per-categoria/arista-di-maiale/',
    'https://www.misya.info/ricetta/arista-alla-birra.htm',
  ],
  // Arrosto al latte
  [
    'https://www.misya.info/ricetta/arrosto-al-latte.htm',
    'https://ricette.giallozafferano.it/Arrosto-al-latte.html',
  ],
  // Arrosto di tacchino alla senape
  [
    'https://www.misya.info/ricetta/arrosto-di-tacchino-alla-senape.htm',
    'https://www.melarossa.it/ricette/per-categoria/tacchino-al-forno/',
  ],
  // Baccalà con patate
  [
    'https://www.misya.info/ricetta/baccala-con-patate.htm',
    'https://ricette.giallozafferano.it/Baccala-in-umido-con-patate.html',
    'https://ricette.giallozafferano.it/Millefoglie-di-patate-e-baccala.html',
    'https://ricette.giallozafferano.it/Baccala-al-forno-con-patate.html',
    'https://www.cookaround.com/ricetta/baccala-con-porri-e-patate.html',
    'https://www.cookaround.com/ricetta/baccala-in-umido-con-patate.html',
  ],
  // Baccalà alle verdure
  [
    'https://www.cookaround.com/ricetta/baccala-alle-verdure.html',
    'https://www.cookaround.com/ricetta/baccala-e-peperoni.html',
  ],
  // Bastoncini di tofu
  [
    'https://www.melarossa.it/ricette/per-categoria/bastoncini-di-tofu/',
    'prontooo://ricetta/tofu-forno-paprika',
  ],
  // Bietola in padella
  [
    'https://www.melarossa.it/ricette/per-categoria/bietola-in-padella/',
    'prontooo://ricetta/bietola-ripassata',
  ],
  // Bocconcini di pollo al forno
  [
    'https://www.misya.info/ricetta/bocconcini-di-pollo-al-forno.htm',
    'https://www.misya.info/ricetta/pepite-di-pollo-in-pastella.htm',
    'https://ricette.giallozafferano.it/Cotoletta-alla-palermitana.html',
    'https://ricette.giallozafferano.it/Pollo-croccante-al-forno.html',
    'prontooo://ricetta/cotoletta-pollo-forno',
    'https://ricette.giallozafferano.it/Petto-di-pollo-al-forno.html',
    'https://www.cookaround.com/ricetta/Cosce-di-pollo-al-forno.html',
  ],
  // Braciole in salsa all'arancia
  [
    'https://ricette.giallozafferano.it/Braciole-in-salsa-all-arancia.html',
    'https://www.cookaround.com/ricetta/braciole-di-maiale-brasate.html',
  ],
  // Broccoli in padella
  [
    'https://www.misya.info/ricetta/broccoli-in-padella.htm',
    'prontooo://ricetta/broccoletti-ripassati',
  ],
  // Calamarata
  [
    'https://www.melarossa.it/ricette/per-categoria/calamarata/',
    'https://www.cookaround.com/ricetta/Pasta-con-calamari-totani-e-moscardini.html',
    'https://www.misya.info/ricetta/pasta-con-sugo-di-calamari.htm',
    'https://www.cookaround.com/ricetta/Pasta-calamari-e-gamberi.html',
  ],
  // Calamari in umido con i piselli
  [
    'prontooo://ricetta/calamari-piselli',
    'https://ricette.giallozafferano.it/Moscardini-con-i-piselli.html',
  ],
  // Calamari panati alla griglia
  [
    'https://www.cookaround.com/ricetta/calamari-panati-alla-griglia.html',
    'https://www.melarossa.it/ricette/per-categoria/calamari-gratinati-al-forno/',
    'https://www.misya.info/ricetta/calamari-al-forno.htm',
    'https://ricette.giallozafferano.it/Spiedini-di-calamari.html',
    'https://ricette.giallozafferano.it/Anelli-di-calamari-al-forno.html',
  ],
  // Calamari ripieni di verdure
  [
    'https://www.misya.info/ricetta/calamari-ripieni-di-verdure.htm',
    'https://ricette.giallozafferano.it/Calamari-ripieni-al-forno.html',
    'https://www.melarossa.it/ricette/per-categoria/calamari-ripieni/',
    'https://www.misya.info/ricetta/calamari-ripieni-di-friarielli.htm',
    'https://www.cookaround.com/ricetta/calamari-ripieni-al-forno.html',
    'https://www.cookaround.com/ricetta/calamari-ripieni-in-tegame.html',
  ],
  // Cannelloni di magro
  [
    'https://www.misya.info/ricetta/cannelloni-di-magro.htm',
    'https://www.melarossa.it/ricette/per-categoria/cannelloni-ricotta-e-spinaci/',
  ],
  // Cannelloni vegetariani
  [
    'https://www.misya.info/ricetta/cannelloni-vegetariani.htm',
    'https://ricette.giallozafferano.it/Lasagne-vegetariane-light.html',
    'https://www.melarossa.it/ricette/per-categoria/lasagne-vegetariane/',
    'https://www.misya.info/ricetta/lasagne-alle-verdure.htm',
  ],
  // Carbonara al tartufo
  [
    'https://www.misya.info/ricetta/carbonara-al-tartufo.htm',
    'https://www.misya.info/ricetta/gnocchi-alla-carbonara.htm',
    'https://www.misya.info/ricetta/spaghetti-alla-carbonara.htm',
    'https://www.misya.info/ricetta/frittatine-carbonara.htm',
  ],
  // Carbonara di carciofi
  [
    'https://www.misya.info/ricetta/carbonara-di-carciofi.htm',
    'https://www.melarossa.it/ricette/carbonara-con-carciofi/',
  ],
  // Carbonara di zucca
  [
    'https://www.misya.info/ricetta/carbonara-di-zucca.htm',
    'https://www.misya.info/ricetta/pasta-crema-di-zucca-e-guanciale.htm',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-zucca-speck-e-cavolo-nero.html',
    'https://www.misya.info/ricetta/zuccotto-di-ziti-alla-zucca.htm',
  ],
  // Carbonara di zucchine
  [
    'https://www.cookaround.com/ricetta/linguine-alla-carbonara-con-vongole-e-zucchine.html',
    'https://ricette.giallozafferano.it/Pasta-alla-carbonara-di-zucchine.html',
  ],
  // Carciofi stufati alla menta
  [
    'prontooo://ricetta/carciofi-stufati',
    'https://ricette.giallozafferano.it/Carciofi-in-padella.html',
    'https://www.misya.info/ricetta/carciofi-in-padella.htm',
  ],
  // Carote in friggitrice ad aria
  [
    'https://www.melarossa.it/ricette/per-categoria/carote-in-friggitrice-ad-aria/',
    'https://www.cookaround.com/ricetta/Carote-al-forno.html',
    'https://www.misya.info/ricetta/carote-al-forno.htm',
    'prontooo://ricetta/carote-forno',
  ],
  // Carote in padella
  [
    'https://ricette.giallozafferano.it/Carote-in-padella.html',
    'https://ricette.giallozafferano.it/Carotine-al-miele.html',
  ],
  // Carpaccio di salmone con arancia e finocchi
  [
    'https://www.cookaround.com/ricetta/Carpaccio-di-salmone-con-arancia-e-finocchi.html',
    'prontooo://ricetta/salmone-agrumi',
    'https://www.misya.info/ricetta/salmone-agli-agrumi.htm',
  ],
  // Cavatelli con salsiccia e cime di rapa
  [
    'https://ricette.giallozafferano.it/Cavatelli-con-salsiccia-e-cime-di-rapa.html',
    'https://www.misya.info/ricetta/spaghetti-con-crema-di-friarielli-e-salsiccia.htm',
  ],
  // Cavoletti di Bruxelles al forno
  [
    'https://www.melarossa.it/ricette/per-categoria/cavoletti-di-bruxelles-al-forno/',
    'prontooo://ricetta/cavolini-forno',
  ],
  // Cavolfiore al forno
  [
    'https://www.misya.info/ricetta/cavolfiore-al-forno.htm',
    'prontooo://ricetta/cavolfiore-forno',
  ],
  // Cavolfiore gratinato con spezie
  [
    'https://ricette.giallozafferano.it/Cavolfiore-gratinato-con-spezie.html',
    'https://ricette.giallozafferano.it/Cavolfiori-gratinati.html',
  ],
  // Cavolfiore in padella
  [
    'https://ricette.giallozafferano.it/Cavolfiore-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/cavolfiore-in-padella/',
  ],
  // Cavolini di Bruxelles gratinati
  [
    'https://www.misya.info/ricetta/cavolini-di-bruxelles-gratinati.htm',
    'https://ricette.giallozafferano.it/Cavoletti-di-Bruxelles-gratinati.html',
  ],
  // Cavolo nero in padella
  [
    'https://ricette.giallozafferano.it/Cavolo-nero-in-padella.html',
    'prontooo://ricetta/cavolo-nero',
  ],
  // Cavolo rosso in padella
  [
    'https://ricette.giallozafferano.it/Cavolo-rosso-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/cavolo-rosso-stufato-in-padella/',
    'https://www.misya.info/ricetta/cavolo-rosso-stufato.htm',
  ],
  // Cicoria in padella
  [
    'https://ricette.giallozafferano.it/Cicoria-in-padella.html',
    'prontooo://ricetta/cicoria-ripassata',
  ],
  // Ciotola di riso, gamberi, avocado e carote
  [
    'prontooo://ricetta/bowl-gamberi-avocado',
    'https://www.cookaround.com/ricetta/Poke-ai-gamberi-con-riso-venere.html',
  ],
  // Cipolle di Tropea al forno
  [
    'https://www.misya.info/ricetta/cipolle-di-tropea-al-forno.htm',
    'https://ricette.giallozafferano.it/Cipolle-di-Tropea-al-forno.html',
  ],
  // Cipolle gratinate
  [
    'https://www.misya.info/ricetta/cipolle-gratinate.htm',
    'https://ricette.giallozafferano.it/Cipolle-gratinate.html',
    'https://www.melarossa.it/ricette/per-categoria/cipolle-gratinate/',
  ],
  // Come cucinare il Topinambur
  [
    'https://ricette.giallozafferano.it/Topinambur-trifolati.html',
    'https://www.misya.info/ricetta/topinambur-in-padella.htm',
  ],
  // Coniglio in umido con olive e pomodoro
  [
    'prontooo://ricetta/coniglio-cacciatora',
    'https://www.melarossa.it/ricette/per-categoria/coniglio-in-umido/',
    'https://ricette.giallozafferano.it/Coniglio-alla-stimpirata.html',
    'https://ricette.giallozafferano.it/Coniglio-alla-cacciatora.html',
  ],
  // Costine di maiale con patate
  [
    'https://www.cookaround.com/ricetta/costine-di-maiale-con-patate.html',
    'https://www.cookaround.com/ricetta/costolette-al-forno.html',
    'https://www.cookaround.com/ricetta/costolette-di-maiale-alla-madrilena.html',
    'https://ricette.giallozafferano.it/Costine-alla-birra-con-verdure.html',
  ],
  // Costolette d'agnello in crosta di pistacchi
  [
    'https://ricette.giallozafferano.it/Costolette-d-agnello-in-crosta.html',
    'https://www.cookaround.com/ricetta/Costolette-d-agnello-panate-al-forno.html',
  ],
  // Cotechino con lenticchie
  [
    'https://ricette.giallozafferano.it/Cotechino-con-lenticchie.html',
    'https://ricette.giallozafferano.it/Nidi-di-patate-con-lenticchie-e-cotechino.html',
  ],
  // Cotoletta alla milanese
  [
    'https://www.misya.info/ricetta/cotoletta-alla-milanese.htm',
    'https://www.cookaround.com/ricetta/cotoletta-alla-milanese.html',
    'https://ricette.giallozafferano.it/Cotoletta-alla-milanese.html',
  ],
  // Cotoletta melanzana impanata
  [
    'https://www.misya.info/ricetta/cotoletta-melanzana-impanata.htm',
    'https://ricette.giallozafferano.it/Cotolette-di-melanzane.html',
  ],
  // Cotolette di zucca
  [
    'https://ricette.giallozafferano.it/Cotolette-di-zucca.html',
    'https://www.misya.info/ricetta/polpette-di-zucca.htm',
    'https://ricette.giallozafferano.it/Polpette-di-zucca-al-forno.html',
    'https://www.misya.info/ricetta/videoricetta-polpette-di-zucca.htm',
  ],
  // Cous cous con pollo e verdure
  [
    'https://www.melarossa.it/ricette/per-categoria/cous-cous-con-pollo-e-verdure/',
    'https://ricette.giallozafferano.it/Couscous-freddo-di-pollo.html',
    'prontooo://ricetta/quinoa-tacchino-peperoni',
  ],
  // Couscous all'italiana
  [
    'https://ricette.giallozafferano.it/Cous-cous-all-italiana.html',
    'https://www.misya.info/ricetta/cous-cous-di-pesce.htm',
    'https://www.cookaround.com/ricetta/couscous-di-pesce.html',
    'https://www.cookaround.com/ricetta/cous-cous-di-pesce-1.html',
    'https://www.cookaround.com/ricetta/cous-cous-di-pesce.html',
    'https://www.melarossa.it/ricette/per-categoria/cous-cous-di-pesce/',
    'https://ricette.giallozafferano.it/Couscous-ai-frutti-di-mare.html',
  ],
  // Couscous con salmone e feta
  [
    'https://ricette.giallozafferano.it/Couscous-con-salmone-e-feta.html',
    'https://ricette.giallozafferano.it/Schiscetta-con-couscous-e-salmone.html',
    'https://www.misya.info/ricetta/cous-cous-con-piselli-e-salmone.htm',
    'https://ricette.giallozafferano.it/Salmone-alla-griglia-con-insalata-di-cous-cous.html',
  ],
  // Couscous con verdure e tonno
  [
    'https://ricette.giallozafferano.it/Couscous-con-verdure-e-tonno.html',
    'https://www.melarossa.it/ricette/per-categoria/cous-cous-estivo/',
  ],
  // Cozze in salsa di zafferano
  [
    'https://ricette.giallozafferano.it/Cozze-in-salsa-di-zafferano.html',
    'https://www.melarossa.it/ricette/per-categoria/cozze-gratinate/',
    'https://www.cookaround.com/ricetta/cozze-gratinate-al-pomodoro.html',
    'https://www.misya.info/ricetta/cozze-gratinate.htm',
    'https://ricette.giallozafferano.it/Cozze-ripiene.html',
    'https://www.cookaround.com/ricetta/cozze-vongole-e-scampi-al-vapore.html',
    'https://www.cookaround.com/ricetta/cozze-gratinate-pugliesi.html',
  ],
  // Crespelle agli spinaci al forno
  [
    'https://ricette.giallozafferano.it/Crespelle-agli-spinaci-al-forno.html',
    'https://ricette.giallozafferano.it/Crespelle-integrali-con-prosciutto-groviera-e-spinaci.html',
  ],
  // Crespelle ai funghi
  [
    'https://www.misya.info/ricetta/crespelle-ai-funghi.htm',
    'https://ricette.giallozafferano.it/Crespelle-integrali-mascarpone-e-funghi.html',
  ],
  // Crespelle ricotta e spinaci
  [
    'https://www.misya.info/ricetta/crespelle-ricotta-e-spinaci.htm',
    'https://ricette.giallozafferano.it/Lasagna-roll.html',
  ],
  // Curry di ceci e cavolfiore
  [
    'prontooo://ricetta/curry-ceci',
    'https://www.misya.info/ricetta/curry-vegetariano.htm',
    'https://ricette.giallozafferano.it/Curry-vegetariano-con-zucca-e-ceci.html',
  ],
  // Curry di pesce
  [
    'https://www.cookaround.com/ricetta/curry-di-pesce.html',
    'https://ricette.giallozafferano.it/Curry-di-gamberi.html',
  ],
  // Fagioli alla messicana
  [
    'https://www.misya.info/ricetta/fagioli-alla-messicana.htm',
    'https://ricette.giallozafferano.it/Salsiccia-e-fagioli.html',
  ],
  // Fagiolini all'aglio
  [
    'https://ricette.giallozafferano.it/Fagiolini-all-aglio-e-mollica-croccante.html',
    'https://www.melarossa.it/ricette/per-categoria/fagiolini-lessi/',
    'prontooo://ricetta/fagiolini-limone',
  ],
  // Farro con ceci e zucca
  [
    'prontooo://ricetta/farro-ceci-zucca',
    'prontooo://ricetta/risotto-zucca-ceci',
  ],
  // Fettine al pomodoro, timo e maggiorana
  [
    'https://ricette.giallozafferano.it/Fettine-al-pomodoro-timo-e-maggiorana.html',
    'https://www.melarossa.it/ricette/per-categoria/carne-alla-pizzaiola/',
    'prontooo://ricetta/fettina-pizzaiola',
    'https://ricette.giallozafferano.it/Involtini-alla-pizzaiola.html',
  ],
  // Filetti di merluzzo in padella
  [
    'https://www.misya.info/ricetta/filetti-di-merluzzo-in-padella.htm',
    'prontooo://ricetta/merluzzo-pomodorini-olive',
    'https://ricette.giallozafferano.it/Filetto-di-merluzzo-al-vapore-con-pomodori-e-cucunci.html',
  ],
  // Filetti di orata panati al forno
  [
    'https://www.cookaround.com/ricetta/Filetti-di-orata-panati-al-forno.html',
    'prontooo://ricetta/persico-gratinato',
  ],
  // Filetto di maiale con le mele
  [
    'prontooo://ricetta/filetto-maiale-mele',
    'https://ricette.giallozafferano.it/Arrosto-di-maiale-e-mele.html',
    'https://www.cookaround.com/ricetta/arista-ripiena-di-mele.html',
  ],
  // Filetto di merluzzo al forno
  [
    'https://www.misya.info/ricetta/filetto-di-merluzzo-al-forno.htm',
    'prontooo://ricetta/merluzzo-gratinato',
  ],
  // Filetto di merluzzo in padella
  [
    'https://ricette.giallozafferano.it/Filetto-di-merluzzo-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/bastoncini-di-pesce-per-bambini/',
    'https://ricette.giallozafferano.it/Bastoncini-di-pesce.html',
    'https://ricette.giallozafferano.it/Merluzzo-croccante-in-padella.html',
    'https://www.misya.info/ricetta/bastoncini-di-pesce.htm',
  ],
  // Filetto in crosta
  [
    'https://ricette.giallozafferano.it/Filetto-in-crosta.html',
    'https://ricette.giallozafferano.it/Filetto-in-crosta-con-salsa-al-Porto.html',
  ],
  // Finocchi al forno
  [
    'https://ricette.giallozafferano.it/Finocchi-al-forno.html',
    'https://www.melarossa.it/ricette/per-categoria/finocchi-al-forno/',
  ],
  // Finocchi gratinati
  [
    'https://ricette.giallozafferano.it/Finocchi-gratinati.html',
    'https://ricette.giallozafferano.it/Finocchi-gratinati-alle-mandorle.html',
    'prontooo://ricetta/finocchi-forno',
    'https://ricette.giallozafferano.it/Finocchi-gratinati-con-besciamella.html',
    'https://ricette.giallozafferano.it/Finocchi-gratinati-con-besciamella-vegana.html',
    'https://www.melarossa.it/ricette/per-categoria/finocchi-gratinati-light/',
  ],
  // Fiori di zucca al forno
  [
    'https://www.melarossa.it/ricette/per-categoria/fiori-di-zucca-al-forno/',
    'https://www.misya.info/ricetta/fiori-di-zucca-gratinati.htm',
  ],
  // Francesina
  [
    'https://ricette.giallozafferano.it/Francesina.html',
    'https://ricette.giallozafferano.it/Guancia-di-manzo-brasata.html',
    'https://www.misya.info/ricetta/brasato-al-barolo.htm',
  ],
  // Fregola con salsiccia
  [
    'https://www.misya.info/ricetta/fregola-con-salsiccia.htm',
    'https://ricette.giallozafferano.it/Vermicelli-alla-montanara.html',
    'https://www.cookaround.com/ricetta/Pici-con-ragu-di-salsiccia.html',
    'https://www.cookaround.com/ricetta/rigatoni-con-la-salsiccia.html',
    'https://ricette.giallozafferano.it/Fusilloni-con-salsiccia-datterini-gialli-e-provolone.html',
  ],
  // Fregola con scampi e gamberi
  [
    'https://ricette.giallozafferano.it/Fregola-con-scampi-e-gamberi.html',
    'https://ricette.giallozafferano.it/Fregola-con-ragu-di-pesce.html',
  ],
  // Friarielli e uova in padella
  [
    'https://ricette.giallozafferano.it/Friarielli-e-uova-in-padella.html',
    'https://ricette.giallozafferano.it/Salsiccia-e-friarielli.html',
    'https://www.misya.info/ricetta/polpette-di-friarielli-con-salsiccia.htm',
  ],
  // Frittata ai fiori di zucca e zafferano
  [
    'https://ricette.giallozafferano.it/Frittata-ai-fiori-di-zucca-e-zafferano.html',
    'https://www.melarossa.it/ricette/per-categoria/frittata-con-fiori-di-zucca/',
    'https://www.misya.info/ricetta/frittata-di-fiori-di-zucca.htm',
  ],
  // Frittata arrotolata
  [
    'https://www.cookaround.com/ricetta/Frittata-arrotolata.html',
    'https://ricette.giallozafferano.it/Rotolo-di-frittata-gratinato.html',
    'https://ricette.giallozafferano.it/Rotolo-di-frittata-farcito.html',
  ],
  // Frittata di Asparagi: la Ricetta Segreta per farla Alta e Soffice
  [
    'https://www.cookaround.com/ricetta/frittata-di-asparagi.html',
    'https://www.melarossa.it/ricette/per-categoria/frittata-di-asparagi/',
    'https://ricette.giallozafferano.it/Frittata-di-asparagi.html',
  ],
  // Frittata di albumi
  [
    'https://www.melarossa.it/ricette/per-categoria/frittata-di-albumi/',
    'https://www.cookaround.com/ricetta/Frittata-di-albumi-e-zucca.html',
  ],
  // Frittata di carciofi
  [
    'https://www.cookaround.com/ricetta/frittata-di-carciofi.html',
    'https://www.misya.info/ricetta/frittata-di-carciofi.htm',
  ],
  // Frittata di cipolle
  [
    'https://www.cookaround.com/ricetta/Frittata-di-cipolle.html',
    'https://ricette.giallozafferano.it/Frittata-con-le-cipolle.html',
  ],
  // Frittata di fagiolini
  [
    'https://www.misya.info/ricetta/frittata-di-fagiolini.htm',
    'https://ricette.giallozafferano.it/Frittata-con-fagiolini-in-friggitrice-ad-aria.html',
  ],
  // Frittata di melanzane e pomodorini
  [
    'https://ricette.giallozafferano.it/Frittata-di-melanzane-e-pomodorini.html',
    'https://www.misya.info/ricetta/frittata-di-melanzane.htm',
  ],
  // Frittata di patate e cipolle
  [
    'https://www.melarossa.it/ricette/per-categoria/frittata-di-patate-e-cipolle/',
    'https://www.misya.info/ricetta/frittata-patate-e-ricotta.htm',
    'https://ricette.giallozafferano.it/Frittata-di-patate.html',
  ],
  // Frittata di piselli
  [
    'https://www.cookaround.com/ricetta/Frittata-di-piselli.html',
    'https://ricette.giallozafferano.it/Frittatine-allegre.html',
    'https://www.misya.info/ricetta/frittata-di-piselli.htm',
  ],
  // Frittata di pomodori
  [
    'https://www.cookaround.com/ricetta/frittata-di-pomodori-1.html',
    'https://ricette.giallozafferano.it/Frittata-con-pomodori-e-basilico.html',
    'https://ricette.giallozafferano.it/Frittata-con-pesto-e-pomodori.html',
  ],
  // Frittata di verdure in padella
  [
    'https://www.cookaround.com/ricetta/frittata-di-verdure-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/frittata-con-verdure/',
  ],
  // Frittata di zucchine al forno
  [
    'https://www.melarossa.it/ricette/per-categoria/frittata-di-zucchine/',
    'https://www.misya.info/ricetta/frittata-di-zucchine.htm',
    'prontooo://ricetta/frittata-zucchine',
    'https://ricette.giallozafferano.it/Frittata-di-zucchine-al-forno.html',
    'https://www.cookaround.com/ricetta/Frittata-di-zucchine-al-forno.html',
    'https://ricette.giallozafferano.it/Frittata-di-zucchine-con-provola.html',
  ],
  // Frittatine al forno di spaghettini
  [
    'https://ricette.giallozafferano.it/Frittatine-al-forno-di-spaghettini.html',
    'https://www.misya.info/ricetta/frittatine-di-pasta.htm',
  ],
  // Frittatine di pasta e patate
  [
    'https://www.misya.info/ricetta/frittatine-di-pasta-e-patate.htm',
    'https://ricette.giallozafferano.it/Suppli-di-pasta-e-patate.html',
  ],
  // Frittatine di spinaci
  [
    'https://www.cookaround.com/ricetta/Frittatine-di-spinaci.html',
    'https://www.cookaround.com/ricetta/frittata-di-spinaci-al-forno-1.html',
    'prontooo://ricetta/frittata-spinaci',
    'https://www.melarossa.it/ricette/per-categoria/frittata-di-spinaci/',
  ],
  // Fritto misto di pescato fresco
  [
    'https://ricette.giallozafferano.it/Fritto-misto-di-pescato-fresco.html',
    'https://ricette.giallozafferano.it/Fritto-misto-di-pesce.html',
  ],
  // Funghi champignon in padella
  [
    'https://ricette.giallozafferano.it/Funghi-champignon-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/funghi-champignon-in-padella/',
    'https://ricette.giallozafferano.it/Funghi-porcini-trifolati.html',
    'prontooo://ricetta/funghi-trifolati',
  ],
  // Funghi ripieni
  [
    'https://www.melarossa.it/ricette/per-categoria/funghi-ripieni/',
    'https://www.melarossa.it/ricette/per-categoria/funghi-champignon-ripieni-di-tonno/',
  ],
  // Fusilli al teff con broccoli e pomodorini
  [
    'https://www.melarossa.it/ricette/senza-glutine/fusilli-al-teff-broccoli/',
    'https://ricette.giallozafferano.it/Fregola-con-broccolo-romanesco.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-broccoli/',
    'https://www.cookaround.com/ricetta/Pasta-con-i-broccoli.html',
    'https://ricette.giallozafferano.it/Risotto-coi-broccoli.html',
    'https://ricette.giallozafferano.it/Pasta-con-broccoli.html',
    'prontooo://ricetta/pasta-ceci-broccoli',
  ],
  // Fusilli bucati melanzane e zucchine con primosale
  [
    'https://ricette.giallozafferano.it/Pasta-melanzane-e-zucchine-con-primosale.html',
    'https://ricette.giallozafferano.it/Spaghetti-al-sugo-di-melanzane-e-zucchine.html',
  ],
  // Fusilli con crema di piselli e pecorino
  [
    'https://ricette.giallozafferano.it/Fusilli-con-crema-di-piselli-e-pecorino.html',
    'https://ricette.giallozafferano.it/Pasta-e-piselli-cremosa.html',
    'https://www.misya.info/ricetta/spaghetti-cacio-pepe-e-piselli.htm',
    'https://ricette.giallozafferano.it/Gnocchetti-con-crema-di-piselli.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-con-piselli/',
    'https://www.misya.info/ricetta/riso-e-piselli-bimby.htm',
    'https://www.cookaround.com/ricetta/risotto-piselli-freschi-menta.html',
    'https://ricette.giallozafferano.it/Pasta-e-piselli.html',
    'https://ricette.giallozafferano.it/Minestra-di-pasta-patate-e-piselli.html',
  ],
  // Fusilli panna, prosciutto e piselli
  [
    'https://ricette.giallozafferano.it/Fusilli-panna-prosciutto-e-piselli.html',
    'prontooo://ricetta/pasta-piselli-cotto',
  ],
  // Fusilloni piselli, gamberetti e pomodorini
  [
    'https://ricette.giallozafferano.it/Fusilloni-piselli-gamberetti-e-pomodorini.html',
    'https://ricette.giallozafferano.it/Couscous-con-piselli-e-gamberi.html',
    'https://www.cookaround.com/ricetta/farro-con-gamberi.html',
  ],
  // Gamberi alla mediterranea
  [
    'https://www.misya.info/ricetta/gamberi-alla-mediterranea.htm',
    'https://ricette.giallozafferano.it/Scampi-al-forno.html',
  ],
  // Gamberi gratinati
  [
    'https://ricette.giallozafferano.it/Gamberi-gratinati.html',
    'https://ricette.giallozafferano.it/Gamberoni-gratinati.html',
  ],
  // Gamberi grigliati agli agrumi
  [
    'https://www.cookaround.com/ricetta/gamberi-grigliati-agli-agrumi.html',
    'https://ricette.giallozafferano.it/Gamberi-arrostiti-al-miele.html',
  ],
  // Gamberi in pasta kataifi
  [
    'https://www.misya.info/ricetta/gamberi-in-pasta-kataifi.htm',
    'https://ricette.giallozafferano.it/Gamberi-in-pasta-kataifi-con-salsa-agli-asparagi.html',
  ],
  // Gateau di patate
  [
    'https://www.melarossa.it/ricette/per-categoria/gateau-di-patate/',
    'https://www.misya.info/ricetta/gateau-di-zucchine.htm',
    'https://ricette.giallozafferano.it/Gateau-di-patate-vegetariano.html',
    'https://ricette.giallozafferano.it/Gateau-di-patate-con-funghi-speck-e-provola.html',
  ],
  // Gnocchetti sardi alla contadina
  [
    'https://ricette.giallozafferano.it/Gnocchetti-sardi-alla-contadina.html',
    'https://www.misya.info/ricetta/pasta-con-crema-di-cannellini.htm',
    'https://www.misya.info/ricetta/pasta-e-fagioli-e-pomodorini.htm',
    'prontooo://ricetta/pasta-fagioli',
    'https://ricette.giallozafferano.it/Pasta-e-fagioli-in-scatola.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-patate-fagioli-e-zafferano.html',
  ],
  // Gnocchi alla romana
  [
    'https://ricette.giallozafferano.it/Gnocchi-alla-romana.html',
    'https://www.misya.info/ricetta/gnocchi-alla-romana-bimby.htm',
  ],
  // Gnocchi con ragù ubriaco di verdure
  [
    'https://ricette.giallozafferano.it/Gnocchi-con-ragu-ubriaco-di-verdure.html',
    'https://ricette.giallozafferano.it/Fusilli-con-peperoni-e-melanzane.html',
  ],
  // Gnocchi con zucchine e carote
  [
    'https://www.melarossa.it/ricette/per-categoria/gnocchi-zucchine-carote/',
    'https://www.misya.info/ricetta/gnocchetti-con-zucchine-e-carote.htm',
  ],
  // Gnocchi di patate con gamberoni e porcini
  [
    'https://www.cookaround.com/ricetta/gnocchi-di-patate-con-gamberoni-e-porcini.html',
    'https://www.misya.info/ricetta/pasta-gamberi-e-funghi.htm',
  ],
  // Gnocchi funghi e salsiccia
  [
    'https://www.cookaround.com/ricetta/Gnocchi-funghi-e-salsiccia.html',
    'https://www.cookaround.com/ricetta/Paglia-e-fieno-con-salsiccia-e-funghi.html',
    'https://www.misya.info/ricetta/tagliatelle-alla-boscaiola.htm',
    'https://ricette.giallozafferano.it/Pasta-porcini-e-salsiccia.html',
    'https://ricette.giallozafferano.it/Trofie-salsiccia-e-funghi.html',
  ],
  // Gulash
  [
    'https://www.misya.info/ricetta/gulash.htm',
    'https://www.cookaround.com/ricetta/gulash-di-pollo-alla-szeged.html',
  ],
  // Hamburger con filetti di merluzzo impanato (filet-o-fish)
  [
    'https://www.melarossa.it/ricette/per-categoria/hamburger-con-filetti-di-merluzzo-impanato-filet-o-fish/',
    'https://www.melarossa.it/ricette/per-categoria/hamburger-con-cotoletta-di-pollo-la-ricetta-light/',
  ],
  // Hamburger di ceci
  [
    'https://www.misya.info/ricetta/hamburger-di-ceci.htm',
    'prontooo://ricetta/polpette-ceci',
  ],
  // Hamburger di zucchine
  [
    'https://www.misya.info/ricetta/hamburger-di-zucchine.htm',
    'https://ricette.giallozafferano.it/Hamburger-di-zucchine.html',
  ],
  // Insalata Nizzarda
  [
    'https://www.cookaround.com/ricetta/insalata-nizzarda-1.html',
    'https://www.cookaround.com/ricetta/Insalata-Nizzarda.html',
  ],
  // Insalata di Cavolo Cappuccio
  [
    'https://www.cookaround.com/ricetta/insalata-di-cavolo-cappuccio.html',
    'https://www.cookaround.com/ricetta/insalata-di-cavolo-bianco.html',
    'prontooo://ricetta/insalata-cavolo-mela',
    'https://www.cookaround.com/ricetta/insalata-di-cavolo-rosso.html',
  ],
  // Insalata di arance
  [
    'https://ricette.giallozafferano.it/Insalata-di-arance.html',
    'https://www.cookaround.com/ricetta/insalata-di-arance-1.html',
  ],
  // Insalata di baccalà
  [
    'https://www.misya.info/ricetta/insalata-di-baccala.htm',
    'https://ricette.giallozafferano.it/Insalata-di-baccala.html',
  ],
  // Insalata di carote e arance
  [
    'https://www.misya.info/ricetta/insalata-di-carote-e-arance.htm',
    'https://www.cookaround.com/ricetta/insalata-di-carote-e-arance-1.html',
  ],
  // Insalata di ceci
  [
    'https://www.misya.info/ricetta/insalata-di-ceci.htm',
    'https://ricette.giallozafferano.it/Insalata-di-ceci-alla-mediterranea.html',
  ],
  // Insalata di ceci e tonno
  [
    'https://ricette.giallozafferano.it/Insalata-di-ceci-e-tonno.html',
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-ceci-e-tonno/',
  ],
  // Insalata di cous cous e ceci
  [
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-cous-cous-e-ceci/',
    'https://www.cookaround.com/ricetta/Insalata-di-riso-vegana.html',
    'prontooo://ricetta/cous-cous-ceci',
    'https://ricette.giallozafferano.it/Couscous-verdure-e-ceci-con-Bimby.html',
    'https://www.misya.info/ricetta/insalata-di-cous-cous-e-ceci.htm',
    'https://ricette.giallozafferano.it/Riso-tiepido-con-ceci-verdure-arrosto-e-feta.html',
  ],
  // Insalata di fagioli
  [
    'https://www.misya.info/ricetta/insalata-di-fagioli.htm',
    'https://www.misya.info/ricetta/insalata-di-legumi.htm',
    'https://www.cookaround.com/ricetta/Insalata-di-fagioli-e-cipolle.html',
  ],
  // Insalata di farro con gamberetti
  [
    'https://www.misya.info/ricetta/insalata-di-farro-con-gamberetti.htm',
    'https://www.cookaround.com/ricetta/Insalata-di-riso-con-gamberi-e-peperoni.html',
    'https://www.cookaround.com/ricetta/Insalata-di-riso-long-e-wild.html',
    'https://www.cookaround.com/ricetta/cous-cous-con-peperoni-e-gamberi.html',
    'https://www.cookaround.com/ricetta/insalata-di-orzo-con-gamberi-e-verdure.html',
    'https://www.cookaround.com/ricetta/Insalata-di-riso-con-gamberi-e-verdure.html',
    'https://www.cookaround.com/ricetta/Insalata-di-riso-con-verdure-grigliate-e-gamberi.html',
    'https://ricette.giallozafferano.it/Insalata-di-riso-venere-con-verdure-e-gamberi.html',
    'https://ricette.giallozafferano.it/Gnocchetti-sardi-con-crema-di-peperoni-pomodorini-e-gamberi.html',
    'https://ricette.giallozafferano.it/Riso-basmati-con-gamberoni-alla-griglia-e-peperoni.html',
  ],
  // Insalata di farro con pollo e verdure
  [
    'https://www.cookaround.com/ricetta/insalata-di-farro-con-pollo-e-verdure.html',
    'https://ricette.giallozafferano.it/Insalata-di-farro-e-pollo-con-Bimby.html',
    'https://www.misya.info/ricetta/insalata-di-pollo-e-farro.htm',
  ],
  // Insalata di farro con rucola e pecorino
  [
    'https://www.cookaround.com/ricetta/insalata-di-farro-1.html',
    'https://www.cookaround.com/ricetta/insalata-di-farro-con-rucola-e-pecorino.html',
    'https://www.misya.info/ricetta/insalata-di-farro.htm',
  ],
  // Insalata di farro con salmone affumicato, rucola, olive, pomodorini
  [
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-farro-salmone/',
    'https://ricette.giallozafferano.it/Insalata-di-riso-con-salmone-tataki-e-rucola.html',
  ],
  // Insalata di farro con zucchine grigliate e mandorle
  [
    'https://ricette.giallozafferano.it/Insalata-di-farro-con-zucchine-grigliate-e-mandorle.html',
    'https://ricette.giallozafferano.it/Insalata-di-farro-con-zucchine-e-ricotta.html',
    'https://www.melarossa.it/ricette/per-categoria/farro-con-zucchine-e-pomodori-essiccati/',
  ],
  // Insalata di farro, tonno e fagiolini
  [
    'prontooo://ricetta/farro-tonno',
    'https://ricette.giallozafferano.it/Farro-con-verdure-e-tonno.html',
    'https://www.misya.info/ricetta/insalata-di-farro-fagiolini-e-tonno.htm',
  ],
  // Insalata di finocchi
  [
    'https://www.cookaround.com/ricetta/insalata-di-arance-finocchi-e-olive-nere.html',
    'prontooo://ricetta/insalata-finocchi-arance',
  ],
  // Insalata di gamberi
  [
    'https://www.cookaround.com/ricetta/insalata-di-gamberi.html',
    'https://www.misya.info/ricetta/insalata-di-patate-e-gamberi.htm',
  ],
  // Insalata di gamberoni alla catalana
  [
    'https://www.cookaround.com/ricetta/insalata-di-gamberoni-alla-catalana.html',
    'https://ricette.giallozafferano.it/Gamberi-alla-catalana.html',
  ],
  // Insalata di orzo con pollo e carote
  [
    'https://www.cookaround.com/ricetta/Insalata-di-orzo-con-pollo-e-carote-1.html',
    'https://www.cookaround.com/ricetta/insalata-di-orzo-con-pollo-e-carote.html',
    'prontooo://ricetta/orzo-pollo-zucchine',
  ],
  // Insalata di orzo e salmone
  [
    'https://ricette.giallozafferano.it/Insalata-di-orzo-e-salmone.html',
    'prontooo://ricetta/bulgur-salmone-cetrioli',
    'prontooo://ricetta/orzo-salmone',
    'prontooo://ricetta/pasta-salmone-finocchi',
  ],
  // Insalata di papaya verde
  [
    'https://www.cookaround.com/ricetta/Insalata-di-papaya-verde.html',
    'https://www.cookaround.com/ricetta/insalata-di-papaya.html',
    'https://www.cookaround.com/ricetta/insalata-di-papaia-verde.html',
  ],
  // Insalata di patate con crema di rucola
  [
    'https://ricette.giallozafferano.it/Insalata-di-patate-con-crema-di-rucola.html',
    'https://www.cookaround.com/ricetta/Insalata-di-patate-con-pesto-di-rucola.html',
  ],
  // Insalata di patate e tonno
  [
    'https://ricette.giallozafferano.it/Insalata-di-patate-e-tonno.html',
    'https://www.cookaround.com/ricetta/Insalata-di-patate-tonnata-leggera.html',
  ],
  // Insalata di patate, fagiolini, tonno e uova
  [
    'https://ricette.giallozafferano.it/Insalata-di-patate-fagiolini-tonno-e-uova.html',
    'prontooo://ricetta/patate-fagiolini-uova',
  ],
  // Insalata di pollo
  [
    'https://www.cookaround.com/ricetta/insalata-di-pollo-e-orzo.html',
    'https://www.misya.info/ricetta/insalata-di-pollo-alla-greca.htm',
    'https://www.misya.info/ricetta/insalata-di-pollo-al-limone.htm',
  ],
  // Insalata di pollo light
  [
    'https://www.misya.info/ricetta/insalata-di-pollo-light.htm',
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-pollo-light/',
    'https://ricette.giallozafferano.it/Insalata-di-pollo-e-mele.html',
    'https://www.misya.info/ricetta/insalata-di-pollo-e-sedano.htm',
  ],
  // Insalata di polpo e patate
  [
    'prontooo://ricetta/polpo-patate',
    'https://www.cookaround.com/ricetta/polpo-patate-e-carciofi-in-insalata.html',
    'https://www.cookaround.com/ricetta/Polpo-con-cipolle-e-patate.html',
    'https://www.cookaround.com/ricetta/insalata-di-polpo-patate-e-rucola.html',
    'https://ricette.giallozafferano.it/Polpo-alla-galiziana-pulpo-a-la-gallega.html',
  ],
  // Insalata di puntarelle alla romana
  [
    'https://ricette.giallozafferano.it/Insalata-di-puntarelle-alla-romana.html',
    'https://www.cookaround.com/ricetta/Insalata-di-puntarelle.html',
    'prontooo://ricetta/puntarelle-alici',
  ],
  // Insalata di radicchio asiago e noci
  [
    'https://www.misya.info/ricetta/insalata-di-radicchio-asiago-e-noci.htm',
    'prontooo://ricetta/insalata-radicchio-noci',
  ],
  // Insalata di riso Night & Day
  [
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-riso-night-day/',
    'https://www.misya.info/ricetta/insalata-di-riso-night-and-day.htm',
  ],
  // Insalata di riso al profumo di mare
  [
    'https://ricette.giallozafferano.it/Insalata-di-riso-al-profumo-di-mare.html',
    'https://www.misya.info/ricetta/insalata-di-riso-alla-marinara.htm',
    'https://ricette.giallozafferano.it/Insalata-di-riso-alla-marinara.html',
  ],
  // Insalata di riso basmati
  [
    'https://www.cookaround.com/ricetta/Insalata-di-riso-basmati.html',
    'https://ricette.giallozafferano.it/Bowl-di-riso-e-salmone-al-vapore.html',
    'prontooo://ricetta/bowl-salmone',
    'https://www.melarossa.it/ricette/poke-bowl/',
    'https://ricette.giallozafferano.it/Poke-di-salmone.html',
  ],
  // Insalata di riso classica
  [
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-riso/',
    'https://ricette.giallozafferano.it/Insalata-di-riso-classica.html',
    'prontooo://ricetta/riso-tonno-pomodorini',
    'https://www.misya.info/ricetta/riso-venere-con-tonno.htm',
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-riso-con-tonno/',
    'https://www.misya.info/ricetta/insalata-di-riso.htm',
  ],
  // Insalata di riso con salmone
  [
    'https://www.cookaround.com/ricetta/Insalata-di-riso-con-salmone.html',
    'https://www.misya.info/ricetta/riso-venere-con-salmone.htm',
    'https://www.misya.info/ricetta/insalata-di-riso-venere.htm',
  ],
  // Insalata di tonno, fagioli e cipolla
  [
    'https://www.cookaround.com/ricetta/Insalata-di-tonno-fagioli-e-cipolla.html',
    'prontooo://ricetta/tonno-cannellini',
    'https://www.cookaround.com/ricetta/Insalata-di-tonno-fagioli-del-purgatorio-e-cipolle-di-Tropea.html',
    'https://www.misya.info/ricetta/insalata-di-fagioli-e-tonno.htm',
  ],
  // Insalata fredda di risoni con feta e peperoni
  [
    'https://www.cookaround.com/ricetta/Insalata-fredda-di-risoni-con-feta-e-peperoni.html',
    'https://www.misya.info/ricetta/insalata-di-bulgur-e-quinoa.htm',
    'https://ricette.giallozafferano.it/Insalata-di-quinoa-vegetariana.html',
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-bulgur/',
  ],
  // Insalata greca
  [
    'https://www.cookaround.com/ricetta/insalata-greca.html',
    'prontooo://ricetta/feta-ceci',
    'https://ricette.giallozafferano.it/Insalata-greca.html',
  ],
  // Insalata nizzarda
  [
    'https://www.melarossa.it/ricette/per-categoria/insalata-nizzarda-light/',
    'https://www.misya.info/ricetta/insalata-nizzarda.htm',
  ],
  // Insalata pantesca
  [
    'https://www.misya.info/ricetta/insalata-pantesca.htm',
    'https://www.melarossa.it/ricette/per-categoria/insalata-pantesca/',
  ],
  // Involtini di pesce spada
  [
    'https://ricette.giallozafferano.it/Involtini-di-pesce-spada.html',
    'https://ricette.giallozafferano.it/Involtini-di-spada-al-sugo-con-capperi.html',
  ],
  // Jambalaya di tacchino
  [
    'https://www.cookaround.com/ricetta/jambalaya-di-tacchino.html',
    'https://www.cookaround.com/ricetta/pollo-e-salsiccia-jambalaya.html',
    'https://ricette.giallozafferano.it/Jambalaya.html',
  ],
  // Lasagne agli asparagi
  [
    'https://www.melarossa.it/ricette/per-categoria/lasagne-agli-asparagi/',
    'https://ricette.giallozafferano.it/Lasagne-asparagi-e-raspadura.html',
    'https://www.cookaround.com/ricetta/lasagne-agli-asparagi-2.html',
    'https://www.cookaround.com/ricetta/lasagne-con-pesto-di-asparagi.html',
  ],
  // Lasagne ai carciofi con ricotta e capperi
  [
    'https://ricette.giallozafferano.it/Lasagne-ai-carciofi-con-ricotta-e-capperi.html',
    'https://www.misya.info/ricetta/lasagne-ai-carciofi.htm',
    'https://ricette.giallozafferano.it/Pasta-al-forno-con-carciofi-e-scamorza.html',
  ],
  // Lasagne ai funghi
  [
    'https://www.melarossa.it/ricette/per-categoria/lasagne-ai-funghi/',
    'https://www.cookaround.com/ricetta/lasagne-ai-funghi-3.html',
    'https://ricette.giallozafferano.it/Lasagne-con-finferli-e-stelvio.html',
    'https://ricette.giallozafferano.it/Lasagne-ai-funghi.html',
  ],
  // Lasagne al radicchio
  [
    'https://www.misya.info/ricetta/lasagne-al-radicchio.htm',
    'https://ricette.giallozafferano.it/Lasagne-al-radicchio-e-Montasio.html',
  ],
  // Lasagne alle noci
  [
    'https://www.misya.info/ricetta/lasagne-alle-noci.htm',
    'https://www.misya.info/ricetta/lasagne-al-pistacchio.htm',
  ],
  // Lasagne con zucchine
  [
    'https://www.melarossa.it/ricette/per-categoria/lasagne-con-zucchine/',
    'https://www.misya.info/ricetta/lasagne-bianche-con-zucchine.htm',
    'https://ricette.giallozafferano.it/Lasagne-al-ragu-bianco-e-zucchine.html',
    'https://ricette.giallozafferano.it/Lasagne-con-pesto-e-zucchine.html',
  ],
  // Lasagne in padella
  [
    'https://ricette.giallozafferano.it/Lasagne-in-padella.html',
    'https://ricette.giallozafferano.it/Lasagne-con-la-zucca.html',
  ],
  // Lenticchie in umido
  [
    'prontooo://ricetta/lenticchie-umido',
    'https://www.misya.info/ricetta/lenticchie-e-spinaci.htm',
  ],
  // Linguine agli scampi
  [
    'https://www.misya.info/ricetta/linguine-agli-scampi.htm',
    'https://ricette.giallozafferano.it/Linguine-scampi-e-cognac.html',
  ],
  // Linguine alla crema di verza e pancetta
  [
    'https://www.cookaround.com/ricetta/Linguine-alla-crema-di-verza-e-pancetta.html',
    'https://ricette.giallozafferano.it/Pasta-cavolo-e-pancetta.html',
    'https://www.misya.info/ricetta/riso-e-verza.htm',
    'https://ricette.giallozafferano.it/Risotto-con-verza-speck-e-fontina.html',
    'https://ricette.giallozafferano.it/Pasta-al-lardo-con-verza-e-patate.html',
    'https://ricette.giallozafferano.it/Risotto-con-verza-e-patate.html',
  ],
  // Melanzane in padella
  [
    'https://ricette.giallozafferano.it/Melanzane-in-padella.html',
    'prontooo://ricetta/melanzane-pomodoro',
  ],
  // Melanzane ripiene di patate
  [
    'https://www.misya.info/ricetta/melanzane-ripiene-di-patate.htm',
    'https://ricette.giallozafferano.it/Melanzane-al-forno-con-patate.html',
  ],
  // Melanzane ripiene di riso
  [
    'https://www.misya.info/ricetta/melanzane-ripiene-di-riso.htm',
    'https://ricette.giallozafferano.it/Melanzane-ripiene-di-riso-con-cuore-filante.html',
  ],
  // Merluzzo gratinato
  [
    'https://www.melarossa.it/ricette/per-categoria/merluzzo-gratinato-con-patate/',
    'https://www.cookaround.com/ricetta/Merluzzo-al-forno.html',
    'https://www.melarossa.it/ricette/per-categoria/merluzzo-al-forno/',
  ],
  // Merluzzo in umido
  [
    'https://www.melarossa.it/ricette/per-categoria/merluzzo-in-umido/',
    'https://www.melarossa.it/ricette/merluzzo-al-pomodoro/',
    'prontooo://ricetta/merluzzo-umido',
  ],
  // Mezze maniche con melanzane e scamorza affumicata
  [
    'https://ricette.giallozafferano.it/Mezze-maniche-con-melanzane-e-scamorza-affumicata.html',
    'https://www.cookaround.com/ricetta/pennette-alla-siciliana.html',
  ],
  // Mezzelune ripiene di prosciutto e formaggio
  [
    'https://ricette.giallozafferano.it/Mezzelune-ripiene-di-prosciutto-e-formaggio.html',
    'https://ricette.giallozafferano.it/Torta-salata-prosciutto-e-formaggio.html',
    'https://www.misya.info/ricetta/plumcake-salato.htm',
  ],
  // Miglio con tacchino e zucca
  [
    'prontooo://ricetta/miglio-tacchino-zucca',
    'prontooo://ricetta/riso-venere-pollo',
    'prontooo://ricetta/cous-cous-pollo',
    'https://ricette.giallozafferano.it/Couscous-ceci-pollo-e-zucca.html',
  ],
  // Minestra di pasta ceci e broccoli
  [
    'https://ricette.giallozafferano.it/Minestra-di-pasta-ceci-e-broccoli.html',
    'prontooo://ricetta/pasta-broccoli-ceci',
  ],
  // Minestra di riso e patate
  [
    'https://ricette.giallozafferano.it/Minestra-di-riso-e-patate.html',
    'https://ricette.giallozafferano.it/Minestra-di-patate.html',
    'https://www.cookaround.com/ricetta/Minestra-con-patate-sedano-e-carota.html',
  ],
  // Minestra di verza
  [
    'https://ricette.giallozafferano.it/Minestra-di-verza.html',
    'https://www.misya.info/ricetta/vellutata-di-verza.htm',
    'https://www.misya.info/ricetta/zuppa-di-verza.htm',
  ],
  // Minestra di zucca alla milanese
  [
    'https://ricette.giallozafferano.it/Minestra-di-zucca-alla-milanese.html',
    'https://www.cookaround.com/ricetta/zuppa-di-zucca-tartufata.html',
    'https://www.misya.info/ricetta/pumpkin-soup.htm',
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-zucca-al-profumo-di-mare/',
    'https://www.cookaround.com/ricetta/Vellutata-di-zucca-con-ricotta.html',
    'https://ricette.giallozafferano.it/Crema-di-zucca.html',
    'https://www.cookaround.com/ricetta/Zuppa-di-zucca-e-mascarpone.html',
    'https://www.misya.info/ricetta/vellutata-di-zucca-bimby.htm',
  ],
  // Minestrone con cannellini
  [
    'prontooo://ricetta/minestrone-legumi',
    'prontooo://ricetta/minestrone-vegano',
    'https://ricette.giallozafferano.it/Minestrone-di-verdure-al-microonde.html',
    'https://ricette.giallozafferano.it/Minestrone-freddo.html',
    'https://ricette.giallozafferano.it/Minestrone-alla-genovese.html',
    'https://www.misya.info/ricetta/minestrone-di-verdure.htm',
  ],
  // Minestrone d'orzo
  [
    'https://ricette.giallozafferano.it/Minestrone-d-orzo.html',
    'https://www.cookaround.com/ricetta/Zuppa-d-orzo.html',
    'https://www.cookaround.com/ricetta/Zuppa-d-orzo-con-funghi-e-fagioli.html',
  ],
  // Minestrone di pollo e verdure
  [
    'https://www.cookaround.com/ricetta/Minestrone-di-pollo-e-verdure-1.html',
    'https://www.cookaround.com/ricetta/minestrone-di-pollo-e-verdure.html',
  ],
  // Mini quiche di broccoli e ricotta in friggitrice ad aria: la ricetta facile e leggera
  [
    'https://www.cookaround.com/ricetta/Mini-quiche-broccoli-e-ricotta-in-friggitrice-ad-aria.html',
    'https://www.cookaround.com/ricetta/quiche-di-tacchino-e-broccoli.html',
  ],
  // Omelette ai funghi
  [
    'prontooo://ricetta/omelette-funghi',
    'https://www.cookaround.com/ricetta/Frittata-funghi-chiodini-e-menta.html',
  ],
  // Omelette bacon e provola
  [
    'https://www.misya.info/ricetta/omelette-bacon-e-provola.htm',
    'https://www.misya.info/ricetta/omelette-al-prosciutto.htm',
  ],
  // Orata all'acqua pazza
  [
    'https://www.melarossa.it/ricette/per-categoria/orata-all-acqua-pazza/',
    'prontooo://ricetta/gallinella-acqua-pazza',
    'https://ricette.giallozafferano.it/Gallinella-in-guazzetto.html',
    'https://ricette.giallozafferano.it/Orata-scottata-su-crema-di-carote.html',
  ],
  // Orata alla mediterranea
  [
    'https://ricette.giallozafferano.it/Orata-alla-mediterranea.html',
    'prontooo://ricetta/orata-cartoccio',
    'https://www.cookaround.com/ricetta/Orata-al-cartoccio-con-verdure.html',
  ],
  // Orecchiette broccoli e vongole
  [
    'https://www.misya.info/ricetta/orecchiette-broccoli-e-vongole.htm',
    'https://www.misya.info/ricetta/tagliatelle-con-broccoli-e-cozze.htm',
  ],
  // Orecchiette con peperoni e salsiccia
  [
    'https://www.misya.info/ricetta/orecchiette-con-peperoni-e-salsiccia.htm',
    'https://ricette.giallozafferano.it/Pasta-con-peperoni-salsiccia-e-feta.html',
  ],
  // Orzo con lenticchie e zucca
  [
    'prontooo://ricetta/orzo-lenticchie-zucca',
    'https://www.cookaround.com/ricetta/Zuppa-di-zucca-e-lenticchie.html',
  ],
  // Ossobuco con piselli
  [
    'https://ricette.giallozafferano.it/Ossobuco-con-piselli.html',
    'https://www.cookaround.com/ricetta/ossobuco-di-vitello-con-i-finocchi-vino-e-limone.html',
    'https://ricette.giallozafferano.it/Ossibuchi-alla-milanese.html',
  ],
  // Paccheri ai 3 pomodori
  [
    'https://ricette.giallozafferano.it/Paccheri-ai-3-pomodori.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-pomodoro-e-mozzarella/',
    'https://ricette.giallozafferano.it/Spaghetti-quadrati-con-sugo-fresco-e-mozzarella.html',
  ],
  // Paccheri con asparagi e salsiccia
  [
    'https://www.misya.info/ricetta/paccheri-con-asparagi-e-salsiccia.htm',
    'https://ricette.giallozafferano.it/Pasta-con-asparagi-e-salsiccia.html',
  ],
  // Paccheri con crema di melanzane fritte
  [
    'https://ricette.giallozafferano.it/Paccheri-con-crema-di-melanzane-fritte.html',
    'https://www.misya.info/ricetta/pasta-alla-norma.htm',
    'https://ricette.giallozafferano.it/Pasta-fredda-alla-Norma.html',
    'https://ricette.giallozafferano.it/Risotto-alla-norma.html',
    'prontooo://ricetta/pasta-ceci-melanzane',
    'https://ricette.giallozafferano.it/Pasta-alla-Norma-leggera.html',
    'https://www.cookaround.com/ricetta/Spaghetti-in-barchette-di-melanzana.html',
    'https://www.cookaround.com/ricetta/Pasta-con-le-melanzane.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-melanzane-e-ricotta-salata.html',
    'https://ricette.giallozafferano.it/Pasta-alla-Norma-in-bianco.html',
    'https://ricette.giallozafferano.it/Spaghetti-alla-parmigiana-con-coulis-di-pomodoro.html',
  ],
  // Paccheri con la ricotta
  [
    'https://www.misya.info/ricetta/paccheri-con-la-ricotta.htm',
    'prontooo://ricetta/pasta-ricotta-pomodoro',
  ],
  // Paella de marisco
  [
    'https://ricette.giallozafferano.it/Paella-de-marisco.html',
    'https://www.misya.info/ricetta/paella-di-pesce.htm',
  ],
  // Paella di pollo, peperoni e piselli
  [
    'https://ricette.giallozafferano.it/Paella-di-pollo-peperoni-e-piselli.html',
    'https://ricette.giallozafferano.it/Paella-alla-valenciana.html',
  ],
  // Paglia e fieno con asparagi e uova
  [
    'https://ricette.giallozafferano.it/Paglia-e-fieno-con-asparagi-e-uova.html',
    'https://ricette.giallozafferano.it/Risotto-alla-crema-di-asparagi-e-briciole-di-tuorlo.html',
  ],
  // Panino con pollo scamorza e senape
  [
    'https://www.cookaround.com/ricetta/Panino-con-pollo-scamorza-e-senape.html',
    'https://www.melarossa.it/ricette/per-categoria/panino-pollo-grigliato-carote-julienne-insalata-salsa-allo-yogurt/',
  ],
  // Parmigiana bianca di zucchine
  [
    'https://www.misya.info/ricetta/parmigiana-bianca-di-zucchine.htm',
    'https://www.melarossa.it/ricette/parmigiana-di-zucchine/',
  ],
  // Parmigiana di melanzane in padella
  [
    'https://www.misya.info/ricetta/parmigiana-di-melanzane-in-padella.htm',
    'https://ricette.giallozafferano.it/Parmigiana-in-friggitrice-ad-aria.html',
    'https://www.misya.info/ricetta/parmigiana-di-melanzane.htm',
  ],
  // Parmigiana di zucca
  [
    'https://www.misya.info/ricetta/parmigiana-di-zucca.htm',
    'https://ricette.giallozafferano.it/Parmigiana-di-zucca.html',
  ],
  // Pasta ai 4 formaggi e speck
  [
    'https://ricette.giallozafferano.it/Pasta-ai-4-formaggi-e-speck.html',
    'https://ricette.giallozafferano.it/Maccheroni-cheese.html',
  ],
  // Pasta al forno
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-al-forno/',
    'https://ricette.giallozafferano.it/Pasta-al-forno.html',
    'https://www.misya.info/ricetta/pasta-al-forno-furba.htm',
    'https://ricette.giallozafferano.it/Timballo-di-maccheroni.html',
  ],
  // Pasta al forno bianca
  [
    'https://www.misya.info/ricetta/pasta-al-forno-bianca.htm',
    'https://ricette.giallozafferano.it/Ziti-al-forno-in-bianco.html',
  ],
  // Pasta al forno con melanzane e mozzarella
  [
    'prontooo://ricetta/pasta-forno-melanzane',
    'https://www.cookaround.com/ricetta/Pasta-al-forno-con-le-melanzane.html',
    'https://ricette.giallozafferano.it/Pasta-al-forno-con-melanzane-e-provolone.html',
    'https://www.cookaround.com/ricetta/lasagne-con-le-melanzane.html',
  ],
  // Pasta al gorgonzola gratinata al forno
  [
    'https://ricette.giallozafferano.it/Pasta-al-gorgonzola-gratinata-al-forno.html',
    'https://ricette.giallozafferano.it/Pasta-al-forno-con-speck-e-gorgonzola.html',
  ],
  // Pasta al pesto con cozze e patate
  [
    'https://ricette.giallozafferano.it/Pasta-al-pesto-con-cozze-e-patate.html',
    'https://www.misya.info/ricetta/pasta-e-patate-con-le-vongole.htm',
  ],
  // Pasta al pesto di prezzemolo e zucca
  [
    'https://ricette.giallozafferano.it/Pasta-al-pesto-di-prezzemolo-e-zucca.html',
    'https://ricette.giallozafferano.it/Pasta-al-pesto-di-prezzemolo-e-zucca-facile.html',
  ],
  // Pasta al ragù di verdure
  [
    'prontooo://ricetta/pasta-ragu-verdure',
    'https://www.misya.info/ricetta/ragu-di-verdure.htm',
    'https://ricette.giallozafferano.it/Fusilli-integrali-al-ragu-di-verdure-estive.html',
  ],
  // Pasta alla carrettiera
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-alla-carrettiera/',
    'https://www.cookaround.com/ricetta/Spaghetti-alla-marinara.html',
    'https://ricette.giallozafferano.it/Tagliolini-alle-vongole-fujute.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-allo-scarpariello/',
    'https://www.misya.info/ricetta/pasta-al-pomodoro.htm',
    'prontooo://ricetta/pasta-sugo-basilico',
    'https://ricette.giallozafferano.it/Spaghettone-al-datterino-giallo.html',
    'https://ricette.giallozafferano.it/Spaghettoni-con-cipollotto-e-peperoncino.html',
  ],
  // Pasta alla crudaiola
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-alla-crudaiola/',
    'https://www.misya.info/ricetta/pasta-alla-crudaiola.htm',
  ],
  // Pasta alla gricia
  [
    'https://www.misya.info/ricetta/pasta-alla-gricia.htm',
    'https://ricette.giallozafferano.it/Fusilli-con-crema-di-scalogno-e-guanciale.html',
    'https://www.misya.info/ricetta/carbonara-con-i-funghi.htm',
  ],
  // Pasta alla pizzaiola
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-alla-pizzaiola/',
    'prontooo://ricetta/pasta-pomodoro-olive',
  ],
  // Pasta asparagi e gamberi
  [
    'https://www.misya.info/ricetta/pasta-asparagi-e-gamberi.htm',
    'https://www.cookaround.com/ricetta/riso-venere-con-gamberi-e-asparagi.html',
    'https://ricette.giallozafferano.it/Pappardelle-agli-asparagi-e-gamberi.html',
    'https://www.misya.info/ricetta/risotto-con-asparagi-e-gamberi.htm',
    'https://www.cookaround.com/ricetta/risotto-asparagi-e-gamberi.html',
    'prontooo://ricetta/riso-gamberi-asparagi',
    'prontooo://ricetta/risotto-asparagi-gamberi',
    'https://ricette.giallozafferano.it/Risotto-asparagi-e-mazzancolle.html',
  ],
  // Pasta broccoli e pancetta
  [
    'https://www.misya.info/ricetta/pasta-broccoli-e-pancetta.htm',
    'https://ricette.giallozafferano.it/Orecchiette-con-guanciale-broccoli-e-acciughe.html',
    'https://ricette.giallozafferano.it/Spaghetti-con-broccolo-romano-e-pancetta.html',
    'https://ricette.giallozafferano.it/Orecchiette-con-broccoli-alici-e-olive-nere.html',
    'https://ricette.giallozafferano.it/Pasta-al-forno-con-broccoli-e-pancetta.html',
  ],
  // Pasta burro e Parmigiano
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-al-burro-e-parmigiano/',
    'https://ricette.giallozafferano.it/Malloreddus-al-Pecorino.html',
    'https://www.misya.info/ricetta/pasta-cacio-e-pepe.htm',
  ],
  // Pasta carciofi e gamberi
  [
    'https://www.misya.info/ricetta/pasta-carciofi-e-gamberi.htm',
    'https://www.misya.info/ricetta/risotto-carciofi-e-gamberi.htm',
    'https://www.cookaround.com/ricetta/risotto-con-carciofi-e-gamberetti.html',
    'https://ricette.giallozafferano.it/Risotto-con-gamberi-bisque-veloce-e-carciofi-fritti.html',
  ],
  // Pasta cavolo nero e speck
  [
    'https://www.misya.info/ricetta/pasta-cavolo-nero-e-speck.htm',
    'https://ricette.giallozafferano.it/Calamarata-con-cavolo-nero-e-nduja.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-cavolo-nero-guanciale-e-pecorino.html',
    'https://ricette.giallozafferano.it/Fusilli-con-cavolo-nero-e-pancetta.html',
  ],
  // Pasta con asparagi
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-asparagi/',
    'https://www.cookaround.com/ricetta/Risotto-agli-asparagi.html',
    'https://www.cookaround.com/ricetta/Pasta-con-gli-asparagi.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-agli-asparagi/',
    'https://www.cookaround.com/ricetta/pasta-risottata-asparagi-zafferano-cremosa.html',
    'https://www.misya.info/ricetta/risotto-agli-asparagi-bimby.htm',
  ],
  // Pasta con asparagi e speck
  [
    'https://ricette.giallozafferano.it/Pasta-con-asparagi-e-speck.html',
    'https://www.misya.info/ricetta/pasta-con-asparagi-e-pancetta.htm',
  ],
  // Pasta con broccoli arriminati
  [
    'https://www.cookaround.com/ricetta/pasta-con-broccoli-arriminati.html',
    'https://www.cookaround.com/ricetta/Pasta-ai-cavoli-colorati.html',
    'https://www.misya.info/ricetta/pasta-con-cavolfiore.htm',
  ],
  // Pasta con carciofi guanciale e pecorino
  [
    'https://www.misya.info/ricetta/pasta-con-carciofi-guanciale-e-pecorino.htm',
    'https://www.misya.info/ricetta/gnocchi-carciofi-e-speck.htm',
  ],
  // Pasta con cavolfiore
  [
    'https://ricette.giallozafferano.it/Pasta-con-cavolfiore.html',
    'https://www.misya.info/ricetta/pasta-e-cavolo.htm',
    'https://ricette.giallozafferano.it/Pasta-con-cavolfiore-giallo-e-zafferano.html',
  ],
  // Pasta con cavolo romano e salsiccia
  [
    'https://www.misya.info/ricetta/pasta-con-cavolo-romano-e-salsiccia.htm',
    'https://ricette.giallozafferano.it/Pasta-verza-e-salsiccia.html',
  ],
  // Pasta con crema di peperoni
  [
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-peperoni.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-peperoni-e-ricotta.html',
    'https://ricette.giallozafferano.it/Paccheri-con-crema-di-peperoni-grigliati-e-ricotta.html',
    'https://www.cookaround.com/ricetta/Pasta-fredda-con-mozzarella-e-crema-di-peperoni.html',
  ],
  // Pasta con fiori di zucca
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-fiori-di-zucca/',
    'https://ricette.giallozafferano.it/Pasta-con-fiori-di-zucca-e-alici.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-zucchine-acciughe-e-pangrattato.html',
  ],
  // Pasta con il tonno
  [
    'https://www.misya.info/ricetta/pasta-con-il-tonno.htm',
    'https://www.melarossa.it/ricette/per-categoria/spaghetti-al-tonno/',
    'https://ricette.giallozafferano.it/Pasta-con-tonno-acciughe-e-bottarga.html',
  ],
  // Pasta con la scarola
  [
    'https://www.misya.info/ricetta/pasta-con-la-scarola.htm',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-scarola-e-nduja.html',
  ],
  // Pasta con la zucca
  [
    'https://www.misya.info/ricetta/pasta-con-la-zucca.htm',
    'https://ricette.giallozafferano.it/Pasta-con-le-zucche.html',
    'prontooo://ricetta/pasta-zucca-salvia-tofu',
    'https://www.misya.info/ricetta/pasta-zucca-e-patate.htm',
    'https://ricette.giallozafferano.it/Spaghetti-cremosi-zucca-e-gorgonzola.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-la-zucca/',
    'https://ricette.giallozafferano.it/Pasta-zucca-e-olio-al-cipollotto.html',
  ],
  // Pasta con le seppie
  [
    'prontooo://ricetta/riso-seppie-piselli',
    'https://ricette.giallozafferano.it/Pasta-con-le-seppie.html',
    'https://ricette.giallozafferano.it/Garganelli-al-ragu-di-seppioline-e-piselli.html',
  ],
  // Pasta con melanzane cremose al pesto
  [
    'https://www.cookaround.com/ricetta/Pasta-con-melanzane-cremose-al-pesto.html',
    'https://ricette.giallozafferano.it/Pasta-al-pesto-di-melanzane.html',
  ],
  // Pasta con pesto di rucola e asparagi
  [
    'https://ricette.giallozafferano.it/Pasta-con-pesto-di-rucola-e-asparagi.html',
    'https://ricette.giallozafferano.it/Tagliatelle-agli-asparagi-e-pesto.html',
  ],
  // Pasta con salsiccia e pesto di pistacchi
  [
    'https://www.misya.info/ricetta/pasta-con-salsiccia-e-pesto-di-pistacchi.htm',
    'https://ricette.giallozafferano.it/Paccheri-con-pesto-di-pistacchi-salsiccia-e-provola.html',
  ],
  // Pasta con speck patate e rucola
  [
    'https://www.misya.info/ricetta/pasta-con-speck-patate-e-rucola.htm',
    'https://ricette.giallozafferano.it/Cavatelli-con-speck-crema-di-patate-e-rucola.html',
  ],
  // Pasta con spinaci e gorgonzola
  [
    'https://ricette.giallozafferano.it/Pasta-con-spinaci-e-gorgonzola.html',
    'https://ricette.giallozafferano.it/Pasta-gratinata-con-gli-spinaci.html',
  ],
  // Pasta con zucca, patate e cozze
  [
    'https://ricette.giallozafferano.it/Pasta-con-zucca-patate-e-cozze.html',
    'https://ricette.giallozafferano.it/Fregola-con-zucca-e-cozze.html',
    'https://ricette.giallozafferano.it/Spaghetti-con-crema-di-zucca-e-cozze.html',
  ],
  // Pasta con zucchine
  [
    'https://www.melarossa.it/ricette/pasta-con-zucchine/',
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-zucchine-allo-zafferano/',
    'https://www.cookaround.com/ricetta/minestra-riso-e-zucchini.html',
    'https://ricette.giallozafferano.it/Pasta-zucchine-e-zafferano.html',
    'https://www.misya.info/ricetta/risotto-con-le-zucchine.htm',
  ],
  // Pasta con zucchine trifolate e salamella
  [
    'https://ricette.giallozafferano.it/Pasta-con-zucchine-trifolate-e-salamella.html',
    'https://www.misya.info/ricetta/gnocchi-salsiccia-zucchine.htm',
  ],
  // Pasta di lenticchie con spinaci e noci
  [
    'prontooo://ricetta/pasta-lenticchie-spinaci',
    'https://www.misya.info/ricetta/rigatoni-spinaci-e-noci.htm',
  ],
  // Pasta e ceci cremosa
  [
    'https://ricette.giallozafferano.it/Pasta-e-ceci-cremosa.html',
    'prontooo://ricetta/pasta-ceci',
    'https://ricette.giallozafferano.it/Pasta-e-ceci.html',
  ],
  // Pasta e lenticchie
  [
    'prontooo://ricetta/pasta-lenticchie-carote',
    'https://ricette.giallozafferano.it/Pasta-e-lenticchie.html',
    'https://ricette.giallozafferano.it/Pasta-e-lenticchie-cremosa.html',
  ],
  // Pasta fagioli e broccoli
  [
    'https://www.misya.info/ricetta/pasta-fagioli-e-broccoli.htm',
    'https://ricette.giallozafferano.it/Risotto-con-broccoli-nocciole-e-fagioli-cannellini.html',
  ],
  // Pasta fredda
  [
    'https://ricette.giallozafferano.it/Pasta-fredda.html',
    'https://www.misya.info/ricetta/pasta-fredda-con-zucchine.htm',
  ],
  // Pasta funghi e piselli
  [
    'https://www.misya.info/ricetta/pasta-funghi-e-piselli.htm',
    'prontooo://ricetta/orzotto-funghi-piselli',
  ],
  // Pasta gamberi e pesto
  [
    'https://www.misya.info/ricetta/pasta-gamberi-e-pesto.htm',
    'https://www.cookaround.com/ricetta/Vermicelli-ai-gamberi-in-verde.html',
    'https://ricette.giallozafferano.it/Risotto-al-pesto-con-gamberi.html',
  ],
  // Pasta gamberi e zucchine
  [
    'https://www.cookaround.com/ricetta/Pasta-gamberi-e-zucchine.html',
    'https://www.melarossa.it/ricette/per-categoria/cous-cous-con-gamberi-e-zucchine/',
    'https://www.misya.info/ricetta/cous-cous-zucchine-e-gamberi.htm',
    'https://www.cookaround.com/ricetta/gnocchi-con-gamberi-e-zucchine-allo-zenzero.html',
    'https://www.misya.info/ricetta/risotto-zucchine-e-gamberi.htm',
    'https://ricette.giallozafferano.it/Riso-Venere-con-gamberetti-e-zucchine.html',
    'prontooo://ricetta/pasta-gamberi-zucchine',
    'prontooo://ricetta/cous-cous-gamberi',
    'prontooo://ricetta/quinoa-gamberi-zucchine',
    'prontooo://ricetta/farro-gamberi-zucchine',
    'prontooo://ricetta/riso-venere-gamberi',
    'https://ricette.giallozafferano.it/Riso-venere-con-gamberi-zucchine-e-menta.html',
    'https://www.cookaround.com/ricetta/Risotto-gamberi-e-zucchine.html',
    'https://www.cookaround.com/ricetta/Insalata-di-farro-gamberi-e-zucchine.html',
    'https://www.misya.info/ricetta/riso-venere-con-zucchine-e-gamberi.htm',
    'https://www.misya.info/ricetta/pasta-verdure-e-code-di-gamberi.htm',
    'https://ricette.giallozafferano.it/Couscous-zucchine-e-gamberi.html',
    'https://ricette.giallozafferano.it/Risotto-gamberi-e-zucchine.html',
    'https://ricette.giallozafferano.it/Risotto-con-gamberi-zucchine-e-fiori-di-zucca.html',
    'https://ricette.giallozafferano.it/Risotto-con-crema-di-zucchine-e-gamberi-crudi.html',
    'https://ricette.giallozafferano.it/Risotto-al-pesto-di-zucchine-yogurt-e-mazzancolle.html',
  ],
  // Pasta integrale con alici, pomodorini e scorza di limone
  [
    'https://ricette.giallozafferano.it/Pasta-integrale-con-alici-pomodorini-e-scorza-di-limone.html',
    'https://ricette.giallozafferano.it/Pasta-con-pomodorini-acciughe-e-cipolla.html',
    'https://ricette.giallozafferano.it/Stroncatura-calabrese-con-pomodorini-e-alici.html',
  ],
  // Pasta integrale con zucchine e pomodorini
  [
    'https://www.melarossa.it/ricette/per-categoria/pasta-integrale-con-zucchine-e-pomodorini/',
    'https://ricette.giallozafferano.it/Pasta-zucchine-e-pomodorini.html',
    'prontooo://ricetta/pasta-lenticchie-zucchine',
    'https://www.melarossa.it/ricette/per-categoria/pasta-fredda-estiva/',
  ],
  // Pasta panna e asparagi
  [
    'https://ricette.giallozafferano.it/Pasta-panna-e-asparagi.html',
    'https://www.misya.info/ricetta/pasta-con-asparagi-al-limone.htm',
    'https://ricette.giallozafferano.it/Risotto-alla-crema-di-asparagi-bianchi.html',
  ],
  // Pasta patate e prosciutto
  [
    'https://ricette.giallozafferano.it/Pasta-patate-e-prosciutto.html',
    'https://www.cookaround.com/ricetta/Pasta-con-crema-di-patate-stracciatella-e-crudo.html',
    'https://www.misya.info/ricetta/pasta-e-patate-al-forno.htm',
    'https://ricette.giallozafferano.it/Pasta-e-patate-con-provola.html',
  ],
  // Pasta peperoni e tonno
  [
    'https://www.misya.info/ricetta/pasta-peperoni-e-tonno.htm',
    'https://www.misya.info/ricetta/insalata-di-quinoa-con-peperoni-e-tonno.htm',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-peperoni-caciotta-e-tonno.html',
    'https://www.cookaround.com/ricetta/Grano-peperoni-e-tonno.html',
    'https://www.melarossa.it/ricette/per-categoria/insalata-di-penne-di-kamut-con-peperoni-capperi-e-tonno/',
  ],
  // Pasta radicchio e gorgonzola
  [
    'https://www.misya.info/ricetta/pasta-radicchio-e-gorgonzola.htm',
    'https://www.misya.info/ricetta/gnocchi-con-radicchio-e-gorgonzola.htm',
    'https://ricette.giallozafferano.it/Linguine-ricotta-e-radicchio.html',
    'https://ricette.giallozafferano.it/Pasta-radicchio-e-zola.html',
    'https://ricette.giallozafferano.it/Fusilli-alla-crema-di-radicchio.html',
  ],
  // Pasta ricotta e asparagi
  [
    'https://www.cookaround.com/ricetta/Pasta-ricotta-e-asparagi.html',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-ricotta-asparagi-e-pistacchi.html',
  ],
  // Pasta salmone e piselli
  [
    'https://www.misya.info/ricetta/pasta-salmone-e-piselli.htm',
    'https://www.melarossa.it/ricette/per-categoria/riso-venere-con-salmone/',
  ],
  // Pasta vongole e fiori di zucca
  [
    'https://www.misya.info/ricetta/pasta-vongole-e-fiori-di-zucca.htm',
    'https://ricette.giallozafferano.it/Spaghetti-alle-vongole-con-fiori-di-zucca-e-zafferano.html',
  ],
  // Pasta zucchine e pancetta
  [
    'https://www.cookaround.com/ricetta/pasta-zucchine-e-pancetta.html',
    'https://ricette.giallozafferano.it/Pasta-zucchine-speck-e-gorgonzola.html',
    'https://ricette.giallozafferano.it/Trofie-con-crema-di-zucchine-e-pancetta.html',
    'https://ricette.giallozafferano.it/Pennette-con-speck-e-zucchine.html',
    'https://www.misya.info/ricetta/risotto-zucchine-e-speck.htm',
    'https://www.misya.info/ricetta/pasta-zucchine-e-pancetta.htm',
  ],
  // Patate 'mpacchiuse
  [
    'https://ricette.giallozafferano.it/Patate-mpacchiuse.html',
    'https://www.misya.info/ricetta/patate-in-padella.htm',
    'https://ricette.giallozafferano.it/Patate-alla-lionese.html',
  ],
  // Patate a sfincione
  [
    'https://www.misya.info/ricetta/patate-a-sfincione.htm',
    'https://www.cookaround.com/ricetta/Patate-al-forno-alla-napoletana.html',
  ],
  // Patate al forno con rosmarino
  [
    'prontooo://ricetta/patate-forno',
    'https://www.cookaround.com/ricetta/patate-al-forno-con-funghi-e-pomodori.html',
    'https://www.cookaround.com/ricetta/patate-al-forno-con-zucche.html',
    'https://ricette.giallozafferano.it/Patate-al-forno-con-la-buccia.html',
    'https://ricette.giallozafferano.it/Patate-croccanti-al-formaggio.html',
  ],
  // Patate dolci al forno
  [
    'prontooo://ricetta/patate-dolci-forno',
    'https://ricette.giallozafferano.it/Patate-dolci-al-forno.html',
  ],
  // Patate duchessa bimby
  [
    'https://www.misya.info/ricetta/patate-duchessa-bimby.htm',
    'https://www.misya.info/ricetta/stringoli-di-patate.htm',
    'https://ricette.giallozafferano.it/Patate-duchesse.html',
    'https://ricette.giallozafferano.it/Stelline-di-patate.html',
  ],
  // Patate grigliate
  [
    'https://www.misya.info/ricetta/patate-grigliate.htm',
    'https://www.cookaround.com/ricetta/insalata-di-patate-grigliate.html',
  ],
  // Patate lesse all’olio e prezzemolo
  [
    'prontooo://ricetta/patate-prezzemolo',
    'https://www.misya.info/ricetta/patate-al-prezzemolo.htm',
    'https://ricette.giallozafferano.it/Patate-lesse.html',
  ],
  // Patate novelle in padella
  [
    'https://www.misya.info/ricetta/patate-novelle-in-padella.htm',
    'https://ricette.giallozafferano.it/Patatine-novelle-al-vino-rosso.html',
    'https://ricette.giallozafferano.it/Patatine-novelle-caramellate.html',
  ],
  // Patate schiacciate
  [
    'https://www.misya.info/ricetta/patate-schiacciate.htm',
    'https://ricette.giallozafferano.it/Patate-schiacciate.html',
  ],
  // Penne al baffo
  [
    'https://ricette.giallozafferano.it/Penne-al-baffo.html',
    'https://www.misya.info/ricetta/pasta-panna-e-prosciutto.htm',
    'https://www.cookaround.com/ricetta/Tortellini-panna-e-prosciutto.html',
  ],
  // Penne al cavolfiore
  [
    'https://www.cookaround.com/ricetta/penne-al-cavolfiore.html',
    'https://ricette.giallozafferano.it/Pasta-al-ragu-di-cavolfiore.html',
  ],
  // Penne alla polpa di granchio
  [
    'https://www.cookaround.com/ricetta/penne-alla-polpa-di-granchio.html',
    'https://ricette.giallozafferano.it/Gnocchetti-con-polpa-di-granchio-e-gamberetti.html',
    'https://www.cookaround.com/ricetta/penne-alla-polpa-di-granchio-e-zucchine-1.html',
    'https://www.cookaround.com/ricetta/risotto-alla-polpa-di-granchio-pomodorini-e-gamberi.html',
  ],
  // Penne alla vodka
  [
    'https://ricette.giallozafferano.it/Penne-alla-vodka.html',
    'https://www.misya.info/ricetta/penne-alla-vodka.htm',
  ],
  // Penne con rana pescatrice e pomodorini
  [
    'https://ricette.giallozafferano.it/Penne-con-rana-pescatrice-e-pomodorini.html',
    'https://ricette.giallozafferano.it/Linguine-al-ragu-di-coda-di-rospo.html',
  ],
  // Penne di legumi con ricotta e carciofi
  [
    'https://ricette.giallozafferano.it/Penne-di-legumi-con-crema-di-ricotta-e-carciofi.html',
    'https://ricette.giallozafferano.it/Pasta-di-legumi-con-crema-di-formaggio-e-carciofi.html',
  ],
  // Pennette porcini e pancetta
  [
    'https://www.cookaround.com/ricetta/pennette-porcini-e-pancetta.html',
    'https://www.cookaround.com/ricetta/risotto-porcini-e-pancetta.html',
    'https://www.misya.info/ricetta/pasta-funghi-e-pancetta.htm',
    'https://ricette.giallozafferano.it/Pennette-alla-boscaiola.html',
  ],
  // Pennette primavera
  [
    'https://ricette.giallozafferano.it/Pennette-primavera.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-primavera/',
  ],
  // Peperoni al forno saporiti
  [
    'https://ricette.giallozafferano.it/Peperoni-al-forno-saporiti.html',
    'https://ricette.giallozafferano.it/Peperoni-coi-capperi.html',
  ],
  // Peperoni in padella
  [
    'https://ricette.giallozafferano.it/Peperoni-in-padella.html',
    'https://www.melarossa.it/ricette/per-categoria/peperoni-in-padella/',
    'prontooo://ricetta/peperoni-padella',
  ],
  // Peperoni ripieni di carne
  [
    'https://www.cookaround.com/ricetta/Peperoni-ripieni-di-carne.html',
    'https://ricette.giallozafferano.it/Peperoni-ripieni-di-carne-e-salsiccia.html',
  ],
  // Peperoni ripieni di cous cous
  [
    'https://www.misya.info/ricetta/peperoni-ripieni-di-cous-cous.htm',
    'https://ricette.giallozafferano.it/Peperoni-ripieni-di-riso.html',
    'https://ricette.giallozafferano.it/Peperoni-ripieni-di-cous-cous.html',
  ],
  // Peperoni ripieni di tonno
  [
    'https://www.cookaround.com/ricetta/Peperoni-ripieni-di-tonno.html',
    'https://ricette.giallozafferano.it/Peperoni-ripieni-di-tonno.html',
    'https://www.melarossa.it/ricette/per-categoria/involtini-di-peperoni-al-tonno/',
  ],
  // Pesce spada al forno
  [
    'https://www.misya.info/ricetta/pesce-spada-al-forno.htm',
    'https://www.misya.info/ricetta/pesce-spada-alla-siciliana.htm',
    'https://www.melarossa.it/ricette/per-categoria/pesce-spada-melanzane/',
    'https://www.misya.info/ricetta/pesce-spada-al-cartoccio.htm',
  ],
  // Petto di pollo allo yogurt
  [
    'https://www.misya.info/ricetta/petto-di-pollo-allo-yogurt.htm',
    'https://www.misya.info/ricetta/pollo-al-miele.htm',
    'https://ricette.giallozafferano.it/Cosce-di-pollo-allo-yogurt.html',
  ],
  // Petto di pollo con pomodorini e olive
  [
    'https://www.misya.info/ricetta/petto-di-pollo-con-pomodorini-e-olive.htm',
    'https://ricette.giallozafferano.it/Scaloppine-di-pollo-saporite.html',
    'prontooo://ricetta/pollo-pomodorini-olive',
  ],
  // Piadina club sandwich
  [
    'https://www.misya.info/ricetta/piadina-club-sandwich.htm',
    'https://www.melarossa.it/ricette/per-categoria/piadina-con-pollo/',
    'prontooo://ricetta/piadina-pollo',
  ],
  // Piadina con 'nduja, salsiccia e pomodorini
  [
    'https://ricette.giallozafferano.it/Piadina-con-nduja-salsiccia-e-pomodorini.html',
    'https://ricette.giallozafferano.it/Piadina-con-salsiccia-e-cipolle-stufate.html',
  ],
  // Piatto unico del contadino
  [
    'https://www.cookaround.com/ricetta/piatto-unico-del-contadino.html',
    'https://www.cookaround.com/ricetta/zuppa-di-maiale-con-ceci-e-patate.html',
  ],
  // Piselli con pancetta
  [
    'https://www.misya.info/ricetta/piselli-con-pancetta.htm',
    'https://www.cookaround.com/ricetta/contorno-di-pisellini.html',
  ],
  // Platessa alla mugnaia
  [
    'https://www.melarossa.it/ricette/per-categoria/platessa-alla-mugnaia/',
    'prontooo://ricetta/platessa-mugnaia',
  ],
  // Plumcake alle patate
  [
    'https://ricette.giallozafferano.it/Plumcake-alle-patate.html',
    'https://www.misya.info/ricetta/plumcake-alle-patate.htm',
  ],
  // Poke di riso con tonno
  [
    'https://www.cookaround.com/ricetta/Poke-di-riso-con-tonno.html',
    'https://ricette.giallozafferano.it/Poke-di-tonno.html',
    'prontooo://ricetta/bowl-tonno-mais',
  ],
  // Polenta al forno
  [
    'https://www.misya.info/ricetta/polenta-al-forno.htm',
    'https://www.melarossa.it/ricette/senza-glutine/polenta-al-forno/',
  ],
  // Polenta al ragù di manzo
  [
    'prontooo://ricetta/polenta-ragu',
    'https://ricette.giallozafferano.it/Polenta-e-bruscitt-al-sugo.html',
  ],
  // Polenta con lenticchie in umido
  [
    'prontooo://ricetta/polenta-lenticchie',
    'https://ricette.giallozafferano.it/Polenta-gratinata-con-ragu-di-lenticchie-funghi-secchi-e-fonduta.html',
  ],
  // Pollo al cocco
  [
    'https://www.cookaround.com/ricetta/pollo-al-cocco.html',
    'https://ricette.giallozafferano.it/Pollo-al-curry-con-mele.html',
    'prontooo://ricetta/pollo-curry-leggero',
    'https://www.cookaround.com/ricetta/Pollo-al-curry-con-zucchine.html',
    'https://www.misya.info/ricetta/videoricetta-pollo-al-curry.htm',
  ],
  // Pollo al forno con patate
  [
    'https://www.melarossa.it/ricette/per-categoria/pollo-al-forno-con-patate/',
    'https://www.cookaround.com/ricetta/Cosce-di-pollo-con-carote-e-patate.html',
    'https://ricette.giallozafferano.it/Pollo-rustico-con-patate.html',
    'https://www.cookaround.com/ricetta/Pollo-con-spezie-del-South-West.html',
    'https://www.cookaround.com/ricetta/pollo-al-limone-con-patate.html',
    'https://ricette.giallozafferano.it/Pollo-con-patate-funghi-e-cipolline.html',
    'https://www.misya.info/ricetta/pollo-al-forno-con-patate.htm',
  ],
  // Pollo al limone
  [
    'https://ricette.giallozafferano.it/Pollo-al-limone.html',
    'https://ricette.giallozafferano.it/Pollo-in-salsa-agrodolce.html',
  ],
  // Pollo al limone
  [
    'https://www.melarossa.it/ricette/per-categoria/speciale-wok-pollo-al-limone/',
    'https://www.cookaround.com/ricetta/Petto-di-pollo-al-limone.html',
    'prontooo://ricetta/pollo-limone',
  ],
  // Pollo al mattone
  [
    'https://ricette.giallozafferano.it/Pollo-al-mattone.html',
    'prontooo://ricetta/pollo-piastra-erbe',
  ],
  // Pollo all'orientale
  [
    'https://www.cookaround.com/ricetta/pollo-all-orientale.html',
    'https://www.cookaround.com/ricetta/Petto-di-pollo-con-salsa-ai-funghi.html',
    'https://www.misya.info/ricetta/pollo-ai-funghi.htm',
    'prontooo://ricetta/tacchino-funghi',
    'https://www.cookaround.com/ricetta/filetti-di-pollo-ai-funghi.html',
    'https://ricette.giallozafferano.it/Petto-di-pollo-al-latte-e-funghi.html',
    'https://www.misya.info/ricetta/cosciotto-di-tacchino-ai-funghi-porcini.htm',
    'https://ricette.giallozafferano.it/Pollo-alle-erbe-e-funghi.html',
    'https://www.cookaround.com/ricetta/Straccetti-di-pollo-ai-funghi.html',
  ],
  // Pollo alla cacciatora
  [
    'https://www.melarossa.it/ricette/per-categoria/pollo-alla-cacciatora/',
    'https://www.cookaround.com/ricetta/pollo-alla-cacciatora-alla-marchigiana.html',
  ],
  // Pollo alla turca
  [
    'https://www.cookaround.com/ricetta/pollo-alla-turca.html',
    'https://www.cookaround.com/ricetta/pollo-con-riso-afghano.html',
  ],
  // Pollo alle mandorle
  [
    'https://www.melarossa.it/ricette/per-categoria/pollo-alle-mandorle-con-verdure/',
    'https://ricette.giallozafferano.it/Pollo-alle-mandorle-e-pancetta.html',
    'https://www.misya.info/ricetta/pollo-alle-mandorle-bimby.htm',
    'https://www.misya.info/ricetta/pollo-agli-anacardi.htm',
  ],
  // Pollo fritto al Grana Padano
  [
    'https://ricette.giallozafferano.it/Pollo-fritto-al-Grana-Padano.html',
    'https://www.cookaround.com/ricetta/pollo-fritto.html',
  ],
  // Pollo in fricassea
  [
    'https://www.misya.info/ricetta/pollo-in-fricassea.htm',
    'https://ricette.giallozafferano.it/Pollo-in-fricassea.html',
  ],
  // Polpette al limone
  [
    'https://www.misya.info/ricetta/polpette-al-limone.htm',
    'https://ricette.giallozafferano.it/Polpette-al-limone.html',
  ],
  // Polpette al sugo
  [
    'https://www.melarossa.it/ricette/per-categoria/polpette-al-sugo/',
    'https://www.cookaround.com/ricetta/polpette-di-carne-in-salsa-di-pomodoro.html',
    'prontooo://ricetta/polpette-tacchino-sugo',
  ],
  // Polpette di broccoletti filanti
  [
    'https://www.cookaround.com/ricetta/polpette-broccoletti-filanti.html',
    'https://www.cookaround.com/ricetta/Polpette-di-broccoli.html',
    'https://ricette.giallozafferano.it/Polpette-di-broccoli-fritte.html',
    'https://www.misya.info/ricetta/polpette-broccoli-e-quinoa.htm',
    'https://ricette.giallozafferano.it/Polpette-di-broccoli.html',
  ],
  // Polpette di carciofi al sugo
  [
    'https://ricette.giallozafferano.it/Polpette-di-carciofi-al-sugo.html',
    'https://www.misya.info/ricetta/polpette-di-carciofi.htm',
    'https://ricette.giallozafferano.it/Polpettine-di-carciofi-con-cuore-filante.html',
  ],
  // Polpette di carne
  [
    'https://www.misya.info/ricetta/polpette-di-carne.htm',
    'https://ricette.giallozafferano.it/Spiedini-di-polpette-al-rosmarino.html',
    'https://www.misya.info/ricetta/polpette-di-salsiccia.htm',
    'prontooo://ricetta/polpette-manzo-forno',
    'https://ricette.giallozafferano.it/Polpette-al-forno.html',
  ],
  // Polpette di lenticchie
  [
    'https://www.melarossa.it/ricette/per-categoria/polpette-di-lenticchie/',
    'prontooo://ricetta/burger-lenticchie',
  ],
  // Polpette di melanzane al pomodoro
  [
    'https://www.misya.info/ricetta/polpette-di-melanzane-al-pomodoro.htm',
    'https://www.misya.info/ricetta/polpette-di-melanzane-e-ricotta.htm',
    'https://ricette.giallozafferano.it/Polpette-di-melanzane-al-forno.html',
    'https://ricette.giallozafferano.it/Polpette-di-melanzane-al-sugo.html',
    'https://ricette.giallozafferano.it/Polpette-di-melanzane-alla-Norma.html',
  ],
  // Polpette di miglio
  [
    'https://www.misya.info/ricetta/polpette-di-miglio.htm',
    'https://ricette.giallozafferano.it/Polpette-di-miglio-alle-verdure-con-crema-di-fave.html',
    'https://ricette.giallozafferano.it/Polpette-di-miglio-verdure-e-zafferano.html',
  ],
  // Polpette di pesce spada in umido
  [
    'https://www.melarossa.it/ricette/per-categoria/polpette-di-pesce-spada/',
    'https://www.misya.info/ricetta/polpette-di-pesce-spada.htm',
  ],
  // Polpette di quinoa senza glutine con zucchine
  [
    'https://www.melarossa.it/ricette/senza-glutine/polpette-di-quinoa/',
    'https://ricette.giallozafferano.it/Polpette-di-quinoa-zucchine-e-stracchino.html',
  ],
  // Polpette di ricotta al forno
  [
    'https://ricette.giallozafferano.it/Polpette-di-ricotta-al-forno.html',
    'https://www.cookaround.com/ricetta/Polpette-di-ricotta-al-forno.html',
  ],
  // Polpette di salmone
  [
    'https://www.misya.info/ricetta/polpette-di-salmone.htm',
    'https://ricette.giallozafferano.it/Burger-di-salmone-con-maionese-senza-uova-e-patate-saltate.html',
  ],
  // Polpette di spinaci
  [
    'https://ricette.giallozafferano.it/Polpette-di-spinaci.html',
    'https://ricette.giallozafferano.it/Polpette-di-spinaci-e-ricotta.html',
    'https://www.misya.info/ricetta/polpette-di-spinaci-e-ricotta.htm',
  ],
  // Polpette di tacchino al limone
  [
    'https://ricette.giallozafferano.it/Polpette-di-tacchino-al-limone.html',
    'https://ricette.giallozafferano.it/Polpette-allo-zafferano.html',
  ],
  // Polpette di verdure
  [
    'https://www.melarossa.it/ricette/per-categoria/polpette-di-verdure/',
    'https://ricette.giallozafferano.it/Hamburger-di-verdure.html',
    'https://www.misya.info/ricetta/polpette-di-carote.htm',
    'https://ricette.giallozafferano.it/Polpette-di-verdura.html',
  ],
  // Polpettone al forno con prosciutto e formaggio
  [
    'https://www.cookaround.com/ricetta/Polpettone-al-forno-con-prosciutto-e-formaggio.html',
    'https://www.melarossa.it/ricette/per-categoria/polpettone/',
    'https://www.misya.info/ricetta/polpettone-al-forno.htm',
    'https://ricette.giallozafferano.it/Polpettone-con-verdure-e-formaggio.html',
    'https://ricette.giallozafferano.it/Polpettone-con-cuore-di-scamorza.html',
    'https://ricette.giallozafferano.it/Polpettone-al-forno.html',
    'https://www.misya.info/ricetta/video-ricetta-polpettone-al-forno.htm',
  ],
  // Polpettone di ceci e pomodori secchi
  [
    'https://www.cookaround.com/ricetta/Polpettone-di-ceci-e-pomodori-secchi.html',
    'https://www.melarossa.it/ricette/per-categoria/polpettone-di-ceci-al-forno/',
  ],
  // Polpettone di tonno
  [
    'https://www.misya.info/ricetta/polpettone-di-tonno.htm',
    'https://ricette.giallozafferano.it/Polpettone-di-tonno.html',
    'https://www.melarossa.it/ricette/per-categoria/polpettone-di-tonno/',
    'https://www.misya.info/ricetta/polpette-di-tonno-e-patate.htm',
  ],
  // Polpo alla catalana
  [
    'https://www.misya.info/ricetta/polpo-alla-catalana.htm',
    'https://www.melarossa.it/nutrizione/lezioni-cucina/polpo-in-pentola-a-pressione/',
  ],
  // Polpo con melone
  [
    'https://www.misya.info/ricetta/polpo-con-melone.htm',
    'https://ricette.giallozafferano.it/Insalata-di-polpo-e-melone.html',
  ],
  // Polpo e peperoni
  [
    'https://www.cookaround.com/ricetta/Polpo-e-peperoni.html',
    'https://www.cookaround.com/ricetta/insalata-di-polpo-e-peperoni.html',
  ],
  // Purè di patate ricco
  [
    'https://www.misya.info/ricetta/pure-di-patate-ricco.htm',
    'https://www.melarossa.it/ricette/per-categoria/pure-di-patate/',
    'https://ricette.giallozafferano.it/Pure-di-patate-cremoso.html',
    'https://www.misya.info/ricetta/pure-di-patate.htm',
    'https://ricette.giallozafferano.it/Pure-di-patate.html',
  ],
  // Quiche agli asparagi
  [
    'https://www.misya.info/ricetta/quiche-agli-asparagi.htm',
    'https://ricette.giallozafferano.it/Torta-salata-con-ricotta-e-asparagi.html',
  ],
  // Quinoa con feta, cetrioli e pomodorini
  [
    'prontooo://ricetta/quinoa-feta-verdure',
    'https://ricette.giallozafferano.it/Insalata-di-quinoa-alla-greca.html',
  ],
  // Quinoa con verdure
  [
    'https://www.melarossa.it/ricette/senza-glutine/quinoa-con-verdure/',
    'https://www.melarossa.it/ricette/per-categoria/cous-cous-di-verdure/',
    'https://www.cookaround.com/ricetta/Cous-cous-con-verdure.html',
  ],
  // Radicchio in padella
  [
    'https://www.misya.info/ricetta/radicchio-in-padella.htm',
    'https://ricette.giallozafferano.it/Radicchio-in-padella.html',
  ],
  // Rana pescatrice in padella
  [
    'https://www.melarossa.it/ricette/per-categoria/rana-pescatrice-in-padella/',
    'https://ricette.giallozafferano.it/Pesce-San-Pietro-in-padella.html',
    'prontooo://ricetta/rana-pescatrice-pomodorini',
  ],
  // Rigatoni alla puttanesca con baccalà
  [
    'https://www.cookaround.com/ricetta/rigatoni-alla-puttanesca-con-baccala.html',
    'https://www.misya.info/ricetta/pasta-con-baccala.htm',
    'https://ricette.giallozafferano.it/Pasta-con-baccala-mantecato-acciughe-e-finocchietto.html',
    'https://www.cookaround.com/ricetta/tagliatelle-con-il-baccala.html',
  ],
  // Rigatoni con spinaci, salsiccia e robiola
  [
    'https://ricette.giallozafferano.it/Rigatoni-con-spinaci-salsiccia-e-robiola.html',
    'https://ricette.giallozafferano.it/Risotto-salsiccia-e-spinaci.html',
  ],
  // Rigatoni con zucchine e fiori di zucca
  [
    'https://www.cookaround.com/ricetta/rigatoni-con-zucchine-e-fiori-di-zucca.html',
    'https://www.misya.info/ricetta/pasta-zucchine-e-fiori-di-zucca.htm',
  ],
  // Riso Pilau con stufato di carne
  [
    'https://www.cookaround.com/ricetta/riso-pilau-con-stufato-di-carne.html',
    'https://www.cookaround.com/ricetta/agnello-con-risotto.html',
  ],
  // Riso al forno in bianco
  [
    'https://ricette.giallozafferano.it/Riso-al-forno-in-bianco.html',
    'https://ricette.giallozafferano.it/Riso-al-forno-filante-con-piselli-e-speck.html',
  ],
  // Riso alla cantonese
  [
    'https://www.melarossa.it/ricette/per-categoria/riso-alla-cantonese/',
    'prontooo://ricetta/riso-uova-piselli',
  ],
  // Riso alla pilota
  [
    'https://ricette.giallozafferano.it/Riso-alla-pilota.html',
    'https://www.melarossa.it/ricette/per-categoria/riso-alla-pilota/',
  ],
  // Riso basmati con pollo e piselli
  [
    'prontooo://ricetta/riso-pollo-piselli',
    'https://www.cookaround.com/ricetta/riso-e-pollo.html',
  ],
  // Riso basmati con tacchino e zucchine
  [
    'prontooo://ricetta/riso-tacchino-zucchine',
    'prontooo://ricetta/bulgur-pollo-zucchine',
    'prontooo://ricetta/gnocchi-ragu-pollo',
  ],
  // Riso basmati con tofu alla soia e verdure saltate
  [
    'https://ricette.giallozafferano.it/Riso-basmati-con-tofu-alla-soia-e-verdure-saltate.html',
    'prontooo://ricetta/riso-tofu-broccoli',
    'prontooo://ricetta/riso-integrale-tofu',
  ],
  // Riso basmati, pollo alla piastra e broccoli
  [
    'prontooo://ricetta/riso-pollo-broccoli',
    'prontooo://ricetta/farro-pollo-broccoli',
    'https://ricette.giallozafferano.it/Pasta-con-pollo-e-broccoli.html',
  ],
  // Riso con pollo
  [
    'https://www.cookaround.com/ricetta/riso-con-pollo.html',
    'https://www.cookaround.com/ricetta/pollo-con-riso.html',
  ],
  // Riso con pollo e funghi
  [
    'https://www.cookaround.com/ricetta/riso-con-pollo-e-funghi.html',
    'prontooo://ricetta/pasta-funghi-pollo',
    'prontooo://ricetta/quinoa-pollo-spinaci',
    'prontooo://ricetta/riso-pollo-spinaci',
    'https://ricette.giallozafferano.it/Pasta-con-pollo-e-funghi.html',
  ],
  // Riso con tonno e zucchine
  [
    'https://www.misya.info/ricetta/riso-con-tonno-e-zucchine.htm',
    'https://ricette.giallozafferano.it/Cous-cous-tonno-e-zucchine.html',
    'https://ricette.giallozafferano.it/Riso-freddo-con-tonno-zucchine-e-limone.html',
    'https://www.cookaround.com/ricetta/Spaghettoni-Senatore-Cappelli-con-tonno-limone-e-zucchine.html',
  ],
  // Riso e lenticchie
  [
    'https://www.misya.info/ricetta/riso-e-lenticchie.htm',
    'prontooo://ricetta/riso-lenticchie-carote',
    'https://www.melarossa.it/ricette/per-categoria/riso-e-lenticchie/',
    'https://ricette.giallozafferano.it/Riso-e-lenticchie.html',
  ],
  // Riso e pollo al curry con carote e zucchine
  [
    'prontooo://ricetta/riso-pollo-curry',
    'https://www.cookaround.com/ricetta/Insalata-di-pollo-al-curry-con-riso-nero-e-zucchine-marinate.html',
  ],
  // Riso in brodo
  [
    'https://www.misya.info/ricetta/riso-in-brodo.htm',
    'https://ricette.giallozafferano.it/Pastina-in-brodo-di-carne.html',
  ],
  // Risotto agli spinaci
  [
    'https://ricette.giallozafferano.it/Risotto-agli-spinaci.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-con-spinaci-provola/',
  ],
  // Risotto aglio, olio e peperoncino
  [
    'https://www.cookaround.com/ricetta/Risotto-aglio-olio-e-peperoncino.html',
    'https://ricette.giallozafferano.it/Risotto-aglio-olio-e-peperoncino.html',
  ],
  // Risotto ai carciofi
  [
    'https://www.cookaround.com/ricetta/Risotto-ai-carciofi.html',
    'https://www.misya.info/ricetta/risotto-ai-carciofi-bimby.htm',
    'https://ricette.giallozafferano.it/Risotto-ai-carciofi.html',
  ],
  // Risotto ai frutti di mare
  [
    'https://www.cookaround.com/ricetta/risotto-ai-frutti-di-mare.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-alla-pescatora/',
    'https://www.cookaround.com/ricetta/Risotto-frutti-di-mare-e-zucchine.html',
    'https://ricette.giallozafferano.it/Riso-venere-ai-frutti-di-mare.html',
    'https://ricette.giallozafferano.it/Risotto-ai-frutti-di-mare.html',
    'https://www.misya.info/ricetta/risotto-ai-frutti-di-mare.htm',
    'https://www.melarossa.it/ricette/risotto-ai-frutti-di-mare/',
    'https://ricette.giallozafferano.it/Risotto-alla-pescatora.html',
  ],
  // Risotto al cavolfiore
  [
    'https://www.misya.info/ricetta/risotto-al-cavolfiore.htm',
    'https://ricette.giallozafferano.it/Pasta-al-forno-con-cavolfiori-e-salsiccia.html',
  ],
  // Risotto al melograno
  [
    'https://www.melarossa.it/ricette/per-categoria/risotto-al-melograno/',
    'https://www.misya.info/ricetta/risotto-al-melograno.htm',
    'https://ricette.giallozafferano.it/Risotto-alla-melagrana-e-crema-di-porri.html',
  ],
  // Risotto al nero di seppia
  [
    'https://www.melarossa.it/ricette/per-categoria/risotto-al-nero-seppia/',
    'https://ricette.giallozafferano.it/Risotto-al-nero-di-seppia.html',
  ],
  // Risotto al pomodoro
  [
    'https://www.misya.info/ricetta/risotto-al-pomodoro.htm',
    'https://ricette.giallozafferano.it/Risotto-al-pomodoro.html',
    'https://www.misya.info/ricetta/risoni-risottati.htm',
    'https://www.melarossa.it/ricette/per-categoria/risotto-al-pomodoro/',
    'prontooo://ricetta/risotto-pomodoro',
  ],
  // Risotto al radicchio
  [
    'https://ricette.giallozafferano.it/Risotto-al-radicchio.html',
    'https://ricette.giallozafferano.it/Risotto-speck-radicchio-e-caciocavallo.html',
    'https://ricette.giallozafferano.it/Risotto-alla-birra-con-radicchio-e-salsiccia.html',
    'https://ricette.giallozafferano.it/Risotto-con-radicchio-e-speck.html',
    'https://www.misya.info/ricetta/risotto-radicchio-e-salsiccia.htm',
  ],
  // Risotto al topinambur
  [
    'https://www.misya.info/ricetta/risotto-al-topinambur.htm',
    'https://www.melarossa.it/ricette/per-categoria/risotto-con-topinambur-funghi-nocciole-tostate/',
  ],
  // Risotto alla bolognese
  [
    'https://www.cookaround.com/ricetta/riso-con-carne-e-verdure.html',
    'prontooo://ricetta/pasta-ragu-manzo',
    'prontooo://ricetta/pasta-ragu-manzo-maiale',
  ],
  // Risotto alla crema di fagioli
  [
    'https://www.misya.info/ricetta/risotto-alla-crema-di-fagioli.htm',
    'https://www.misya.info/ricetta/riso-e-fagioli.htm',
    'https://ricette.giallozafferano.it/Riso-e-fagioli.html',
  ],
  // Risotto alla marinara con le seppie
  [
    'https://www.cookaround.com/ricetta/risotto-alla-marinara-con-le-seppie.html',
    'https://ricette.giallozafferano.it/Risotto-seppie-e-pomodoro.html',
    'https://www.cookaround.com/ricetta/risotto-allo-zafferano-con-seppie-e-pachino.html',
  ],
  // Risotto alla nduja
  [
    'https://www.misya.info/ricetta/risotto-alla-nduja.htm',
    'https://www.misya.info/ricetta/pasta-con-la-nduja.htm',
  ],
  // Risotto alla zucca
  [
    'https://www.melarossa.it/ricette/per-categoria/risotto-alla-zucca/',
    'https://www.misya.info/ricetta/risotto-zucca-e-salvia.htm',
    'https://ricette.giallozafferano.it/Risotto-cremoso-alla-zucca-e-quartirolo.html',
  ],
  // Risotto alle carote
  [
    'https://ricette.giallozafferano.it/Risotto-alle-carote.html',
    'https://www.misya.info/ricetta/risotto-alle-carote.htm',
  ],
  // Risotto alle melanzane
  [
    'https://ricette.giallozafferano.it/Risotto-alle-melanzane.html',
    'https://ricette.giallozafferano.it/Risotto-melanzane-e-pomodorini.html',
  ],
  // Risotto alle mele
  [
    'https://www.cookaround.com/ricetta/risotto-alle-mele.html',
    'https://www.melarossa.it/ricette/per-categoria/risotto-alle-mele/',
  ],
  // Risotto alle verdure
  [
    'https://ricette.giallozafferano.it/Risotto-alle-verdure.html',
    'https://www.cookaround.com/ricetta/penne-con-verdurine-spadellate.html',
    'https://ricette.giallozafferano.it/Bucatini-alla-Caruso.html',
  ],
  // Risotto allo zenzero
  [
    'https://www.misya.info/ricetta/risotto-allo-zenzero.htm',
    'https://www.misya.info/ricetta/risotto-alla-curcuma.htm',
    'https://ricette.giallozafferano.it/Risotto-affumicato.html',
    'https://www.misya.info/ricetta/risotto-allo-zafferano.htm',
  ],
  // Risotto birra e mortadella
  [
    'https://www.misya.info/ricetta/risotto-birra-e-mortadella.htm',
    'https://ricette.giallozafferano.it/Risotto-alla-birra-con-mortadella-e-fiori-di-zucca.html',
  ],
  // Risotto cacio e pepe
  [
    'https://www.misya.info/ricetta/risotto-cacio-e-pepe.htm',
    'https://ricette.giallozafferano.it/Risotto-cacio-e-pepe.html',
  ],
  // Risotto con astice
  [
    'https://www.cookaround.com/ricetta/risotto-all-astice.html',
    'https://www.cookaround.com/ricetta/risotto-con-astice.html',
  ],
  // Risotto con fiori di zucca
  [
    'https://www.melarossa.it/ricette/per-categoria/risotto-con-fiori-di-zucca/',
    'https://ricette.giallozafferano.it/Bucatini-con-fiori-di-zucca-guanciale-e-zafferano.html',
  ],
  // Risotto con il polpo
  [
    'https://www.misya.info/ricetta/risotto-con-il-polpo.htm',
    'https://www.misya.info/ricetta/risotto-crema-di-patate-e-polpo.htm',
  ],
  // Risotto con l'orata
  [
    'https://www.cookaround.com/ricetta/risotto-con-l-orata.html',
    'https://ricette.giallozafferano.it/Spaghetti-all-acqua-pazza.html',
  ],
  // Risotto con peperoni e rucola
  [
    'https://ricette.giallozafferano.it/Risotto-con-peperoni-e-rucola.html',
    'https://ricette.giallozafferano.it/Risotto-estivo.html',
  ],
  // Risotto con stracchino, pere e nocciole
  [
    'https://ricette.giallozafferano.it/Risotto-con-stracchino-pere-e-nocciole.html',
    'https://www.misya.info/ricetta/risotto-cacio-e-pere.htm',
    'https://ricette.giallozafferano.it/Risotto-taleggio-pere-e-noci.html',
    'https://ricette.giallozafferano.it/Risotto-mele-e-zola.html',
  ],
  // Risotto con zucca, castagne e zola
  [
    'https://ricette.giallozafferano.it/Risotto-con-zucca-castagne-e-zola.html',
    'https://ricette.giallozafferano.it/Pasta-con-zucca-castagne-e-tomino.html',
  ],
  // Risotto con zucchine e philadelphia
  [
    'https://www.misya.info/ricetta/risotto-con-zucchine-e-philadelphia.htm',
    'https://ricette.giallozafferano.it/Risotto-zucchine-e-stracchino.html',
  ],
  // Risotto con zucchine e salmone
  [
    'https://www.misya.info/ricetta/risotto-con-zucchine-e-salmone.htm',
    'https://ricette.giallozafferano.it/Insalata-di-riso-con-salmone-e-verdure.html',
    'https://ricette.giallozafferano.it/Fusilli-al-pesto-di-zucchine-con-salmone.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-zucchine-e-salmone/',
    'https://ricette.giallozafferano.it/Pasta-con-crema-di-salmone-e-zucchine.html',
    'prontooo://ricetta/pasta-salmone-zucchine',
    'https://www.cookaround.com/ricetta/Riso-venere-con-salmone-e-zucchine.html',
  ],
  // Risotto di campagna con fagioli
  [
    'https://www.cookaround.com/ricetta/risotto-di-campagna-con-fagioli.html',
    'https://www.cookaround.com/ricetta/zuppetta-verza-e-fagioli.html',
  ],
  // Risotto zucca e speck
  [
    'https://www.cookaround.com/ricetta/risotto-zucca-e-speck.html',
    'https://ricette.giallozafferano.it/Risotto-zucca-e-speck.html',
    'https://ricette.giallozafferano.it/Risotto-alla-zucca-con-robiola-e-pancetta-croccante.html',
    'https://www.melarossa.it/ricette/senza-glutine/quinoa-alla-zucca-pancetta-piacentina/',
  ],
  // Rotolo di spinaci e salmone
  [
    'https://www.cookaround.com/ricetta/Rotolo-di-spinaci-e-salmone.html',
    'https://ricette.giallozafferano.it/Rotolo-al-salmone-funghi-e-spinaci-saltati.html',
  ],
  // Rustici leccesi
  [
    'https://www.misya.info/ricetta/rustici-leccesi.htm',
    'https://www.cookaround.com/ricetta/rustici-leccesi.html',
  ],
  // Rusticini con i würstel
  [
    'https://www.misya.info/ricetta/rusticini-con-i-wurstel.htm',
    'https://www.misya.info/ricetta/torta-salata-ai-wurstel.htm',
  ],
  // Salmone alla limoncina
  [
    'https://ricette.giallozafferano.it/Salmone-alla-limoncina.html',
    'https://ricette.giallozafferano.it/Salmone-al-cartoccio-con-verdurine-miste.html',
  ],
  // Salmone alle erbe
  [
    'https://www.misya.info/ricetta/salmone-alle-erbe.htm',
    'https://www.misya.info/ricetta/salmone-in-padella-con-pomodorini.htm',
  ],
  // Salmone all’ananas
  [
    'https://www.misya.info/ricetta/salmone-all-ananas.htm',
    'https://www.cookaround.com/ricetta/salmone-all-ananas.html',
    'https://www.melarossa.it/ricette/per-categoria/spiedini-di-salmone-e-ananas/',
    'https://ricette.giallozafferano.it/Spiedini-di-ananas-e-salmone-al-limone.html',
  ],
  // Salmone in crosta di pistacchi
  [
    'https://ricette.giallozafferano.it/Salmone-in-crosta-di-pistacchi.html',
    'https://www.misya.info/ricetta/filetto-di-salmone-ai-pistacchi.htm',
  ],
  // Salsicce al sugo
  [
    'https://ricette.giallozafferano.it/Salsicce-al-sugo.html',
    'https://www.misya.info/ricetta/salsiccia-al-sugo.htm',
  ],
  // Salsiccia e patate al forno
  [
    'https://www.misya.info/ricetta/salsiccia-e-patate-al-forno.htm',
    'https://ricette.giallozafferano.it/Salsiccia-e-patate-alla-birra.html',
    'https://www.misya.info/ricetta/patate-con-salsiccia-e-scamorza.htm',
  ],
  // Sarde al forno
  [
    'https://ricette.giallozafferano.it/Sarde-al-forno.html',
    'prontooo://ricetta/sarde-forno',
    'https://ricette.giallozafferano.it/Sardine-alla-pizzaiola.html',
    'https://ricette.giallozafferano.it/Sarde-a-beccafico.html',
  ],
  // Sbriciolata di patate
  [
    'https://ricette.giallozafferano.it/Sbriciolata-di-patate.html',
    'https://ricette.giallozafferano.it/Tortino-di-patate-speck-e-taleggio.html',
    'https://ricette.giallozafferano.it/Sbriciolata-di-patate-e-salsiccia.html',
  ],
  // Scaloppine ai funghi
  [
    'https://www.melarossa.it/ricette/per-categoria/scaloppine-ai-funghi/',
    'https://www.misya.info/ricetta/scaloppine-ai-funghi.htm',
    'https://www.misya.info/ricetta/involtini-ai-funghi.htm',
    'https://ricette.giallozafferano.it/Scaloppine-ai-funghi-porcini.html',
    'https://ricette.giallozafferano.it/Scaloppine-al-vin-santo-con-zucca-e-funghi-misti.html',
  ],
  // Scaloppine al limone
  [
    'https://www.melarossa.it/ricette/per-categoria/scaloppine-di-vitella-al-limone/',
    'https://www.melarossa.it/ricette/per-categoria/scaloppine-di-maiale/',
    'https://ricette.giallozafferano.it/Scaloppine-allo-zafferano.html',
    'prontooo://ricetta/scaloppine-limone',
  ],
  // Scampi alla busara
  [
    'https://ricette.giallozafferano.it/Scampi-alla-busara.html',
    'https://ricette.giallozafferano.it/Gamberoni-al-guazzetto.html',
  ],
  // Scarola imbottita
  [
    'https://www.melarossa.it/ricette/per-categoria/scarola-imbottita/',
    'https://ricette.giallozafferano.it/Scarola-affogata.html',
    'prontooo://ricetta/scarola-olive',
  ],
  // Scottiglie di cinghiale
  [
    'https://www.cookaround.com/ricetta/scottiglie-di-cinghiale.html',
    'https://www.cookaround.com/ricetta/cinghiale-alla-cacciatora-ii.html',
  ],
  // Sedani con pomodori secchi e tonno
  [
    'https://www.cookaround.com/ricetta/sedani-con-pomodori-secchi-e-tonno.html',
    'https://www.misya.info/ricetta/pasta-fredda-con-tonno.htm',
    'https://www.misya.info/ricetta/pasta-tonno-e-olive.htm',
    'https://ricette.giallozafferano.it/Insalata-di-pasta-Mediterranea.html',
    'prontooo://ricetta/pasta-tonno-pomodorini',
    'https://www.melarossa.it/ricette/per-categoria/pasta-fredda-con-tonno/',
  ],
  // Seppie in umido
  [
    'prontooo://ricetta/seppie-pomodoro',
    'https://www.misya.info/ricetta/seppioline-in-umido.htm',
  ],
  // Seppie saltate con verdure
  [
    'https://www.melarossa.it/ricette/senza-glutine/seppie-saltate-verdure/',
    'https://ricette.giallozafferano.it/Seppioline-con-carciofi.html',
    'https://www.misya.info/ricetta/seppie-con-carciofi.htm',
    'https://www.melarossa.it/ricette/per-categoria/seppie-con-carciofi/',
  ],
  // Sformato di cavolfiore
  [
    'https://www.melarossa.it/ricette/per-categoria/sformato-di-cavolfiore/',
    'https://ricette.giallozafferano.it/Sformato-di-cavolfiore.html',
  ],
  // Sformato di funghi e patate
  [
    'https://www.cookaround.com/ricetta/sformato-di-funghi-e-patate.html',
    'https://ricette.giallozafferano.it/Sformato-di-patate-e-funghi.html',
  ],
  // Sformato di verdure al microonde
  [
    'https://ricette.giallozafferano.it/Sformato-di-verdure-al-microonde.html',
    'https://ricette.giallozafferano.it/Sformato-di-verdure.html',
    'https://www.cookaround.com/ricetta/sformato-di-verdure-1.html',
    'https://www.cookaround.com/ricetta/sformato-di-verdure-miste.html',
    'https://www.misya.info/ricetta/sformato-di-verdure.htm',
  ],
  // Sgombro al forno
  [
    'https://ricette.giallozafferano.it/Sgombro-al-forno.html',
    'https://www.cookaround.com/ricetta/sgombro-gratinato-forno-erbe.html',
  ],
  // Sogliola al vapore: veloce e saporita
  [
    'https://www.melarossa.it/ricette/per-categoria/sogliola-al-vapore-veloce-e-saporita/',
    'https://ricette.giallozafferano.it/Sogliola-allo-zafferano.html',
    'https://ricette.giallozafferano.it/Sogliola-alla-mugnaia.html',
    'prontooo://ricetta/sogliola-erbe',
  ],
  // Spaghetti al tonno
  [
    'https://ricette.giallozafferano.it/Spaghetti-al-tonno.html',
    'https://www.cookaround.com/ricetta/spaghetti-del-compatriota.html',
    'https://www.cookaround.com/ricetta/Spaghetti-alla-caprese-con-tonno.html',
  ],
  // Spaghetti alla piastra
  [
    'https://www.misya.info/ricetta/spaghetti-alla-piastra.htm',
    'prontooo://ricetta/noodles-pollo',
  ],
  // Spaghetti alla puttanesca
  [
    'https://www.misya.info/ricetta/spaghetti-alla-puttanesca.htm',
    'https://www.misya.info/ricetta/risotto-alla-puttanesca.htm',
  ],
  // Spaghetti alla robiola piselli e speck
  [
    'https://www.misya.info/ricetta/spaghetti-alla-robiola-piselli-e-speck.htm',
    'https://ricette.giallozafferano.it/Pasta-di-grano-saraceno-con-crema-di-pisellini-e-speck-croccante.html',
    'https://ricette.giallozafferano.it/Risotto-con-crema-di-piselli-e-guanciale.html',
    'https://ricette.giallozafferano.it/Risotto-piselli-crescenza-e-pancetta-croccante.html',
  ],
  // Spaghetti cacio pepe e pere
  [
    'https://www.cookaround.com/ricetta/Spaghetti-cacio-pepe-e-pere.html',
    'https://www.misya.info/ricetta/pasta-cacio-e-pere.htm',
    'https://www.misya.info/ricetta/pasta-con-funghi-pere-e-gorgonzola.htm',
  ],
  // Spaghetti col rancetto
  [
    'https://ricette.giallozafferano.it/Spaghetti-col-rancetto.html',
    'https://www.misya.info/ricetta/pasta-con-pancetta.htm',
    'https://ricette.giallozafferano.it/Pasta-con-pancetta.html',
    'https://www.cookaround.com/ricetta/Pasta-con-pomodorini-arrosto-e-pancetta.html',
    'https://ricette.giallozafferano.it/Bucatini-con-pomodorini-confit-e-pancetta.html',
  ],
  // Spaghetti con caponatina estiva
  [
    'https://ricette.giallozafferano.it/Spaghetti-con-caponatina-estiva.html',
    'https://ricette.giallozafferano.it/Basmati-con-caponata-di-verdure.html',
  ],
  // Spaghetti con le cozze
  [
    'https://www.melarossa.it/ricette/per-categoria/spaghetti-con-le-cozze/',
    'https://ricette.giallozafferano.it/Spaghetti-con-cozze-e-pomodorini.html',
    'https://ricette.giallozafferano.it/Spaghetti-con-le-cozze.html',
    'https://www.misya.info/ricetta/cozze-alla-tarantina.htm',
    'https://www.cookaround.com/ricetta/pici-con-salsa-di-pomodoro-al-forno-e-cozze.html',
  ],
  // Spaghetti di soia con vongole e pomodorini
  [
    'https://ricette.giallozafferano.it/Spaghetti-di-soia-con-vongole-e-pomodorini.html',
    'https://www.melarossa.it/ricette/per-categoria/spaghetti-alle-vongole/',
    'https://www.misya.info/ricetta/spaghetti-alle-vongole.htm',
    'https://www.misya.info/ricetta/spaghetti-alle-vongole-al-cartoccio.htm',
  ],
  // Spaghetti integrali con carciofi e mollica
  [
    'https://ricette.giallozafferano.it/Spaghetti-integrali-con-carciofi-e-mollica.html',
    'https://www.cookaround.com/ricetta/Pasta-con-carciofi-e-mandorle.html',
  ],
  // Spaghetti integrali e spinaci
  [
    'https://www.melarossa.it/ricette/per-categoria/spaghetti-integrali-e-spinaci/',
    'https://ricette.giallozafferano.it/Spaghetti-ricotta-e-spinaci.html',
    'https://www.melarossa.it/ricette/per-categoria/pasta-con-spinaci/',
    'prontooo://ricetta/pasta-ricotta-spinaci',
  ],
  // Spaghetti integrali terra e mare al cartoccio
  [
    'prontooo://ricetta/cous-cous-pesce-spada',
    'https://ricette.giallozafferano.it/Spaghetti-integrali-terra-e-mare-al-cartoccio.html',
    'https://ricette.giallozafferano.it/Pasta-pesce-spada-e-menta.html',
    'https://www.cookaround.com/ricetta/riso-venere-pesce-spada-e-caponatina.html',
  ],
  // Spaghetti rape e gorgonzola
  [
    'https://www.misya.info/ricetta/spaghetti-rape-e-gorgonzola.htm',
    'https://ricette.giallozafferano.it/Pasta-barbabietola-e-gorgonzola.html',
  ],
  // Spezzatino con patate e mele
  [
    'https://www.misya.info/ricetta/spezzatino-con-patate-e-mele.htm',
    'https://ricette.giallozafferano.it/Picchiapo.html',
    'https://www.cookaround.com/ricetta/Stufato-di-manzo-con-patate-e-limone.html',
  ],
  // Spezzatino con piselli
  [
    'https://www.misya.info/ricetta/spezzatino-con-piselli.htm',
    'https://www.cookaround.com/ricetta/Spezzatino-di-vitello-con-piselli-in-bianco.html',
    'https://ricette.giallozafferano.it/Spezzatino-con-piselli.html',
    'https://ricette.giallozafferano.it/Spezzatino-al-sugo-piccante-con-piselli-e-patate.html',
  ],
  // Spezzatino di capriolo
  [
    'https://www.cookaround.com/ricetta/spezzatino-di-capriolo-2.html',
    'https://www.cookaround.com/ricetta/capriolo-alla-salsa-di-mirtilli.html',
  ],
  // Spezzatino di carne con cipolle
  [
    'https://ricette.giallozafferano.it/Spezzatino-di-carne-con-cipolle.html',
    'prontooo://ricetta/spezzatino-carote',
  ],
  // Spezzatino di seitan e piselli
  [
    'https://www.melarossa.it/ricette/per-categoria/spezzatino-di-seitan-con-piselli/',
    'https://www.misya.info/ricetta/spezzatino-di-seitan-e-piselli.htm',
    'prontooo://ricetta/seitan-piselli',
  ],
  // Spezzatino di vitello coi funghi
  [
    'https://ricette.giallozafferano.it/Spezzatino-di-vitello-coi-funghi.html',
    'https://www.misya.info/ricetta/spezzatino-ai-funghi.htm',
  ],
  // Spiedini di gamberi
  [
    'https://www.misya.info/ricetta/spiedini-di-gamberi.htm',
    'prontooo://ricetta/gamberi-aglio-limone',
  ],
  // Spiedini di pesce
  [
    'https://www.melarossa.it/ricette/per-categoria/spiedini-di-pesce/',
    'https://www.cookaround.com/ricetta/spiedino-di-pesce-spada.html',
  ],
  // Spiedini di pollo con peperoni e ananas
  [
    'https://www.melarossa.it/ricette/per-categoria/spiedini-di-pollo-peperoni-ananas/',
    'https://www.misya.info/ricetta/pollo-allananas.htm',
    'https://ricette.giallozafferano.it/Pollo-in-salsa-agrodolce-con-peperoni-e-ananas.html',
  ],
  // Spiedini di pollo e verdure
  [
    'prontooo://ricetta/spiedini-pollo-verdure',
    'https://www.misya.info/ricetta/insalata-di-pollo-con-verdure-grigliate.htm',
  ],
  // Spigola al forno con patate
  [
    'prontooo://ricetta/spigola-patate',
    'https://www.cookaround.com/ricetta/orata-al-forno-con-patate-e-carciofi.html',
    'https://ricette.giallozafferano.it/Branzino-al-forno-con-patate-al-limone.html',
    'https://ricette.giallozafferano.it/Orata-in-umido-con-contorno-di-patate.html',
    'https://www.cookaround.com/ricetta/filetti-branzino-forno-patate-pomodorini.html',
    'https://www.cookaround.com/ricetta/orata-al-forno-con-patate-e-pomodorini-ciliegia.html',
    'https://www.cookaround.com/ricetta/orata-al-forno-con-patate-e-pomodorini-ciliegia-1.html',
    'https://ricette.giallozafferano.it/Branzino-agli-agrumi-con-patate-novelle-al-rosmarino-e-zucchine-prezzemolate.html',
  ],
  // Spinaci in padella
  [
    'https://ricette.giallozafferano.it/Spinaci-in-padella.html',
    'prontooo://ricetta/spinaci-saltati',
  ],
  // Straccetti di pollo al melograno
  [
    'https://www.misya.info/ricetta/straccetti-di-pollo-al-melograno.htm',
    'https://ricette.giallozafferano.it/Strisce-di-pollo-alla-melagrana.html',
  ],
  // Straccetti di pollo e peperoni
  [
    'prontooo://ricetta/pollo-peperoni',
    'https://ricette.giallozafferano.it/Pollo-ai-peperoni-alla-romana.html',
    'https://www.melarossa.it/ricette/per-categoria/pollo-con-peperoni/',
  ],
  // Straccetti rucola e pachino
  [
    'https://www.melarossa.it/ricette/per-categoria/straccetti-rucola-pomodorini-pachino/',
    'https://www.misya.info/ricetta/straccetti-pomodorini-e-rucola.htm',
    'prontooo://ricetta/manzo-rucola-pomodorini',
  ],
  // Strangolapreti alla trentina
  [
    'https://ricette.giallozafferano.it/Strangolapreti-alla-trentina.html',
    'https://ricette.giallozafferano.it/Canederli-agli-spinaci.html',
  ],
  // Strozzapreti al sugo di polpo
  [
    'https://ricette.giallozafferano.it/Strozzapreti-al-sugo-di-polpo.html',
    'https://ricette.giallozafferano.it/Pasta-con-polpo-alla-galiziana.html',
    'https://ricette.giallozafferano.it/Spaghetti-al-sugo-di-polpo.html',
    'https://www.cookaround.com/ricetta/Genovese-di-polpo.html',
    'https://ricette.giallozafferano.it/Spaghetti-alla-chitarra-con-ragu-di-polpo.html',
  ],
  // Tagliatelle ai funghi porcini
  [
    'https://www.misya.info/ricetta/tagliatelle-ai-funghi-porcini.htm',
    'https://ricette.giallozafferano.it/Risotto-giallo-ai-finferli.html',
    'https://www.cookaround.com/ricetta/Tagliatelle-ai-funghi.html',
    'https://www.cookaround.com/ricetta/Risotto-ai-funghi-porcini.html',
    'https://ricette.giallozafferano.it/Risotto-ai-porcini-e-zafferano.html',
    'https://ricette.giallozafferano.it/Pasta-con-i-funghi.html',
    'https://ricette.giallozafferano.it/Risotto-ai-funghi-porcini.html',
    'https://www.misya.info/ricetta/video-ricetta-risotto-ai-funghi.htm',
  ],
  // Tagliatelle al forno
  [
    'https://www.misya.info/ricetta/tagliatelle-al-forno.htm',
    'https://ricette.giallozafferano.it/Lasagne-con-prosciutto-e-spinaci.html',
    'https://ricette.giallozafferano.it/Pasticcio-di-mini-penne-con-prosciutto-e-mozzarella.html',
  ],
  // Tagliatelle al salmone
  [
    'https://www.melarossa.it/ricette/per-categoria/tagliatelle-al-salmone/',
    'https://www.misya.info/ricetta/gnocchi-al-salmone.htm',
    'https://ricette.giallozafferano.it/Tagliolini-al-salmone.html',
    'https://ricette.giallozafferano.it/Paccheri-al-salmone.html',
    'https://ricette.giallozafferano.it/Risotto-al-salmone-crema-di-robiola-e-semi-di-papavero.html',
    'https://ricette.giallozafferano.it/Risotto-al-salmone.html',
  ],
  // Tagliatelle all'anatra
  [
    'https://ricette.giallozafferano.it/Tagliatelle-all-anatra.html',
    'https://ricette.giallozafferano.it/Pappardelle-al-ragu-d-anatra.html',
  ],
  // Tagliatelle con cipollotti e salsiccia
  [
    'https://ricette.giallozafferano.it/Tagliatelle-con-cipollotti-e-salsiccia.html',
    'https://www.misya.info/ricetta/paccheri-crema-di-parmigiano-e-salsiccia.htm',
    'https://ricette.giallozafferano.it/Pappardelle-rustiche-con-salsiccia-e-porri.html',
    'https://www.melarossa.it/ricette/per-categoria/gricia-alla-toscana/',
  ],
  // Tagliatelle con zucca e porcini
  [
    'https://www.misya.info/ricetta/pasticcio-di-tagliatelle-con-zucca-e-porcini.htm',
    'https://www.melarossa.it/ricette/per-categoria/risotto-con-zucca-e-porcini/',
    'https://www.misya.info/ricetta/risotto-alla-zucca-con-funghi-e-taleggio.htm',
  ],
  // Tagliatelle nere con seppie e carciofi
  [
    'https://www.cookaround.com/ricetta/tagliatelle-nere-con-seppie-e-carciofi.html',
    'https://www.cookaround.com/ricetta/Maltagliati-di-grano-saraceno-con-seppie-e-carciofi.html',
    'https://www.misya.info/ricetta/strascinati-seppioline-gamberi-e-carciofi.htm',
  ],
  // Tagliatelle spillo e crema di piselli
  [
    'https://www.cookaround.com/ricetta/tagliatelle-spillo-e-crema-di-piselli.html',
    'https://www.misya.info/ricetta/tagliatelle-di-calamari.htm',
    'https://ricette.giallozafferano.it/Risotto-menta-piselli-e-calamari.html',
  ],
  // Tagliolini con gamberi e lemongrass
  [
    'https://ricette.giallozafferano.it/Tagliolini-con-gamberi-e-lemongrass.html',
    'https://www.misya.info/ricetta/risotto-ai-gamberi.htm',
    'https://ricette.giallozafferano.it/Risotto-alle-mazzancolle.html',
    'https://www.cookaround.com/ricetta/Risotto-con-le-mazzancolle.html',
    'https://ricette.giallozafferano.it/Risotto-ai-gamberi.html',
  ],
  // Tartare di manzo
  [
    'https://www.melarossa.it/ricette/ultime-dalla-cucina/tartare-di-manzo/',
    'https://ricette.giallozafferano.it/Tartare-di-manzo.html',
  ],
  // Teglia di patate, riso e cozze
  [
    'https://www.cookaround.com/ricetta/teglia-di-patate-riso-e-cozze.html',
    'https://www.misya.info/ricetta/tiella-riso-patate-e-cozze.htm',
  ],
  // Temaki
  [
    'https://www.melarossa.it/ricette/per-categoria/temaki/',
    'https://ricette.giallozafferano.it/Temaki-di-salmone.html',
  ],
  // Tempeh alle verdure
  [
    'https://ricette.giallozafferano.it/Tempeh-alle-verdure.html',
    'prontooo://ricetta/tempeh-verdure',
  ],
  // Testina di agnello al forno
  [
    'https://www.cookaround.com/ricetta/Testina-di-agnello-al-forno.html',
    'https://www.cookaround.com/ricetta/agnello-alla-contadina.html',
    'https://www.cookaround.com/ricetta/Cosciotto-di-agnello-al-forno.html',
    'https://ricette.giallozafferano.it/Costolette-d-agnello-al-forno.html',
    'https://www.cookaround.com/ricetta/agnello-con-le-patate-al-forno.html',
  ],
  // Tofu con peperoni
  [
    'https://ricette.giallozafferano.it/Tofu-con-peperoni.html',
    'prontooo://ricetta/tofu-strapazzato',
  ],
  // Torta salata alla verza
  [
    'https://ricette.giallozafferano.it/Torta-salata-alla-verza.html',
    'https://www.cookaround.com/ricetta/Torta-salata-con-verza-patate-e-formaggio.html',
  ],
  // Torta salata con broccoli
  [
    'https://ricette.giallozafferano.it/Torta-salata-con-broccoli.html',
    'https://www.misya.info/ricetta/torta-salata-ai-broccoli.htm',
  ],
  // Torta salata con carciofi
  [
    'https://www.melarossa.it/ricette/per-categoria/torta-salata-light-ai-carciofi/',
    'https://www.melarossa.it/ricette/per-categoria/torta-salata-con-carciofi/',
    'https://www.misya.info/ricetta/torta-salata-ai-carciofi.htm',
  ],
  // Torta salata con cavolfiore romanesco e patate
  [
    'https://ricette.giallozafferano.it/Torta-salata-con-cavolfiore-romanesco-e-patate.html',
    'https://www.misya.info/ricetta/torta-salata-al-cavolfiore.htm',
  ],
  // Torta salata con patate e prosciutto
  [
    'https://www.misya.info/ricetta/torta-salata-con-patate-e-prosciutto.htm',
    'https://www.misya.info/ricetta/torta-salata-patate-e-speck.htm',
    'https://ricette.giallozafferano.it/Torta-salata-con-speck-e-patate.html',
    'https://ricette.giallozafferano.it/Torta-salata-con-patate-e-mortadella.html',
  ],
  // Torta salata con peperoni e zafferano
  [
    'https://ricette.giallozafferano.it/Torta-salata-con-peperoni-e-zafferano.html',
    'https://ricette.giallozafferano.it/Torta-salata-peperoni-e-ricotta.html',
    'https://ricette.giallozafferano.it/Torta-salata-con-peperoni-e-formaggio.html',
    'https://www.misya.info/ricetta/torta-salata-peperoni-e-patate.htm',
  ],
  // Torta salata di cavolo nero e ricotta
  [
    'https://www.cookaround.com/ricetta/Torta-salata-di-cavolo-nero-e-ricotta.html',
    'https://www.misya.info/ricetta/quiche-agli-spinaci.htm',
  ],
  // Torta salata funghi e patate
  [
    'https://ricette.giallozafferano.it/Torta-salata-funghi-e-patate.html',
    'https://ricette.giallozafferano.it/Torta-salata-ai-funghi-e-radicchio.html',
    'https://ricette.giallozafferano.it/Mini-quiche-ai-funghi-porri-e-prosciutto.html',
    'https://www.misya.info/ricetta/torta-salata-ai-funghi.htm',
  ],
  // Torta salata in padella
  [
    'https://www.misya.info/ricetta/torta-salata-in-padella.htm',
    'https://www.misya.info/ricetta/torta-salata-con-zucchine-e-speck.htm',
    'https://www.melarossa.it/ricette/per-categoria/torta-salata-zucchina-e-speck/',
    'https://ricette.giallozafferano.it/Girelle-di-sfoglia-con-zucchine-e-prosciutto.html',
  ],
  // Torta salata porri e patate
  [
    'https://www.melarossa.it/ricette/per-categoria/quiche-di-porri-e-patate/',
    'https://www.cookaround.com/ricetta/miniquiche-ai-porri.html',
  ],
  // Torta salata ratatouille
  [
    'https://ricette.giallozafferano.it/Torta-salata-ratatouille.html',
    'https://www.misya.info/ricetta/torta-salata-alle-verdure.htm',
  ],
  // Torta salata ricotta e spinaci
  [
    'https://www.misya.info/ricetta/torta-salata-ricotta-e-spinaci.htm',
    'https://ricette.giallozafferano.it/Rustico-ricotta-e-spinaci.html',
    'https://ricette.giallozafferano.it/Torta-salata-di-Natale.html',
    'https://ricette.giallozafferano.it/Burek-con-spinaci-e-ricotta.html',
    'https://ricette.giallozafferano.it/Torta-salata-agli-spinaci.html',
  ],
  // Torta salata zucca e mozzarella
  [
    'https://ricette.giallozafferano.it/Torta-salata-zucca-e-mozzarella.html',
    'https://www.cookaround.com/ricetta/Torta-salata-di-zucca.html',
  ],
  // Trippa alla Fiorentina
  [
    'https://ricette.giallozafferano.it/Trippa-alla-Fiorentina.html',
    'https://www.cookaround.com/ricetta/trippa-alla-romana.html',
  ],
  // Trofie con salsiccia e zucca al forno
  [
    'https://ricette.giallozafferano.it/Trofie-con-salsiccia-e-zucca-al-forno.html',
    'https://www.cookaround.com/ricetta/Pasta-al-forno-con-zucca-salsiccia-e-Taleggio.html',
  ],
  // Trofie zucchine e cozze
  [
    'https://www.misya.info/ricetta/fusilli-zucchine-e-cozze.htm',
    'prontooo://ricetta/pasta-vongole-zucchine',
    'https://ricette.giallozafferano.it/Pasta-con-zucchine-cozze-e-pecorino.html',
  ],
  // Udon con verdure
  [
    'https://ricette.giallozafferano.it/Udon-con-verdure.html',
    'https://www.melarossa.it/ricette/per-categoria/spaghetti-di-soia-con-verdure/',
    'https://www.misya.info/ricetta/spaghetti-di-soia.htm',
  ],
  // Uova ripiene di cous cous
  [
    'https://www.misya.info/ricetta/uova-ripiene-di-cous-cous.htm',
    'https://www.cookaround.com/ricetta/Uova-ripiene-di-cous-cous-e-verdure.html',
  ],
  // Uova strapazzate al pomodoro
  [
    'https://ricette.giallozafferano.it/Uova-strapazzate-al-pomodoro.html',
    'prontooo://ricetta/uova-pomodoro',
  ],
  // Uramaki
  [
    'https://ricette.giallozafferano.it/Uramaki.html',
    'https://www.melarossa.it/ricette/per-categoria/uramaki/',
  ],
  // Vellutata di asparagi
  [
    'https://www.misya.info/ricetta/vellutata-di-asparagi.htm',
    'https://ricette.giallozafferano.it/Vellutata-di-asparagi-e-patate-con-crostini.html',
    'https://www.cookaround.com/ricetta/Vellutata-di-asparagi.html',
  ],
  // Vellutata di barbabietola rossa
  [
    'https://www.cookaround.com/ricetta/Vellutata-di-barbabietola-rossa.html',
    'https://www.misya.info/ricetta/vellutata-di-barbabietola.htm',
  ],
  // Vellutata di carciofi
  [
    'https://www.misya.info/ricetta/vellutata-di-carciofi.htm',
    'https://ricette.giallozafferano.it/Vellutata-di-carciofi-e-porri.html',
  ],
  // Vellutata di carote
  [
    'https://www.melarossa.it/ricette/per-categoria/vellutata-di-carote/',
    'https://www.misya.info/ricetta/vellutata-di-carote.htm',
    'https://ricette.giallozafferano.it/Vellutata-di-carote-alla-cannella.html',
  ],
  // Vellutata di cavolfiore
  [
    'https://www.melarossa.it/ricette/per-categoria/vellutata-di-cavolfiore/',
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-cavolfiore/',
    'https://www.misya.info/ricetta/vellutata-di-cavolfiore.htm',
  ],
  // Vellutata di ceci con sautè di cozze e vongole
  [
    'https://ricette.giallozafferano.it/Vellutata-di-ceci-con-saute-di-cozze-e-vongole.html',
    'https://ricette.giallozafferano.it/Crema-di-ceci-con-gamberi-vongole-e-pastinaca.html',
  ],
  // Vellutata di funghi porcini
  [
    'https://www.misya.info/ricetta/vellutata-di-funghi-porcini.htm',
    'https://www.misya.info/ricetta/zuppa-di-funghi.htm',
    'https://ricette.giallozafferano.it/Zuppa-di-funghi.html',
  ],
  // Vellutata di piselli bimby
  [
    'https://www.misya.info/ricetta/vellutata-di-piselli-bimby.htm',
    'https://www.misya.info/ricetta/vellutata-di-piselli.htm',
    'https://ricette.giallozafferano.it/Vellutata-di-piselli-alla-menta.html',
    'https://ricette.giallozafferano.it/Vellutata-di-piselli-con-occhietti.html',
    'https://ricette.giallozafferano.it/Vellutata-di-piselli-e-patate-con-briciole-di-tonno.html',
  ],
  // Verdure in friggitrice ad aria
  [
    'https://www.cookaround.com/ricetta/Verdure-in-friggitrice-ad-aria.html',
    'https://www.misya.info/ricetta/verdure-al-forno.htm',
  ],
  // Verza e patate
  [
    'https://ricette.giallozafferano.it/Verza-e-patate.html',
    'https://www.misya.info/ricetta/verza-e-patate.htm',
  ],
  // Verza e salsiccia
  [
    'https://www.misya.info/ricetta/verza-e-salsiccia.htm',
    'https://ricette.giallozafferano.it/Verza-patate-e-salsiccia.html',
    'https://www.misya.info/ricetta/involtini-di-verza.htm',
    'https://www.cookaround.com/ricetta/Involtini-di-verza-con-salsiccia-e-patate.html',
  ],
  // Verza stufata
  [
    'https://www.misya.info/ricetta/verza-stufata.htm',
    'https://ricette.giallozafferano.it/Verza-in-padella.html',
    'prontooo://ricetta/verza-stufata',
  ],
  // Zucca in padella
  [
    'https://www.melarossa.it/ricette/per-categoria/zucca-in-padella/',
    'https://www.misya.info/ricetta/zucca-al-rosmarino.htm',
    'prontooo://ricetta/zucca-forno',
  ],
  // Zucchine al forno
  [
    'https://ricette.giallozafferano.it/Zucchine-al-forno.html',
    'https://ricette.giallozafferano.it/Zucchine-al-forno-facili-e-veloci.html',
    'https://www.misya.info/ricetta/zucchine-al-forno.htm',
    'https://ricette.giallozafferano.it/Zucchine-al-forno-con-pangrattato-e-Parmigiano.html',
  ],
  // Zucchine alla piastra con menta
  [
    'prontooo://ricetta/zucchine-piastra',
    'https://ricette.giallozafferano.it/Zucchine-grigliate.html',
  ],
  // Zucchine alla sorrentina
  [
    'https://ricette.giallozafferano.it/Zucchine-alla-sorrentina.html',
    'https://www.misya.info/ricetta/zucchine-ripiene-vegetariane.htm',
  ],
  // Zucchine croccanti
  [
    'https://ricette.giallozafferano.it/Zucchine-croccanti.html',
    'https://www.misya.info/ricetta/chips-di-zucchine.htm',
  ],
  // Zucchine in agrodolce
  [
    'https://ricette.giallozafferano.it/Zucchine-in-agrodolce.html',
    'https://www.misya.info/ricetta/zucchine-in-agrodolce.htm',
    'https://www.melarossa.it/ricette/per-categoria/zucchine-alla-scapece/',
    'https://www.misya.info/ricetta/zucchine-in-carpione.htm',
  ],
  // Zucchine trifolate in padella
  [
    'https://ricette.giallozafferano.it/Zucchine-trifolate.html',
    'https://www.misya.info/ricetta/zucchine-trifolate.htm',
    'https://ricette.giallozafferano.it/Zucchine-in-padella-sfiziose-con-cipolla.html',
    'prontooo://ricetta/zucchine-trifolate',
  ],
  // Zuppa di cavolo
  [
    'prontooo://ricetta/zuppa-ceci-patate',
    'https://www.cookaround.com/ricetta/zuppa-di-cavolo.html',
    'https://ricette.giallozafferano.it/Zuppa-di-cavolo-nero.html',
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-cavolo-nero/',
    'https://ricette.giallozafferano.it/Zuppa-di-cavolo-nero-e-ceci.html',
  ],
  // Zuppa di ceci
  [
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-ceci-al-rosmarino/',
    'https://ricette.giallozafferano.it/Zuppa-di-ceci-al-microonde.html',
  ],
  // Zuppa di fagioli e porcini
  [
    'https://www.cookaround.com/ricetta/zuppa-di-fagioli-e-porcini.html',
    'https://www.misya.info/ricetta/zuppa-di-funghi-e-fagioli.htm',
  ],
  // Zuppa di fave fresche
  [
    'https://www.cookaround.com/ricetta/zuppa-di-fave-fresche.html',
    'https://www.misya.info/ricetta/zuppa-di-fave.htm',
  ],
  // Zuppa di lenticchie con patate
  [
    'https://www.cookaround.com/ricetta/lenticchie-con-patate.html',
    'https://www.cookaround.com/ricetta/Zuppa-di-lenticchie-con-patate.html',
    'https://www.misya.info/ricetta/zuppa-di-lenticchie-bimby.htm',
    'https://www.misya.info/ricetta/vellutata-di-lenticchie-bimby.htm',
    'https://www.cookaround.com/ricetta/vellutata-di-lenticchie-e-patate.html',
    'https://www.misya.info/ricetta/zuppa-di-lenticchie-e-patate.htm',
    'prontooo://ricetta/zuppa-lenticchie-rosse',
    'https://www.misya.info/ricetta/vellutata-di-lenticchie.htm',
  ],
  // Zuppa di miso: il comfort food giapponese pronto in pochi minuti
  [
    'https://www.cookaround.com/ricetta/Zuppa-di-miso.html',
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-miso/',
  ],
  // Zuppa di patate
  [
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-patate/',
    'https://www.misya.info/ricetta/zuppa-di-patate.htm',
    'https://www.misya.info/ricetta/pasta-e-patate.htm',
    'https://www.cookaround.com/ricetta/Zuppa-di-patate-rustica.html',
  ],
  // Zuppa di patate, porri e porcini
  [
    'https://www.melarossa.it/ricette/per-categoria/zuppa-di-patate-porri-e-porcini/',
    'https://www.misya.info/ricetta/vellutata-di-porri.htm',
    'https://ricette.giallozafferano.it/Crema-di-porri-e-patate-con-pancetta.html',
    'https://www.melarossa.it/ricette/per-categoria/vichyssoise/',
  ],
  // Zuppa di riso e ceci
  [
    'https://ricette.giallozafferano.it/Zuppa-di-riso-e-ceci.html',
    'https://www.cookaround.com/ricetta/Zuppa-di-ceci-funghi-e-patate.html',
    'https://www.cookaround.com/ricetta/Zuppa-di-ceci-con-funghi-e-patate-cremosa.html',
    'https://www.cookaround.com/ricetta/zuppa-di-ceci-e-funghi.html',
  ],
  // pasta al tonno in bianco
  [
    'https://www.melarossa.it/ricette/pasta-al-tonno-in-bianco/',
    'https://www.misya.info/ricetta/pasta-con-tonno.htm',
    'https://www.misya.info/ricetta/pasta-tonno-e-limone.htm',
  ],
]

/** Basi, brodi, ragu', conserve, e le spiegazioni di come si cuoce una cosa. */
export const NON_SONO_PIATTI: string[] = [
  'https://ricette.giallozafferano.it/Alberelli-di-pasta.html', // Alberelli di pasta decorativi facili
  'https://ricette.giallozafferano.it/Arancini-di-Carnevale.html', // Arancini di Carnevale
  'https://ricette.giallozafferano.it/Benderniki.html', // Benderniki
  'https://ricette.giallozafferano.it/Biscotti-agli-spinaci-con-crema-al-salmone.html', // Biscotti agli spinaci con crema al salmone
  'https://www.melarossa.it/ricette/per-categoria/biscotti-integrali-di-farro-e-mandorle/', // Biscotti integrali di farro e mandorle con confettura
  'https://ricette.giallozafferano.it/Brodo-di-Carne.html', // Brodo di carne
  'https://www.cookaround.com/ricetta/succhetto-in-brodo-di-pesce.html', // Brodo di pesce
  'https://www.cookaround.com/ricetta/Brodo-di-pesce.html', // Brodo di pesce
  'https://www.melarossa.it/ricette/per-categoria/brodo-di-pollo/', // Brodo di pollo
  'https://ricette.giallozafferano.it/Brodo-di-prosciutto-crudo.html', // Brodo di prosciutto crudo
  'https://www.melarossa.it/ricette/per-categoria/bugie-ripiene/', // Bugie ripiene di Carnevale
  'https://ricette.giallozafferano.it/Calzone-dolce-di-cipolla.html', // Calzone dolce di cipolla
  'https://www.misya.info/ricetta/carciofi-marinati.htm', // Carciofi marinati
  'https://ricette.giallozafferano.it/Carciofi-sott-olio.html', // Carciofi sott'olio
  'https://www.melarossa.it/ricette/per-categoria/casatiello-napoletano/', // Casatiello napoletano senza strutto
  'https://ricette.giallozafferano.it/Chiacchiere-di-Carnevale-fritte-al-forno-e-ripiene.html', // Chiacchiere di Carnevale: fritte, al forno e ripiene
  'https://ricette.giallozafferano.it/Come-tirare-la-sfoglia.html', // Come tirare la sfoglia
  'https://ricette.giallozafferano.it/Crostata-al-farro-e-ciliegie.html', // Crostata al farro e ciliegie
  'https://www.melarossa.it/ricette/senza-glutine/danubio-salato-senza-glutine-e-lattosio/', // Danubio salato senza glutine e lattosio
  'https://www.misya.info/ricetta/farfalle-di-pasta-fresca.htm', // Farfalle di pasta fresca
  'https://ricette.giallozafferano.it/Fettuccine-Alfredo.html', // Fettuccine Alfredo
  'https://ricette.giallozafferano.it/Fondo-bruno-di-vitello.html', // Fondo bruno di vitello
  'https://ricette.giallozafferano.it/Frittelle-di-carnevale.html', // Frittelle di Carnevale
  'https://www.cookaround.com/ricetta/frittelle-dolci.html', // Frittelle di Carnevale veloci e morbidissime
  'https://www.misya.info/ricetta/frollini-di-carneval.htm', // Frollini di carnevale
  'https://www.melarossa.it/ricette/per-categoria/fumetto-di-pesce/', // Fumetto di pesce
  'https://www.misya.info/ricetta/fumetto-di-pesce.htm', // Fumetto di pesce
  'https://www.misya.info/ricetta/gnocchi-al-mascarpone.htm', // Gnocchi al mascarpone
  'https://www.misya.info/ricetta/gnocchi-alla-vaniglia.htm', // Gnocchi alla vaniglia
  'https://www.cookaround.com/ricetta/gnocchi-di-patate-facili.html', // Gnocchi di patate
  'https://ricette.giallozafferano.it/Gyros.html', // Gyros
  'https://www.misya.info/ricetta/muffin-salati-al-tonno.htm', // Muffin salati al tonno
  'https://www.misya.info/ricetta/pasta-choux-o-pasta-bigne.htm', // Pasta choux ( o pasta bignè)
  'https://ricette.giallozafferano.it/Pasta-per-choux.html', // Pasta choux (bignè)
  'https://www.cookaround.com/ricetta/Pasta-per-strudel.html', // Pasta per strudel
  'https://www.cookaround.com/ricetta/pasta-tirata-per-strudel-1.html', // Pasta per strudel
  'https://www.cookaround.com/ricetta/pasta-rasa-reggiana.html', // Pasta rasa reggiana
  'https://www.cookaround.com/ricetta/pasta-sigaretta.html', // Pasta sigaretta
  'https://ricette.giallozafferano.it/Pasta-verde-agli-spinaci.html', // Pasta verde agli spinaci
  'https://www.misya.info/ricetta/paste-di-meliga.htm', // Paste di meliga
  'https://ricette.giallozafferano.it/Paste-di-meliga.html', // Paste di meliga
  'https://ricette.giallozafferano.it/Pastella-per-fritti.html', // Pastella per fritti
  'https://www.misya.info/ricetta/pastella-per-fritti.htm', // Pastella per fritti
  'https://ricette.giallozafferano.it/Pastieri-ragusani.html', // Pastieri ragusani
  'https://www.misya.info/ricetta/pesto-di-prezzemolo.htm', // Pesto di prezzemolo
  'https://www.misya.info/ricetta/pesto-di-spinaci.htm', // Pesto di spinaci
  'https://ricette.giallozafferano.it/Piadina-Tirolo.html', // Piadina Tirolo
  'https://www.melarossa.it/ricette/senza-glutine/piadine-con-insalata-light/', // Piadine con insalata e sottaceti, light e ricche di gusto
  'https://www.misya.info/ricetta/pignolata-messinese.htm', // Pignolata messinese
  'https://ricette.giallozafferano.it/Pizza-fritta-con-mortadella-e-fiordilatte.html', // Pizza fritta con mortadella e fiordilatte
  'https://www.misya.info/ricetta/polpette-di-pastina.htm', // Polpette di pastina
  'https://www.misya.info/ricetta/preparato-per-risotto-ai-funghi.htm', // Preparato per risotto ai funghi
  'https://www.misya.info/ricetta/preparato-per-zuppa-di-legumi.htm', // Preparato per zuppa di legumi
  'https://www.misya.info/ricetta/ragu-bianco-di-soia.htm', // Ragù bianco di soia
  'https://www.misya.info/ricetta/ragu-di-agnello.htm', // Ragù di agnello
  'https://www.cookaround.com/ricetta/Ragu-di-carne-mista-Bimby.html', // Ragù di carne mista Bimby
  'https://ricette.giallozafferano.it/Ragu-di-cinghiale.html', // Ragù di cinghiale
  'https://www.misya.info/ricetta/ragu-di-cinghiale.htm', // Ragù di cinghiale
  'https://ricette.giallozafferano.it/Ragu-di-coniglio.html', // Ragù di coniglio
  'https://www.misya.info/ricetta/ragu-di-salsiccia.htm', // Ragù di salsiccia
  'https://www.misya.info/ricetta/ragu-di-tofu.htm', // Ragù di tofu
  'https://www.misya.info/ricetta/ravioli-di-carnevale.htm', // Ravioli di carnevale
  'https://www.cookaround.com/ricetta/Ravioli-di-Carnevale-al-forno.html', // Ravioli di Carnevale al forno
  'https://www.misya.info/ricetta/ravioli-dolci-rumeni.htm', // Ravioli dolci rumeni
  'https://www.melarossa.it/ricette/per-categoria/riso-al-latte/', // Riso al latte
  'https://ricette.giallozafferano.it/Riso-per-sushi.html', // Riso per sushi: come cucinarlo e quale scegliere
  'https://www.cookaround.com/ricetta/salame-di-castagne-1.html', // Salame di castagne
  'https://ricette.giallozafferano.it/Salsa-alla-pancetta-affumicata.html', // Salsa alla pancetta affumicata
  'https://www.cookaround.com/ricetta/salsicce-nere.html', // Salsicce nere
  'https://ricette.giallozafferano.it/Scialatielli.html', // Scialatielli
  'https://www.misya.info/ricetta/scialatielli.htm', // Scialatielli
  'https://www.melarossa.it/ricette/senza-glutine/tagliatelle-con-farina-di-castagne/', // Tagliatelle di castagne
  'https://www.melarossa.it/ricette/per-categoria/tagliatelle-fatte-in-casa/', // Tagliatelle fatte in casa
  'https://ricette.giallozafferano.it/Tagliolini-al-limone.html', // Tagliolini al limone
  'https://www.misya.info/ricetta/tortelli-di-carnevale.htm', // Tortelli di carnevale
  'https://www.misya.info/ricetta/zeppole-sarde.htm', // Zeppole sarde
  'https://www.melarossa.it/ricette/per-categoria/zuppa-imperiale/', // Zuppa imperiale
]

/** Si parte dalla farina: l'impasto, la sfoglia, il ripieno da chiudere. */
export const PASTA_FATTA_IN_CASA: string[] = [
  'https://ricette.giallozafferano.it/Bigoli-in-salsa.html', // Bigoli in salsa
  'https://ricette.giallozafferano.it/Bigoli-in-salsa-di-peperoni-rossi.html', // Bigoli in salsa di peperoni rossi
  'https://ricette.giallozafferano.it/Cannelloni.html', // Cannelloni
  'https://ricette.giallozafferano.it/Cannelloni-alle-melanzane.html', // Cannelloni alle melanzane
  'https://www.cookaround.com/ricetta/Cannelloni-con-ricotta-e-spinaci.html', // Cannelloni con ricotta e spinaci
  'https://ricette.giallozafferano.it/Cannelloni-giallo-oro.html', // Cannelloni giallo oro
  'https://ricette.giallozafferano.it/Cannelloni-ripieni-di-ragu-di-carciofi-e-salsiccia.html', // Cannelloni ripieni di ragù di carciofi e salsiccia
  'https://ricette.giallozafferano.it/Cappellacci-con-verza-e-formaggio.html', // Cappellacci con verza e formaggio
  'https://ricette.giallozafferano.it/Cappellacci-di-patate-con-fonduta-di-taleggio.html', // Cappellacci di patate con fonduta di taleggio
  'https://www.cookaround.com/ricetta/caramelle-di-pasta-ripiene-di-seppie.html', // Caramelle di pasta ripiene di seppie
  'https://www.misya.info/ricetta/casoncelli.htm', // Casoncelli
  'https://www.misya.info/ricetta/casoncelli-prosciutto-e-fichi.htm', // Casoncelli prosciutto e fichi
  'https://ricette.giallozafferano.it/Cavatelli-con-salsiccia-e-fiori-di-zucca.html', // Cavatelli con salsiccia e fiori di zucca
  'https://ricette.giallozafferano.it/Crescia-sfogliata.html', // Crescia sfogliata
  'https://ricette.giallozafferano.it/Crespelle-farcite-al-forno.html', // Crespelle farcite al forno
  'https://www.melarossa.it/ricette/senza-glutine/crepes-di-ceci-con-zucca/', // Crêpes di ceci con zucca
  'https://www.melarossa.it/ricette/culurgiones/', // Culurgiones
  'https://ricette.giallozafferano.it/Fagottini-pizzicati-alla-zucca-e-pecorino-di-fossa.html', // Fagottini pizzicati alla zucca e pecorino di fossa
  'https://ricette.giallozafferano.it/Fagottino-di-pasta-fresca-al-salmone-toma-e-radicchio-su-crema-di-patate.html', // Fagottino di pasta fresca al salmone, toma e radicchio su crema di patate
  'https://www.cookaround.com/ricetta/farfalle-con-i-piselli.html', // Farfalle con i piselli
  'https://ricette.giallozafferano.it/Girelle-di-pasta-agli-spinaci.html', // Girelle di pasta agli spinaci
  'https://ricette.giallozafferano.it/Gnocchetti-al-nero-di-seppia-con-ragu-di-seppie.html', // Gnocchetti al nero di seppia con ragù di seppie
  'https://ricette.giallozafferano.it/Gnocchetti-di-barbabietola-su-fonduta-di-taleggio.html', // Gnocchetti di barbabietola su fonduta di taleggio
  'https://ricette.giallozafferano.it/Gnocchetti-di-spinaci-in-salsa-di-taleggio.html', // Gnocchetti di spinaci in salsa di taleggio
  'https://ricette.giallozafferano.it/Gnocchi-al-nero-di-seppia.html', // Gnocchi al nero di seppia
  'https://www.melarossa.it/ricette/per-categoria/gnocchi-con-ragu-vegetale/', // Gnocchi all'acqua
  'https://ricette.giallozafferano.it/Gnocchi-alla-mediterranea.html', // Gnocchi alla mediterranea
  'https://ricette.giallozafferano.it/Gnocchi-alle-ortiche.html', // Gnocchi alle ortiche
  'https://ricette.giallozafferano.it/Gnocchi-cacio-e-pepe-con-carciofi-croccanti.html', // Gnocchi cacio e pepe con carciofi croccanti
  'https://ricette.giallozafferano.it/Gnocchi-con-crema-di-asiago.html', // Gnocchi con crema di asiago
  'https://ricette.giallozafferano.it/Gnocchi-con-crema-di-broccoli-e-gorgonzola.html', // Gnocchi con crema di broccoli e gorgonzola
  'https://ricette.giallozafferano.it/Gnocchi-con-crema-di-zucchine.html', // Gnocchi con crema di zucchine
  'https://ricette.giallozafferano.it/Gnocchi-con-funghi-e-provola.html', // Gnocchi con funghi e provola
  'https://ricette.giallozafferano.it/Gnocchi-con-gamberi-e-stracciatella.html', // Gnocchi con gamberi e stracciatella
  'https://ricette.giallozafferano.it/Gnocchi-con-pesto-di-erbette.html', // Gnocchi con pesto di erbette
  'https://ricette.giallozafferano.it/Gnocchi-con-sugo-di-rana-pescatrice.html', // Gnocchi con sugo di rana pescatrice
  'https://ricette.giallozafferano.it/Gnocchi-con-verdure-di-stagione-e-tonno.html', // Gnocchi con verdure di stagione e tonno
  'https://www.misya.info/ricetta/gnocchi-di-carote.htm', // Gnocchi di carote
  'https://ricette.giallozafferano.it/Gnocchetti-di-castagne.html', // Gnocchi di castagne
  'https://www.misya.info/ricetta/gnocchi-di-cavolo-nero.htm', // Gnocchi di cavolo nero
  'https://ricette.giallozafferano.it/Gnocchi-di-farina-di-ceci.html', // Gnocchi di farina di ceci
  'https://ricette.giallozafferano.it/Gnocchi-di-malga.html', // Gnocchi di malga
  'https://www.misya.info/ricetta/gnocchi-di-melanzane.htm', // Gnocchi di melanzane
  'https://www.melarossa.it/ricette/senza-glutine/gnocchi-di-miglio-senza-glutine/', // Gnocchi di miglio senza glutine al pesto leggero di noci
  'https://www.cookaround.com/ricetta/gnocchi-di-patate-con-costine-di-maiale.html', // Gnocchi di patate con costine di maiale
  'https://www.melarossa.it/ricette/senza-glutine/gnocchi-di-patate-e-spinaci/', // Gnocchi di patate e spinaci con crema di ricotta
  'https://www.cookaround.com/ricetta/Gnocchi-di-patate-viola.html', // Gnocchi di patate viola
  'https://ricette.giallozafferano.it/Gnocchi-di-patate-viola-con-crema-di-zucca-e-cavolo-nero.html', // Gnocchi di patate viola con crema di zucca e cavolo nero
  'https://www.misya.info/ricetta/gnocchi-di-polenta.htm', // Gnocchi di polenta
  'https://ricette.giallozafferano.it/Gnocchi-di-polenta-con-ragu-di-capriolo.html', // Gnocchi di polenta con ragù di capriolo
  'https://www.melarossa.it/ricette/per-categoria/gnocchi-di-ricotta/', // Gnocchi di ricotta
  'https://ricette.giallozafferano.it/Gnocchi-di-ricotta-agli-spinaci.html', // Gnocchi di ricotta agli spinaci
  'https://ricette.giallozafferano.it/Gnocchi-di-ricotta-con-piselli-pecorino-e-guanciale.html', // Gnocchi di ricotta con piselli, pecorino e guanciale
  'https://www.misya.info/ricetta/gnocchi-di-rucola.htm', // Gnocchi di rucola
  'https://www.misya.info/ricetta/gnocchi-di-semola.htm', // Gnocchi di semola
  'https://www.melarossa.it/ricette/per-categoria/gnocchi-di-zucca-con-pesto-di-noci/', // Gnocchi di zucca
  'https://www.melarossa.it/ricette/per-categoria/gnocchi-di-zucca/', // Gnocchi di zucca
  'https://ricette.giallozafferano.it/Gnocchi-di-zucca-con-crema-di-gorgonzola.html', // Gnocchi di zucca con crema di gorgonzola
  'https://ricette.giallozafferano.it/Gnocchi-di-zucca-con-Grana-Padano-cavolo-rosso-e-speck.html', // Gnocchi di zucca con Grana Padano, cavolo rosso e speck
  'https://ricette.giallozafferano.it/Gnocchi-di-zucca-senza-impasto.html', // Gnocchi di zucca senza impasto
  'https://ricette.giallozafferano.it/Gnocchi-di-zucca-su-crema-di-patate-viola.html', // Gnocchi di zucca su crema di patate viola
  'https://www.cookaround.com/ricetta/Gnocchi-di-zucchine.html', // Gnocchi di zucchine
  'https://www.misya.info/ricetta/gnocchi-ripieni.htm', // Gnocchi ripieni
  'https://ricette.giallozafferano.it/Gnocchi-rossi-al-pesto-di-maggiorana-e-pancetta.html', // Gnocchi rossi al pesto di maggiorana e pancetta
  'https://ricette.giallozafferano.it/Gnoccone-agli-spinaci.html', // Gnoccone agli spinaci
  'https://www.melarossa.it/ricette/per-categoria/gyoza/', // Gyoza di verdure
  'https://ricette.giallozafferano.it/Insalata-di-spatzle.html', // Insalata di spatzle
  'https://ricette.giallozafferano.it/Lagane-e-ceci.html', // Lagane e ceci
  'https://www.melarossa.it/ricette/per-categoria/lasagne-al-pesto/', // Lasagne al pesto
  'https://ricette.giallozafferano.it/Lasagne-al-radicchio.html', // Lasagne al radicchio
  'https://ricette.giallozafferano.it/Lasagne-bianche-vegetariane.html', // Lasagne bianche vegetariane
  'https://www.misya.info/ricetta/lasagne-di-patate.htm', // Lasagne di patate
  'https://ricette.giallozafferano.it/Lasagne-pesto-e-ricotta.html', // Lasagne pesto e ricotta
  'https://ricette.giallozafferano.it/Lasagne-zucca-e-porri.html', // Lasagne zucca e porri
  'https://ricette.giallozafferano.it/Lorighittas-con-sugo-ai-frutti-di-mare.html', // Lorighittas con sugo ai frutti di mare
  'https://www.misya.info/ricetta/malfatti.htm', // Malfatti
  'https://ricette.giallozafferano.it/Malloreddus-alla-campidanese.html', // Malloreddus alla campidanese
  'https://ricette.giallozafferano.it/Maltagliati-con-fave-e-prosciutto-crudo.html', // Maltagliati con fave e prosciutto crudo
  'https://ricette.giallozafferano.it/Maltagliati-con-spinaci-e-ricotta-salata.html', // Maltagliati con spinaci e ricotta salata
  'https://ricette.giallozafferano.it/Nidi-di-rondine.html', // Nidi di rondine
  'https://ricette.giallozafferano.it/Orecchiette-con-le-cime-di-rapa.html', // Orecchiette con le cime di rapa
  'https://ricette.giallozafferano.it/Passatelli-al-pesto-di-zucchine.html', // Passatelli al pesto di zucchine
  'https://www.melarossa.it/ricette/per-categoria/passatelli-in-brodo/', // Passatelli in brodo
  'https://ricette.giallozafferano.it/Piadina-romagnola-con-Bimby.html', // Piadina romagnola con Bimby®
  'https://ricette.giallozafferano.it/Piadina-spessa-romagnola.html', // Piadina spessa romagnola
  'https://ricette.giallozafferano.it/Pici-con-ragu-di-funghi-e-noci.html', // Pici con ragù di funghi e noci
  'https://ricette.giallozafferano.it/Pisarei-e-faso.html', // Pisarei e fasò
  'https://www.melarossa.it/ricette/per-categoria/pizza-di-scarola/', // Pizza di scarola
  'https://www.misya.info/ricetta/pizza-di-zucchine.htm', // Pizza di zucchine
  'https://ricette.giallozafferano.it/Pizza-in-padella.html', // Pizza in padella
  'https://www.cookaround.com/ricetta/ravioli-classici.html', // Ravioli
  'https://ricette.giallozafferano.it/Ravioli-ai-carciofi-con-Grana-Padano.html', // Ravioli ai carciofi con Grana Padano
  'https://www.misya.info/ricetta/ravioli-ai-fichi.htm', // Ravioli ai fichi
  'https://www.misya.info/ricetta/ravioli-ai-funghi.htm', // Ravioli ai funghi
  'https://ricette.giallozafferano.it/Ravioli-al-cotechino-con-salsa-di-lenticchie.html', // Ravioli al cotechino con salsa di lenticchie
  'https://www.misya.info/ricetta/ravioli-al-vapore.htm', // Ravioli al vapore
  'https://ricette.giallozafferano.it/Ravioli-alla-barbabietola.html', // Ravioli alla barbabietola
  'https://ricette.giallozafferano.it/Ravioli-capresi.html', // Ravioli alla caprese
  'https://ricette.giallozafferano.it/Ravioli-alla-crema-di-formaggio-e-uova.html', // Ravioli alla crema di formaggio e uova
  'https://ricette.giallozafferano.it/Ravioli-alle-erbe-aromatiche.html', // Ravioli alle erbe aromatiche
  'https://www.cookaround.com/ricetta/Ravioli-cinesi-di-maiale-al-vapore.html', // Ravioli cinesi di maiale al vapore
  'https://www.cookaround.com/ricetta/Ravioli-con-erbe-spontanee.html', // Ravioli con erbe spontanee
  'https://www.cookaround.com/ricetta/Ravioli-con-il-cavolo-nero.html', // Ravioli con il cavolo nero
  'https://www.cookaround.com/ricetta/ravioli-con-ripieno-di-mortadella-e-carciofi.html', // Ravioli con ripieno di mortadella e carciofi
  'https://www.melarossa.it/ricette/per-categoria/ravioli-di-ricotta-e-carciofi/', // Ravioli di carciofi e ricotta
  'https://ricette.giallozafferano.it/Ravioli-di-carne.html', // Ravioli di carne
  'https://ricette.giallozafferano.it/Ravioli-di-castagne.html', // Ravioli di castagne
  'https://ricette.giallozafferano.it/Ravioli-di-gamberi-e-limone.html', // Ravioli di gamberi e limone
  'https://ricette.giallozafferano.it/Ravioli-di-Natale-alla-ricotta.html', // Ravioli di Natale alla ricotta
  'https://www.cookaround.com/ricetta/Ravioli-di-orata-patate-e-bottarga.html', // Ravioli di orata patate e bottarga
  'https://ricette.giallozafferano.it/Ravioli-di-ortiche.html', // Ravioli di ortiche
  'https://ricette.giallozafferano.it/Ravioli-di-patate.html', // Ravioli di patate
  'https://ricette.giallozafferano.it/Ravioli-di-patate-e-gorgonzola.html', // Ravioli di patate e gorgonzola
  'https://www.misya.info/ricetta/ravioli-di-pesce.htm', // Ravioli di pesce
  'https://ricette.giallozafferano.it/Ravioli-di-pesce.html', // Ravioli di pesce
  'https://ricette.giallozafferano.it/Ravioli-di-pollo.html', // Ravioli di pollo
  'https://www.cookaround.com/ricetta/ravioli-di-ricotta-e-bietole.html', // Ravioli di ricotta e bietole
  'https://ricette.giallozafferano.it/Ravioli-di-ricotta-ed-erbette-con-salsa-alle-noci.html', // Ravioli di ricotta ed erbette con salsa alle noci
  'https://ricette.giallozafferano.it/Ravioli-doppio-ripieno.html', // Ravioli doppio ripieno
  'https://ricette.giallozafferano.it/Ravioli-ripieni-di-branzino-con-salsa-di-rucola.html', // Ravioli ripieni di branzino con salsa di rucola
  'https://www.cookaround.com/ricetta/ravioli-broccoli-e-salsiccia-saltati-con-champignon.html', // Ravioli ripieni di broccoli e salsiccia al sugo di funghi
  'https://www.melarossa.it/ricette/per-categoria/ravioli-ripieni-di-funghi-porri-prosecco-e-salvia/', // Ravioli ripieni di funghi, porri, prosecco e salvia
  'https://ricette.giallozafferano.it/Ravioli-ripieni-di-trota-salmonata.html', // Ravioli ripieni di trota salmonata
  'https://www.misya.info/ricetta/ravioli-uovo-di-pasqua.htm', // Ravioli uovo di Pasqua
  'https://ricette.giallozafferano.it/Raviolone-al-tuorlo-fondente-con-ricotta-e-asparagi.html', // Raviolone al tuorlo fondente con ricotta e asparagi
  'https://www.misya.info/ricetta/rotolo-con-i-peperoni.htm', // Rotolo con i peperoni
  'https://www.misya.info/ricetta/rotolo-di-pasta-fresca-ripieno.htm', // Rotolo di pasta fresca ripieno
  'https://www.melarossa.it/ricette/per-categoria/rotolo-di-patate/', // Rotolo di patate
  'https://ricette.giallozafferano.it/Chitarra-al-nero-di-olive-con-asparagi-e-pancetta.html', // Spaghetti alla chitarra al nero di olive con asparagi e pancetta
  'https://ricette.giallozafferano.it/Spaghetti-alla-chitarra-al-nero-di-seppia-cozze-e-gamberi.html', // Spaghetti alla chitarra al nero di seppia cozze e gamberi
  'https://ricette.giallozafferano.it/Spaghetti-alla-chitarra-con-le-pallottine.html', // Spaghetti alla chitarra con le pallottine
  'https://ricette.giallozafferano.it/Spaghetti-alla-chitarra-verdi-con-cacio-e-pepe.html', // Spaghetti alla chitarra verdi con cacio e pepe
  'https://ricette.giallozafferano.it/Spatzle-panna-e-speck.html', // Spatzle panna e speck
  'https://ricette.giallozafferano.it/Spiedini-di-gnocchi-gratinati.html', // Spiedini di gnocchi gratinati
  'https://ricette.giallozafferano.it/Spatzle-di-spinaci.html', // Spätzle di spinaci con speck e panna
  'https://ricette.giallozafferano.it/Tagliatelle-ai-funghi-porcini.html', // Tagliatelle ai funghi porcini
  'https://ricette.giallozafferano.it/Tagliatelle-al-nero-di-seppia-con-pecorino-cozze-e-lardo.html', // Tagliatelle al nero di seppia con pecorino, cozze e lardo
  'https://www.cookaround.com/ricetta/tagliatelle-al-tartufo.html', // Tagliatelle al tartufo
  'https://www.cookaround.com/ricetta/tagliatelle-con-funghi-e-salsiccia.html', // Tagliatelle con funghi e salsiccia
  'https://www.misya.info/ricetta/tagliatelle-di-zucca.htm', // Tagliatelle di zucca
  'https://www.misya.info/ricetta/tagliatelle-ripiene.htm', // Tagliatelle ripiene
  'https://ricette.giallozafferano.it/Tagliolini-al-caviale.html', // Tagliolini al caviale
  'https://ricette.giallozafferano.it/Tajarin-30-tuorli-al-ragu-di-salsiccia.html', // Tajarin 30 tuorli al ragù di salsiccia
  'https://ricette.giallozafferano.it/Tonnarelli-cacio-e-pepe.html', // Tonnarelli cacio e pepe
  'https://www.melarossa.it/ricette/per-categoria/torta-pasqualina/', // Torta Pasqualina
  'https://www.melarossa.it/ricette/senza-glutine/torta-salata-con-robiola-e-pomodorini/', // Torta salata con robiola e pomodorini
  'https://ricette.giallozafferano.it/Tortelli-alla-carbonara.html', // Tortelli alla carbonara
  'https://www.cookaround.com/ricetta/tortelli-con-patate-e-cicoria-conditi-con-salsicce.html', // Tortelli con patate e cicoria conditi con salsicce
  'https://www.cookaround.com/ricetta/tortelli-di-bietola-ed-emmenthal.html', // Tortelli di bietola ed emmenthal
  'https://www.cookaround.com/ricetta/tortelli-di-castagne-e-ricotta.html', // Tortelli di castagne e ricotta
  'https://www.cookaround.com/ricetta/Tortelli-con-ricotta-e-erba-di-campo.html', // Tortelli di magro burro e salvia
  'https://www.cookaround.com/ricetta/Tortelli-di-patate.html', // Tortelli di patate
  'https://www.misya.info/ricetta/tortelli-di-patate.htm', // Tortelli di patate
  'https://www.cookaround.com/ricetta/tortelli-di-patate-con-ragu-di-salsiccia.html', // Tortelli di patate
  'https://www.cookaround.com/ricetta/tortelli-di-patate-mugellani.html', // Tortelli di patate mugellani
  'https://www.cookaround.com/ricetta/Tortelli-di-zucca.html', // Tortelli di zucca
  'https://www.misya.info/ricetta/tortelli-di-zucca.htm', // Tortelli di zucca
  'https://www.melarossa.it/ricette/per-categoria/tortelli-di-zucca/', // Tortelli di zucca
  'https://www.cookaround.com/ricetta/Tortelli-ripieni-di-barbabietole-rosse.html', // Tortelli ripieni di barbabietole rosse
  'https://www.melarossa.it/ricette/per-categoria/tortellini-di-piselli-e-ricotta/', // Tortellini con ricotta e piselli
  'https://ricette.giallozafferano.it/Tortellini-in-brodo.html', // Tortellini in brodo
  'https://www.misya.info/ricetta/tortellini-in-brodo.htm', // Tortellini in brodo
  'https://ricette.giallozafferano.it/Tortellini-panna-e-prosciutto.html', // Tortellini panna e prosciutto
  'https://www.misya.info/ricetta/video-ricetta-ravioli-a-stella.htm', // Video ricetta ravioli a stella
  'https://www.melarossa.it/ricette/per-categoria/wonton/', // Wonton
]
