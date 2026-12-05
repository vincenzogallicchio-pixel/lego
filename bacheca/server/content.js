'use strict';
/* Contenuti del corso: lezioni, scalette, attività per le squadre e quiz.
   Fonti: Engineering Notebook ITA 2026-27, Robot Game Rulebook ITA, schede FLL Tutorials. */

const ICONS = ['🌿', '🦋', '🐜', '🐸', '🍄', '🦉', '🐝', '🌳', '🦊', '🐢', '🐛', '🌸', '🦎', '🐦', '🐟', '🍃'];
const COLORS = ['#3E9B4F', '#2C7DA0', '#A867BA', '#F2B632', '#D9453D', '#8B5E3C'];
const BADGES = ['Teamwork', 'Inclusione', 'Impatto', 'Divertimento', 'Scoperta', 'Innovazione', 'Gracious Professionalism', 'Coopertition'];
const CARTE = ['Sole', 'Bombo', 'Fungo', 'Roccia', 'Erba', 'Topo', 'Lombrico', 'Formica', 'Ragno', 'Fiume', 'Picchio', 'Pioggia', 'Foglia secca', 'Farfalla', 'Fiore', 'Albero', 'Serpente', 'Rana', 'Lumaca', 'Foglia viva', 'Gufo', 'Scoiattolo', 'Suolo', 'Cervo'];
const RUOLI = ['Capitano', 'Designer creativo', 'Ricercatore', 'Comunicatore', 'Project manager', 'Manager dei materiali', 'Costruttore', 'Stratega delle missioni', 'Programmatore'];
const MISSIONI = ['1 · Ricognizione con il drone', '2 · Semi esplosivi', '3 · Gira il sasso', '4 · Foglie fortunate', '5 · Radici in cammino', '6 · Formiche tagliafoglie', '7 · Fungo gigante', '8 · Groviglio', '9 · Piattaforma di ricerca', '10 · Microhabitat fragili', '11 · Finestra sul passato', "12 · L'albero antico", '13 · Specie chiave', '14 · Semi di rinascita', '15 · Architettura biocentrica'];
const SPUNTI = ['1 · Droni e tecnologia aerea', '2 · Strumenti per studiare le piante', '3 · Fototrappole e sensori', "4 · Ripristinare un'area naturale"];
const RUBRICA = ['1 · Iniziale', '2 · In sviluppo', '3 · Competente', '4 · Eccellente'];

const T = (key, label, extra) => Object.assign({ key, type: 'text', label }, extra || {});
const A = (key, label, extra) => Object.assign({ key, type: 'textarea', label }, extra || {});
const S = (key, label, options) => ({ key, type: 'select', label, options });
const H = (label) => ({ type: 'heading', label });
const I = (key, label) => ({ key, type: 'image', label });
const CT = (key, label) => ({ key, type: 'checktext', label });

