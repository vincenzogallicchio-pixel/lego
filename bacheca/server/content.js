'use strict';
/* Contenuti del corso: 11 incontri della parte scientifica (prof.ssa Curcio).
   Fonti: Manuale del percorso BIOGLOW 2026-27, Engineering Notebook ITA, Robot Game Rulebook ITA,
   schede FLL Tutorials. Le pagine EN citate sono quelle dell'Engineering Notebook italiano. */

const ICONS = ['🌿', '🦋', '🐜', '🐸', '🍄', '🦉', '🐝', '🌳', '🦊', '🐢', '🐛', '🌸', '🦎', '🐦', '🐟', '🍃'];
const COLORS = ['#3E9B4F', '#2C7DA0', '#A867BA', '#F2B632', '#D9453D', '#8B5E3C'];
const BADGES = ['Teamwork', 'Inclusione', 'Impatto', 'Divertimento', 'Scoperta', 'Innovazione', 'Gracious Professionalism', 'Coopertition'];
const CARTE = ['Sole', 'Bombo', 'Fungo', 'Roccia', 'Erba', 'Topo', 'Lombrico', 'Formica', 'Ragno', 'Fiume', 'Picchio', 'Pioggia', 'Foglia secca', 'Farfalla', 'Fiore', 'Albero', 'Serpente', 'Rana', 'Lumaca', 'Foglia viva', 'Gufo', 'Scoiattolo', 'Suolo', 'Cervo'];
const RUOLI = ['Team Captain', 'Project Manager', 'Researcher', 'Communicator', 'Creative Designer', 'Mission Strategist', 'Builder', 'Coder', 'Material Manager'];
const MISSIONI = ['1 · Ricognizione con il drone', '2 · Semi esplosivi', '3 · Gira il sasso', '4 · Foglie fortunate', '5 · Radici in cammino', '6 · Formiche tagliafoglie', '7 · Fungo gigante', '8 · Groviglio', '9 · Piattaforma di ricerca', '10 · Microhabitat fragili', '11 · Finestra sul passato', "12 · L'albero antico", '13 · Specie chiave', '14 · Semi di rinascita', '15 · Architettura biocentrica'];
const SPUNTI = ['1 · Droni e tecnologia aerea', '2 · Strumenti per studiare le piante', '3 · Fototrappole e monitoraggio degli animali', "4 · Ripristinare un'area naturale"];
const LIVELLI = ['1 · Iniziale', '2 · In sviluppo', '3 · Competente', '4 · Eccellente'];
const AREE_RUBRICA = [['identify', 'Identificare'], ['design', 'Progettare'], ['create', 'Creare'], ['iterate', 'Migliorare'], ['communicate', 'Comunicare']];
const RUBRICA = {
  progetto: { titolo: 'Progetto Innovativo', voci: { identify: 'Problema chiaro e ricerca con più fonti', design: 'Piano di progetto efficace e lavoro di tutta la squadra', create: 'Soluzione originale o migliorata, con modello o disegno', iterate: 'Soluzione condivisa con più persone e migliorata con il feedback', communicate: 'Spiegazione chiara dell\'impatto e orgoglio per il lavoro' } },
  robot: { titolo: 'Robot Design', voci: { identify: 'Strategia di missione chiara', design: 'Ogni membro contribuisce con idee a costruzione, codice e strategia', create: 'Accessori e codice originali o migliorati, con il loro scopo spiegato', iterate: 'Test ripetuti e modifiche documentate', communicate: 'Racconto chiaro del percorso di Robot Design' } },
};

const FEEDBACK = {
  intro: 'Ti chiediamo un parere su ciò che hai appena ascoltato. È anonimo e richiede un minuto.',
  rating: ['Il problema è stato spiegato in modo chiaro?', 'La soluzione ti sembra originale?', 'Pensi che potrebbe avere un effetto positivo sull\'ambiente?'],
  open: ['Cosa ti è piaciuto di più?', 'Un suggerimento per migliorare'],
};

const PRIVACY = {
  version: 'v1-2026-12',
  title: 'Informativa privacy · uso interno didattico',
  paragraphs: [
    ['Dove si usa', 'Questa applicazione è usata a scuola, nel Laboratorio di Coding e Robotica 1 (percorso FIRST LEGO League 2026-27), solo per le attività del corso.'],
    ['Quali dati', 'Nome o soprannome, squadra, risposte ai quiz, testi e foto che inserisci nelle schede, punti e badge. Non chiediamo cognome, email o telefono. Il questionario di feedback è anonimo.'],
    ['A cosa servono', 'Per svolgere le attività del corso, far lavorare la squadra e dare riscontri agli studenti. Non c\'è profilazione e i dati non sono usati per pubblicità né ceduti a terzi.'],
    ['Chi li vede', 'L\'insegnante del corso e gli studenti della tua squadra (nome e lavori della squadra). Le altre squadre vedono solo nome, simbolo e punti.'],
    ['Dove sono', 'Su servizi cloud con server nell\'Unione Europea (applicazione a Francoforte, database in regione UE).'],
    ['Per quanto tempo', 'Finché il corso è attivo. L\'insegnante può cancellare il corso e tutti i dati quando vuole; i corsi non usati da 180 giorni vengono cancellati automaticamente.'],
    ['Titolare e diritti', 'Titolare del trattamento: I.C. «Nicotera-Costabile». Per informazioni e per esercitare i tuoi diritti (accesso, rettifica, cancellazione) rivolgiti all\'insegnante o alla segreteria della scuola.'],
  ],
  check: 'Ho letto l\'informativa privacy',
  note: 'Se hai meno di 14 anni, fai leggere l\'informativa anche a un genitore.',
};

const T = (key, label, extra) => Object.assign({ key, type: 'text', label }, extra || {});
const A = (key, label, extra) => Object.assign({ key, type: 'textarea', label }, extra || {});
const S = (key, label, options) => ({ key, type: 'select', label, options });
const H = (label) => ({ type: 'heading', label });
const I = (key, label) => ({ key, type: 'image', label });
const CT = (key, label) => ({ key, type: 'checktext', label });

const MET = {
  ccp: 'Cooperative learning; CBL; Peer to peer', cc: 'Cooperative learning; CBL', cp: 'Cooperative learning; Peer to peer',
};

