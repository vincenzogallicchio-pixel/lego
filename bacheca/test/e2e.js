'use strict';
// Test end-to-end: insegnante + 2 alunni. Richiede server avviato (BASE) e Playwright installato.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3100';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FABJADq0xBwqkAAAAAElFTkSuQmCC', 'base64');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (w, h, tag) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage(); p.on('pageerror', e => errs.push(tag + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/401|404|Authentication failed/.test(m.text())) errs.push(tag + ' console: ' + m.text()); }); return p; };
  const T = await mk(1920, 1080, 'LIM');
  await T.goto(BASE);
  await T.click('text=Area insegnante');
  if (await T.locator('input[placeholder="PIN di accesso"]').count()) { await T.fill('input[placeholder="PIN di accesso"]', process.env.KEY || ''); await T.click('button:has-text("Entra")'); }
  await T.fill('input[placeholder^="Es."]', 'Corso di prova');
  await T.fill('input[placeholder^="PIN"]', '123456');
  await T.click('button:has-text("Crea il corso")');
  await T.waitForSelector('.code');
  const code = (await T.textContent('.code')).trim();
  ok(/^[A-Z2-9]{5}$/.test(code), 'corso creato, codice ' + code);

  const join = async (name, team, tag) => {
    const S = await mk(390, 800, tag);
    await S.goto(BASE + '/?c=' + code);
    await S.fill('input[placeholder^="Il tuo nome"]', name);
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

  // quiz
  await T.click('nav.tabs button:has-text("Quiz")');
  await T.click('button:has-text("Lancia la domanda")');
  await A.waitForSelector('#overlay .q');
  ok((await A.textContent('#overlay .q')).includes('Quante aree'), 'la domanda compare sul telefono');
  await A.click('#overlay button.opt >> nth=2');   // risposta giusta: 4
  await B.waitForSelector('#overlay .q'); await B.click('#overlay button.opt >> nth=0'); // sbagliata
  await T.waitForSelector('text=Squadre che hanno risposto');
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

  // attività
  await T.click('nav.tabs button:has-text("Attività")');
  await T.click('button:has-text("Apri sui telefoni") >> nth=0');
  await A.waitForSelector('text=ha aperto un\'attività');
  await A.fill('input[aria-label="Capitano"]', 'Mario');
  await A.waitForSelector('text=Salvato');
  await T.click('nav.tabs button:has-text("Risposte")');
  await T.waitForFunction(() => document.body.innerText.includes('Mario'));
  ok(true, 'la risposta della squadra arriva alla LIM');

  // immagine/logo
  await A.click('nav.bottom button:has-text("Squadra")');
  await A.setInputFiles('input[type=file]', { name: 'logo.png', mimeType: 'image/png', buffer: PNG });
  await A.waitForSelector('.logo img');
  await T.click('nav.tabs button:has-text("Squadre")');
  await T.waitForSelector('.logo img');
  ok(true, 'il logo caricato dal telefono compare sulla LIM');

  // timer
  await T.click('nav.tabs button:has-text("Lezione")');
  await T.click('.step >> nth=0 >> button');
  await A.waitForSelector('#pill.on');
  ok((await A.textContent('#pill')).match(/[45]:[0-5]\d/), 'il timer è visibile sul telefono: ' + (await A.textContent('#pill')));

  // sicurezza: un alunno non può dare punti
  const tok = await A.evaluate(() => JSON.parse(localStorage.getItem('bacheca-session-v1')));
  const res = await A.evaluate(({ code, token }) => new Promise(r => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/ws?code=' + code + '&token=' + token + '&role=player'); w.onopen = () => w.send(JSON.stringify({ id: 1, a: 'points.add', team: 1, delta: 50 })); w.onmessage = d => { const m = JSON.parse(d.data); if (m.id === 1) { r(m); w.close(); } }; }), tok);
  ok(res.ok === false, 'un alunno non può assegnare punti: ' + res.error);
  const bad = await A.evaluate(({ code }) => new Promise(r => { const w = new WebSocket(location.origin.replace('http', 'ws') + '/ws?code=' + code + '&token=sbagliato&role=teacher'); w.onopen = () => r('aperto'); w.onerror = () => r('rifiutato'); }), tok);
  ok(bad === 'rifiutato', 'token insegnante sbagliato rifiutato');

  await T.screenshot({ path: process.env.SHOT_T || '/tmp/e2e-lim.png' });
  await A.screenshot({ path: process.env.SHOT_A || '/tmp/e2e-tel.png' });
  console.log('CODE=' + code);
  ok(errs.length === 0, 'nessun errore in console' + (errs.length ? ': ' + JSON.stringify(errs) : ''));
  await b.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERRORE TEST', e); process.exit(2); });
