# èProntooo

Webapp di pianificazione pasti, lista della spesa e confronto offerte dei supermercati. Uso privato, non commerciale: poche persone che si conoscono, ognuna col suo pannello.

La roadmap completa è in `ROADMAP.md`. Leggila prima di iniziare una fase nuova.

## Architettura

Monorepo pnpm, due servizi Railway, un Postgres condiviso.

```
apps/web      Next.js 15 App Router, TypeScript, Tailwind v4
apps/worker   Python 3.12, raccolta ricette dalle sitemap e volantini, gira sempre
packages/db   Schema Drizzle e migrazioni, condiviso
```

Il worker non espone HTTP pubblico: legge fonti esterne e scrive su Postgres.
Il parser JSON-LD sta in TypeScript dentro il web (`apps/web/lib/ricette`): l'import da URL deve rispondere subito, e un servizio a cron non puo' farlo.

Il worker decide **quali** ricette raccogliere - legge le sitemap delle fonti, scarta quelle gia' in catalogo - e passa un indirizzo alla volta a `POST /api/interno/importa`, che e' l'unico posto dove vive il parser. La rotta e' chiusa da `SEGRETO_INTERNO` e il worker la chiama sulla rete privata di Railway (`URL_WEB_INTERNO`). Le fonti stanno in `apps/worker/fonti.py`. `packages/db` viene consumato come sorgente TypeScript (`transpilePackages`), non ha un passo di build.

## Comandi

```bash
pnpm install                       # una volta, alla radice
pnpm dev                           # web in locale su :3000
pnpm build                         # build di produzione del web
pnpm typecheck                     # tsc su tutti i pacchetti
pnpm test                          # test del parser ricette

pnpm db:generate                   # genera migrazione dopo modifica schema
pnpm db:migrate                    # applica migrazioni
pnpm db:studio                     # ispeziona il database
pnpm seed                          # allergeni e vocabolario alimenti, idempotente

cd apps/worker && uv run python main.py   # worker in locale
```

Il `.env` sta alla radice del monorepo, non dentro i pacchetti. Vedi `.env.example`.
Per lavorare in locale contro il Postgres di Railway usa `DATABASE_PUBLIC_URL` (variabile del servizio `postgres`) come `DATABASE_URL`.

## Deploy

Railway, progetto `èProntooo`, ambiente `production`. Tre servizi:

| Servizio | Cos'è | Come si costruisce |
|---|---|---|
| `postgres` | Postgres 17 con volume su `/var/lib/postgresql/data` | immagine `ghcr.io/railwayapp-templates/postgres-ssl:17` |
| `web` | Next.js | Nixpacks dalla radice del repo, pre-deploy `db:migrate` + `seed` |
| `worker` | Python | Dockerfile in `apps/worker`, processo sempre attivo |

Il worker **non** usa il cron di Railway: ha un ciclo suo che dorme `INTERVALLO_SECONDI` fra un giro e l'altro. Non è una scelta estetica. Un servizio a cron con `restart NEVER` viene creato ma non avviato finché non scatta l'orario, e se l'orario è l'unica leva non c'è modo di far partire un giro adesso: si aspetta e basta. Un processo che dorme parte al deploy, si vede nei log, e un redeploy lo forza.

Quando il catalogo ha raggiunto `CATALOGO_OBIETTIVO` il giro costa un conteggio sul database e via.

Push su `main` → Railway ricostruisce e sostituisce il deploy. Nessun passaggio manuale.
Le migrazioni girano come pre-deploy del `web`: se falliscono, il deploy vecchio resta in piedi.
Ogni servizio guarda solo la sua parte del repo (`watchPatterns`): toccare il worker non ricostruisce il web.

Produzione: <https://web-production-ad6b7.up.railway.app>
Il database dentro Postgres si chiama ancora `cassetta`, il nome di lavoro di prima: rinominarlo vuol dire ricreare il volume, e finche' non ci sono dati veri non vale la pena.
Il Postgres ha anche un proxy TCP pubblico (`DATABASE_PUBLIC_URL`), serve per lavorare in locale e per `db:studio`. Se un giorno non serve piu', va tolto.

## Chi e' chi

Ogni persona ha il suo pannello: la sua lista, le sue giornate, il suo peso. Le tabelle personali portano `utente_id`, quelle condivise no - il vocabolario degli alimenti, il catalogo, i volantini sono fatti uguali per tutti.

La regola che tiene: **`utenteId` e' un parametro obbligatorio** delle funzioni che leggono o scrivono dati personali, non una cosa che ognuna si legge dalla sessione. Dimenticarsene sarebbe una query senza filtro, cioe' i dati di un altro; cosi' invece non compila. E dove un id arriva da un form - un pasto da spuntare, una voce da cambiare - si controlla il proprietario **prima** di toccare: un id non e' una prova di proprieta'.

Il primo che si iscrive entra senza invito. Dal secondo in poi serve `CODICE_INVITO`, perche' l'indirizzo e' pubblico.

## Regole di lavoro

- Ogni fase della roadmap finisce deployata e funzionante prima che inizi la successiva
- Migrazioni Drizzle sempre generate, mai SQL scritto a mano
- Le chiamate LLM per la normalizzazione girano una volta per ricetta e il risultato si salva: non normalizzare a runtime
- Niente segreti nel repo, tutto in variabili Railway
- Il parser ricette va sempre testato su un URL reale prima di dichiararlo finito

## Regole di dominio

- **Gli allergeni si derivano dagli ingredienti canonici, mai dai tag della fonte.** Un sito che dichiara "senza glutine" non è attendibile
- Le esclusioni sono rigide e non aggirabili dal suggeritore: le categorie e anche i singoli ingredienti che non piacciono, chiesti cosi' da chi la usa. Salute, abitudini e offerte invece sono morbide: pesano e basta
- La lista della spesa è **derivata** dal piano, non è un'entità salvata. Cambia il piano, cambia la lista
- Un match offerta ↔ ingrediente sotto soglia di confidenza si mostra come "da verificare", mai come certo
- Conad e le altre cooperative variano per punto vendita: va usato sempre il volantino del negozio scelto, mai quello di un altro

## La dispensa

`apps/web/lib/dispensa/` e `app/dispensa/`. Una riga della tabella e' **una confezione**, non un totale per alimento: due mozzarelle comprate in giorni diversi scadono in giorni diversi. Il totale si ricava sommando (`quantitaInCasa`), ed e' quello che la spesa sottrae.

- **`entro` e `preferibile` sono due cose diverse.** Dopo la scadenza vera non si mangia, e quella confezione non conta piu' ne' per la spesa ne' per le ricette. Dopo il "preferibilmente entro" si controlla e di solito si mangia: conta ancora
- **Una data che non c'e' non si inventa.** Resta "senza data", e si vede
- **Una riga chiusa non si cancella**: `finito` o `buttato`, ed e' da li' che esce quanto sprechi. "Era un errore" invece la cancella, perche' non e' ne' l'uno ne' l'altro
- **Mangiare svuota la dispensa**, prima dalla confezione che scade prima. `giornata_pasti.prelievi` tiene da dove si e' tolto, cosi' "Annulla" rimette tutto a posto
- **I pezzi non si sottraggono**: sei uova non sono sei grammi. Solo g e ml, trattati uguali

Il codice a barre lo legge il `BarcodeDetector` di Chrome su Android, senza librerie. Su iPhone non c'e' e resta il campo per scriverlo. Il prodotto si chiede una volta a Open Food Facts e si salva in `prodotti`, condivisa fra tutti; quello che li' manca lo scrivi tu e da quel momento si sa. L'aggancio al vocabolario e' quello dei volantini, con la stessa `SOGLIA_CERTA`: sotto, lo scegli tu.

"Cosa cucino" (`cucina.ts`) usa solo ricette del catalogo con tutti gli ingredienti capiti, rispetta le esclusioni e non ripropone quelle scartate nel mazzo. Guarda che gli ingredienti ci siano, non che bastino, e la pagina lo dice.

Nella spesa le voci scritte a mano stanno in `spesa_spuntati.voce_libera` (`lib/spesa/libere.ts`). La lista del piano resta derivata.

## I volantini

