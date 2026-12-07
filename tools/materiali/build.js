'use strict';
/* Genera tutti i materiali della parte scientifica (11 incontri) in bacheca/materiali/.
   Uso: NODE_PATH=<cartella con pptxgenjs, playwright, ws> node build.js
   Richiede pptxgenjs e playwright; APPLY_THEME può puntare allo script apply_theme.js della skill pptx. */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { makeDeck } = require('./slidelib');
const D = require('./decks');
const PL = require('./plans');
const { INCONTRI, PRIVACY } = require('../../bacheca/server/content.js');

const OUT = path.join(__dirname, '..', '..', 'bacheca', 'materiali');
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const lines = n => '<div class="lines"></div>'.repeat(n);
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
const nn = n => String(n).padStart(2, '0');

const CSS = `
@page{size:A4;margin:14mm 15mm}*{box-sizing:border-box}
body{font-family:Calibri,Carlito,Arial,sans-serif;font-size:10.8pt;color:#1B2A22;margin:0;line-height:1.32}
h1{font-family:Cambria,Caladea,serif;color:#1F5139;font-size:21pt;margin:0}
h2{font-family:Cambria,Caladea,serif;color:#1F5139;font-size:13pt;margin:5mm 0 1.5mm;page-break-after:avoid}
h3{font-family:Cambria,Caladea,serif;color:#1F5139;font-size:12pt;margin:4mm 0 1mm;page-break-after:avoid}
.sub{color:#3E9B4F;font-weight:bold;margin:1mm 0 3mm}
.f{border-bottom:1.2px solid #1F5139;padding-bottom:1mm;font-weight:bold;margin-bottom:2mm}
.hint{font-size:10pt;color:#44634f;font-style:italic;margin:0 0 2mm}
.lines{border-bottom:1px solid #9BB8A4;height:7.4mm}
.field{page-break-inside:avoid;margin-bottom:2.5mm}.field b{display:block;margin-bottom:.5mm}
.opts{display:flex;flex-wrap:wrap;gap:1mm 6mm;font-size:10.5pt}.opts span::before{content:"○ ";color:#1F5139}
.box{border:1.2px dashed #9BB8A4;border-radius:3mm;height:44mm;display:flex;align-items:center;justify-content:center;color:#44634f;font-style:italic}
.ct{display:flex;gap:2mm;align-items:flex-start}.ct span.sq{font-size:14pt;line-height:1;color:#1F5139}
.logo{width:34mm;height:34mm;border:2px dashed #3E9B4F;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#44634f;font-style:italic;font-size:10pt;margin:1mm 0}
.meta{display:flex;gap:3mm;margin:2mm 0 1mm}.meta div{flex:1;background:#EAF4E1;border-radius:2.5mm;padding:2mm 3mm}
.meta b{display:block;color:#1F5139;font-size:9pt;text-transform:uppercase;letter-spacing:.04em}
ul{margin:1mm 0 0 5mm;padding:0}li{margin:.6mm 0}
table{width:100%;border-collapse:collapse;margin-top:1mm}th{background:#1F5139;color:#fff;text-align:left;padding:1.6mm 2.4mm;font-size:10pt}
td{border:1px solid #9BB8A4;padding:1.8mm 2.4mm;vertical-align:top;font-size:10.3pt}td.t{background:#EAF4E1;font-weight:bold;white-space:nowrap}
.note{background:#FCF3D6;border-radius:2.5mm;padding:2.4mm 3.4mm;margin-top:2mm}.two{display:flex;gap:6mm}.two>div{flex:1}
.src{font-size:9.5pt;color:#44634f;margin-top:4mm}.warn{background:#fde5e3;border-radius:2.5mm;padding:2.4mm 3.4mm;margin-top:2mm}
.blk{border:1.2px solid #9BB8A4;border-radius:3mm;padding:3mm 4mm;margin-bottom:3.5mm;page-break-inside:avoid}.blk h3{margin:0 0 1mm}
.pb{page-break-before:always}.ck li{list-style:none;margin-left:-4mm}.ck li::before{content:"☐ ";color:#1F5139}
`;