const INCONTRI = [
  /* ===================================================================== 1 */
  { key: 'i1', n: 1, date: '2026-12-09', dateLabel: 'Mer 9 dicembre', time: '14:00-15:00', dur: 60, tipo: 'Accoglienza',
    title: 'Benvenuti nella foresta pluviale', core: 'Teamwork e Inclusione',
    summary: 'La sfida BIOGLOW, i Core Values, la squadra, i ruoli e gli spunti per il progetto.',
    en: 'EN pp. 3-9 · p. 6 (spunti) · p. 8 (Si comincia) · p. 9 (ruoli)',
    robotica: 'Scaramuzzino 15:00-16:30 · Il campo di gara: sacchetti, modelli, tappeto e Dual Lock.',
    consegna: 'Ogni studente annota a EN p. 8 ("Si comincia") un obiettivo personale e porta un\'idea sui problemi della biodiversità.',
    registro: { titolo: 'FLL 1 – Benvenuti nella foresta pluviale: BIOGLOW e Core Values', metodologie: MET.cp, strumenti: 'LIM, video di lancio, Engineering Notebook, Bacheca online', fase: 'Accoglienza' },
    steps: [['Accoglienza e domanda iniziale', 5, 'Nessuno vive da solo'], ['Il video di lancio e la gara', 15, 'Aree, Core Values, giorno della gara (EN pp. 3-9)'], ['Cosa abbiamo in comune?', 12, 'Gioco dei biglietti e nome della squadra'], ['Squadre e ruoli', 10, 'I 9 ruoli (EN p. 9)'], ['Gli spunti e le missioni', 13, 'EN p. 6 e modelli di missione'], ['Riflessione e consegna', 5, 'Obiettivo personale (EN p. 8)']],
    activities: [
      { key: 'i1-identita', title: 'Nome e logo della squadra', intro: 'Scegliete insieme il nome e disegnate il logo. Potete caricare la foto di un disegno o di un logo fatto con i mattoncini.', fields: [{ type: 'identity' }, A('idee', 'Idee per il nome'), A('perche', 'Perché abbiamo scelto questo nome e questo simbolo?')] },
      { key: 'i1-ruoli', title: 'I ruoli della squadra (EN p. 9)', intro: 'Scrivete chi ricopre ogni ruolo oggi. I ruoli ruotano fino al 15 gennaio.', fields: RUOLI.map((r, i) => T('r' + i, r, { ph: 'Nome' })) },
      { key: 'i1-comune', title: 'Cosa abbiamo in comune?', intro: 'Dopo il gioco dei biglietti: scrivete almeno 3 cose che avete in comune.', fields: [T('c1', 'Cosa abbiamo in comune (1)'), T('c2', 'Cosa abbiamo in comune (2)'), T('c3', 'Cosa abbiamo in comune (3)')] },
      { key: 'i1-missioni', title: 'Le nostre due missioni', intro: 'Scegliete due missioni. A quale fenomeno reale della foresta somigliano? A quale spunto del Progetto innovativo si collegano?', fields: [H('Prima missione'), S('m1', 'Missione', MISSIONI), A('m1c', 'Cosa deve fare il robot?'), A('m1f', 'A quale fenomeno reale somiglia?'), S('m1s', 'Spunto per il progetto', SPUNTI), H('Seconda missione'), S('m2', 'Missione', MISSIONI), A('m2c', 'Cosa deve fare il robot?'), A('m2f', 'A quale fenomeno reale somiglia?'), S('m2s', 'Spunto per il progetto', SPUNTI)] },
      { key: 'i1-riflessione', title: 'Riflettiamo insieme', intro: 'Le tre domande del Notebook (sessione 1).', fields: [A('q1', 'In che modo i modelli delle missioni sono collegati agli spunti per il progetto?'), A('q2', 'Quali modelli vi sembrano più interessanti, e perché?'), A('q3', 'Come pensate di divertirvi lavorando alla sfida?')] },
    ],
    quiz: [
      ['Quante aree vengono valutate nella FLL Challenge?', ['2', '3', '4', '6'], 2, 'Core Values, Progetto innovativo, Robot Design e Robot Game.'],
      ['Quanto vale ciascuna delle aree sul risultato complessivo?', ['10%', '20%', '25%', '50%'], 2, 'Le quattro aree contano allo stesso modo: 25% ciascuna.'],
      ['Quanto dura un round di Robot Game?', ['1 minuto', '2 minuti e 30 secondi', '5 minuti', '10 minuti'], 1, 'Il round dura 2 minuti e 30 secondi.'],
      ['Quanti round ufficiali si giocano e quale punteggio conta?', ['1 round, quello unico', '3 round, vale il migliore', '3 round, vale la somma', '5 round, vale l\'ultimo'], 1, 'Tre round ufficiali: conta solo il punteggio migliore.'],
      ['Quanto può durare la presentazione del Progetto innovativo?', ['1 minuto', '5 minuti', '15 minuti', '35 minuti'], 1, 'Cinque minuti, più cinque di domande dei giudici.'],
      ['Quanti sono i Core Values di FIRST?', ['3', '4', '6', '9'], 2, 'Sono sei: Teamwork, Inclusione, Impatto, Divertimento, Scoperta, Innovazione.'],
      ['Quale NON è un Core Value?', ['Teamwork', 'Inclusione', 'Velocità', 'Scoperta'], 2, 'Velocità non è un Core Value.'],
      ['Qual è il tema della stagione 2026-27?', ['Dinosauri', 'Biodiversità (BIOGLOW)', 'Oceani', 'Spazio'], 1, 'BIOGLOW: la biodiversità, con le foreste pluviali al centro.'],
      ['Quante missioni ha il Robot Game BIOGLOW?', ['10', '12', '15', '20'], 2, 'Sono 15 missioni.'],
    ],
  },
  /* ===================================================================== 2 */
  { key: 'i2', n: 2, date: '2026-12-11', dateLabel: 'Ven 11 dicembre', time: '14:00-15:00', dur: 60, tipo: 'Proposta didattica',
    title: 'SCOPERTA: la rete della vita', core: 'Scoperta',
    summary: 'Cosa vogliamo imparare, la rete della vita, le tecnologie per la biodiversità e la prima mappa dei problemi.',
    en: 'EN p. 8 (I progressi del team) · p. 31 (Technology Connections)',
    robotica: 'Scaramuzzino 15:00-16:30 · Al volante: completamento del campo, Campo di addestramento 1.',
    consegna: 'Ogni studente approfondisce uno spunto del progetto e porta 2 fonti affidabili.',
    registro: { titolo: 'FLL 2 – Scoperta: obiettivi del team e spunti per il progetto', metodologie: MET.cc, strumenti: 'LIM, Engineering Notebook, carte della rete della vita, post-it, Bacheca online', fase: 'Proposta didattica' },
    steps: [['Ripasso e idee portate da casa', 8, 'Un\'idea sui problemi della biodiversità'], ['SCOPERTA: il Core Value', 5, 'EN p. 8 · I progressi del team'], ['La rete della vita', 15, 'Gioco del gomitolo'], ['Technology Connections', 12, 'Come la tecnologia aiuta la natura (EN p. 31)'], ['Mappa dei problemi', 15, 'Post-it e cartellone'], ['Consegna', 5, 'Uno spunto e 2 fonti affidabili']],
    activities: [
      { key: 'i2-parole', title: 'Le parole della natura', intro: 'Scrivete cosa significa, con parole vostre.', fields: ['Ecosistema', 'Organismo', 'Biotico', 'Abiotico', 'Biodiversità', 'Catena alimentare'].map((p, i) => A('p' + i, p, { rows: 2 })) },
      { key: 'i2-gomitolo', title: 'Il gioco del gomitolo', intro: 'Dopo il gioco.', fields: [T('carta', 'La mia carta era…'), A('legami', 'Come si collegava ad altre carte?'), A('manca', 'Se questo elemento sparisse, cosa succederebbe?'), A('squadra', 'Come possiamo essere una buona rete come squadra?')] },
      { key: 'i2-tech', title: 'Technology Connections (EN p. 31)', intro: 'Droni, strumenti per le piante, monitoraggio degli animali, tutela ambientale: quale tecnologia vi incuriosisce e per quale problema?', fields: [S('t1', 'Tecnologia che ci incuriosisce', ['Droni', 'Strumenti per studiare le piante', 'Strumenti per il monitoraggio degli animali', 'Strumenti per la tutela ambientale']), A('t2', 'Come la usano gli scienziati?'), A('t3', 'Quale problema della biodiversità potrebbe aiutare a risolvere?')] },
      { key: 'i2-mappa', title: 'Mappa dei problemi', intro: 'Scrivete i problemi che avete trovato (uno per post-it) e raggruppateli.', fields: [T('p1', 'Problema 1'), T('p2', 'Problema 2'), T('p3', 'Problema 3'), T('p4', 'Problema 4'), T('p5', 'Problema 5'), A('gruppi', 'Come li abbiamo raggruppati?'), S('spunto', 'Spunto del Notebook più vicino', SPUNTI), T('pref', 'Il problema che ci interessa di più')] },
      { key: 'i2-caccia', title: 'Caccia al tesoro della biodiversità (facoltativa)', intro: 'Se avete uno spazio all\'aperto: spuntate ciò che trovate. Non disturbate nulla.', fields: [CT('h1', '5 elementi non viventi'), CT('h2', '5 esseri viventi'), CT('h3', '1 predatore: cosa mangia?'), CT('h4', '1 preda: chi la mangia?'), CT('h5', '3 organismi che volano o nuotano'), CT('h6', '1 impollinatore'), CT('h7', 'Sollevate una pietra: quanti animaletti?'), CT('h8', '1 organismo mimetizzato'), A('catena', 'La nostra catena alimentare (A → B → C)')] },
    ],
    quiz: [
      ['Cos\'è un ecosistema?', ['Un solo animale', 'Esseri viventi e ambiente che interagiscono', 'Una foresta senza animali', 'Un tipo di robot'], 1, 'Viventi e ambiente fisico che interagiscono tra loro.'],
      ['Quale di questi è un elemento abiotico?', ['Fungo', 'Roccia', 'Formica', 'Albero'], 1, 'Abiotico = non vivente: roccia, acqua, luce, aria.'],
      ['Quale di questi è un elemento biotico?', ['Pioggia', 'Roccia', 'Rana', 'Fiume'], 2, 'Biotico = vivente: la rana è un essere vivente.'],
      ['Cos\'è la biodiversità?', ['La varietà della vita', 'Un tipo di plastica', 'Il numero di alberi', 'Una malattia'], 0, 'La varietà della vita: tante specie in tanti habitat.'],
      ['Chi è un impollinatore?', ['Ape', 'Roccia', 'Lombrico', 'Fiume'], 0, 'Gli impollinatori portano il polline da un fiore all\'altro: api, bombi, farfalle.'],
      ['Un predatore è un animale che…', ['Mangia solo piante', 'Caccia e mangia altri animali', 'Vive nelle caverne', 'Non mangia mai'], 1, 'Il predatore caccia le sue prede.'],
      ['Cos\'è il mimetismo (camouflage)?', ['Cambiare nome', 'Confondersi con l\'ambiente', 'Volare via', 'Dormire di giorno'], 1, 'Un organismo mimetizzato si confonde con ciò che lo circonda.'],
      ['Cosa descrive una catena alimentare?', ['Dove vive un animale', 'Chi mangia chi', 'Il clima', 'Il peso di un animale'], 1, 'Chi mangia chi: la strada dell\'energia in un ecosistema.'],
      ['Nel gioco del gomitolo, cosa rappresenta il filo?', ['Il tempo', 'I collegamenti tra gli elementi', 'La velocità', 'La distanza'], 1, 'Mostra come gli elementi di un ecosistema dipendono gli uni dagli altri.'],
      ['Qual è l\'idea del Core Value Scoperta?', ['Vincere sempre', 'Esplorare nuove idee e abilità', 'Non sbagliare mai', 'Lavorare da soli'], 1, 'Esploriamo nuove idee e abilità: facciamo domande e proviamo.'],
    ],
  },
  /* ===================================================================== 3 */
  { key: 'i3', n: 3, date: '2026-12-14', dateLabel: 'Lun 14 dicembre', time: '14:00-15:00', dur: 60, tipo: 'Proposta didattica',
    title: 'Il nostro problema', core: 'Impatto',
    summary: 'Specie chiave e invasive, scelta condivisa del problema, definizione e divisione della ricerca.',
    en: 'EN p. 5 (Progetto Innovativo) · p. 29 (Definizione del problema)',
    robotica: 'Scaramuzzino 15:00-16:30 · Giocare con gli oggetti: Campo di addestramento 2, regole RGR pp. 13-18.',
    consegna: 'Ricerca sul problema divisa per persona: cause, dati, soluzioni già esistenti, con le fonti (EN p. 29). Segue la pausa natalizia.',
    registro: { titolo: 'FLL 3 – Definizione del problema e piano di ricerca', metodologie: MET.cc, strumenti: 'LIM, Engineering Notebook, schede di ricerca FLL Tutorials, Bacheca online', fase: 'Proposta didattica' },
    steps: [['Ripasso e fonti portate da casa', 7, 'Spunto e 2 fonti affidabili'], ['La sfida e le specie chiave e invasive', 12, 'EN p. 5 · specie chiave, specie invasive'], ['Scelta del problema', 15, 'Per consenso: nessuno resta escluso'], ['Definizione del problema', 10, 'Scheda EN p. 29'], ['Come si fa ricerca', 11, 'Parole chiave, fonti, appunti; chi cerca cosa'], ['Consegna', 5, 'Ricerca per persona']],
    activities: [
      { key: 'i3-chiave', title: 'Specie chiave', intro: 'Cercate un esempio per ogni tipo di specie chiave (anche del vostro territorio). Cosa succederebbe se sparisse?', fields: [H('Predatori'), T('p1', 'Specie'), A('p2', 'Perché è importante per l\'ecosistema?'), H('Ingegneri dell\'ecosistema'), T('e1', 'Specie'), A('e2', 'Perché è importante per l\'ecosistema?'), H('Mutualisti'), T('m1', 'Specie'), A('m2', 'Perché è importante per l\'ecosistema?')] },
      { key: 'i3-invasive', title: 'Specie invasive', intro: 'Cercate specie invasive della vostra zona e l\'effetto sull\'ecosistema.', fields: [H('Competizione'), T('c1', 'Specie invasiva'), A('c2', 'Effetto sull\'ecosistema'), H('Predazione'), T('p1', 'Specie invasiva'), A('p2', 'Effetto sull\'ecosistema'), H('Malattie o parassiti'), T('d1', 'Specie invasiva'), A('d2', 'Effetto sull\'ecosistema'), H('Alterazione dell\'habitat'), T('a1', 'Specie invasiva'), A('a2', 'Effetto sull\'ecosistema')] },
      { key: 'i3-problema', title: 'Il nostro problema (EN p. 29)', intro: 'Scegliete un problema che mette a rischio la biodiversità. Definitelo con chiarezza.', fields: [A('idee', 'Idee di problemi che ci interessano'), A('problema', 'Il nostro problema (una o due frasi)'), A('perche', 'Perché è importante risolverlo?'), A('chi', 'Chi ne è colpito? Chi ne trarrebbe beneficio?'), A('consenso', 'Come abbiamo scelto? Tutti sono d\'accordo?')] },
      { key: 'i3-ricerca', title: 'Piano di ricerca (chi cerca cosa)', intro: 'Dividete la ricerca per persona: cause, dati, soluzioni già esistenti. Annotate sempre autore, titolo e link.', fields: [H('Persona 1'), T('a1', 'Nome'), S('a2', 'Cerca', ['Cause del problema', 'Dati e numeri', 'Soluzioni già esistenti', 'Esperti da contattare']), H('Persona 2'), T('b1', 'Nome'), S('b2', 'Cerca', ['Cause del problema', 'Dati e numeri', 'Soluzioni già esistenti', 'Esperti da contattare']), H('Persona 3'), T('c1', 'Nome'), S('c2', 'Cerca', ['Cause del problema', 'Dati e numeri', 'Soluzioni già esistenti', 'Esperti da contattare']), H('Persona 4'), T('d1', 'Nome'), S('d2', 'Cerca', ['Cause del problema', 'Dati e numeri', 'Soluzioni già esistenti', 'Esperti da contattare']), H('Persona 5'), T('e1', 'Nome'), S('e2', 'Cerca', ['Cause del problema', 'Dati e numeri', 'Soluzioni già esistenti', 'Esperti da contattare']), A('parole', 'Parole chiave che useremo')] },
    ],
    quiz: [
      ['Cos\'è una specie nativa?', ['Una specie arrivata da poco', 'Una specie che vive naturalmente in un\'area', 'Una specie rara', 'Una specie domestica'], 1, 'Le specie native vivono naturalmente in un\'area.'],
      ['Cos\'è una specie invasiva?', ['Una specie nativa', 'Una specie introdotta che danneggia l\'ecosistema', 'Una specie estinta', 'Un animale domestico'], 1, 'Può cambiare o distruggere gli ecosistemi.'],
      ['Quale NON è un modo in cui le specie invasive danneggiano un ecosistema?', ['Competizione per cibo e spazio', 'Predazione', 'Portare malattie', 'Aiutare tutte le specie native'], 3, 'Competizione, predazione, malattie e alterazione dell\'habitat sono i danni tipici.'],
      ['Cos\'è una specie chiave?', ['La specie più numerosa', 'Una specie con un effetto molto grande sull\'ecosistema rispetto alla sua quantità', 'Una specie rara', 'Una specie da compagnia'], 1, 'Se sparisce, l\'ecosistema può cambiare molto, anche se è poco numerosa.'],
      ['Le mangrovie sono un esempio di…', ['Predatori', 'Ingegneri dell\'ecosistema', 'Mutualisti', 'Specie invasive'], 1, 'Le mangrovie creano e cambiano l\'habitat: prevengono l\'erosione e ospitano molte specie.'],
      ['Cosa è successo a Yellowstone reintroducendo i lupi nel 1995?', ['Nulla', 'L\'ecosistema ha ritrovato equilibrio: meno alci, più piante', 'Tutti gli animali sono spariti', 'È arrivata la neve'], 1, 'Il lupo è un predatore chiave: riducendo i wapiti, piante e altri animali sono tornati a crescere.'],
      ['Cosa chiede il Progetto innovativo di quest\'anno?', ['Costruire un drone', 'Trovare un problema che minaccia la biodiversità e proporre una soluzione', 'Disegnare un logo', 'Programmare un videogioco'], 1, 'Un problema per la biodiversità e una soluzione innovativa per proteggerla.'],
    ],
  },
  /* ===================================================================== 4 */
  { key: 'i4', n: 4, date: '2026-12-21', dateLabel: 'Lun 21 dicembre', time: '14:00-16:30', dur: 150, tipo: 'Verifica in itinere (Checkpoint 1)',
    title: 'Dalla ricerca alla soluzione', core: 'Teamwork',
    summary: 'Giornata lunga del progetto: restituzione della ricerca, soluzioni esistenti, brainstorming, piano e Checkpoint 1.',
    en: 'EN p. 29 (Ricerca · Pianificazione della soluzione) · p. 8 (obiettivi)',
    robotica: 'Nessun blocco di robotica: la giornata è tutta dedicata al progetto.',
    consegna: 'Vacanze: contattare almeno un esperto (docente di scienze, naturalista, ente del territorio) con domande preparate. Il Communicator abbozza una presentazione di 1 minuto: chi siamo, cos\'è la FLL, qual è il nostro problema.',
    registro: { titolo: 'FLL 4 – Dalla ricerca alla soluzione: piano del Progetto Innovativo', metodologie: MET.ccp, strumenti: 'LIM, Engineering Notebook, tabella delle soluzioni, cronometro, Bacheca online', fase: 'Verifica in itinere' },
    steps: [['Restituzione della ricerca', 45, '2 minuti a testa; ognuno spiega il problema in 1-3 frasi'], ['Soluzioni esistenti', 30, 'Cosa funziona e cosa no'], ['Brainstorming e Teamwork', 45, 'Team building, scelta per consenso'], ['Piano di progetto', 20, 'Pianificazione della soluzione (EN p. 29)'], ['Checkpoint 1', 10, 'Obiettivi di EN p. 8']],
    activities: [
      { key: 'i4-restituzione', title: 'Restituzione della ricerca', intro: '2 minuti a testa. Il Researcher raccoglie le fonti a EN p. 29, sotto "Ricerca".', fields: [H('Alunno 1'), T('a1', 'Nome'), A('a2', 'Cosa ha scoperto (cause, dati, soluzioni)'), H('Alunno 2'), T('b1', 'Nome'), A('b2', 'Cosa ha scoperto'), H('Alunno 3'), T('c1', 'Nome'), A('c2', 'Cosa ha scoperto'), H('Alunno 4'), T('d1', 'Nome'), A('d2', 'Cosa ha scoperto'), H('Alunno 5'), T('e1', 'Nome'), A('e2', 'Cosa ha scoperto'), A('verifica', 'Il problema in 1-3 frasi (scritto da tutti insieme)')] },
      { key: 'i4-esistenti', title: 'Soluzioni esistenti', intro: 'Mettete a confronto cosa funziona e cosa no. Poi decidete: soluzione nuova o miglioramento di una esistente?', fields: [H('Soluzione 1'), T('a', 'Prodotto o soluzione'), A('ap', 'Pro'), A('ac', 'Contro'), H('Soluzione 2'), T('b', 'Prodotto o soluzione'), A('bp', 'Pro'), A('bc', 'Contro'), H('Soluzione 3'), T('c', 'Prodotto o soluzione'), A('cp', 'Pro'), A('cc', 'Contro'), S('scelta', 'Noi proponiamo…', ['Una soluzione nuova', 'Il miglioramento di una soluzione esistente', 'Un\'idea presa da un altro settore']), A('perche', 'Perché?')] },
      { key: 'i4-brainstorm', title: 'Brainstorming e scelta per consenso', intro: 'Ognuno propone idee, poi si combinano. La scelta si fa per consenso, anche se non è la preferita di ciascuno.', fields: [A('idee', 'Tutte le idee emerse'), A('scelta', 'L\'idea scelta'), A('perche', 'Perché l\'abbiamo scelta?'), A('team', 'Come ci è andata con il Teamwork? Cosa abbiamo imparato dall\'attività?')] },
      { key: 'i4-piano', title: 'Pianificazione della soluzione (EN p. 29)', intro: 'Obiettivi, compiti, chi li fa e quando.', fields: [A('obiettivi', 'Obiettivi del progetto'), H('Compiti'), T('t1', 'Compito 1 · chi · quando'), T('t2', 'Compito 2 · chi · quando'), T('t3', 'Compito 3 · chi · quando'), T('t4', 'Compito 4 · chi · quando'), T('t5', 'Compito 5 · chi · quando'), A('materiali', 'Materiali per il prototipo o il disegno'), A('esperti', 'Esperti o persone da contattare')] },
      { key: 'i4-check', title: 'Checkpoint 1', intro: 'Riprendete gli obiettivi di EN p. 8 ("Si comincia").', fields: [A('c1', 'Come stiamo lavorando insieme?'), A('c2', 'Cosa stiamo facendo bene?'), A('c3', 'Cosa vogliamo migliorare dopo le vacanze?')] },
    ],
    quiz: [
      ['Qual è un buon primo passo di una ricerca?', ['Copiare il primo risultato', 'Scegliere parole chiave per cercare', 'Chiedere a un amico a caso', 'Indovinare'], 1, 'Si parte con parole chiave e termini di ricerca.'],
      ['Quale fonte è di solito più affidabile?', ['Un commento anonimo', 'Il sito di un museo, di un\'università o di un ente ufficiale', 'Un video senza autore', 'Un forum'], 1, 'Autore e istituzione riconoscibili aumentano l\'affidabilità.'],
      ['Cosa conviene annotare di ogni fonte?', ['Solo il colore del sito', 'Autore, titolo e link', 'Niente', 'L\'ora in cui l\'hai letta'], 1, 'In FLL non serve un formato preciso, ma tenere traccia di autore e link è un ottimo punto di partenza.'],
      ['Parafrasare significa…', ['Copiare tutto', 'Riscrivere con parole proprie', 'Tradurre in inglese', 'Cancellare'], 1, 'Si riscrive con parole proprie mantenendo il significato; la citazione, invece, è tra virgolette.'],
      ['Come si sceglie "per consenso"?', ['Decide il capitano', 'Si cerca una scelta con cui tutti possono stare d\'accordo', 'Si vota e basta', 'Decide chi parla più forte'], 1, 'Tutti devono poter dire la loro e accettare la scelta, anche se non è la preferita.'],
      ['Perché conviene studiare le soluzioni già esistenti?', ['Per copiarle', 'Per capire cosa funziona, cosa no e perché la nostra è innovativa', 'Per saltare la ricerca', 'Non conviene'], 1, 'Serve a far capire in che cosa la vostra soluzione è diversa o migliore.'],
      ['Cosa contiene un piano di progetto?', ['Solo i nomi', 'Obiettivi, compiti, chi li fa e tempi', 'Solo disegni', 'Solo una data'], 1, 'Obiettivi, attività, responsabili e scadenze.'],
      ['Core Value Teamwork: cosa significa?', ['Vince il più bravo', 'Siamo più forti quando lavoriamo insieme', 'Ognuno lavora da solo', 'Si copia dagli altri'], 1, 'Siamo più forti quando lavoriamo insieme.'],
    ],
  },
  /* ===================================================================== 5 */
  { key: 'i5', n: 5, date: '2027-01-08', dateLabel: 'Ven 8 gennaio', time: '14:00-15:00', dur: 60, tipo: 'Proposta didattica',
    title: 'INNOVAZIONE', core: 'Innovazione',
    summary: 'Contatti con gli esperti, creatività del team, idee nuove e materiali per il prototipo.',
    en: 'EN p. 8 (Siamo a metà strada) · p. 29',
    robotica: 'Scaramuzzino 15:00-17:00 · Linee, Missione guidata, strategia di gara.',
    consegna: 'Coder e Builder disegnano il percorso della missione adottata sul Foglio Pseudocodice (EN p. 28). Per il progetto: portare i materiali scelti per il prototipo.',
    registro: { titolo: 'FLL 5 – Innovazione: sviluppo della soluzione', metodologie: MET.cc, strumenti: 'LIM, Engineering Notebook, materiali di riciclo e mattoncini, Bacheca online', fase: 'Proposta didattica' },
    steps: [['Bentornati: gli esperti contattati', 12, 'Cosa ci hanno detto'], ['INNOVAZIONE e metà strada', 13, 'Il Core Value; EN p. 8'], ['Sei domande per innovare', 15, '"E se…?"'], ['Materiali per il prototipo', 12, 'Cosa serve e chi lo porta'], ['Aggiorniamo il piano', 8, 'EN p. 29 e consegna']],
    activities: [
      { key: 'i5-esperti', title: 'Esperti e contatti', intro: 'Raccontate chi avete contattato durante le vacanze e cosa vi hanno consigliato.', fields: [T('chi', 'Chi abbiamo contattato (nome e ruolo)'), A('domande', 'Che domande abbiamo fatto?'), A('risposte', 'Cosa ci ha risposto o consigliato?'), A('cambia', 'Cosa cambiamo nel nostro progetto?'), A('pitch', 'Il Communicator: com\'è andato il pitch di 1 minuto?')] },
      { key: 'i5-creativita', title: 'Sei domande per innovare', intro: 'Applicate le domande alla vostra idea. Non esistono risposte sbagliate.', fields: [A('q1', 'E se la sostituissimo con qualcos\'altro?'), A('q2', 'E se la combinassimo con un\'altra idea?'), A('q3', 'E se la adattassimo da un altro settore?'), A('q4', 'E se la cambiassimo (più grande, più piccola, più semplice)?'), A('q5', 'E se la usassimo in un modo diverso?'), A('q6', 'E se togliessimo qualcosa?'), A('migliore', 'L\'idea che ci piace di più dopo questo esercizio')] },
      { key: 'i5-metastrada', title: 'Siamo a metà strada! (EN p. 8)', intro: 'Riprendete la scheda dei progressi del team.', fields: [A('s1', 'Finora abbiamo imparato…'), A('s2', 'Vorremmo saperne di più su…'), A('s3', 'A cosa dedichiamo più tempo nelle prossime settimane?')] },
      { key: 'i5-materiali', title: 'Materiali per il prototipo o il disegno', intro: 'Scegliete il tipo di prototipo e i materiali.', fields: [S('tipo', 'Faremo…', ['Un disegno o uno schema', 'Un modello (LEGO, cartone, riciclo)', 'Un poster o una presentazione multimediale', 'Un modello e un disegno']), A('materiali', 'Materiali che servono'), T('chi', 'Chi li porta e per quando')] },
    ],
    quiz: [
      ['Innovare può voler dire…', ['Creare qualcosa di nuovo', 'Usare qualcosa che esiste in modo diverso', 'Migliorare qualcosa che esiste', 'Tutte le precedenti'], 3, 'Tutte e tre le strade sono innovazione.'],
      ['Quale Core Value dice "Usiamo creatività e perseveranza per risolvere i problemi"?', ['Impatto', 'Innovazione', 'Divertimento', 'Inclusione'], 1, 'È l\'Innovazione.'],
      ['Il velcro è nato osservando…', ['I semi di bardana attaccati ai vestiti', 'Le ali delle farfalle', 'Le ragnatele', 'Le foglie bagnate'], 0, 'Un\'idea presa dalla natura: è un esempio di soluzione ispirata a un altro settore.'],
      ['A cosa servono le domande "E se…?"', ['A perdere tempo', 'A trovare idee nuove partendo da quelle che abbiamo', 'A giudicare le idee degli altri', 'A scegliere il capitano'], 1, 'Aiutano a sostituire, combinare, adattare, cambiare, usare in modo diverso o togliere.'],
      ['Cosa ti chiede la scheda "Siamo a metà strada"?', ['Il punteggio del robot', 'Cosa hai imparato e cosa vorresti sapere', 'Il nome degli esperti', 'Il voto della squadra'], 1, 'È la scheda dei progressi del team (EN p. 8).'],
    ],
  },
  /* ===================================================================== 6 */
  { key: 'i6', n: 6, date: '2027-01-11', dateLabel: 'Lun 11 gennaio', time: '14:00-15:00', dur: 60, tipo: 'Proposta didattica',
    title: 'GRACIOUS PROFESSIONALISM® e prototipo', core: 'Gracious Professionalism',
    summary: 'Esempi concreti di Gracious Professionalism, prototipo o disegno dettagliato, modifiche documentate.',
    en: 'EN p. 29 · p. 8 · documentare ogni modifica',
    robotica: 'Scaramuzzino 15:00-17:00 · Dallo pseudocodice alla missione: programmi e accessori.',
    consegna: 'Il Researcher completa la tabella delle fonti. Il Communicator raccoglie le foto del prototipo.',
    registro: { titolo: 'FLL 6 – Gracious Professionalism e prototipo della soluzione', metodologie: 'Tinkering; CBL; Cooperative learning', strumenti: 'LIM, mattoncini LEGO, cartoncino e materiali di riciclo, fotocamera, Bacheca online', fase: 'Proposta didattica' },
    steps: [['Ripasso e novità del team', 5, 'Dove eravamo rimasti'], ['GRACIOUS PROFESSIONALISM®', 15, 'Esempi dal lavoro del team'], ['Prototipo o disegno dettagliato', 30, 'Non deve funzionare: deve spiegare'], ['Documentiamo le modifiche', 5, 'Ai giudici interessa l\'evoluzione'], ['Consegna', 5, 'Fonti e foto']],
    activities: [
      { key: 'i6-gp', title: 'Gracious Professionalism: esempi dal team', intro: 'Raccontate momenti concreti in cui lo avete messo in pratica.', fields: [A('g1', 'Una volta in cui abbiamo valorizzato il lavoro di un compagno'), A('g2', 'Una volta in cui abbiamo rispettato un\'opinione diversa'), A('g3', 'Come potremmo dimostrarlo con un\'altra squadra o con i giudici?')] },
      { key: 'i6-prototipo', title: 'Prototipo o disegno', intro: 'Non deve funzionare: deve aiutarvi a spiegare la soluzione. Caricate una foto.', fields: [I('foto', 'Foto del prototipo o del disegno'), A('descr', 'Cosa mostra il prototipo?'), A('nuovo', 'In che cosa la nostra soluzione è nuova o migliore?')] },
      { key: 'i6-modifiche', title: 'Modifiche documentate', intro: 'Per ogni modifica: cosa, perché, risultato. Ai giudici interessa l\'evoluzione.', fields: [H('Modifica 1'), T('a1', 'Cosa abbiamo cambiato'), A('a2', 'Perché?'), H('Modifica 2'), T('b1', 'Cosa abbiamo cambiato'), A('b2', 'Perché?'), H('Modifica 3'), T('c1', 'Cosa abbiamo cambiato'), A('c2', 'Perché?')] },
    ],
    quiz: [
      ['Cosa significa Gracious Professionalism?', ['Vincere a ogni costo', 'Lavoro di qualità, valorizzare gli altri e rispettare persone e comunità', 'Essere sempre i più veloci', 'Non chiedere mai aiuto'], 1, 'Facciamo un lavoro di qualità, valorizziamo il contributo degli altri e rispettiamo le persone e la comunità.'],
      ['Durante il Robot Game, cosa osservano gli arbitri sul Gracious Professionalism?', ['Solo il punteggio', 'Il comportamento verso compagni, volontari e altre squadre', 'Il colore del robot', 'La velocità del tecnico'], 1, 'Ogni squadra parte da 3 punti (Accomplished): 4 per spirito sportivo eccezionale, 2 se insufficiente.'],
      ['Un\'altra squadra ha un problema con il robot prima del match. Cosa fai?', ['Ignori il problema', 'Offri aiuto se puoi', 'Ridi', 'Segnali che dovrebbero essere esclusi'], 1, 'È Coopertition e Gracious Professionalism: ci aiutiamo anche mentre gareggiamo.'],
      ['Il prototipo deve…', ['Funzionare alla perfezione', 'Aiutare a spiegare la soluzione', 'Essere costoso', 'Essere segreto'], 1, 'Non deve essere funzionante, ma deve aiutarvi a spiegare la soluzione agli altri.'],
      ['Perché conviene documentare ogni modifica?', ['Per riempire il quaderno', 'Perché ai giudici interessa il percorso e come è cambiata la soluzione', 'Perché è obbligatorio per il punteggio del robot', 'Non conviene'], 1, 'I giudici vogliono capire cosa avete cambiato lungo il percorso.'],
    ],
  },
  /* ===================================================================== 7 */
  { key: 'i7', n: 7, date: '2027-01-15', dateLabel: 'Ven 15 gennaio', time: '14:00-15:00', dur: 60, tipo: 'Verifica in itinere (Checkpoint 2)',
    title: 'INCLUSIONE e feedback', core: 'Inclusione',
    summary: 'Presentazione a un pubblico esterno con questionario, raccolta e scelta dei suggerimenti.',
    en: 'EN p. 29 (Feedback) · p. 8',
    robotica: 'Scaramuzzino 15:00-17:00 · Affidabilità: ogni missione 10 volte, backup del codice.',
    consegna: 'Checkpoint 2: lezioni di robotica completate, problema e soluzione condivisi con altri, rubriche stampate, liberatorie raccolte entro oggi.',
    registro: { titolo: 'FLL 7 – Inclusione e feedback sulla soluzione', metodologie: 'Peer to peer; Cooperative learning; CBL', strumenti: 'LIM, telefoni, questionario di feedback online (QR code), Engineering Notebook', fase: 'Verifica in itinere' },
    steps: [['INCLUSIONE', 10, 'Tutti si sentono ascoltati?'], ['Prepariamo la presentazione breve', 15, 'Chi dice cosa, in 2-3 minuti'], ['Presentiamo al pubblico esterno', 20, 'Con il questionario'], ['Feedback: cosa adottiamo', 10, 'EN p. 29'], ['Checkpoint 2 e consegna', 5, 'Rubriche e liberatorie']],
    activities: [
      { key: 'i7-scaletta', title: 'Presentazione breve per il pubblico esterno', intro: 'Preparate 2-3 minuti: tutti hanno una parte.', fields: [T('pubblico', 'A chi presentiamo (altra classe, docenti, esperto)'), T('p1', 'Parte 1 · Il problema · chi parla'), T('p2', 'Parte 2 · La ricerca · chi parla'), T('p3', 'Parte 3 · La soluzione · chi parla'), T('p4', 'Parte 4 · L\'impatto · chi parla'), A('punti', 'Tre cose che vogliamo far capire')] },
      { key: 'i7-feedback', title: 'Feedback ricevuto (EN p. 29)', intro: 'Annotate i suggerimenti, anche quelli del questionario online.', fields: [T('a', 'Chi ce l\'ha dato'), A('b', 'Cosa ci ha suggerito'), A('c', 'Lo adottiamo? Perché?'), T('d', 'Un secondo parere: chi'), A('e', 'Cosa ha suggerito'), A('f', 'Lo adottiamo? Perché?'), A('g', 'Cosa cambiamo ora nella soluzione?')] },
      { key: 'i7-inclusione', title: 'Inclusione nel nostro team', intro: 'Riflettete insieme.', fields: [A('i1', 'Tutti si sentono ascoltati nella squadra? Come lo sappiamo?'), A('i2', 'Cosa facciamo perché ognuno possa dire la sua?'), A('i3', 'Cosa possiamo migliorare?')] },
    ],
    quiz: [
      ['Core Value Inclusione: cosa significa?', ['Solo i più bravi parlano', 'Rispettiamo gli altri e accogliamo le nostre differenze', 'Si decide da soli', 'Si copia dagli altri'], 1, 'Rispettiamo gli altri e accogliamo le nostre differenze.'],
      ['Come rendi inclusiva una presentazione?', ['Parla uno solo', 'Tutti hanno una parte, ognuno nel modo che gli è più congeniale', 'Si escludono i più timidi', 'Si legge un testo copiato'], 1, 'Ognuno contribuisce, anche mostrando un modello o gestendo le immagini.'],
      ['Perché è utile chiedere feedback ad altri?', ['Per essere approvati', 'Per migliorare la soluzione', 'Per perdere tempo', 'Per cambiare squadra'], 1, 'Accettare buoni suggerimenti e migliorare fa parte del processo.'],
      ['Quando ricevi un suggerimento…', ['Ti difendi subito', 'Lo ascolti, lo annoti e decidi insieme se adottarlo', 'Lo ignori', 'Lo cancelli'], 1, 'Ascoltare senza difendersi, annotare e decidere in squadra.'],
      ['A chi si può presentare la soluzione per avere feedback?', ['Solo ai compagni di squadra', 'A un\'altra classe, ai docenti o a un esperto', 'A nessuno', 'Solo ai giudici il giorno della gara'], 1, 'Pubblico esterno vuol dire persone che non lavorano al progetto.'],
    ],
  },
  /* ===================================================================== 8 */
  { key: 'i8', n: 8, date: '2027-01-18', dateLabel: 'Lun 18 gennaio', time: '14:00-15:30', dur: 90, tipo: 'Proposta didattica',
    title: 'IMPATTO', core: 'Impatto',
    summary: 'Migliorare la soluzione con il feedback, riassunto del progetto, confronto con la rubrica e ruoli della presentazione.',
    en: 'EN p. 29 (Riassunto del progetto) · p. 27 (rubriche)',
    robotica: 'Scaramuzzino 15:30-17:00 · Strategia definitiva, Specie chiave (M13), scelta dei 4 tecnici.',
    consegna: 'Ognuno ripassa la propria parte della presentazione. Il Communicator prepara i supporti visivi.',
    registro: { titolo: 'FLL 8 – Impatto: miglioramento della soluzione e ruoli', metodologie: MET.cc, strumenti: 'LIM, Engineering Notebook, rubrica del Progetto Innovativo, Bacheca online', fase: 'Proposta didattica' },
    steps: [['IMPATTO', 10, 'Che effetto positivo abbiamo avuto?'], ['Miglioriamo la soluzione', 20, 'In base ai feedback e ai test'], ['Riassunto del progetto', 20, 'EN p. 29'], ['La rubrica: dove siamo deboli?', 25, 'Autovalutazione'], ['Ruoli per la presentazione', 10, 'Ogni studente ha una parte'], ['Consegna', 5, 'Parti e supporti']],
    activities: [
      { key: 'i8-impatto', title: 'Impatto della nostra soluzione', intro: 'Come dimostriamo che la soluzione ha un effetto positivo?', fields: [A('chi', 'Chi ne trarrebbe beneficio?'), S('prova', 'Come possiamo dimostrarlo?', ['Risultati di sondaggi', 'Test', 'Feedback di esperti', 'Studi sugli utenti']), A('altro', 'Altri modi per dimostrarlo'), A('lavoro', 'Che effetto positivo ha avuto il nostro lavoro su di noi e sugli altri?')] },
      { key: 'i8-riassunto', title: 'Riassunto del progetto (EN p. 29)', intro: 'Problema, soluzione e impatto in poche righe.', fields: [A('problema', 'Il problema'), A('soluzione', 'La nostra soluzione'), A('impatto', 'L\'impatto'), A('feedback', 'Cosa abbiamo cambiato grazie al feedback')] },
      { key: 'i8-rubrica', title: 'Autovalutazione con la rubrica', intro: 'Valutate onestamente. L\'obiettivo è il livello 3 (Competente). Verificate con la rubrica 2026-27.', fields: [S('identify', 'Identificare: problema chiaro e ricerca con più fonti', LIVELLI), S('design', 'Progettare: piano di progetto e lavoro di tutta la squadra', LIVELLI), S('create', 'Creare: soluzione originale e modello o disegno', LIVELLI), S('iterate', 'Migliorare: soluzione condivisa e migliorata con il feedback', LIVELLI), S('communicate', 'Comunicare: spiegazione chiara dell\'impatto e orgoglio per il lavoro', LIVELLI), A('deboli', 'Dove siamo più deboli?'), A('azioni', 'Cosa facciamo per migliorare entro il 22 gennaio?')] },
      { key: 'i8-ruoli', title: 'Ruoli per la presentazione', intro: 'Ogni studente ha una parte. Dall\'incontro 8 i ruoli si fissano per la gara.', fields: [T('r1', 'Il problema · chi'), T('r2', 'La ricerca · chi'), T('r3', 'La soluzione · chi'), T('r4', 'L\'impatto · chi'), T('r5', 'La chiusura · chi'), T('r6', 'Supporti visivi · chi'), T('r7', 'Cronometro e portavoce · chi'), A('r8', 'Se qualcuno è assente, chi lo sostituisce?')] },
    ],
    quiz: [
      ['Cos\'è l\'impatto di una soluzione?', ['L\'effetto positivo su persone, animali, piante o luoghi', 'Il rumore che fa', 'Il costo', 'Il colore'], 0, 'L\'effetto positivo che la soluzione ha su ciò che vuole proteggere.'],
      ['Come si può dimostrare l\'impatto?', ['Con test, sondaggi, feedback di esperti o studi sugli utenti', 'Con un disegno colorato', 'Non si può', 'Con il voto del capitano'], 0, 'Sondaggi, test, feedback di esperti e studi sugli utenti sono i modi suggeriti dalle schede.'],
      ['Quale livello della rubrica è l\'obiettivo consigliato?', ['Iniziale', 'In sviluppo', 'Competente', 'Nessuno'], 2, 'Il livello Competente (Accomplished) è quello da raggiungere.'],
      ['Cosa fai dopo l\'autovalutazione con la rubrica?', ['Niente', 'Scegli le aree più deboli e decidi come migliorarle', 'Cambi squadra', 'Cancelli il quaderno'], 1, 'La rubrica serve a capire dove migliorare.'],
      ['Perché si fissano i ruoli da questo incontro?', ['Per annoiare', 'Per prepararsi alla gara: ognuno sa cosa fare', 'Perché lo dice il robot', 'Non si fissano'], 1, 'Dall\'incontro 8 i ruoli si fissano per la gara, compresi i tecnici e i portavoce.'],
    ],
  },
  /* ===================================================================== 9 */
  { key: 'i9', n: 9, date: '2027-01-20', dateLabel: 'Mer 20 gennaio', time: '14:00-15:30', dur: 90, tipo: 'Proposta didattica',
    title: 'COOPERTITION® e presentazione', core: 'Coopertition',
    summary: 'Come aiuteremo le altre squadre, scaletta di 5 minuti con la rubrica, supporti visivi e prima prova cronometrata.',
    en: 'EN p. 27 (rubriche e flusso della sessione di giuria)',
    robotica: 'Scaramuzzino 15:30-17:00 · Robot Design e match completi.',
    consegna: 'Ripassare la propria parte e preparare i supporti visivi per la prova generale del 22 gennaio.',
    registro: { titolo: 'FLL 9 – Coopertition e presentazione del Progetto Innovativo', metodologie: MET.cp, strumenti: 'LIM, cronometro, rubriche stampate, supporti visivi (poster, prototipo), Bacheca online', fase: 'Proposta didattica' },
    steps: [['COOPERTITION®', 15, 'Come aiuteremo le altre squadre?'], ['La scaletta dei 5 minuti', 25, 'Rubrica e flusso della giuria'], ['Supporti visivi', 20, 'Poster, prototipo, scenetta, slide'], ['Prima prova cronometrata', 25, 'Con il timer visibile'], ['Feedback e consegna', 5, 'Una cosa bella, un suggerimento']],
    activities: [
      { key: 'i9-coop', title: 'Coopertition', intro: 'Dimostriamo che imparare è più importante che vincere.', fields: [A('c1', 'Come potremmo aiutare un\'altra squadra in gara?'), A('c2', 'Come potremmo chiedere aiuto con gentilezza?'), A('c3', 'Un esempio di Coopertition già visto nel nostro lavoro')] },
      { key: 'i9-copione', title: 'Il copione della presentazione', intro: 'Cinque minuti, tutta la squadra partecipa. Scrivete chi parla e i punti chiave.', fields: [T('stile', 'Stile scelto (lezione, talk show, gioco di ruolo, parodia…)'), H('1 · Il problema'), T('p_chi', 'Chi parla'), A('p', 'Punti chiave'), H('2 · La ricerca'), T('r_chi', 'Chi parla'), A('r', 'Punti chiave'), H('3 · La soluzione'), T('s_chi', 'Chi parla'), A('s', 'Punti chiave'), H('4 · L\'impatto e cosa abbiamo imparato'), T('i_chi', 'Chi parla'), A('i', 'Punti chiave')] },
      { key: 'i9-supporti', title: 'Supporti visivi', intro: 'Cosa mostreremo ai giudici?', fields: [S('tipo', 'Useremo', ['Un poster', 'Il prototipo', 'Una scenetta o dei costumi', 'Delle slide', 'Più di uno']), A('dettagli', 'Cosa mostra ogni supporto?'), T('chi', 'Chi lo prepara e per quando')] },
      { key: 'i9-prova', title: 'Prima prova cronometrata', intro: 'Dopo la prova.', fields: [T('tempo', 'Tempo impiegato (min:sec)'), A('bene', 'Cosa è andato bene'), A('migliorare', 'Cosa miglioriamo'), A('partecipa', 'Hanno partecipato tutti? Come lo sappiamo?')] },
    ],
    quiz: [
      ['Quanto può durare al massimo la presentazione?', ['1 minuto', '5 minuti', '10 minuti', '35 minuti'], 1, 'Cinque minuti, più cinque di domande: i giudici interrompono se si supera il tempo.'],
      ['I giudici possono valutare…', ['Tutto quello che pensiamo', 'Solo ciò che ascoltano', 'Solo il robot', 'Solo il logo'], 1, 'I giudici possono giudicare solo ciò che ascoltano: dite tutto ciò che è importante.'],
      ['Chi deve partecipare alla presentazione?', ['Solo il capitano', 'Tutta la squadra', 'Solo chi è più bravo', 'Il coach'], 1, 'Tutti i membri partecipano e il loro contributo deve emergere.'],
      ['Cosa fanno i giudici dopo la presentazione?', ['Se ne vanno', 'Fanno domande e danno feedback', 'Danno subito il premio', 'Niente'], 1, 'Fanno domande per capire meglio il vostro percorso.'],
      ['Cosa significa Coopertition?', ['Competere senza regole', 'Aiutarsi tra squadre anche mentre si gareggia', 'Vincere a ogni costo', 'Lavorare ognuno da solo'], 1, 'Imparare è più importante che vincere: ci aiutiamo anche mentre gareggiamo.'],
      ['Quale di questi aspetti va nella presentazione?', ['Il problema, la ricerca, la soluzione e l\'impatto', 'Solo il robot', 'Solo i loghi', 'Solo i ringraziamenti'], 0, 'Problema, ricerca, soluzione e come condividete i risultati.'],
    ],
  },
  /* ==================================================================== 10 */
  { key: 'i10', n: 10, date: '2027-01-22', dateLabel: 'Ven 22 gennaio', time: '14:00-15:30', dur: 90, tipo: 'Verifica in itinere (prova generale)',
    title: 'Simulazione della Sessione di giuria', core: 'Divertimento',
    summary: 'Prova completa del Progetto Innovativo con docenti e tutor come giudici, Core Values con esempi, checklist dell\'evento e festa.',
    en: 'EN p. 8 (Pronti per l\'evento) · p. 26 (checklist) · p. 27 (rubriche)',
    robotica: 'Scaramuzzino 15:30-17:00 · Simulazione di gara: tre round con arbitro.',
    consegna: 'Preparare il materiale da portare alla gara e ripassare la propria parte.',
    registro: { titolo: 'FLL 10 – Simulazione della Sessione di giuria', metodologie: 'Peer to peer; Cooperative learning', strumenti: 'LIM, rubrica, modulo Giuria della Bacheca, cronometro, supporti visivi', fase: 'Verifica in itinere' },
    steps: [['Prepariamo la stanza e i ruoli', 10, 'Giudici, cronometrista, osservatori'], ['Simulazione squadra 1', 20, '5 minuti + 5 di domande + feedback'], ['Simulazione squadra 2', 20, '5 minuti + 5 di domande + feedback'], ['Core Values con esempi', 20, 'Come li racconteremo ai giudici'], ['Pronti per l\'evento!', 15, 'EN p. 8 e checklist EN p. 26'], ['Festa: DIVERTIMENTO', 5, 'Celebriamo il percorso']],
    activities: [
      { key: 'i10-feedback', title: 'Feedback dei giudici', intro: 'Annotate cosa hanno detto i giudici della simulazione (il modulo Giuria della Bacheca ha la rubrica).', fields: [A('f1', 'Cosa è andato bene'), A('f2', 'Cosa migliorare'), A('f3', 'Domande a cui abbiamo faticato a rispondere'), A('f4', 'Cosa facciamo di diverso il 24 gennaio?')] },
      { key: 'i10-core', title: 'I Core Values con esempi concreti', intro: 'Per ogni Core Value scrivete un esempio vero del vostro lavoro: i giudici li valutano dentro le presentazioni.', fields: [A('c1', 'Teamwork: un esempio'), A('c2', 'Inclusione: un esempio'), A('c3', 'Impatto: un esempio'), A('c4', 'Divertimento: un esempio'), A('c5', 'Scoperta: un esempio'), A('c6', 'Innovazione: un esempio'), A('c7', 'Gracious Professionalism e Coopertition: un esempio')] },
      { key: 'i10-pronti', title: 'Pronti per l\'evento! (EN pp. 8 e 26)', intro: 'Checklist.', fields: [A('m1', 'Materiale da portare (progetto, poster, prototipo, appunti)'), T('m2', 'Chi presenta il Progetto Innovativo (ordine)'), T('m3', 'Chi parla per il Robot Design'), A('m4', 'Come ci prepariamo se manca qualcosa il giorno della gara?'), A('m5', 'Sono orgoglioso/a del mio team perché…')] },
    ],
    quiz: [
      ['Un compagno timido non parla mai: la squadra gli assegna una parte che gli piace. Quale Core Value?', ['Inclusione', 'Divertimento', 'Impatto', 'Scoperta'], 0, 'È Inclusione: rispettiamo gli altri e accogliamo le differenze.'],
      ['Il robot non riesce, ma la squadra prova ancora con idee diverse. Quale Core Value?', ['Divertimento', 'Innovazione', 'Teamwork', 'Impatto'], 1, 'Innovazione: creatività e perseveranza per risolvere i problemi.'],
      ['La squadra applica ciò che ha imparato per aiutare un luogo naturale. Quale Core Value?', ['Scoperta', 'Impatto', 'Divertimento', 'Inclusione'], 1, 'Impatto: mettiamo in pratica ciò che impariamo per migliorare il mondo.'],
      ['La squadra si diverte e festeggia ciò che ha fatto. Quale Core Value?', ['Divertimento', 'Teamwork', 'Innovazione', 'Impatto'], 0, 'Divertimento: ci divertiamo e festeggiamo ciò che facciamo.'],
      ['Ognuno porta la sua parte e il lavoro finale è migliore che da soli. Quale Core Value?', ['Scoperta', 'Teamwork', 'Impatto', 'Innovazione'], 1, 'Teamwork: siamo più forti quando lavoriamo insieme.'],
      ['La squadra esplora una tecnologia nuova che non conosceva. Quale Core Value?', ['Scoperta', 'Divertimento', 'Teamwork', 'Impatto'], 0, 'Scoperta: esploriamo nuove idee e abilità.'],
      ['Quanto dura la sessione con la giuria?', ['5 minuti', '15 minuti', '35 minuti', '2 ore'], 2, 'La sessione combinata dura 35 minuti.'],
    ],
  },
  /* ==================================================================== 11 */
  { key: 'i11', n: 11, date: '2027-01-24', dateLabel: 'Dom 24 gennaio', time: '10:00-12:00', dur: 120, tipo: 'Verifica finale: gara',
    title: 'Il giorno della competizione', core: 'Tutti i Core Values',
    summary: 'Registrazione, giuria, Robot Game, riflessione e celebrazione. L\'insegnante incoraggia e vigila, ma non interviene.',
    en: 'EN p. 26 (checklist dell\'evento)',
    robotica: 'Scaramuzzino presente per il Robot Game.',
    consegna: 'Dopo la gara: analisi di rubriche e feedback, riordino del set, festa con la squadra.',
    registro: { titolo: 'FLL 11 – Giorno della competizione FIRST LEGO League', metodologie: MET.cc, strumenti: 'Checklist EN p. 26, rubriche stampate, materiali della squadra', fase: 'Verifica finale' },
    steps: [['Registrazione e ripasso', 20, 'Materiale e Core Values'], ['Sessione di giuria', 35, 'Progetto Innovativo e Robot Design'], ['Robot Game', 50, '3 round da 2:30'], ['Riflessione e celebrazione', 15, 'Cosa abbiamo imparato']],
    activities: [
      { key: 'i11-riflessione', title: 'Riflessione finale', intro: 'Le domande della sessione 12 del Notebook.', fields: [A('realizzato', 'Cosa ha realizzato il nostro team in questa stagione?'), A('orgoglio', 'Di quale aspetto del lavoro siamo più orgogliosi?'), A('competenze', 'Quali competenze abbiamo sviluppato?'), A('divertimento', 'In che modo ci siamo divertiti?'), A('prossimo', 'Cosa faremmo di diverso la prossima volta?')] },
    ],
    quiz: [
      ['Chi parla con gli arbitri durante il Robot Game?', ['L\'insegnante', 'I ragazzi', 'Il tutor', 'Nessuno'], 1, 'Sono i ragazzi a parlare con gli arbitri: gli adulti incoraggiano ma non intervengono.'],
      ['Da quale punteggio parte il Gracious Professionalism in ogni match?', ['1', '2', '3', '4'], 2, 'Si parte da 3 (Accomplished): 4 con spirito sportivo eccezionale, 2 se insufficiente.'],
      ['Quanti punti vale l\'ispezione pre-match?', ['5', '10', '20', '50'], 2, '+20 punti se robot ed equipaggiamento stanno in un\'area di lancio, sotto i 305 mm.'],
      ['Quanti gettoni di precisione ha ogni squadra all\'inizio?', ['3', '4', '6', '10'], 2, 'Sei gettoni (50 punti totali): se interrompi il robot fuori Home ne perdi uno.'],
      ['Quanti tecnici al massimo per area Home?', ['1', '2', '3', '4'], 1, 'Al massimo 2 tecnici per area Home, senza cambiare lato.'],
      ['Alla giuria e ai match devono partecipare…', ['Solo il capitano', 'Tutti gli studenti iscritti', 'Solo i tecnici', 'Solo chi ha meno di 14 anni'], 1, 'Tutti gli studenti iscritti partecipano alla giuria e ai match.'],
    ],
  },
];