Stanno in `apps/web/lib/offerte/`. Un volantino non e' un documento, e' un manifesto: il testo che ne esce e' a pezzi, senza un ordine affidabile, col prezzo che a volte precede il prodotto e a volte lo segue. Quindi non si cerca una struttura - non c'e' - si cerca **il prezzo**, e intorno al prezzo si guarda cosa c'e'. Le righe senza prezzo sono slogan, orari, indirizzi, e si buttano.

`agganciaOfferta` non basta che agganci: deve dire **quanto** ci crede. Il punteggio mette insieme quanto del nome dell'alimento e' dentro il nome dell'offerta (pesa il doppio: il volantino ha sempre marca e formato in piu') e quanto del nome dell'offerta e' spiegato dall'alimento (che e' quello che scarta "Gelato al pistacchio" per "Pistacchi"). Sotto `SOGLIA_CERTA` l'offerta si mostra come **da verificare**, mai come certa, e il consiglio su dove andare si fa solo sulle certe.

### I supermercati li sceglie chi fa la spesa

`profilo.supermercati`, scelti nel benvenuto e cambiabili dal profilo. Le insegne sono in `lib/offerte/insegne.ts`: quelle con un volantino unico (Lidl, Eurospin, MD, Aldi, Penny, Todis) si spuntano e basta; quelle dove ogni negozio ha i suoi prezzi (Conad e le altre cooperative) vogliono il **link** del volantino del proprio punto vendita, e senza link non si scaricano - mostrare i prezzi di un altro negozio e' peggio di niente. Il link lo apre il nostro server, quindi `linkValido` accetta solo https sul dominio dell'insegna.

`eTuo` decide quali volantini vede ognuno. Nessun supermercato scelto = si vede tutto quello che c'e', ma non si scarica niente.

### Come arriva un volantino