function fieldHtml(f) {
  if (f.type === 'heading') return `<h3>${esc(f.label)}</h3>`;
  if (f.type === 'identity') return `<div class="field"><b>Nome scelto</b>${lines(1)}<b>Logo</b><div class="logo">Disegnate qui il logo</div></div>`;
  if (f.type === 'text') return `<div class="field"><b>${esc(f.label)}</b>${lines(1)}</div>`;
  if (f.type === 'textarea') return `<div class="field"><b>${esc(f.label)}</b>${lines(f.rows || 3)}</div>`;
  if (f.type === 'select') return `<div class="field"><b>${esc(f.label)}</b>` + (f.options.length <= 6 ? `<div class="opts">${f.options.map(o => `<span>${esc(o)}</span>`).join('')}</div>` : lines(1)) + '</div>';
  if (f.type === 'checktext') return `<div class="field"><div class="ct"><span class="sq">☐</span><div style="flex:1"><b>${esc(f.label)}</b>${lines(1)}</div></div></div>`;
  if (f.type === 'image') return `<div class="field"><b>${esc(f.label)}</b><div class="box">Incollate qui la foto o fate il disegno</div></div>`;
  return '';
}
const wrap = (body) => `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

function schedaHtml(inc) {
  return wrap(`<h1>Incontro ${inc.n} · ${esc(inc.title)}</h1><div class="sub">Scheda della squadra · ${esc(inc.dateLabel)} · Core Value: ${esc(inc.core)}</div>
<div style="display:flex;gap:8mm"><div class="f" style="flex:1">Squadra: </div><div class="f" style="flex:0 0 40mm">Data: </div></div>
<p class="hint">Queste schede completano l'Engineering Notebook (${esc(inc.en)}): le stesse attività si compilano anche nella Bacheca online.</p>
${inc.activities.map(a => `<h2>${esc(a.title)}</h2><p class="hint">${esc(a.intro)}</p>${a.fields.map(fieldHtml).join('')}`).join('')}`);
}

function planHtml(inc) {
  const p = PL[inc.key], r = inc.registro;
  let cum = 0;
  const rows = inc.steps.map((s, i) => { const da = cum; cum += s[1]; return `<tr><td class="t">${da}-${cum}′</td><td><b>${esc(s[0])}</b><br><span style="color:#44634f">${esc(s[2] || '')}</span></td><td>${esc(p.righe[i][0])}</td><td>${esc(p.righe[i][1])}</td></tr>`; }).join('');
  return wrap(`<h1>Incontro ${inc.n} · ${esc(inc.title)}</h1><div class="sub">Piano per l'insegnante · ${esc(inc.dateLabel)} · ${esc(inc.time)} · ${esc(inc.tipo)}</div>
<div class="meta"><div><b>Durata</b>${inc.dur} minuti</div><div><b>Core Value</b>${esc(inc.core)}</div><div><b>Notebook</b>${esc(inc.en)}</div></div>
<h2>Obiettivi</h2><ul>${li(p.obiettivi)}</ul>
<div class="two"><div><h2>Materiali</h2><ul>${li(p.materiali)}</ul></div><div><h2>Prima dell'incontro</h2><ul>${li(p.prima)}</ul></div></div>
<h2>Svolgimento (${inc.dur} minuti)</h2><table><tr><th style="width:18mm">Tempo</th><th style="width:44mm">Attività</th><th>Cosa fa l'insegnante</th><th>Cosa fanno i ragazzi</th></tr>${rows}</table>
<div class="note"><b>Variante:</b> ${esc(p.variante)}</div>
<h2>Consegna per la prossima volta</h2><p>${esc(inc.consegna)}</p>
<h2>Cosa osservare</h2><ul>${li(p.osservare)}</ul>
<h2>Con la Bacheca online</h2><ul><li>Scheda Incontro: scegli l'incontro ${inc.n}, avvia i passi con il timer, spunta ciò che è fatto, scrivi le note.</li><li>Scheda Attività: "Apri sui telefoni" per le schede di squadra; Risposte per guardarle sulla LIM.</li><li>Scheda Quiz: lancia le domande dell'incontro (${inc.quiz.length}) e assegna i punti.</li></ul>
<h2>Dopo l'incontro</h2><ul>${li(p.dopo)}</ul>
<h2>Per il registro</h2><table><tr><th style="width:30mm">Titolo</th><td>${esc(r.titolo)}</td></tr><tr><th>Metodologie</th><td>${esc(r.metodologie)}</td></tr><tr><th>Strumenti</th><td>${esc(r.strumenti)}</td></tr><tr><th>Fase</th><td>${esc(r.fase)}</td></tr></table>
<div class="src"><b>Fonti:</b> ${esc(p.fonti)}</div>`);
}

function registroHtml() {
  const blocks = INCONTRI.map(inc => {
    const r = inc.registro;
    const attivita = inc.steps.map(s => `${s[0]} (${s[1]}′)`).join(' · ');
    return `<div class="blk"><h3>${inc.n}. ${esc(inc.dateLabel)} · ${esc(inc.time)}</h3>