const LESSONS = [
  {
    key: 'l1', n: 1, title: 'Benvenuti in BIOGLOW', core: 'Teamwork e Inclusione',
    summary: 'Come funziona la gara, squadre, ruoli e le 15 missioni.',
    steps: [['Accoglienza e provocazione', 5], ['La gara FLL', 15], ['Squadre e ruoli', 7], ['Cosa abbiamo in comune?', 13], ['Le 15 missioni', 14], ['Riflessione e chiusura', 6]],
    activities: [
      { key: 'l1-ruoli', title: 'I ruoli della squadra', intro: 'Scrivete chi ricopre ogni ruolo oggi. Con squadre piccole, una persona può avere più ruoli.',
        fields: RUOLI.map((r, i) => T('r' + i, r, { ph: 'Nome' })) },
      { key: 'l1-comune', title: 'Cosa abbiamo in comune?', intro: 'Dopo il gioco dei biglietti: scrivete almeno 3 cose che avete in comune.',
        fields: [T('c1', 'Cosa abbiamo in comune (1)'), T('c2', 'Cosa abbiamo in comune (2)'), T('c3', 'Cosa abbiamo in comune (3)')] },
      { key: 'l1-missioni', title: 'Le nostre due missioni', intro: 'Scegliete due missioni. A quale fenomeno reale della foresta somigliano? A quale spunto del Progetto innovativo si collegano?',
        fields: [H('Prima missione'), S('m1', 'Missione', MISSIONI), A('m1c', 'Cosa deve fare il robot?'), A('m1f', 'A quale fenomeno reale somiglia?'), S('m1s', 'Spunto per il progetto', SPUNTI),
          H('Seconda missione'), S('m2', 'Missione', MISSIONI), A('m2c', 'Cosa deve fare il robot?'), A('m2f', 'A quale fenomeno reale somiglia?'), S('m2s', 'Spunto per il progetto', SPUNTI)] },
      { key: 'l1-riflessione', title: 'Riflettiamo insieme', intro: 'Le tre domande del Notebook (sessione 1).',
        fields: [A('q1', 'In che modo i modelli delle missioni sono collegati agli spunti per il progetto?'), A('q2', 'Quali modelli vi sembrano più interessanti, e perché?'), A('q3', 'Come pensate di divertirvi lavorando alla sfida?')] },
    ],
    quiz: [
      { q: 'Quante aree vengono valutate nella FLL Challenge?', o: ['2', '3', '4', '6'], c: 2, e: 'Core Values, Progetto innovativo, Robot Design e Robot Game.' },
      { q: 'Quanto vale ciascuna delle aree sul risultato complessivo?', o: ['10%', '20%', '25%', '50%'], c: 2, e: 'Le quattro aree contano allo stesso modo: 25% ciascuna.' },
      { q: 'Quanto dura un round di Robot Game?', o: ['1 minuto', '2 minuti e 30 secondi', '5 minuti', '10 minuti'], c: 1, e: 'Il round dura 2 minuti e 30 secondi.' },
      { q: 'Quanti round ufficiali si giocano e quale punteggio conta?', o: ['1 round, quello unico', '3 round, vale il migliore', '3 round, vale la somma', '5 round, vale l\'ultimo'], c: 1, e: 'Tre round ufficiali: conta solo il punteggio migliore.' },
      { q: 'Quanto può durare la presentazione del Progetto innovativo?', o: ['1 minuto', '5 minuti', '15 minuti', '35 minuti'], c: 1, e: 'Al massimo 5 minuti. I giudici interrompono se si supera il tempo.' },
      { q: 'Quanti sono i Core Values di FIRST?', o: ['3', '4', '6', '9'], c: 2, e: 'Sono sei: Teamwork, Inclusione, Impatto, Divertimento, Scoperta, Innovazione.' },
      { q: 'Quale NON è un Core Value?', o: ['Teamwork', 'Inclusione', 'Velocità', 'Scoperta'], c: 2, e: 'Velocità non è un Core Value.' },
      { q: 'Cosa significa Coopertition?', o: ['Competere senza regole', 'Aiutarsi tra squadre anche mentre si gareggia', 'Vincere a ogni costo', 'Lavorare ognuno da solo'], c: 1, e: 'Imparare è più importante che vincere: ci aiutiamo anche mentre gareggiamo.' },
      { q: 'Quale ruolo scrive i programmi del robot?', o: ['Capitano', 'Comunicatore', 'Programmatore', 'Manager dei materiali'], c: 2, e: 'Il Programmatore crea i programmi nell\'app.' },
      { q: 'Qual è il tema della stagione 2026-27?', o: ['Dinosauri', 'Biodiversità (BIOGLOW)', 'Oceani', 'Spazio'], c: 1, e: 'BIOGLOW: la biodiversità, con le foreste pluviali al centro.' },
      { q: 'Quante missioni ha il Robot Game BIOGLOW?', o: ['10', '12', '15', '20'], c: 2, e: 'Sono 15 missioni.' },
      { q: 'Dopo il lancio, il robot deve essere…', o: ['Telecomandato', 'Autonomo', 'Spinto a mano', 'Guidato dal tecnico'], c: 1, e: 'Il robot lavora da solo secondo il programma. I telecomandi non sono ammessi.' },
      { q: 'Quanti motori può avere al massimo il robot?', o: ['2', '3', '4', '6'], c: 2, e: 'Al massimo 4 motori e un solo hub per round.' },
      { q: 'Cosa chiede il Progetto innovativo di quest\'anno?', o: ['Costruire un drone', 'Trovare un problema che minaccia la biodiversità e proporre una soluzione', 'Disegnare un logo', 'Programmare un videogioco'], c: 1, e: 'Un problema per la biodiversità e una soluzione innovativa per proteggerla.' },
    ],
  },
  {
    key: 'l2', n: 2, title: 'La rete della vita', core: 'Scoperta',
    summary: 'Ecosistemi, biodiversità, gioco del gomitolo, caccia al tesoro, nome e logo.',
    steps: [['Ripasso', 5], ['Le parole della natura', 10], ['Il gioco del gomitolo', 15], ['Caccia al tesoro', 17], ['Nome e logo', 10], ['Chiusura', 3]],
    activities: [
      { key: 'l2-parole', title: 'Le parole della natura', intro: 'Scrivete cosa significa, con parole vostre.',
        fields: ['Ecosistema', 'Organismo', 'Biotico', 'Abiotico', 'Biodiversità', 'Catena alimentare'].map((p, i) => A('p' + i, p, { rows: 2 })) },
      { key: 'l2-gomitolo', title: 'Il gioco del gomitolo', intro: 'Dopo il gioco.',
        fields: [T('carta', 'La mia carta era…'), A('legami', 'Come si collegava ad altre carte?'), A('manca', 'Se questo elemento sparisse, cosa succederebbe?'), A('squadra', 'Come possiamo essere una buona rete come squadra?')] },
      { key: 'l2-caccia', title: 'Caccia al tesoro della biodiversità', intro: 'Spuntate ciò che avete trovato e scrivete cosa. Restate nell\'area e non disturbate nulla.',
        fields: [
          CT('h1', '5 elementi non viventi (acqua, luce, suolo…)'), CT('h2', '5 esseri viventi'), CT('h3', '1 fase del ciclo dell\'acqua'), CT('h4', '2 fonti di energia rinnovabile'),
          CT('h5', '1 predatore: cosa mangia?'), CT('h6', '1 preda: chi la mangia?'), CT('h7', '1 erbivoro, 1 onnivoro, 1 carnivoro'), CT('h8', '3 organismi che volano o nuotano'),
          CT('h9', '2 organismi che camminano o strisciano'), CT('h10', '1 impollinatore: chi porta il polline?'), CT('h11', 'La casa di un animale (albero, terreno, acqua)'),
          CT('h12', 'Sollevate una pietra: quanti animaletti vedete?'), CT('h13', 'Quanti semi diversi trovate?'), CT('h14', 'Esaminate il suolo: cosa c\'è dentro?'),
          CT('h15', '1 organismo mimetizzato'), CT('h16', '1 organismo che cambia forma (metamorfosi)'), A('catena', 'La nostra catena alimentare (A → B → C)')] },
      { key: 'l2-identita', title: 'Nome e logo della squadra', intro: 'Scegliete insieme il nome e disegnate il logo. Potete caricare la foto di un disegno o di un logo fatto con i mattoncini.',
        fields: [{ type: 'identity' }, A('idee', 'Idee per il nome'), A('perche', 'Perché abbiamo scelto questo nome e questo simbolo?')] },
    ],
    quiz: [
      { q: 'Cos\'è un ecosistema?', o: ['Un solo animale', 'Esseri viventi e ambiente che interagiscono', 'Una foresta senza animali', 'Un tipo di robot'], c: 1, e: 'Viventi e ambiente fisico che interagiscono tra loro.' },
      { q: 'Quale di questi è un elemento abiotico?', o: ['Fungo', 'Roccia', 'Formica', 'Albero'], c: 1, e: 'Abiotico = non vivente: roccia, acqua, luce, aria.' },
      { q: 'Quale di questi è un elemento biotico?', o: ['Pioggia', 'Roccia', 'Rana', 'Fiume'], c: 2, e: 'Biotico = vivente: la rana è un essere vivente.' },
      { q: 'Cos\'è la biodiversità?', o: ['La varietà della vita', 'Un tipo di plastica', 'Il numero di alberi', 'Una malattia'], c: 0, e: 'La varietà della vita: tante specie in tanti habitat.' },
      { q: 'Chi è un impollinatore?', o: ['Ape', 'Roccia', 'Lombrico', 'Fiume'], c: 0, e: 'Gli impollinatori portano il polline da un fiore all\'altro: api, bombi, farfalle.' },
      { q: 'Un predatore è un animale che…', o: ['Mangia solo piante', 'Caccia e mangia altri animali', 'Vive nelle caverne', 'Non mangia mai'], c: 1, e: 'Il predatore caccia le sue prede.' },
      { q: 'Cos\'è il mimetismo (camouflage)?', o: ['Cambiare nome', 'Confondersi con l\'ambiente', 'Volare via', 'Dormire di giorno'], c: 1, e: 'Un organismo mimetizzato si confonde con ciò che lo circonda.' },
      { q: 'Cos\'è la metamorfosi?', o: ['Mangiare molto', 'Cambiare forma nella vita, come bruco → farfalla', 'Migrare d\'inverno', 'Fare un nido'], c: 1, e: 'Alcuni animali cambiano forma da giovani ad adulti.' },
      { q: 'Cosa descrive una catena alimentare?', o: ['Dove vive un animale', 'Chi mangia chi', 'Il clima', 'Il peso di un animale'], c: 1, e: 'Chi mangia chi: la strada dell\'energia in un ecosistema.' },
      { q: 'Nel gioco del gomitolo, cosa rappresenta il filo?', o: ['Il tempo', 'I collegamenti tra gli elementi', 'La velocità', 'La distanza'], c: 1, e: 'Mostra come gli elementi di un ecosistema dipendono gli uni dagli altri.' },
      { q: 'Qual è l\'idea del Core Value Scoperta?', o: ['Vincere sempre', 'Esplorare nuove idee e abilità', 'Non sbagliare mai', 'Lavorare da soli'], c: 1, e: 'Esploriamo nuove idee e abilità: facciamo domande e proviamo.' },
    ],
  },
  {
    key: 'l3', n: 3, title: 'Specie chiave e il nostro problema', core: 'Impatto',
    summary: 'Specie chiave e invasive, scelta del problema da affrontare.',
    steps: [['Ripasso', 5], ['Specie chiave', 15], ['Specie invasive', 12], ['Scegliamo il nostro problema', 20], ['Chiusura', 8]],
    activities: [
      { key: 'l3-chiave', title: 'Specie chiave', intro: 'Cercate un esempio per ogni tipo di specie chiave (anche del vostro territorio). Cosa succederebbe se sparisse?',
        fields: [H('Predatori'), T('p1', 'Specie'), A('p2', 'Perché è importante per l\'ecosistema?'), H('Ingegneri dell\'ecosistema'), T('e1', 'Specie'), A('e2', 'Perché è importante per l\'ecosistema?'), H('Mutualisti'), T('m1', 'Specie'), A('m2', 'Perché è importante per l\'ecosistema?')] },
      { key: 'l3-invasive', title: 'Specie invasive', intro: 'Cercate specie invasive della vostra zona e l\'effetto sull\'ecosistema.',
        fields: [H('Competizione'), T('c1', 'Specie invasiva'), A('c2', 'Effetto sull\'ecosistema'), H('Predazione'), T('p1', 'Specie invasiva'), A('p2', 'Effetto sull\'ecosistema'),
          H('Malattie o parassiti'), T('d1', 'Specie invasiva'), A('d2', 'Effetto sull\'ecosistema'), H('Alterazione dell\'habitat'), T('a1', 'Specie invasiva'), A('a2', 'Effetto sull\'ecosistema'),
          A('ripristino', 'Scegliete un caso: come si potrebbe ripristinare l\'equilibrio?')] },
      { key: 'l3-problema', title: 'Il nostro problema', intro: 'Scegliete un problema che mette a rischio la biodiversità. Definitelo con chiarezza.',
        fields: [A('idee', 'Idee di problemi che ci interessano'), A('problema', 'Il nostro problema (una o due frasi)'), A('perche', 'Perché è importante risolverlo?'), A('chi', 'Chi ne è colpito? Chi ne trarrebbe beneficio?'), A('esperti', 'Con quali esperti potremmo parlare?'), A('gite', 'Che uscite o visite potremmo fare?')] },
    ],
    quiz: [
      { q: 'Cos\'è una specie nativa?', o: ['Una specie arrivata da poco', 'Una specie che vive naturalmente in un\'area', 'Una specie rara', 'Una specie domestica'], c: 1, e: 'Le specie native vivono naturalmente in un\'area.' },
      { q: 'Come arrivano le specie introdotte?', o: ['Da sole, volando', 'Portate dall\'uomo, di proposito o per caso', 'Con la pioggia', 'Non arrivano mai'], c: 1, e: 'Sono introdotte dall\'uomo, intenzionalmente o accidentalmente.' },
      { q: 'Cos\'è una specie invasiva?', o: ['Una specie nativa', 'Una specie introdotta che danneggia l\'ecosistema', 'Una specie estinta', 'Un animale domestico'], c: 1, e: 'Può cambiare o distruggere gli ecosistemi.' },
      { q: 'Quale NON è un modo in cui le specie invasive danneggiano un ecosistema?', o: ['Competizione per cibo e spazio', 'Predazione', 'Portare malattie', 'Aiutare tutte le specie native'], c: 3, e: 'Competizione, predazione, malattie e alterazione dell\'habitat sono i danni tipici.' },
      { q: 'Cos\'è una specie chiave?', o: ['La specie più numerosa', 'Una specie con un effetto molto grande sull\'ecosistema rispetto alla sua quantità', 'Una specie rara', 'Una specie da compagnia'], c: 1, e: 'Se sparisce, l\'ecosistema può cambiare molto, anche se è poco numerosa.' },
      { q: 'Le mangrovie sono un esempio di…', o: ['Predatori', 'Ingegneri dell\'ecosistema', 'Mutualisti', 'Specie invasive'], c: 1, e: 'Le mangrovie creano e cambiano l\'habitat: prevengono l\'erosione e ospitano molte specie.' },
      { q: 'Cosa è successo a Yellowstone reintroducendo i lupi nel 1995?', o: ['Nulla', 'L\'ecosistema ha ritrovato equilibrio: meno alci, più piante', 'Tutti gli animali sono spariti', 'È arrivata la neve'], c: 1, e: 'Il lupo è un predatore chiave: riducendo i wapiti, piante e altri animali sono tornati a crescere.' },
    ],
  },
  {
    key: 'l4', n: 4, title: 'Ricercatori in azione', core: 'Teamwork',
    summary: 'Parole chiave, fonti affidabili, prendere appunti.',
    steps: [['Ripasso', 5], ['Come si fa ricerca', 15], ['Cerchiamo e prendiamo appunti', 25], ['Condividiamo cosa abbiamo scoperto', 10], ['Chiusura', 5]],
    activities: [
      { key: 'l4-parole', title: 'Parole chiave', intro: 'Quali parole userete per cercare informazioni sul vostro problema?',
        fields: [T('k1', 'Parola chiave 1'), T('k2', 'Parola chiave 2'), T('k3', 'Parola chiave 3'), T('k4', 'Parola chiave 4'), A('domanda', 'La nostra domanda di ricerca')] },
      { key: 'l4-fonti', title: 'Note di ricerca', intro: 'Per ogni fonte scrivete autore, titolo e link, cosa avete scoperto e quanto la ritenete affidabile.',
        fields: [H('Fonte 1'), T('f1', 'Autore, titolo, link'), A('f1n', 'Cosa abbiamo scoperto'), S('f1a', 'Affidabilità', RUBRICA.map((r, i) => ['Poco affidabile', 'Abbastanza affidabile', 'Affidabile', 'Molto affidabile'][i])),
          H('Fonte 2'), T('f2', 'Autore, titolo, link'), A('f2n', 'Cosa abbiamo scoperto'), S('f2a', 'Affidabilità', ['Poco affidabile', 'Abbastanza affidabile', 'Affidabile', 'Molto affidabile']),
          H('Fonte 3'), T('f3', 'Autore, titolo, link'), A('f3n', 'Cosa abbiamo scoperto'), S('f3a', 'Affidabilità', ['Poco affidabile', 'Abbastanza affidabile', 'Affidabile', 'Molto affidabile']),
          A('problemi', 'Che problemi legati al nostro tema abbiamo trovato?'), A('soluzioni', 'Che soluzioni esistono già?')] },
      { key: 'l4-esperto', title: 'Intervista a un esperto', intro: 'Preparate le domande per un esperto (insegnante, guardia forestale, veterinario, agricoltore, biologo…).',
        fields: [T('chi', 'Chi vorremmo incontrare?'), T('comp', 'Qual è la sua competenza?'), A('dom', 'Domande da fare')] },
    ],
    quiz: [
      { q: 'Qual è un buon primo passo di una ricerca?', o: ['Copiare il primo risultato', 'Scegliere parole chiave per cercare', 'Chiedere a un amico a caso', 'Indovinare'], c: 1, e: 'Si parte con parole chiave e termini di ricerca.' },
      { q: 'Quale fonte è di solito più affidabile?', o: ['Un commento anonimo', 'Il sito di un museo, di un\'università o di un ente ufficiale', 'Un video senza autore', 'Un forum'], c: 1, e: 'Autore e istituzione riconoscibili aumentano l\'affidabilità.' },
      { q: 'Cosa conviene annotare di ogni fonte?', o: ['Solo il colore del sito', 'Autore, titolo e link', 'Niente', 'L\'ora in cui l\'hai letta'], c: 1, e: 'In FLL non serve un formato preciso, ma tenere traccia di autore e link è un ottimo punto di partenza.' },
      { q: 'Parafrasare significa…', o: ['Copiare tutto', 'Riscrivere con parole proprie', 'Tradurre in inglese', 'Cancellare'], c: 1, e: 'Si riscrive con parole proprie mantenendo il significato; la citazione, invece, è tra virgolette.' },
      { q: 'Con chi può parlare una squadra per la ricerca?', o: ['Solo con i compagni', 'Anche con esperti', 'Con nessuno', 'Solo con il coach'], c: 1, e: 'Esperti e uscite fanno parte della ricerca.' },
      { q: 'Come si può comunicare meglio una ricerca?', o: ['Solo a voce', 'Con tabelle di confronto o grafici, quando servono', 'Solo con fotografie', 'Non si comunica'], c: 1, e: 'Una tabella di confronto o un grafico a torta possono rendere chiari i dati.' },
    ],
  },
  {
    key: 'l5', n: 5, title: 'Una soluzione innovativa', core: 'Innovazione e Gracious Professionalism',
    summary: 'Soluzioni esistenti, la nostra idea, prototipo e piano di progetto.',
    steps: [['Ripasso', 5], ['Soluzioni esistenti', 15], ['La nostra soluzione', 15], ['Prototipo o disegno', 20], ['Chiusura', 5]],
    activities: [
      { key: 'l5-esistenti', title: 'Soluzioni esistenti', intro: 'Trovate prodotti o soluzioni simili e confrontateli. Così potrete spiegare in che modo la vostra è diversa.',
        fields: [H('Soluzione 1'), T('a', 'Prodotto o soluzione'), A('ap', 'Pro'), A('ac', 'Contro'),
          H('Soluzione 2'), T('b', 'Prodotto o soluzione'), A('bp', 'Pro'), A('bc', 'Contro'),
          H('Soluzione 3'), T('c', 'Prodotto o soluzione'), A('cp', 'Pro'), A('cc', 'Contro')] },
      { key: 'l5-soluzione', title: 'La nostra soluzione', intro: 'Innovare può voler dire creare qualcosa di nuovo, usare in modo diverso qualcosa che esiste o migliorarlo.',
        fields: [A('problema', 'Qual è il problema che risolviamo?'), A('idea', 'La nostra soluzione'), A('diversa', 'In che cosa è diversa o migliore di quelle che esistono?'), A('test', 'Come possiamo testare l\'idea o dimostrarne l\'impatto?'), A('impatto', 'Che impatto positivo potrebbe avere?')] },
      { key: 'l5-prototipo', title: 'Prototipo o disegno', intro: 'Non deve funzionare: deve aiutarvi a spiegare la soluzione. Caricate una foto.',
        fields: [I('foto', 'Foto del prototipo o del disegno'), A('descr', 'Cosa mostra il prototipo?'), A('materiali', 'Che materiali abbiamo usato?')] },
      { key: 'l5-piano', title: 'Piano di progetto', intro: 'Obiettivi, compiti, chi li fa e quando.',
        fields: [A('obiettivi', 'Obiettivi del progetto'), H('Compiti'), T('t1', 'Compito 1 · chi · quando'), T('t2', 'Compito 2 · chi · quando'), T('t3', 'Compito 3 · chi · quando'), T('t4', 'Compito 4 · chi · quando'), T('t5', 'Compito 5 · chi · quando')] },
    ],
    quiz: [
      { q: 'Innovare può voler dire…', o: ['Creare qualcosa di nuovo', 'Usare qualcosa che esiste in modo diverso', 'Migliorare qualcosa che esiste', 'Tutte le precedenti'], c: 3, e: 'Tutte e tre le strade sono innovazione.' },
      { q: 'Il prototipo deve…', o: ['Funzionare alla perfezione', 'Aiutare a spiegare la soluzione', 'Essere costoso', 'Essere segreto'], c: 1, e: 'Non deve essere funzionante, ma deve aiutarvi a spiegare la soluzione agli altri.' },
      { q: 'Perché conviene studiare le soluzioni già esistenti?', o: ['Per copiarle', 'Per capire cosa funziona, cosa no e perché la nostra è innovativa', 'Per saltare la ricerca', 'Non conviene'], c: 1, e: 'Serve a far capire in che cosa la vostra soluzione è diversa o migliore.' },
      { q: 'Cosa contiene un piano di progetto?', o: ['Solo i nomi', 'Obiettivi, compiti, chi li fa e tempi', 'Solo disegni', 'Solo una data'], c: 1, e: 'Obiettivi, attività, responsabili e scadenze.' },
      { q: 'Perché è utile chiedere feedback ad altri?', o: ['Per essere approvati', 'Per migliorare la soluzione', 'Per perdere tempo', 'Per cambiare squadra'], c: 1, e: 'Accettare buoni suggerimenti e migliorare fa parte del processo.' },
    ],
  },
  {
    key: 'l6', n: 6, title: 'Presentazione in 5 minuti', core: 'Coopertition e Inclusione',
    summary: 'Copione, rubrica di autovalutazione e prove con feedback.',
    steps: [['Ripasso', 5], ['Com\'è fatta la presentazione e la rubrica', 10], ['Scriviamo il copione', 15], ['Proviamo e diamo feedback', 25], ['Chiusura', 5]],
    activities: [
      { key: 'l6-copione', title: 'Il copione della presentazione', intro: 'Cinque minuti, tutta la squadra partecipa. Scrivete chi parla e i punti chiave.',
        fields: [T('stile', 'Stile scelto (lezione, talk show, parodia…)'), H('1 · Il problema'), T('p_chi', 'Chi parla'), A('p', 'Punti chiave'), H('2 · La ricerca'), T('r_chi', 'Chi parla'), A('r', 'Punti chiave'),
          H('3 · La soluzione'), T('s_chi', 'Chi parla'), A('s', 'Punti chiave'), H('4 · L\'impatto e cosa abbiamo imparato'), T('i_chi', 'Chi parla'), A('i', 'Punti chiave')] },
      { key: 'l6-rubrica', title: 'Autovalutazione con la rubrica', intro: 'Valutate il vostro lavoro, onestamente. L\'obiettivo è il livello 3 (Competente).',
        fields: [S('identify', 'Identificare: problema chiaro e ricerca con varie fonti', RUBRICA), S('design', 'Progettare: piano di progetto e lavoro di tutta la squadra', RUBRICA), S('create', 'Creare: soluzione originale e modello o disegno', RUBRICA),
          S('iterate', 'Migliorare: soluzione condivisa e migliorata con il feedback', RUBRICA), S('communicate', 'Comunicare: spiegazione chiara dell\'impatto e orgoglio per il lavoro', RUBRICA), A('prossimi', 'Cosa miglioriamo prima della presentazione?')] },
      { key: 'l6-feedback', title: 'Feedback a un\'altra squadra', intro: 'Dopo aver ascoltato un\'altra squadra, scrivete cosa vi è piaciuto e un suggerimento gentile.',
        fields: [T('squadra', 'Squadra ascoltata'), A('bello', 'Cosa ci è piaciuto'), A('suggerimento', 'Un suggerimento per migliorare'), A('impar', 'Cosa abbiamo imparato dalla loro presentazione?')] },
      { key: 'l6-finale', title: 'Riflessione finale', intro: 'Le domande della sessione 12.',
        fields: [A('realizzato', 'Cosa ha realizzato il nostro team in questa stagione?'), A('orgoglio', 'Di quale aspetto del lavoro siamo più orgogliosi?'), A('competenze', 'Quali competenze abbiamo sviluppato?'), A('divertimento', 'In che modo ci siamo divertiti?')] },
    ],
    quiz: [
      { q: 'Quanto può durare al massimo la presentazione?', o: ['1 minuto', '5 minuti', '10 minuti', '35 minuti'], c: 1, e: 'Cinque minuti: i giudici interrompono se si supera il tempo.' },
      { q: 'I giudici possono valutare…', o: ['Tutto quello che pensiamo', 'Solo ciò che ascoltano', 'Solo il robot', 'Solo il logo'], c: 1, e: 'I giudici possono giudicare solo ciò che ascoltano: dite tutto ciò che è importante.' },
      { q: 'Chi deve partecipare alla presentazione?', o: ['Solo il capitano', 'Tutta la squadra', 'Solo chi è più bravo', 'Il coach'], c: 1, e: 'Tutti i membri devono partecipare e il loro contributo deve emergere.' },
      { q: 'Quanto dura la sessione con la giuria?', o: ['5 minuti', '15 minuti', '35 minuti', '2 ore'], c: 2, e: 'La sessione combinata dura 35 minuti.' },
      { q: 'Cosa fanno i giudici dopo la presentazione?', o: ['Se ne vanno', 'Fanno domande e danno feedback', 'Danno subito il premio', 'Niente'], c: 1, e: 'Fanno domande per capire meglio il vostro percorso.' },
      { q: 'Quale livello della rubrica è l\'obiettivo consigliato?', o: ['Iniziale', 'In sviluppo', 'Competente', 'Nessuno'], c: 2, e: 'Il livello Competente (Accomplished) è quello da raggiungere.' },
      { q: 'Quale di questi aspetti va nella presentazione?', o: ['Il problema, la ricerca, la soluzione e l\'impatto', 'Solo il robot', 'Solo i loghi', 'Solo i ringraziamenti'], c: 0, e: 'Problema, ricerca, soluzione e come condividete i risultati.' },
    ],
  },
];