INCONTRI.forEach(inc => {
  // le domande sono scritte come array: [testo, opzioni, indice giusta, spiegazione]
  inc.quiz = inc.quiz.map((q, i) => ({ k: inc.key + '-q' + (i + 1), q: q[0], o: q[1], c: q[2], e: q[3] }));
});
const LESSONS = INCONTRI; // nome storico usato dal server

const QUIZ_BY_KEY = {};
const ACT_BY_KEY = {};
const FIELDS_BY_ACT = {};
INCONTRI.forEach(l => {
  l.quiz.forEach(q => { QUIZ_BY_KEY[q.k] = q; });
  l.activities.forEach(a => {
    ACT_BY_KEY[a.key] = a;
    FIELDS_BY_ACT[a.key] = {};
    a.fields.forEach(f => { if (f.key) FIELDS_BY_ACT[a.key][f.key] = f; });
  });
});

// verifica a caricamento: i minuti della scaletta devono coincidere con la durata del blocco
INCONTRI.forEach(l => {
  const tot = l.steps.reduce((s, x) => s + x[1], 0);
  if (tot !== l.dur) throw new Error('Incontro ' + l.n + ': la scaletta dura ' + tot + ' minuti, il blocco ' + l.dur);
});

function publicContent() {
  return {
    icons: ICONS, colors: COLORS, badges: BADGES, carte: CARTE, ruoli: RUOLI, rubrica: RUBRICA, aree: AREE_RUBRICA, feedback: FEEDBACK, privacy: PRIVACY,
    lessons: INCONTRI.map(l => ({
      key: l.key, n: l.n, date: l.date, dateLabel: l.dateLabel, time: l.time, dur: l.dur, tipo: l.tipo, title: l.title, core: l.core, summary: l.summary, en: l.en,
      robotica: l.robotica, consegna: l.consegna, steps: l.steps, activities: l.activities,
      quiz: l.quiz.map(q => ({ k: q.k, q: q.q })),
    })),
  };
}

module.exports = { LESSONS, INCONTRI, QUIZ_BY_KEY, ACT_BY_KEY, FIELDS_BY_ACT, publicContent, ICONS, COLORS, BADGES, RUBRICA, AREE_RUBRICA, FEEDBACK, PRIVACY, MISSIONI };