Il worker (`apps/worker/volantini.py`) chiede a `GET /api/interno/supermercati` cosa serve, cioe' solo le insegne scelte da qualcuno. Dalla pagina dell'insegna segue i link che parlano di volantini e cerca due cose: un **PDF** (anche dentro l'indirizzo della sua anteprima, come fa Conad), oppure una **serie di immagini numerate** - che e' come sono fatti i volantini che si sfogliano e basta, Lidl ed Eurospin. Le pagine vanno a `POST /api/interno/volantino` quattro per volta e le guarda il modello (`leggi-pagine.ts`, `MODELLO_VOLANTINI`). Senza la chiave Anthropic si manda il PDF intero e si legge il testo, come prima.

**Leggere un volantino costa**, circa un euro. I freni stanno nel worker e non si tolgono: un'insegna si guarda una volta ogni venti ore, un volantino gia' passato (`volantini.chiave`) non si rilegge mai, due volantini validi per insegna al massimo, `VOLANTINI_PAGINE` pagine l'uno. Quello caricato a mano da `/offerte` ha un tetto di tre al giorno a testa.

Il worker apre indirizzi trovati in pagine di altri: `solo_pubblici` ferma tutto quello che non e' https su un indirizzo pubblico, a ogni redirect, senno' una pagina potrebbe mandarlo sulla rete privata di Railway.

**Una chiave che c'e' non e' una chiave che funziona.** A dicembre 2026 quella in produzione era stata revocata e non se n'era accorto nessuno: ogni pezzo falliva per conto suo dando la colpa a qualcos'altro. `lib/chiave.ts` lo chiede davvero, gratis, e tutto quello che legge col modello passa da li': `/offerte`, le foto e `/stato` dicono che la lettura e' ferma, e il worker riprova ogni due ore invece che il giorno dopo.

Un PDF caricato a mano puo' pesare 60 MB: il limite sta in `limiti.ts` ed e' lo stesso che `next.config.ts` da' al proxy, altrimenti Next lo tronca a dieci e la pagina va in errore. Si spezza in blocchi (`spezza.ts`) e `volantini.blocchi_letti` dice a che punto e'.

**Eurospin si carica a mano.** Le pagine del volantino le da' solo a chi e' autorizzato (401 sull'elenco), e non si aggira: nella pagina c'e' una chiave, ma e' del loro sito e non nostra.

Quando non trova niente i log dicono quali pagine ha aperto e com'erano fatte (`Trovati.assaggi`), e l'app dice "Il sito non me lo fa leggere": resta il caricamento a mano, PDF o foto.

`daLettura` (`lettura.ts`) non si fida del modello: prezzo, prezzo pieno e prezzo al chilo devono tornare fra loro. Se non tornano l'offerta non si butta, resta **da verificare**.

### Dalla spesa al negozio, e ritorno

`lib/spesa/negozi.ts` divide la lista per fermata, solo sulle offerte certe. La seconda fermata si consiglia se rende almeno tre euro o quattro cose in piu': costa tempo e benzina. Il risparmio si conta contro quello che paghi di solito, sennò contro il prezzo barrato, e **dove non si sa non si dice**.

"Fammi la settimana con le offerte" (`rifaiGiorni`) riscrive i pasti previsti, mai quelli mangiati o bloccati. L'offerta e' un **peso**, forte ma un peso: esclusioni, stagione e "non lo stesso di ieri" decidono prima. Pesa al quadrato della quota scontata, perche' un contorno in offerta sta in mezzo ricettario e da solo non deve decidere.

## L'app sul telefono

`apps/web/public/sw.js` e `app/manifest.ts`. Il caso vero non e' "sono offline", e' il supermercato sottoterra con la lista della spesa aperta: le pagine si prendono dalla rete quando c'e' - i dati cambiano, e una lista vecchia e' peggio di nessuna lista - e dalla copia quando la rete non risponde. Le POST non si toccano mai: le azioni del server scrivono sul database, e una POST rigiocata dalla copia scriverebbe due volte.

I promemoria sono due e devono restare due: la sera se non hai registrato niente o se qualcosa in dispensa scade entro domani (stesso promemoria, testo diverso, una notifica sola), il giovedi' per fare la settimana in tempo per la spesa. Un'app che notifica di continuo la spegni, e allora non serve piu'. Prima di mandare si guarda se serve: un promemoria che dice una cosa gia' fatta e' rumore.

Chi decide **se** e **quando** e' il web, in `lib/promemoria/manda.ts`, che ha davanti il database e sa che ore sono a Roma. Il worker bussa e basta a `POST /api/interno/promemoria` una volta per giro, perche' e' l'unica cosa che gira sempre. Senza le chiavi VAPID non si manda niente e non e' un errore: i promemoria sono un di piu'.

## Design

Direzione scelta: **l'orto dal mattino alla sera**. Tutto verde e sfumature di verde, dal lime della colazione al bosco della cena: il gradiente dice a che punto della giornata sei. La forma che torna dappertutto e' la **foglia** - due angoli tondi e due vivi - nel logo, nei bolli, nelle insegne, nelle spunte.

I token stanno in `apps/web/app/globals.css`, dentro `@theme`. La palette di default di Tailwind resta azzerata con `--color-*: initial`: `slate`, `zinc` e `gray` non sono raggiungibili.

```
bosco/inchiostro  #0A2E20   testo, e le superfici scure
basilico          #0A7D48   azioni, conferme, il colore che comanda
menta             #5FDC8F   sfumature
lime              #C8F25C   accento, quello che e' acceso adesso
fumo              #4F6B5C   testo secondario
fondo             #F2F8F0   fondo pagina
bordo             #DBE9DB   filetti
pomodoro          #C8321A   solo errori, allergeni, scaduto
limone            #FFCF3F   solo quello che chiede attenzione
```

**Lime e menta non portano mai testo bianco**: sopra ci va il bosco. Rosso e giallo non decorano mai.

`font-marchio` e' Bricolage Grotesque (marchio, titoli, numeri grandi), `font-testo` e' Figtree (tutto il resto). La classe `cifre` mette le cifre tabulari dove i numeri si incolonnano.

Le utility stanno in `globals.css`: `scheda` (superficie bianca), `bosco` (superficie scura, **una per pagina**: e' la cosa che conta), `alba` (il cielo in testa alla pagina), `foglia`, `luce-*` (i gradienti delle fasce), `bottone` / `bottone-lime` / `bottone-chiaro` / `bottone-testo` / `tondo`, `pillola`, `gettone`, `scelta` + `spunta`, `campo`, `fila`.

I pezzi stanno in `apps/web/app/componenti/`: `ui.tsx` (Pagina, Testata, Avviso, Bollo, Riquadro, Cassetto, Voce, Vuoto, Barra), `icone.tsx` (tutte disegnate qui, SVG, stesso tratto), `piatto.tsx` (la figura quando la foto non c'e'), `fiore.tsx` (la giornata a petali), `insegna.tsx`. Prima di scrivere CSS nuovo si guarda li'.

Regole:

- Quello che si tocca e' alto almeno 44px, le azioni principali 52 e larghe quanto la pagina
- Un'azione principale per schermata. In un modulo lungo resta fissa in basso
- Elenchi lunghi e impostazioni stanno in un `Cassetto` chiuso, col riassunto di quello che c'e' dentro
- Niente deve sbordare a 393px: la prova si fa a quella larghezza
- A `Icona` con un `className` va data anche la misura (`size-5`), senno' si allarga quanto puo'
- Le foto delle ricette vanno grandi, mai francobolli in una griglia
- Niente font Inter, niente `slate` / `zinc` / `gray`, niente emoji al posto delle icone, niente `->` nei pulsanti
- I moduli e le tendine funzionano senza JavaScript finche' si puo'

## Copy

Italiano, tono diretto, frasi brevi, accenti veri nei testi mostrati (l'apostrofo si usa solo nei commenti). I pulsanti dicono cosa succede ("Salva il piano", non "Conferma"). Gli stati vuoti dicono cosa fare, non si scusano.

## Stato

Fase 0 chiusa: repo, Postgres con volume, web e worker in produzione, deploy automatico su push, migrazioni al deploy.

Fatto: login multiutente, benvenuto a passi, scelta degli ingredienti per macro-categorie, volantini scaricati da soli, catalogo che si riempie da solo dalle sitemap, wizard, lista degli ingredienti (PDF del nutrizionista o scelta a mano), giornata ON/OFF con ricalibrazione, lista della spesa derivata, ricettario per componenti e modalita' cucina, volantini e offerte con soglia di confidenza, PWA installabile che regge senza rete, promemoria push, storico e peso, import manuale come attrezzo da officina.

Il catalogo a dicembre 2026: 2575 ricette raccolte, 1674 utilizzabili nel piano. I contorni nuovi aspettano una chiave Anthropic valida (`/stato` dice se lo e').

**Dicembre 2026, le abitudini.** Pizza la sera che dici tu, pranzo della domenica, al massimo due cose accanto al piatto, piatti unici che bastano da soli (vedi "Le abitudini").

**Dicembre 2026, le ricette girano intorno alle risposte.** Carta d'identita', regime, 262 ricette nostre, giornata composta tutta insieme (vedi sotto).

**Dicembre 2026, si riparte dalle ricette.** Da settembre l'app non l'aveva usata nessuno, e il motivo era il cuore: piatti che non tornavano, il tiramisu' a colazione. Rifatti: il **mazzo**, la **dispensa**, la **settimana dal mazzo**, la **casa condivisa**, il **costo**, le **ricette di casa**, le **foto**, i **supermercati** e tutto il **design** (tutte sotto). Quello che manca sta nella roadmap, sezione 13.

`/ricomincia` cancella i dati di chi e' in sessione e lo riporta al primo avvio. Non tocca gli altri, il catalogo ne' le letture delle foto, che sono il freno alla spesa. Una tabella personale nuova va aggiunta a `lib/accesso/ricomincia.ts`.

## Il mazzo: le ricette le sceglie chi le mangia

`apps/web/lib/mazzo/` e `app/mazzo/`. Si sfoglia come Tinder: a destra la tieni, a sinistra la scarti, e prima di tenerla correggi con un tocco **quando** la mangi (colazione, meta' mattina, pranzo, pomeriggio, cena), **cos'e'** (primo, secondo, piatto unico, contorno, dolce) e se **si porta in ufficio**. Le decisioni stanno in `scelte_piatti`, per utente.

Nasce dal tiramisu' a colazione, che non era un caso sfortunato: `fasce.ts` diceva `dolce: ['colazione', 'merenda']`, e "dolce" lo decideva una lista di parole sul titolo. Due errori: la conoscenza era **indovinata**, e quello che non era vietato era **permesso**. Il mazzo li rovescia tutti e due. Nel piano entra quello che ha una riga con `voluta` vero, e solo nelle fasce scritte li'; dove non basta, una proposta dichiarata.

Due mazzi, perche' sono due problemi:

- **Colazioni e merende** non sono ricette dei siti, sono abitudini: a casa si gira su otto o dieci colazioni. Stanno in `combinazioni.ts`, scritte per intero e concrete ("Yogurt greco con banana e gocce di cioccolato"), e ogni alimento deve esistere nel vocabolario col suo nome - lo controlla il test
- **Pranzi e cene** sono le ricette del catalogo che il piano sa usare (`posti` non vuoto), primi, secondi, piatti unici e contorni. I dolci non entrano nel mazzo: nei cinque pasti non c'e' un posto per il dolce

Ogni carta arriva con una **proposta** (`propostaPerRicetta`), perche' confermare costa un gesto e scegliere da zero tre tocchi. La proposta segue quello che e' stato detto a voce: **la cena e' leggera, niente primi e niente pasta** - un primo, o un piatto unico con dentro un cereale, si propone solo a pranzo; un secondo solo a cena. La proposta e' solo una proposta: nel piano entra quello che hai confermato.

**La stagione e' una quarta riga della carta**, e non si calcola e basta (`lib/mazzo/stagioni.ts`). La granita non ha ingredienti di stagione e la domenica di dicembre non si propone lo stesso; la zuppa di lenticchie si potrebbe fare ad agosto e nessuno la vuole. E' un'abitudine, la dice chi mangia. La proposta viene da due fonti: i mesi degli ingredienti in `stagioni.ts` del vocabolario (una stagione conta se almeno due dei suoi tre mesi vanno bene), e il titolo - zuppe e bolliti d'autunno e d'inverno, insalate di riso e piatti freddi d'estate, granita e gelato solo d'estate. Una scelta salvata senza stagioni vale tutto l'anno (`vaBeneNel`).

**Pranzi e cene si sfogliano separati** (`/mazzo/piatti?pasto=pranzo|cena`): a pranzo primi e piatti unici, a cena secondi, contorni e piatti unici senza cereali. Finche' non ce ne sono otto a testa (`PER_COMINCIARE`) la pagina di oggi li chiede; quando bastano propone "Metti le mie ricette", che rifa' i giorni pronti. A chi ha la dieta in PDF non si chiede niente.

**Una pagina aperta durante un deploy non salva piu' niente**: il server non riconosce le sue azioni. `ricaricaSeVecchia` (`lib/pagina-vecchia.ts`) la ricarica da sola, nel mazzo e nella pagina d'errore. Un'azione nuova chiamata da JavaScript deve passarci.

Le carte si chiedono dodici alla volta e il telefono ne tiene sempre qualcuna in mano, cosi' non si aspetta mai. "Riporta l'ultima" aspetta che il salvataggio sia arrivato prima di cancellarlo, altrimenti arriverebbe dopo e la carta resterebbe decisa.

## La settimana dal mazzo

`lib/giornata/piatti-scelti.ts` ha le regole, senza database, e si prova da solo. `dalMazzo.ts` legge e scrive. Chi ha caricato il PDF del nutrizionista resta sul compositore descritto sotto: quella dieta e' prescritta e il mazzo non la scavalca.

- **Regole dure**: esclusioni, fascia, stagione, gli strumenti che hai, minuti (sempre, vedi "Il tempo che hai"), niente contorno da solo. **Regole morbide**: quello che scade in casa, la proteina che non esce da un po', salute, abitudini, offerte. Una regola morbida pesa e basta, non svuota mai il mazzo
- **Le proposte si dichiarano.** Finche' il mazzo e' corto (`BASTANO`) il buco lo riempie una ricetta del catalogo, con scritto "Te la propongo io" e il modo di tenerla o scartarla da li'
- **Accanto al piatto al massimo due cose** (`POSTI_ACCANTO`), pane compreso, e una sola verdura. Nasce da una zuppa di lenticchie servita con insalata di finocchi, cicoria, pane e petto di tacchino: ogni aggiunta faceva tornare un numero, e insieme erano tre cene. Mai la carne coi legumi. La verdura che manca si prova prima ad alzarla **nel** piatto
- **Un piatto unico intero non si accompagna** (`ePastoIntero`: amido, proteina e almeno 90 g di verdura). A pranzo pesa di piu', e quasi meta' delle proposte sono piatti unici finche' non ne hai tenuti otto tuoi (`UNICI_PROPOSTI`)
- **La frutta sta negli spuntini**, a fine pasto solo per chi gli spuntini non li fa
- **Il pasto si completa** (`servi.ts`): un secondo prende il contorno, un primo senza verdura pure, a un piatto senza proteine se ne aggiungono, e l'amido e' uno solo - con la pasta niente pane, a meno che manchino tante calorie. I grammi si muovono dentro limiti stretti finche' kcal e proteine tornano: farina e pangrattato non crescono, la verdura si ferma a 300 g, le uova vanno intere
- **Quello che si aggiunge porta `da`**: 'pane', 'frutta', 'proteina', 'contorno', o la chiave della ricetta del contorno (`catalogo-N`), che si mostra per nome e si cucina dalla stessa pagina. La ricetta non si riscrive, si accompagna
- **La giornata si giudica intera** (`giorno.ts`, senza database): se ne compongono ventiquattro e vince quella coi conti migliori - calorie, proteine, verdura, niente famiglie ripetute, le frequenze della settimana. I pasti gia' mangiati o fermi contano
- **`bilancio.ts` rifa' i conti su quello che c'e' in tavola**: la pagina di oggi dice se il giorno torna e, nel cassetto, quante volte a settimana si mangia ogni cosa. "Rifai questa settimana" la riscrive da oggi in avanti
- `giorno.test.ts` compone due settimane per sei persone diverse: se cambi una regola di scelta, e' quello che dice se hai rotto qualcosa
- **`preparaGiorni` riempie solo i giorni vuoti**, da oggi in poi. Un pasto `bloccato` (cucinato una volta per due giorni) non lo cambia nessuno
- Le calorie sono di chi mangia; `profilo.persone` moltiplica **solo** la spesa, la pentola e quello che esce dalla dispensa

### Le abitudini

`lib/giornata/abitudini.ts`, senza database, e `profilo.abitudini`. Quello che c'e' tutte le settimane: la sera della pizza (0 = lunedi') e il pranzo della domenica. Spente finche' non le accendi, nel passo "i tuoi pasti" o nel profilo. Non sono sgarri da recuperare: il piano le sa e ci gira intorno, e il conto del giorno torna lo stesso.

- **La pizza** e' un pasto fisso: 300 g, mai aggiustati, niente contorno e niente lista della spesa. Gli altri pasti si stringono, ma mai sotto il 70% del solito. Esce la prima che puoi mangiare: margherita, senza lattosio, senza glutine, marinara. Se nessuna va bene e' una cena normale. Sono ricette nostre con ruolo `pizza` e fasce vuote: ne' il mazzo ne' la ricerca le vedono
- **La domenica** a pranzo c'e' un primo al sugo o al ragu' e un secondo di carne, e la cena scende al 23% del giorno. Chi non mangia carne ha il secondo della sua dieta, chi non mangia glutine la polenta o il risotto. Se la domenica il pranzo te lo porti dietro, e' un giorno normale
- Il pranzo della domenica sta nel tempo del pranzo come tutti gli altri: chi ha 40 minuti ha un primo da 40 minuti
- `altroPiatto` lo sa: cambiare la pizza da' una cena vera, cambiare il pranzo della domenica un'altra coppia

### Correggere una ricetta dal pasto

"Mettila solo a pranzo" sta nei tre puntini della scheda, e "Quando la mangi" dentro la ricetta. `spostaPiatto` salva la scelta (`correggiScelta`), poi `togliFuoriPosto` cambia quel pasto e i prossimi con la stessa ricetta nella fascia sbagliata.

`daSistemare` (`lib/giornata/controllo.ts`) riguarda i pasti gia' pronti con le regole di adesso: fuori fascia, o troppo grassi per chi vuole perdere peso. La pagina di oggi li elenca per nome e li cambia in un tocco, ma solo se lo tocchi.

**Il ruolo si ricontrolla con gli ingredienti** (`ruoloDaIngredienti`): "Linguine alle vongole" era un secondo per via delle vongole, e la pasta finiva a cena. `riclassifica` gira a ogni bussata del worker e, quando un secondo torna primo, corregge anche la scelta di chi l'aveva tenuto con la nostra proposta sbagliata.

## La carta d'identita' di una ricetta

`packages/db/src/ricette/carta.ts`, salvata in `ricette.carta`. E' l'**unico** posto che decide cosa porta un piatto e per chi va bene: a porzione kcal, proteine, grassi, verdura, amidi, famiglie di proteine, cosa gli manca per essere un pasto (`manca`), per quali mete e' adatto (`adatta`: dimagrire, palestra, massa, equilibrata) e perche' no (`contro`). Il mazzo in SQL (`perIlPeso`), il compositore e la pagina della ricetta leggono tutti lei: la regola non si riscrive altrove.

- **Per perdere peso** non passano panna (nel titolo o negli ingredienti), besciamella, salumi e formaggi grassi oltre `GRASSI_PESANTI`, fritti, piatti oltre `QUOTA_GRASSI` che non siano piccoli. Una frittura passa solo a chi ha la friggitrice ad aria, e solo se e' l'unico difetto
- Il seed la ricalcola per tutti a ogni deploy (`ricalcolaCarte`), e nei log c'e' il conteggio (`riepilogoCarte`): corretta la regola, si corregge il catalogo. Chi cambia ingredienti, posti o ruolo di una ricetta chiama `ricalcolaCarte([id])`

### Le ricette scritte da noi

`packages/db/src/ricette/nostre/`: 262 fra secondi, contorni, primi e piatti unici, piu' cinque pizze, nel formato spiegato in `index.ts`. Nascono perche' i siti pubblicano pasta e feste, e nessuno pubblica la fettina con i broccoletti. Ingredienti e grammi sono per una persona, i valori si calcolano, e `carta.test.ts` rifiuta una ricetta che non mantiene quello che promette o un ricettario che lascia scoperta una dieta. `fonteUrl` comincia con `prontooo://ricetta/`: il link non si mostra (`eNostra`), e la normalizzazione non le tocca (`NON_NOSTRE`). L'id non si cambia: sarebbe un'altra ricetta. Non hanno foto.

## La cernita: un piatto solo, e solo piatti

Nasce da "zucchine e gamberetti" proposta ventuno volte, con riso, pennette, linguine e tagliatelle, e da "come fare le tagliatelle" servita a pranzo. `packages/db/src/ricette/cernite.ts` scrive, `apps/web/lib/ricette/proponibili.ts` legge.

- **`ricette.piatto`** e' un numero uguale per tutte le ricette che fanno lo stesso piatto, `ordine` dice quale e' la migliore (0). Nessuna si cancella
- **Le 3212 ricette di dicembre 2026 sono state lette una per una**, e la risposta e' scritta in `letti-a-mano.ts`, per indirizzo: 497 piatti con piu' ricette. Quel file vince sempre. Se due piatti sono stati uniti o separati male si corregge li', e al deploy dopo e' a posto
- **Quelle raccolte dopo** le confronta `cernita.ts`: stesso condimento, stessa forma e titoli vicini. Sta stretta apposta, perche' un doppione in piu' si vede e un piatto sparito no
- **Si sceglie dopo i filtri, mai prima** (`unaPerPiatto`): fra le ricette uguali prende la migliore di quelle che vanno bene **a chi mangia**. Un celiaco ha zucchine e gamberetti col riso. Le condizioni vanno passate tutte li' dentro
- **Tenere o scartare vale per il piatto** (`maiDeciso`), e la rotazione della settimana pure (`gemelle`, `eQuelPiatto`)
- **`scarto = 'preparazione'`**: impasti, brodi, sughi da soli e pasta fatta in casa. Non si propongono e non si cercano (`siPropone`), ma per id si aprono: possono essere gia' nella giornata di qualcuno
- Il traguardo del worker conta i piatti diversi, non le ricette

## Il tempo che hai

`ricette.minutiVeri` (`packages/db/src/ricette/tempo.ts`) e' quanto ci vuole **davvero**: il tempo dichiarato, oppure quello che si legge nel procedimento quando e' piu' lungo. I siti scrivono venti minuti e poi due ore di marinatura. Si legge sempre con `minutiDavvero`, mai `minutiTotali` da solo.

**I minuti del profilo sono una regola dura**, per il mazzo, il piano, la strada del nutrizionista e "cosa cucino". Vale anche nel weekend, la domenica e per i piatti tenuti: quelli troppo lunghi restano fra i tuoi, con scritto perche' non escono. Un tempo che non si sa non passa, tranne sulle ricette scritte da te. I pasti gia' pronti che non ci stanno li segnala `daSistemare`.

## Il regime: tutte le risposte diventano una regola sola

`lib/nutrizione/regime.ts`. Obiettivo, impostazione ed esclusioni diventano `{ meta, dieta, frequenze, verdura, cenaLeggera }`. Le frequenze dicono quante volte a settimana, fra pranzi e cene, tocca a ogni famiglia; tolta una famiglia le altre si allargano, perche' la settimana resti componibile. Chi aggiunge una domanda al profilo la fa passare da qui.

## Con cosa cucini

`ricette.cotture` dice come si cuoce un piatto (forno, fritto, griglia...). Esce da una tabella di parole, `packages/db/src/ricette/cotture.ts`, e il seed la ricalcola a ogni deploy: corretta la tabella, si corregge il catalogo. Nel log c'e' un campione dei fritti, che sono quelli che si sbagliano.

`profilo.strumenti` nullo = non l'ha detto, e allora non si toglie niente; lista vuota = solo i fornelli. `lib/cucina/strumenti.ts` risponde a due domande diverse: **si puo' fare?** (`siPuoFare`: forno e friggitrice ad aria si sostituiscono, piastra e vaporiera non mancano mai a nessuno) e **come la faccio io?** (`adattamenti`: il consiglio accanto al procedimento, che resta quello della fonte).

## Perdere peso

`lib/nutrizione/limiti.ts`. Basta l'obiettivo o l'impostazione (`vuoleDimagrire`).

- **Le porzioni hanno un tetto che segue il fabbisogno di chi mangia**, per tutti: chi consuma 1600 kcal e chi 2800 non hanno davanti lo stesso piatto. Chi vuole perdere peso ha meno base, 10 g di condimento grasso **in tutto il piatto** e piu' posto per proteina e verdura. La strada del nutrizionista tiene i tetti larghi di `dosi.ts`: quelle dosi sono prescritte
- **Quali piatti vanno bene lo dice la carta** (sotto), non una regola scritta qui
- **Un piatto tuo non sparisce**: pesa pochissimo ed esce solo se non c'e' di meglio, proposte comprese
- **Le calorie del giorno devono tornare lo stesso.** Quello che i tetti tolgono lo riempie un frutto, poi una fetta di pane
- Le calorie di un fritto non si mostrano sulla scheda: l'olio scritto e' quello della padella

Cambiare il profilo non riscrive i giorni gia' pronti: dopo il salvataggio c'e' "Rifai i pasti da oggi" (`rifaiGiorni`), che lascia stare quelli mangiati e quelli bloccati.

### Il peso e il BMI

`lib/peso/archivio.ts` e `lib/nutrizione/bmi.ts`.

- **Il peso e' uno solo**: ogni misura passa da `registraPeso`, e nel profilo c'e' sempre la piu' recente per data. Prima le misure dello storico non toccavano il profilo, e chi perdeva cinque chili teneva le porzioni vecchie
- **Il BMI fa vedere, non sceglie le ricette.** L'unico conto che lo usa sono le proteine: chi e' sovrappeso le prende sul peso di riferimento (BMI 25 per dimagrire, 28 altrimenti), senno' a 90 kg ne verrebbero 160 grammi e nessuna giornata ci arriva. Sta nello storico e nel profilo, con la partenza, quanto manca alla norma e, dall'obesita', la tappa prima
- **L'unica cosa che ferma e' "perdere peso" a chi e' sottopeso**: nel benvenuto, nel profilo, e quando una misura scende sotto. Il conto (`fabbisognoDi`, `vuoleDimagrire`) lo ignora comunque
- **Sotto i 18 anni non si dice niente**: servono le curve di crescita, non le soglie degli adulti
- Ognuno vede il suo e basta, anche in casa condivisa

## La casa condivisa

`lib/casa/archivio.ts`. `conviventi(utenteId)` da' gli id di chi abita insieme, e mai una lista vuota. Si usa **solo** per dispensa, spesa, prezzi e ricette di casa: corpo, salute, mazzo e giornate restano filtrati per utente. Le righe restano firmate da chi le ha messe; uscendo, la dispensa va a chi resta.

## Quanto costa

`lib/spesa/costo.ts`. Due fonti di prezzo e nessun'altra: offerte certe e quello che hai pagato (`prezzi`, scritta dalla dispensa, dallo scontrino o a mano dalla spesa). **Un prezzo che manca si dice e non vale zero**: finche' ne manca uno il totale si legge "almeno".

## Le ricette di casa e il catalogo

`ricette.creataDa` nullo = catalogo di tutti; pieno = la vede solo la casa di chi l'ha scritta. Ogni pagina che apre una ricetta per id passa da `laVede`, ogni elenco da `visibili`. Le correzioni a mano degli ingredienti valgono solo sulle ricette di casa: sul catalogo cambierebbero gli allergeni che vedono gli altri.

`/importa` riceve anche il menu Condividi (`share_target`, GET): riempie il campo e aspetta il tocco. Quello che porta dentro una persona puo' essere di qualunque ruolo e si legge subito con `normalizzaUna`; il worker continua a raccogliere solo `RUOLI_IN_CATALOGO`. A catalogo pieno il worker cerca solo quello che manca: contorni e piatti unici, ognuno col suo traguardo (`CONTORNI_OBIETTIVO`, `UNICI_OBIETTIVO`). Sceglie le pagine dall'indirizzo e manda `cerca` a `/api/interno/importa`, che tiene la pagina solo se e' davvero quello (`haTuttoDentro` per i piatti unici), **prima** di pagare la lettura. Un contorno si riconosce da come **comincia** il nome ("zucchine trifolate" si', "pasta e zucchine" no), e un nome che c'e' gia' da un altro sito non si riapre. `CATALOGO_TETTO` e' il freno alla spesa e non si toglie. **I piatti unici sono chiusi** a 250 piatti diversi: sui siti erano finiti, il resto e' scritto da noi, e non se ne cercano altri per fare numero.

**Un piatto unico lo dicono gli ingredienti, non la fonte**: `ePiattoUnico` nella carta - riso, cereali o patate, una proteina vera e la verdura - e `riclassifica` lo applica a primi e secondi. La pasta resta sempre un primo, perche' "niente pasta la sera" passa da li', e `nominaPasta` guarda anche il titolo: gli gnocchi fatti in casa dentro hanno patate e farina. Se puo' andare a cena lo dice `conCereale`, coi grammi: il pangrattato su una teglia non conta. Nei log del seed c'e' quanti ce ne sono senza glutine, senza lattosio, vegetariani e vegani: e' da li' che si decide quali scriverne noi.

Difficolta' e conservazione (`lib/ricette/conserva.ts`) sono stime da titolo e ingredienti, e la pagina lo dice.

## Le foto

`lib/foto/`. Scontrino, frigo aperto, data sulla confezione. Il modello **trascrive e basta**: i nomi si agganciano al vocabolario con la stessa `SOGLIA_CERTA` dei volantini, e in dispensa entra solo quello che confermi. La foto si rimpicciolisce sul telefono, passa da Anthropic e qui non si salva. `MODELLO_FOTO` cambia modello, `FOTO_AL_GIORNO` e' il tetto a testa: ogni foto costa qualche centesimo.

## Come si compone un pasto

Vale per chi ha la lista del nutrizionista; per gli altri i pasti vengono dal mazzo. Dosi, stagioni, fabbisogno ed esclusioni sono in comune.

Questa e' la parte che regge l'app, ed e' stata rifatta dopo che il primo piano generava tiramisu' a colazione. Il problema non era un filtro tarato male: era prendere una ricetta intera raccattata da un sito e infilarla in una casella. Una ricetta cosi' non ha pesi, la sua fascia e' indovinata da una parola, e non si sa cosa contiene - quindi nessuna regola nutrizionale e' applicabile.

Adesso il piano si costruisce dagli alimenti, in tre strati:

1. **`alimenti`** — il vocabolario, in `packages/db/src/alimenti/vocabolario.ts` e seminato a ogni deploy. Non e' un database nutrizionale completo: e' un elenco scritto a mano, nato in buona parte dalle diete su cui e' stato tarato il lettore PDF - che erano estive - e poi allargato. Quando manca qualcosa si aggiunge li', con i valori CREA in `nutrienti.ts` e i mesi in `stagioni.ts`. Ogni voce ha gruppo, ruoli che puo' coprire, fasce, porzione tipica ed **etichette** (lattosio, glutine, pane, maiale, carne rossa, pesce, uova, frutta a guscio, fritto, proteico, zuccheri)
2. **La tua lista** — `liste` e `lista_voci`, riempite dal PDF del nutrizionista oppure dalla spunta per categorie su `/ingredienti/gusti`. Ogni riga e' un posto in una fascia, con dentro le alternative equivalenti e i grammi. Dalla spunta la lista si costruisce da sola (`lib/lista/gusti.ts`), e ogni alimento finisce **solo nelle fasce che il vocabolario gli concede**: non e' un filtro messo dopo, la fettina non entra proprio nella colazione
3. **Lo schema del pasto** — `apps/web/lib/giornata/schema.ts`. Quanti posti ha il piatto, e quali ruoli possono riempirli
4. **Il compositore** — `apps/web/lib/giornata/componi.ts`. Riempie i posti dello schema pescando dalla tua lista, e applica il moltiplicatore del tipo di giorno

Il terzo strato e' arrivato dopo, per una colazione vera che l'app aveva prodotto: torta fatta in casa, salmone affumicato, yogurt, avocado, marmellata, noci, mango e granita siciliana. Otto alimenti, ognuno lecito nella sua fascia, e insieme non una colazione ma un inventario. Il difetto non era la scelta di un alimento, era il **conteggio**: il compositore pescava una cosa da ogni riga, e le righe sono una per ruolo - quindi piu' spuntavi, peggio mangiavi.

La regola che ne esce: **la lista dice cosa puo' entrare, lo schema dice quanti ne entrano, i pesi dicono chi entra oggi.** Un pranzo ha base, proteina, verdura e condimento; una colazione ha base, latticino, frutta e quello che ci metti sopra; uno spuntino ne ha due. Un test impedisce a qualunque fascia di superare i quattro posti, perche' e' esattamente li' che si torna all'inventario.

Due conseguenze. L'obiettivo senza i dati del corpo si calcola su quello che il piano ti mette davvero nel piatto, non sulla somma di tutte le righe spuntate - sarebbe un bersaglio irraggiungibile. E "questo mese ti manca qualcosa" dice **cosa** manca ("Colazione senza la frutta"), perche' adesso sa quale posto e' rimasto vuoto

La scelta fra alternative non e' un caso cieco: `lib/nutrizione/preferenze.ts` la inclina verso quello che mangi davvero (solo sopra `PASTI_MINIMI` pasti registrati - sotto, "mangi sempre il pollo" vuol dire che e' uscito due volte) e verso quello che e' in offerta questa settimana. I pesi cambiano **la frequenza, mai l'insieme**: le alternative restano quelle della tua lista, e un alimento con peso basso esce lo stesso ogni tanto, altrimenti dopo un mese mangeresti sempre le stesse quattro cose.

Le **sostituzioni equivalenti** (`lib/nutrizione/sostituzioni.ts`) rispondono a "non ho il pollo, ho il merluzzo". Non si cambia a peso - il merluzzo ha meno proteine, e 150 g di merluzzo al posto di 150 g di pollo perdono mezza porzione - si cambia a nutriente, e quale nutriente comanda dipende dal ruolo: proteina a proteine, base a carboidrati, grasso a grassi, verdura a peso perche' li' conta il volume.

### Il PDF del nutrizionista

`lib/lista/importa.ts` e `pdf.ts`. Il lettore ragiona a righe, e un PDF le righe non ce le ha: `righeDa` le ricostruisce dall'altezza delle parole. Fondere le pagine con unpdf dava una riga sola lunga dieci pagine, e non si leggeva nemmeno un giorno. La riga "Alternative: ..." si aggiunge al posto di sopra. Le diete vere hanno dentro i dati di chi le ha scritte e di chi le segue: nei test si usano solo PDF finti, e il repo e' pubblico.

### Da quanto pesi a quanti grammi di pasta

`apps/web/lib/nutrizione/fabbisogno.ts`. Le porzioni del vocabolario sono numeri di riferimento scritti a mano - 80 g di pasta, 150 g di pollo - ragionevoli per un adulto medio e **non** tarati su nessuno. Se il profilo ha i dati del corpo diventano le tue:

1. **Mifflin-St Jeor** da' il metabolismo basale
2. il **fattore di attivita'** porta al fabbisogno giornaliero
3. l'**obiettivo** lo sposta (mantenere, dimagrire −15%, massa +10%), e il tipo di giorno pure
4. il totale si divide fra i pasti con le quote classiche, **normalizzate sulle fasce che hai davvero**: chi non fa merenda non perde quel 10%, se lo vede ridistribuito
5. ogni pasto si compone con le porzioni di riferimento e poi si scala col fattore che serve, riusando `scalaComponenti` della ricalibrazione - lo stesso pezzo che sa tagliare dai grassi prima che dalla proteina

Due vincoli che non si toccano: **mai sotto il metabolismo basale**, e chi dimagrisce prende **piu'** proteine (1,5 g/kg contro 1,3; 1,8 per la massa), perche' in deficit la proteina e' quello che tiene il muscolo mentre il resto cala. I macro si fissano su due vincoli - proteine dal peso, grassi al 27% delle calorie - e i carboidrati prendono quello che resta: fissarne tre da' percentuali che poi non tornano.

I dati del corpo si danno al primo passo del benvenuto e si cambiano da `/profilo`: oggi dimagrire, fra un anno mantenere. E l'app dice che e' una stima: una formula non vede gli esami.

### Le stagioni

`packages/db/src/alimenti/stagioni.ts`, e vale per frutta e verdura e per nient'altro: la pasta non ha stagione, e mettere dodici mesi accanto a ogni scatoletta sarebbe rumore. Chi non compare nella tabella e' disponibile sempre - quello che arriva da lontano tutto l'anno (banane, ananas, limoni) non ha stagione **qui**, e quello che si conserva per mesi (mele, patate, cipolle) al banco c'e' davvero sempre.

Il filtro sta nel **compositore**, non nella lista. La lista e' quello che ti piace, la giornata e' quello che si mangia oggi: cosi' le pesche restano spuntate tutto l'anno e a giugno tornano da sole. Fuori stagione non entra nel pasto e non entra nemmeno nell'obiettivo, altrimenti risulteresti sempre sotto.

Quando una riga resta senza niente di stagione - hai spuntato solo frutta estiva e siamo a gennaio - il componente salta e la schermata di oggi **lo dice**, invece di lasciare un buco muto.

Un test controlla che ogni mese dell'anno abbia almeno tre frutti e tre verdure disponibili: e' quello che impedisce di accendere le stagioni e scoprire che da ottobre a marzo non c'e' niente da proporre.

### Le dosi non sono quelle della ricetta

`apps/web/lib/giornata/dosi.ts`, e nasce da un pranzo vero: pasta col pesto, 30 g di olio, tre formaggi grattugiati da 5 g l'uno. Nessuno dei due numeri e' un errore di calcolo - sono quelli della fonte, ridotti in proporzione. Ed e' li' il problema.

Una ricetta di un sito di cucina e' scritta per far venire buono il piatto, non per far tornare la tua giornata. L'olio e' abbondante perche' l'olio fa buono, e chi cucina non lo pesa. **Scalare in proporzione conserva la verita' della ricetta - ed e' per questo che si scala - ma conserva anche le sue esagerazioni**: un piatto in cui meta' delle calorie e' condimento resta meta' condimento anche quando diventa piccolo.

Il metro non si inventa, c'e' gia': **ogni alimento del vocabolario ha scritto quanto e' una sua porzione**. 10 g di olio, 80 g di pasta, 30 g di parmigiano. Finora servivano solo a comporre i pasti dalla lista; qui diventano il limite. La ricetta dice **cosa** c'e' dentro, il vocabolario dice **quanto** ne va in un piatto. La prima cosa non si tocca mai, la seconda e' nostra - ed e' esattamente la riga fra citare una ricetta e riscriverla.

Tre passaggi, e il terzo conta quanto il primo:

1. **Il tetto.** Nessun ingrediente supera la sua porzione per piu' di 2,5 volte. Sta largo apposta: scatta solo quando la ricetta e' fuori scala, e una ricetta abbondante resta abbondante. I grassi aggiunti e i dolci stanno a 1,5, la frutta secca a 1,8, perche' sono l'unico posto dove tutte le ricette sbandano nella stessa direzione e dove a 9 kcal al grammo si vede subito
2. **Il q.b.** Sotto un quarto della porzione - e sotto i 20 g - non si scrive un peso. "Pecorino 5 g" ti fa comprare, pesare e sporcare una bilancia per un cucchiaino, e sembra una precisione che non abbiamo. Vale per condimenti, latticini, erbe, frutta: **non** per pasta, pane, carne, pesce, uova e legumi, che sono quello su cui il piatto si regge - se vengono minuscoli il difetto sta altrove, e un "q.b." lo nasconderebbe
3. **Le calorie tolte tornano.** Togliere 15 g di olio vuol dire togliere 135 kcal, e un pranzo che doveva darne 650 e ne da' 515 non e' piu' sano: ti fa alzare con fame, che e' il modo piu' sicuro di mollare una dieta. Tornano **sul resto** - piu' pasta, piu' verdura, piu' proteina - che e' quello che direbbe chiunque davanti a un piatto troppo condito: meno olio, non meno piatto. Sul condimento non tornano mai, altrimenti il primo passaggio si annullerebbe da solo

Sul pranzo da cui e' nato: da 57% di calorie dal grasso a 32%, calorie invariate.

**Il catalogo non si tocca.** Le dosi si sistemano quando il piatto si compone, non riscrivendo le 2000 righe in database: su `/ricette` la ricetta resta quella scaricata, com'e' giusto, e cambia il **tuo** piatto. E una dose ridotta si dichiara - la pillola "ridotto" accanto all'ingrediente - perche' chi apre la ricetta alla fonte trova scritto il doppio dell'olio e senza una riga penserebbe a un errore.

Quello che dosare **non** puo' fare e' aggiungere quello che nel piatto non c'e': un pesto resta senza proteine per quanto lo si aggiusti. Quello e' mestiere della **scelta** della ricetta (`distanza` in `daRicetta.ts`), che e' l'altra meta' ed e' un problema diverso.

### Dal catalogo al ricettario

`apps/web/lib/ricette/normalizza.ts` e `posti.ts`, con `archivio.ts` che tiene il conto.

Il catalogo raccolto dai siti aveva tutto quello che serve per una scheda - foto, ingredienti, procedimento - e non si poteva usare, per due motivi che sono lo stesso motivo: una ricetta del catalogo e' un **blocco chiuso**. Porta i suoi grammi, e infilarla nel piano vuol dire o ignorare i suoi - e allora la foto mente sulle porzioni - o ignorare i tuoi, e allora tutto il calcolo su peso, altezza e obiettivo diventa decorazione. E non sappiamo cosa contiene, quindi nessuna esclusione e' garantita.

La normalizzazione scioglie tutti e due i nodi in un colpo. Ogni ricetta si legge **una volta sola** e il risultato si salva sulla riga: le righe diventano alimenti del vocabolario, le etichette si sommano dagli alimenti (mai dai tag della fonte), e i ruoli diventano i **posti**. A quel punto quella ricetta e' una ricetta del ricettario a tutti gli effetti - i tuoi grammi ci entrano dentro - e si porta dietro la foto e il procedimento veri.

Tre scelte che tengono:

- **Il modello sceglie per nome, non per id.** Un nome inventato non si risolve e la riga diventa `sconosciuto`, che e' quello che vogliamo; un id inventato punterebbe a un alimento vero e non se ne accorgerebbe nessuno
- **Una riga non capita, nemmeno alla seconda lettura, toglie la garanzia a tutta la ricetta.** Se non so cos'e' la terza riga non posso giurare che dentro non ci sia glutine, quindi `posti` resta vuoto e la ricetta non entra nel piano: resta sfogliabile. E' la differenza fra "questa ricetta non contiene pesce" e "nelle righe che ho capito non c'e' pesce"
- **Il procedimento resta parola della fonte.** Non ci infiliamo segnaposto: "cuocete la pasta" va bene per 80 g come per 120, e riscrivere il testo di qualcun altro per far tornare un numero romperebbe una ricetta che funziona. La fonte si cita, col link

Gira su Haiku perche' il lavoro e' estrazione, non giudizio - si cambia con `MODELLO_NORMALIZZA` - e con gli structured outputs, che garantiscono la forma invece di sperarci. Il worker bussa a `POST /api/interno/normalizza` un blocco alla volta (`RICETTE_PER_GIRO`, venti): il vocabolario resta nella cache del prompt fra una ricetta e l'altra, un errore costa un blocco e non un giro, e la spesa si spalma. Senza la chiave la rotta risponde 503 col motivo scritto, e nei log si legge - non e' un guasto.

### Il ricettario di casa

Sta in `apps/web/lib/ricettario/`. Una ricetta del catalogo e' un blocco chiuso: porta i suoi ingredienti e i suoi grammi, e per usarla dovresti piegare la tua lista alla sua. Una ricetta del ricettario porta invece **posti** (`{pasta}`, `{verdura}`, `{grasso}`), e i posti li riempiono i componenti del pasto, coi grammi gia' calcolati. La stessa ricetta vale per chiunque e per ogni giorno, e non serve la chiave: e' un elenco scritto a mano in `libro.ts`.

`abbina` assegna un componente per posto - prima i posti stretti, quelli che accettano pochi gruppi, altrimenti un posto largo si prende il componente che serviva a un posto stretto. Il gruppo dell'alimento conta piu' del ruolo: il ruolo lo deduciamo noi, il gruppo sta scritto nel vocabolario.

La compatibilita' ha tre livelli e non e' si'/no, perche' il si'/no butterebbe via quasi tutto: **calza** (usa i componenti del pasto), **vicina** (li usa, qualcuno fuori dal solito), **adattabile** (manca un posto e l'app dice quale). Due posti vuoti non sono un adattamento: e' un'altra ricetta, e la proposta si scarta.

`giornata_pasti.ricetta_libro` tiene quale hai scelto, cosi' "altra ricetta" non ricompone il pasto: i grammi restano quelli, cambia solo come li cucini. Ricomporre il pasto azzera la scelta.

Il libro scritto a mano e il catalogo normalizzato finiscono nello stesso mucchio: `proposte()` li mette insieme, perche' una volta convertita una ricetta del catalogo parla la stessa lingua. Gli id del catalogo portano il prefisso `catalogo-`, altrimenti l'id 12 del libro e l'id 12 del catalogo sarebbero la stessa cosa dentro `giornata_pasti.ricetta_libro`.

I passi delle ricette del catalogo si leggono **solo per quella scelta**: sono il campo piu' pesante della riga, e caricarli per duecento candidate a ogni apertura della pagina di oggi sarebbe mezzo mega per niente.

Una ricetta del catalogo non ancora normalizzata, o normalizzata ma con una riga non capita, ha `posti` vuoto e non entra nel piano. Resta sfogliabile su `/ricette`, che e' quello per cui il catalogo e' nato.

### Il benvenuto a passi

`apps/web/app/benvenuto/[passo]` e i passi in `apps/web/lib/benvenuto/passi.ts`. Chi si iscrive non trova una colonna di schede da compilare - quella la chiudi - ma una domanda per volta: **corpo**, **movimento**, **come stai**, **allergie e intolleranze**, **cosa non ti piace**, **con cosa cucini**, **i tuoi pasti** (quali, per quanti, in quanto tempo), **dove fai la spesa** e in fondo **le ricette**: si sfoglia il mazzo e si preparano i primi giorni. La spunta degli ingredienti su `/ingredienti/gusti` serve solo a chi si fa la lista a mano, e ci si arriva da `/ingredienti`.

Ogni passo **scrive subito** invece di tenere tutto in memoria fino alla fine. Serve a due cose: se chiudi il telefono a meta' non ricominci da capo, e soprattutto il passo dopo puo' leggere quello che hai appena scelto. E' cosi' che chi al quarto passo toglie il pesce, al sesto non se lo trova fra le carte da sfogliare - l'esclusione e' gia' nel database quando il mazzo fa la sua query. Una domanda che dipende da una risposta ancora in un campo nascosto non sarebbe personalizzata, sarebbe indovinata.

L'ordine dei passi segue la stessa logica: **la salute viene prima di cosa togliere**, perche' una condizione puo' proporre un'esclusione - il glutine con Hashimoto - e `esclusioniSuggeriteDa` la mostra accanto alla sua casella, in giallo, col motivo e il nome della condizione che la propone. Proposta, mai spuntata: la condizione inclina le porzioni da sola, il divieto lo accendi tu. Una proposta che arrivasse dopo la domanda non servirebbe a niente.

`/profilo` resta la stessa roba per intero, su una pagina sola: il benvenuto e' il primo giro, il profilo e' dove si torna. Chi arriva su una pagina che compone un piano senza i dati del corpo viene mandato a `/benvenuto/corpo` da `utenteConProfilo()`, e dentro il benvenuto non si salta avanti: senza il primo passo gli altri non hanno su cosa appoggiarsi.

### Esclusioni e impostazione sono due cose diverse

Non vanno mai mischiate nella stessa lista, ed e' questo che rendeva inutile la versione precedente del wizard.

- **Esclusioni** (`profilo.esclusioni`): etichette, in due blocchi, `ALLERGIE` (fanno male) e `SCELTE` (vegetariano, vegano, senza maiale). Rigide tutte e due. Le etichette che si possono ricavare le ricava `packages/db/src/alimenti/allergeni.ts`, anche dalle righe libere: il brodo di carne non si pesa, ma il risotto non e' piu' vegetariano. Un alimento che ne porta una non entra mai, in nessuno schema. Sono affidabili perche' l'etichetta sta sull'alimento
- **Impostazione** (`profilo.impostazione`): una sola alla volta. Non toglie niente, sposta i moltiplicatori di porzione per ruolo. La proteica alza la proteina e abbassa la base, quella per dimagrire taglia i grassi ed esclude i fritti

- **Attenuazioni** (`profilo.attenuazioni`): la via di mezzo, in `lib/nutrizione/attenuazioni.ts`. Esistono per due etichette sole e fanno due cose diverse. Il **glutine si riduce**: una fonte per pasto, non piu' di `PASTI_CON_GLUTINE` pasti al giorno, e se togliendola la riga resta vuota passa lo stesso - `preferiSenza` e' tutta qui, ed e' la differenza fra ridurre e togliere. Il **lattosio si sostituisce**: la mozzarella diventa mozzarella senza lattosio, stesso posto e stessi grammi (`packages/db/src/alimenti/lattosio.ts`). Gli stagionati restano dove sono, il lattosio se l'e' mangiato la stagionatura. Un'attenuazione su un'etichetta che escludi non ha senso e si scarta: vince l'esclusione, che e' la scelta piu' netta

Perche' esistono: fra l'allergia e il niente c'e' il caso piu' comune di tutti - gli esami dicono che non sei celiaco, ma quando esageri con pasta e pane stai gonfio. Togliere il glutine a quella persona la fa vivere da celiaco senza esserlo, e senza la diagnosi nessuno controlla che la dieta resti completa.

### Cosa non ti piace

`lib/nutrizione/gusti.ts` e `app/componenti/gusti.tsx`, uguale nel benvenuto e nel profilo. Si dice **quello che non vuoi**, non quello che usi: sono cinque cose invece di duecento. I nomi stanno in `profilo.daEvitare`, alimenti del vocabolario piu' gli `AROMI`, che nel vocabolario non ci sono.

- **`nonMangia(profilo)`** mette insieme categorie e singoli in un elenco solo, coi singoli scritti `=Melanzane`. E' quello che si passa a chi sceglie il cibo, e si controlla con `ammesso`. Leggere `profilo.esclusioni` da solo vuol dire dimenticarsi meta' delle risposte
- **Se fa il piatto, la ricetta non si propone. Se insaporisce e basta, resta** e accanto c'e' scritto "Fai senza aglio" (`daLasciareFuori`, sulle righe senza un alimento collegato). Altrimenti chi non sopporta l'aglio perderebbe mezzo catalogo per uno spicchio
- **Quanto costa si dice subito**: togliere un ingrediente che sta in tante ricette mostra quante ne perdi
- Sono gusti, non allergie: quelle stanno fra le categorie

### L'ingrediente che non hai mai detto

`lib/gusti/`. Nessun elenco contiene tutto, quindi quando una ricetta porta un ingrediente **insolito** (`INSOLITI`, piu' quelli stimati) di cui non si sa niente, si chiede "Ti piace?": sulla carta del mazzo, su oggi appena la settimana e' pronta, e in cucina.

- **Si'** finisce in `profilo.piacciono` e pesa un po' di piu'. **No** finisce in `daEvitare` e cambia subito ogni pasto previsto che lo contiene (`cambiaPiatto`), mai quelli mangiati o bloccati
- Una domanda per ricetta, e solo sugli insoliti: chiedere della pasta e' rumore. Tenere o mangiare un piatto vale come un si' (`noti.ts`)

### L'ingrediente che non c'e' nel vocabolario

`lib/ricette/nuovi-alimenti.ts`. Prima una riga sconosciuta buttava via la ricetta in silenzio. Adesso le righe rimaste fuori si leggono una seconda volta, e quello che si capisce entra in `alimenti` con `stimato` vero e l'etichetta `da_controllare`; quello che non torna (`comeAlimento`) si butta, e la ricetta resta fuori.

- **Chi ha segnato un'allergia o un'intolleranza quelle ricette non le vede**: ci pensa `nonMangia`. Chi ha fatto solo una scelta (vegetariano, senza maiale) si'
- Per confermarne uno si scrive in `vocabolario.ts` con lo stesso nome: il seed toglie il segno. Nei log del worker c'e' "alimenti nuovi, da controllare"
- `ricette.lettura` dice con quale versione e' stata letta. Alzare `LETTURA` in `archivio.ts` rilegge **una volta** quelle rimaste fuori, e si paga

`profilo.alimentiScelti` sono gli ingredienti spuntati su `/ingredienti/gusti`: la stessa spunta che costruisce la lista, e che serve poi a pesare le alternative e a proporre le sostituzioni.

Due regole che restano:

- Finche' `ricette.normalizzataIl` e' nulla, l'app **non** sa gli allergeni di quella ricetta e deve dirlo. Mai "senza allergeni" su una ricetta non normalizzata
- Le esclusioni valgono sugli **alimenti**, non sulle ricette suggerite. La UI lo dichiara: chi ha un'allergia vera non deve fidarsi di un suggerimento di ricetta

### Le condizioni di salute

`apps/web/lib/nutrizione/condizioni.ts`, dieci: Hashimoto, colesterolo, pressione, glicemia, reflusso, colon irritabile, gotta, ferro basso, fegato grasso, stitichezza. Una condizione **inclina, non vieta** - sposta quanto spesso un alimento esce, e non toglie mai niente per sempre: il divieto sta fra le esclusioni, che scegli tu, e non si accende da solo per una diagnosi.

Ogni regola dice cosa fa **e quanto si sa**, con le prove guardate una per una: sul kiwi nella stitichezza c'e' scritto che regge il confronto con lo psillio ed e' quello che si smette di prendere meno spesso; sulle ciliegie nella gotta c'e' scritto che la certezza e' bassa e le metto perche' non costano niente; sui tannini del te' c'e' scritto che conta **quando** lo bevi, e che la distanza dalla tazzina l'app non la sa. Le regole si spengono una alla volta.

`esclusioniSuggeriteDa` fa proporre a una condizione un'esclusione senza accenderla - il glutine con Hashimoto - ed e' il motivo per cui nel benvenuto il passo "come stai" viene **prima** di "allergie e intolleranze". Nell'interfaccia le regole stanno chiuse finche' non spunti la patologia, e si aprono senza una riga di JavaScript (`app/componenti/salute.tsx`, una copia sola per benvenuto e profilo).

### La classificazione delle ricette

`ricette.ruolo` (primo, secondo, dolce...) decide `ricette.fasce`, cioe' in quali pasti una ricetta puo' essere suggerita. Sta in `apps/web/lib/ricette/fasce.ts` ed e' una tabella di parole, non un modello: costa zero e si corregge a mano. Ruolo nullo vuol dire che non l'abbiamo capito, e la ricetta non viene mai suggerita.
