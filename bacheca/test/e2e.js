'use strict';
// Test end-to-end: insegnante + 2 alunni + pubblico esterno. Richiede il server avviato (BASE) e Playwright.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3100';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FABJADq0xBwqkAAAAAElFTkSuQmCC', 'base64');
const PRIV = 'input[aria-label="Ho letto l\'informativa privacy"]';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (w, h, tag) => { const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(tag + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/401|404|Authentication failed/.test(m.text())) errs.push(tag + ' console: ' + m.text()); }); return p; };

  // --- insegnante: PIN di accesso, informativa, creazione corso
  const T = await mk(1920, 1080, 'LIM');
  await T.goto(BASE);
  await T.click('text=Area insegnante');
  if (await T.locator('input[placeholder="PIN di accesso"]').count()) { await T.fill('input[placeholder="PIN di accesso"]', process.env.KEY || ''); await T.click('button:has-text("Entra")'); }
  await T.fill('input[placeholder^="Es."]', 'Corso di prova');
  await T.fill('input[placeholder^="PIN"]', '123456');
  await T.click('button:has-text("Crea il corso")');
  await T.waitForSelector('#err');
  ok((await T.textContent('#err')).includes('informativa'), 'senza spuntare l\'informativa non si crea il corso');
  await T.check(PRIV);
  await T.click('button:has-text("Crea il corso")');
  await T.waitForSelector('.code');
  const code = (await T.textContent('.code')).trim();
  ok(/^[A-Z2-9]{5}$/.test(code), 'corso creato, codice ' + code);
  ok(await T.locator('text=Incontro 1 · Benvenuti nella foresta pluviale').count() > 0, 'si parte dall\'incontro 1');

  // --- alunni: informativa obbligatoria
  const join = async (name, team, tag) => {
    const S = await mk(390, 800, tag);
    await S.goto(BASE + '/?c=' + code);
    await S.fill('input[placeholder^="Il tuo nome"]', name);
    await S.click('button:has-text("Avanti")');
    await S.waitForSelector('#err');
    if (tag === 'A') ok((await S.textContent('#err')).includes('informativa'), 'senza informativa l\'alunno non entra');
    await S.check(PRIV);
    await S.click('button:has-text("Avanti")');
    await S.click('button:has-text("' + team + '")');
    await S.waitForSelector('nav.bottom');
    return S;
  };
  const A = await join('Mario', 'Squadra 1', 'A');
  const B = await join('Giulia', 'Squadra 2', 'B');
  await T.click('nav.tabs button:has-text("Squadre")');
  await T.waitForSelector('text=Mario');
  ok(await T.locator('text=Giulia').count() > 0, 'l\'insegnante vede Mario e Giulia nelle squadre');

  // --- checklist e note persistenti
  await T.click('nav.tabs button:has-text("Incontro")');
  await T.check('input[aria-label^="Fatto: Accoglienza"]');
  await T.waitForSelector('text=1/7 fatto');
  await T.fill('textarea[aria-label="Note dell\'incontro"]', 'Prova nota');
  await T.press('textarea[aria-label="Note dell\'incontro"]', 'Tab');
  await T.waitForTimeout(400);
  ok(true, 'checklist 1/7 e nota salvate');
  await T.click('button[title^="Ven 11 dicembre"]');
  await T.waitForSelector('text=Incontro 2 · SCOPERTA');
  await T.click('button[title^="Mer 9 dicembre"]');
  await T.waitForSelector('text=1/7 fatto');
  ok((await T.inputValue('textarea[aria-label="Note dell\'incontro"]')) === 'Prova nota', 'cambiando incontro stato e note restano');

  // --- quiz
  await T.click('nav.tabs button:has-text("Quiz")');
  await T.click('button:has-text("Lancia la domanda")');
  await A.waitForSelector('#overlay .q');
  ok((await A.textContent('#overlay .q')).includes('Quante aree'), 'la domanda compare sul telefono');
  await A.click('#overlay button.opt >> nth=2');
  await B.waitForSelector('#overlay .q'); await B.click('#overlay button.opt >> nth=0');
  await T.waitForFunction(() => document.body.innerText.includes('Squadra 1 ✔') && document.body.innerText.includes('Squadra 2 ✔'));
  ok(true, 'l\'insegnante vede che entrambe le squadre hanno risposto');
  await T.click('button:has-text("Rivela la risposta")');
  await A.waitForSelector('text=Giusto!');
  await B.waitForSelector('text=Non questa volta');
  ok(true, 'esiti corretti sui telefoni');
  await T.click('button:has-text("Chiudi")');
  await T.click('nav.tabs button:has-text("Punti")');
  const pts = await T.locator('.pts').allTextContents();
  ok(pts[0] === '2' && pts[1] === '0', 'punti assegnati in automatico: ' + pts.join(','));
  await A.click('#overlay button:has-text("Chiudi")').catch(() => {});

  // --- attività (ruoli, seconda attività dell'incontro 1)
  await T.click('nav.tabs button:has-text("Attività")');
  for (let k = 0; k < 5; k++) {
    await T.click('button:has-text("Apri sui telefoni") >> nth=1').catch(() => {});
    if (await T.locator('button:has-text("Chiudi sui telefoni")').first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) break;
  }
  await A.waitForSelector('text=ha aperto un\'attività', { timeout: 15000 }).catch(async e => { await A.screenshot({ path: '/tmp/claude-0/s/303572597411/scratchpad/dbgA.png' }); await T.screenshot({ path: '/tmp/claude-0/s/303572597411/scratchpad/dbgT.png' }); throw e; });
  await A.fill('input[aria-label="Team Captain"]', 'Mario');
  await A.waitForSelector('text=Salvato');
  await T.click('nav.tabs button:has-text("Risposte")');
  await T.selectOption('select[aria-label="Attività"]', { label: 'I ruoli della squadra (EN p. 9)' });
  await T.waitForFunction(() => document.body.innerText.includes('Mario'));
  ok(true, 'la risposta della squadra arriva alla LIM');

  // --- logo
  await A.click('nav.bottom button:has-text("Squadra")');
  await A.setInputFiles('input[type=file]', { name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await A.waitForSelector('.logo img');
  await T.click('nav.tabs button:has-text("Squadre")');
  await T.waitForSelector('.logo img');
  ok(true, 'il logo caricato dal telefono compare sulla LIM');

  // --- timer
  await T.click('nav.tabs button:has-text("Incontro")');
  await T.click('.step >> nth=0 >> button');
  await A.waitForSelector('#pill.on');
  ok((await A.textContent('#pill')).match(/[45]:[0-5]\d/), 'il timer è visibile sul telefono: ' + (await A.textContent('#pill')));

  // --- questionario per il pubblico esterno (nessun accesso richiesto)
  const E = await mk(390, 800, 'ESTERNO');
  await E.goto(BASE + '/?f=' + code);
  await E.waitForSelector('text=Quale squadra hai ascoltato?');
  await E.click('button:has-text("Squadra 1")');
  for (let i = 0; i < 3; i++) await E.click('button[aria-label="Voto 5"] >> nth=' + i);
  await E.fill('textarea >> nth=0', 'Molto chiaro');
  await E.click('button:has-text("Invia il parere")');
  await E.waitForSelector('text=Grazie!');
  await T.click('nav.tabs button:has-text("Feedback")');
  await T.waitForSelector('text=1 parere');
  await T.waitForSelector('text=Molto chiaro');
  ok(true, 'il parere anonimo arriva alla LIM con media e commento');

  // --- giuria
  await T.click('nav.tabs button:has-text("Giuria")');
  for (let i = 0; i < 5; i++) await T.click('main .card >> button:text-is("3") >> nth=' + i);
  await T.click('button:has-text("Salva la valutazione")');
  await T.waitForSelector('text=3.0 / 4');
  ok(true, 'la valutazione di giuria è salvata e riepilogata');

  // --- materiali (se presenti)
  await T.click('nav.tabs button:has-text("Materiali")');
  await T.waitForSelector('main p.muted, main .err');
  const nScar = await T.locator('button:has-text("Scarica")').count();
  if (nScar > 0) {
    const [dl] = await Promise.all([T.waitForEvent('download'), T.click('button:has-text("Scarica") >> nth=0')]);
    ok(/\.(pptx|pdf)$/.test(dl.suggestedFilename()), 'download materiali: ' + dl.suggestedFilename());
  } else console.log('NOTA nessun materiale in bacheca/materiali (ancora)');

  // --- sicurezza
  const tok = await A.evaluate(() => JSON.parse(localStorage.getItem('bacheca-session-v1')));
  const res = await A.evaluate(({ code, token }) => new Promise(r => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/ws?code=' + code + '&token=' + token + '&role=player'); w.onopen = () => w.send(JSON.stringify({ id: 1, a: 'points.add', team: 1, delta: 50 })); w.onmessage = d => { const m = JSON.parse(d.data); if (m.id === 1) { r(m); w.close(); } }; }), tok);
  ok(res.ok === false, 'un alunno non può assegnare punti: ' + res.error);
  const dlA = await A.evaluate(async ({ code, token }) => (await fetch('/api/materiali', { headers: { 'x-code': code, 'x-token': token } })).status, tok);
  ok(dlA === 401, 'un alunno non può scaricare i materiali (HTTP ' + dlA + ')');
  const bad = await A.evaluate(({ code }) => new Promise(r => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/ws?code=' + code + '&token=sbagliato&role=teacher'); w.onopen = () => r('aperto'); w.onerror = () => r('rifiutato'); }), tok);
  ok(bad === 'rifiutato', 'token insegnante sbagliato rifiutato');

  await T.screenshot({ path: process.env.SHOT_T || '/tmp/e2e-lim.png' });
  await A.screenshot({ path: process.env.SHOT_A || '/tmp/e2e-tel.png' });
  console.log('CODE=' + code);
  ok(errs.length === 0, 'nessun errore in console' + (errs.length ? ': ' + JSON.stringify(errs) : ''));
  await b.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERRORE TEST', e); process.exit(2); });