// chiavi stabili per le domande
LESSONS.forEach(l => l.quiz.forEach((q, i) => { q.k = l.key + '-q' + (i + 1); }));

const QUIZ_BY_KEY = {};
LESSONS.forEach(l => l.quiz.forEach(q => { QUIZ_BY_KEY[q.k] = q; }));
const ACT_BY_KEY = {};
const FIELDS_BY_ACT = {};
LESSONS.forEach(l => l.activities.forEach(a => {
  ACT_BY_KEY[a.key] = a;
  FIELDS_BY_ACT[a.key] = {};
  a.fields.forEach(f => { if (f.key) FIELDS_BY_ACT[a.key][f.key] = f; });
}));

// versione pubblica senza risposte
function publicContent() {
  return {
    icons: ICONS, colors: COLORS, badges: BADGES, carte: CARTE, ruoli: RUOLI,
    lessons: LESSONS.map(l => ({
      key: l.key, n: l.n, title: l.title, core: l.core, summary: l.summary, steps: l.steps, activities: l.activities,
      quiz: l.quiz.map(q => ({ k: q.k, q: q.q })),
    })),
  };
}

module.exports = { LESSONS, QUIZ_BY_KEY, ACT_BY_KEY, FIELDS_BY_ACT, publicContent, ICONS, COLORS, BADGES };