<table><tr><th style="width:30mm">Esperto</th><td>Rosangela Curcio (parte scientifica)</td></tr><tr><th>Titolo</th><td>${esc(r.titolo)}</td></tr><tr><th>Metodologie</th><td>${esc(r.metodologie)}</td></tr><tr><th>Strumenti</th><td>${esc(r.strumenti)}</td></tr><tr><th>Fase</th><td>${esc(r.fase)}</td></tr>
<tr><th>Descrizione</th><td>${esc(inc.summary)} Attività: ${esc(attivita)}. Consegna: ${esc(inc.consegna)}</td></tr></table></div>`;
  }).join('');
  return wrap(`<h1>Testi per il registro della piattaforma</h1><div class="sub">Parte scientifica · prof.ssa Rosangela Curcio · 11 incontri, 15 ore</div>
<div class="warn"><b>Da controllare:</b> titolo, metodologie e fase sono quelli del Manuale (sezione 6). Il campo "Strumenti" e la descrizione sono una proposta: adattali a quanto fatto davvero.</div>${blocks}`);
}

function privacyHtml() {
  return wrap(`<h1>${esc(PRIVACY.title)}</h1><div class="sub">Bacheca BIOGLOW · versione ${esc(PRIVACY.version)}</div>
${PRIVACY.paragraphs.map(([t, x]) => `<h3>${esc(t)}</h3><p style="margin:0">${esc(x)}</p>`).join('')}
<p style="margin-top:5mm"><b>${esc(PRIVACY.check)}</b> · <i>${esc(PRIVACY.note)}</i></p>
<div class="warn"><b>Per la scuola:</b> questo testo è una bozza ad uso interno. Prima dell'uso con gli alunni va verificato dalla scuola (titolare e DPO): titolare del trattamento, contatti e basi giuridiche vanno confermati. Il Manuale richiede inoltre la liberatoria GDPR firmata dal genitore per ogni minore, da caricare sulla piattaforma FLL Italia.</div>
<p class="hint" style="margin-top:4mm">Chi accede la prima volta (alunni e insegnante) deve spuntare la casella "${esc(PRIVACY.check)}": la data e la versione dell'informativa vengono registrate.</p>`);
}

function guidaHtml() {
  const cal = INCONTRI.map(i => `<tr><td class="t">${i.n}</td><td>${esc(i.dateLabel)}<br>${esc(i.time)}</td><td>${esc(i.title)}<br><span style="color:#44634f">${esc(i.tipo)}</span></td><td>${esc(i.core)}</td><td>${esc(i.en)}</td></tr>`).join('');
  const ruoli = [['Team Captain', 'entrambe'], ['Project Manager', 'entrambe'], ['Researcher', 'Curcio'], ['Communicator', 'Curcio'], ['Creative Designer', 'entrambe'], ['Mission Strategist', 'Scaramuzzino'], ['Builder', 'Scaramuzzino'], ['Coder', 'Scaramuzzino'], ['Material Manager', 'entrambe']];
  return wrap(`<h1>Guida per la prof.ssa Curcio</h1><div class="sub">Laboratorio di CODING e ROBOTICA 1 · FIRST LEGO League BIOGLOW 2026-27 · 9 dicembre 2026 – 24 gennaio 2027</div>
<h2>Come usare questo kit</h2><ul><li>Per ognuno dei suoi 11 incontri trova: <b>slide</b> (con note), <b>piano per l'insegnante</b> (scaletta minuto per minuto) e <b>scheda per gli alunni</b> (da stampare).</li><li>Tutto è scaricabile dalla <b>Bacheca online</b>, scheda <b>Materiali</b>. Le stesse attività si compilano anche dai telefoni dei ragazzi.</li><li>Gli incontri seguono il Manuale del percorso e le pagine dell'Engineering Notebook: i materiali <b>completano</b> il Notebook, non lo sostituiscono.</li></ul>
<h2>Calendario dei suoi incontri</h2><table><tr><th style="width:8mm">N.</th><th style="width:26mm">Data e ora</th><th>Titolo</th><th style="width:30mm">Core Value</th><th style="width:44mm">Notebook</th></tr>${cal}</table>
<div class="pb"></div><h2>Prima del 9 dicembre</h2><ul class="ck"><li>Mercoledì mattina: <b>2 copie dell'Engineering Notebook</b>, una per squadra (richiesta del prof. Scaramuzzino: si lavora come con due squadre).</li><li>Aprire la Bacheca (area insegnante) e creare il corso: servono il PIN di accesso e un PIN del corso di almeno 6 caratteri (li comunica Vincenzo). Annotare il codice a 5 lettere.</li><li>Provare dalla LIM: proiettare il QR code (scheda Squadre) e far entrare un telefono di prova.</li><li>Incontro 1: strisce di carta o post-it, un cartellone e una scatola per squadra; il video di lancio (link nelle note della slide 4).</li><li>Incontro 2: gomitolo di lana e carte stampate (PDF "carte-gomitolo").</li><li>Raccogliere le liberatorie/informativa privacy entro il 15 gennaio (tutor Sicolo).</li></ul>
<h2>Come usare la Bacheca</h2><table><tr><th style="width:34mm">Cosa</th><th>Come</th></tr>
<tr><td class="t">Entrare</td><td>Aprire l'indirizzo della Bacheca → "Area insegnante" → PIN di accesso → "Nuovo corso" (o "Ho già un corso" con codice e PIN). Spuntare l'informativa privacy la prima volta.</td></tr>
<tr><td class="t">Far entrare i ragazzi</td><td>Scheda Squadre: QR code e codice a 5 lettere. I ragazzi scrivono il loro nome o soprannome, spuntano l'informativa e scelgono la squadra.</td></tr>
<tr><td class="t">Incontro</td><td>Scegli l'incontro (1-11): scaletta con timer, spunte "fatto", note, consegna.</td></tr>
<tr><td class="t">Quiz</td><td>Scheda Quiz: lancia la domanda (compare sui telefoni), poi "Rivela": i punti vanno in automatico alle squadre giuste.</td></tr>
<tr><td class="t">Attività</td><td>"Apri sui telefoni": le squadre compilano la scheda. Scheda Risposte: le vedi sulla LIM.</td></tr>
<tr><td class="t">Feedback</td><td>Incontro 7: il pubblico esterno inquadra il QR code e lascia un parere anonimo.</td></tr>
<tr><td class="t">Giuria</td><td>Incontro 10: i docenti compilano la rubrica (1-4) durante la presentazione.</td></tr>
<tr><td class="t">Materiali</td><td>Scarica slide, piani e schede. Scheda Classe: riepilogo CSV, PIN, elimina corso.</td></tr></table>
<div class="note">Se il Wi-Fi della scuola non funziona, la LIM può usare la Bacheca senza telefoni: punti e badge si assegnano a mano. La prima apertura della giornata può richiedere fino a un minuto: aprila qualche minuto prima.</div>
<div class="pb"></div><h2>Chi fa cosa</h2><ul><li><b>Rosangela Curcio – parte scientifica (15 ore):</b> Progetto Innovativo (25%), Core Values (25%), presentazione ai giudici; accompagna la squadra alla gara.</li><li><b>Antonio Scaramuzzino – robotica (15 ore):</b> Robot Game (25%) e Robot Design (25%).</li><li><b>Maria Giuseppa Sicolo – tutor:</b> presenze, logistica, materiali, famiglie e segreteria.</li><li><b>Regola per tutti gli adulti:</b> il coach facilita, non costruisce, non programma e non decide al posto dei ragazzi; alla gara non interviene su progettazione, costruzione, programmazione o presentazione.</li></ul>
<h2>I ruoli dei ragazzi (EN p. 9)</h2><table><tr><th>Ruolo</th><th>Area prevalente</th></tr>${ruoli.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
<p>I ruoli <b>ruotano fino all'incontro 7 (15 gennaio)</b>, così ognuno prova tutto. Dall'incontro 8 si fissano per la gara, compresi i 4 tecnici al tavolo e i portavoce delle presentazioni. Al torneo partecipano <b>tutti</b> gli studenti iscritti, sia alla giuria sia ai match.</p>
<h2>Punti da chiarire</h2><ul class="ck"><li>Orario reale dell'evento regionale del 24 gennaio e chi accompagna la squadra oltre le 10:00-12:00.</li><li>Composizione delle squadre (4-10 studenti in tutto) e assegnazione dei ruoli.</li><li>Rubrica 2026-27 a colori (Padlet → Valutazione): confrontarla con la rubrica delle slide 8 e del modulo Giuria (2025-26).</li><li>Informativa privacy (file "informativa-privacy"): verifica da parte della scuola.</li></ul>
<div class="src">Fonti: Manuale del percorso BIOGLOW 2026-27; Engineering Notebook ITA; Robot Game Rulebook ITA; schede FLL Tutorials.</div>`);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const pdf = async (html, file) => { await page.setContent(html, { waitUntil: 'load' }); await page.pdf({ path: file, format: 'A4', printBackground: true, preferCSSPageSize: true }); };
  fs.mkdirSync(path.join(OUT, 'generale'), { recursive: true });
  for (const inc of INCONTRI) {
    const dir = path.join(OUT, 'i' + nn(inc.n));
    fs.mkdirSync(dir, { recursive: true });
    const deck = makeDeck('Incontro ' + inc.n + ' – ' + inc.title, 'Corso LEGO · BIOGLOW 2026-27 · Incontro ' + inc.n);
    D[inc.key](deck, inc);
    await deck.save(path.join(dir, 'incontro-' + nn(inc.n) + '-slide.pptx'));
    await pdf(planHtml(inc), path.join(dir, 'incontro-' + nn(inc.n) + '-piano-insegnante.pdf'));
    await pdf(schedaHtml(inc), path.join(dir, 'incontro-' + nn(inc.n) + '-scheda-studente.pdf'));
    console.log('incontro', inc.n, 'ok');
  }
  // carte del gomitolo (già generate in precedenza)
  const carte = path.join(__dirname, '..', '..', 'lezioni', 'archivio-prima-versione', '02-la-rete-della-vita', 'lezione-02-carte-gomitolo.pdf');
  if (fs.existsSync(carte)) fs.copyFileSync(carte, path.join(OUT, 'i02', 'incontro-02-carte-gomitolo.pdf'));
  await pdf(guidaHtml(), path.join(OUT, 'generale', 'guida-docente.pdf'));
  await pdf(registroHtml(), path.join(OUT, 'generale', 'registro-incontri.pdf'));
  await pdf(privacyHtml(), path.join(OUT, 'generale', 'informativa-privacy.pdf'));
  await browser.close();
  console.log('materiali generati in', OUT);
})().catch(e => { console.error(e); process.exit(1); });
