(function () {
'use strict';

/* ================= utilità ================= */
const $ = s => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const k in (attrs || {})) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach(c => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return el;
}
const OPT_COL = ['#3E9B4F', '#2C7DA0', '#A867BA', '#D9453D'];
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const lskey = 'bacheca-session-v1';

let content = null, session = null, snap = null, ws = null, off = 0, failures = 0, reconnectTimer = null, pendingRender = false;
const ui = { tab: 'incontro', stab: 'oggi', home: null, openAct: null, rLesson: null, rAct: null, qLesson: null, qSel: null, pt: 2, dismissed: {}, localChoice: {} };
const pend = {}, timers = {};
let toastT = null;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.className = 'on';
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 3500);
}
function loadSession() { try { return JSON.parse(localStorage.getItem(lskey)); } catch (e) { return null; } }
function saveSession(s) { session = s; try { if (s) localStorage.setItem(lskey, JSON.stringify(s)); else localStorage.removeItem(lskey); } catch (e) { /* ignore */ } }

async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  let d = {}; try { d = await r.json(); } catch (e) { /* ignore */ }
  if (!r.ok) throw new Error(d.error || 'Errore di connessione');
  return d;
}

/* ================= WebSocket ================= */
let rid = 0; const waiting = {};
function send(a, payload) {
  return new Promise((resolve, reject) => {
    if (!ws || ws.readyState !== 1) return reject(new Error('Non connesso: riprova tra un attimo'));
    const id = ++rid; waiting[id] = { resolve, reject };
    ws.send(JSON.stringify(Object.assign({ id, a }, payload || {})));
    setTimeout(() => { if (waiting[id]) { delete waiting[id]; reject(new Error('Il server non risponde')); } }, 15000);
  });
}
const act = (a, p) => send(a, p).catch(e => { toast(e.message); throw e; });
const actq = (a, p) => act(a, p).catch(() => {});

function setConn(ok) { const c = document.querySelector('.conn'); if (c) c.className = 'conn' + (ok ? '' : ' on'); connOk = ok; }
let connOk = false;

function connect() {
  if (!session) return;
  clearTimeout(reconnectTimer);
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const u = proto + '://' + location.host + '/ws?code=' + encodeURIComponent(session.code) + '&token=' + encodeURIComponent(session.token) + '&role=' + session.role;
  let opened = false;
  const sock = new WebSocket(u); ws = sock;
  sock.onopen = () => { opened = true; failures = 0; setConn(true); };
  sock.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'state') onState(m.s);
    else if (m.id && waiting[m.id]) { const w = waiting[m.id]; delete waiting[m.id]; m.ok ? w.resolve(m) : w.reject(new Error(m.error || 'Errore')); }
  };
  sock.onclose = async ev => {
    if (ws !== sock) return;
    setConn(false);
    if (ev.code === 4001) return endSession('Non sei più nella classe. Rientra con il codice.');
    if (ev.code === 4004) return endSession('Il corso non esiste più.');
    if (!opened) {
      failures++;
      if (failures >= 2) {
        try { await api('/api/check', { code: session.code, token: session.token, role: session.role }); }
        catch (e) { if (/non valida|scadut/i.test(e.message)) return endSession('Sessione scaduta. Rientra con il codice.'); }
      }
    }
    reconnectTimer = setTimeout(connect, Math.min(8000, 1000 * Math.pow(2, Math.min(failures, 3))));
  };
}
function endSession(msg) {
  saveSession(null); snap = null;
  try { if (ws) ws.close(); } catch (e) { /* ignore */ }
  ws = null; ui.home = null;
  render();
  if (msg) toast(msg);
}
function onState(s) {
  snap = s; off = s.now - Date.now();
  Object.keys(pend).forEach(id => { if (pend[id].acked) delete pend[id]; });
  if (s.quiz && s.quiz.status === 'open') delete ui.dismissed[s.quiz.key];
  if (s.role === 'teacher') { if (!ui.qLesson) ui.qLesson = s.state.lesson; }
  setConn(true);
  render();
}

/* ================= timer ================= */
let audioCtx = null, beepedFor = 0;
function beep(n) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < n; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = i === n - 1 ? 1000 : 700; o.connect(g); g.connect(audioCtx.destination);
      const t0 = audioCtx.currentTime + i * 0.35;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      o.start(t0); o.stop(t0 + 0.32);
    }
  } catch (e) { /* ignore */ }
}
function timerRem() { const t = snap.state.timer; return t.running ? Math.max(0, t.endAt - (Date.now() + off)) : t.rem; }
function updateClocks() {
  if (!snap) return;
  const t = snap.state.timer, rem = timerRem();
  const done = t.total > 0 && rem <= 0;
  const active = t.total > 0 && (t.running || rem < t.total);
  const p = document.getElementById('pill');
  if (p) { p.className = 'pill' + (active ? ' on' : '') + (done ? ' end' : ''); p.textContent = active ? (t.label ? t.label + ' · ' : '') + fmt(rem) : ''; }
  const b = document.getElementById('bigtimer');
  if (b) { b.textContent = fmt(rem); b.className = 'big' + (done ? ' end' : (t.running && rem <= 10000 ? ' warn' : '')); }
  const lb = document.getElementById('tlabel'); if (lb) lb.textContent = t.label || '';
  const bs = document.getElementById('bst'); if (bs) bs.textContent = t.running ? 'Pausa' : (done ? 'Ricomincia' : 'Avvia');
  if (t.running && rem <= 0 && beepedFor !== t.endAt) {
    beepedFor = t.endAt;
    if (snap.role === 'teacher') beep(3); else if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
}
setInterval(updateClocks, 250);

/* ================= immagini ================= */
function resizeImage(file, max) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      let q = 0.8, scale = Math.min(1, max / Math.max(im.width, im.height));
      for (let i = 0; i < 7; i++) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * scale)); c.height = Math.max(1, Math.round(im.height * scale));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const d = c.toDataURL('image/jpeg', q);
        if (d.length <= 240000) return res(d);
        q -= 0.08; scale *= 0.85;
      }
      rej(new Error('Immagine troppo grande'));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Immagine non leggibile')); };
    im.src = url;
  });
}
function picker(onFile, label, cls) {
  const inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { toast('Carico la foto…'); await onFile(await resizeImage(f, 900)); toast('Foto salvata'); } catch (x) { toast(x.message); }
    e.target.value = '';
  } });
  return h('span', null, inp, h('button', { class: cls || 'sec sm', type: 'button', onclick: () => inp.click() }, label));
}

/* ================= dialog ================= */
function conferma(msg, solo) {
  return new Promise(res => {
    const d = h('dialog', null, h('p', { style: 'font-size:22px;font-weight:700;margin:0 0 18px' }, msg));
    const fine = v => { d.close(); d.remove(); res(v); };
    d.append(h('div', { class: 'row' }, h('button', { onclick: () => fine(true) }, solo ? 'OK' : 'Conferma'), solo ? null : h('button', { class: 'sec', onclick: () => fine(false) }, 'Annulla')));
    d.addEventListener('cancel', () => { d.remove(); res(false); });
    document.body.append(d); d.showModal();
  });
}

/* ================= componenti comuni ================= */
const lessonOf = k => content.lessons.find(l => l.key === k);
function logoEl(t, small) {
  const d = h('div', { class: 'logo' + (small ? ' sm' : ''), style: '--c:' + t.color });
  if (t.logo) d.append(h('img', { src: '/img/' + t.logo, alt: 'Logo ' + t.name })); else d.textContent = t.icon;
  return d;
}
function identityBlock(t) {
  const name = h('input', { type: 'text', maxlength: 28, value: t.name, 'aria-label': 'Nome della squadra', onchange: e => { const v = e.target.value.trim(); if (v) actq('team.identity', { team: t.id, name: v }); } });
  return h('div', null,
    h('div', { class: 'row' }, logoEl(t), h('div', { class: 'grow' }, h('label', { style: 'margin-top:0' }, 'Nome della squadra'), name)),
    h('label', null, 'Simbolo'),
    h('div', { class: 'icons' }, content.icons.map(ic => h('button', { type: 'button', 'aria-pressed': String(!t.logo && t.icon === ic), 'aria-label': 'Simbolo ' + ic, onclick: () => { actq('team.identity', { team: t.id, icon: ic }); if (t.logo) actq('img.clear', { kind: 'logo', team: t.id }); } }, ic))),
    h('label', null, 'Colore'),
    h('div', { class: 'sw' }, content.colors.map(c => h('button', { type: 'button', style: 'background:' + c, 'aria-label': 'Colore', 'aria-pressed': String(t.color === c), onclick: () => actq('team.identity', { team: t.id, color: c }) }))),
    h('div', { class: 'row', style: 'margin-top:14px' },
      picker(d => act('img.set', { kind: 'logo', team: t.id, dataUrl: d }), t.logo ? 'Cambia foto del logo' : 'Carica foto del logo'),
      t.logo ? h('button', { class: 'sec sm', type: 'button', onclick: () => actq('img.clear', { kind: 'logo', team: t.id }) }, 'Togli foto') : null));
}

/* ----- moduli delle attività ----- */
const pk = (team, a, k) => team + '|' + a + '|' + k;
function queueSave(a, k, v, team, now) {
  const id = pk(team, a, k); pend[id] = { v, acked: false };
  clearTimeout(timers[id]);
  const go = () => send('resp.save', { activity: a, team, patch: { [k]: v } }).then(() => { if (pend[id]) pend[id].acked = true; const s = document.getElementById('saved'); if (s) s.textContent = 'Salvato ✓'; }).catch(e => toast(e.message));
  const s = document.getElementById('saved'); if (s) s.textContent = 'Salvo…';
  if (now) go(); else timers[id] = setTimeout(go, 600);
}
function curVal(team, a, k, data) { const p = pend[pk(team, a, k)]; return p ? p.v : data[k]; }
function isFilled(f, v) { if (f.type === 'checktext') return !!(v && (v.d || v.t)); if (f.type === 'image') return !!(v && v.img); return v != null && v !== '' && v !== false; }
function progress(actDef, data) {
  const fs = actDef.fields.filter(f => f.key); if (!fs.length) return 0;
  return Math.round(100 * fs.filter(f => isFilled(f, (data || {})[f.key])).length / fs.length);
}
function fieldEl(a, f, data, team, ro) {
  if (f.type === 'heading') return h('div', { class: 'hd' }, f.label);
  if (f.type === 'identity') { const t = snap.teams.find(x => x.id === team); return t && !ro ? h('div', { class: 'card', style: 'background:var(--pale);box-shadow:none' }, identityBlock(t)) : null; }
  const v = curVal(team, a, f.key, data || {});
  if (ro) {
    if (f.type === 'image') return h('div', null, h('label', null, f.label), v && v.img ? h('img', { class: 'photo', src: '/img/' + v.img, alt: f.label }) : h('div', { class: 'val muted' }, '—'));
    if (f.type === 'checktext') return h('div', null, h('label', null, f.label), h('div', { class: 'val' }, (v && v.d ? '✔ ' : '☐ ') + ((v && v.t) || '')));
    return h('div', null, h('label', null, f.label), h('div', { class: 'val' }, v || ''));
  }
  if (f.type === 'image') {
    return h('div', null, h('label', null, f.label),
      v && v.img ? h('img', { class: 'photo', src: '/img/' + v.img, alt: f.label }) : null,
      picker(d => act('img.set', { kind: 'resp', activity: a, field: f.key, team, dataUrl: d }), v && v.img ? 'Cambia foto' : 'Scatta o carica una foto', 'sm'));
  }
  if (f.type === 'checktext') {
    const cur = v || { d: false, t: '' };
    const cb = h('input', { type: 'checkbox', 'aria-label': f.label, onchange: e => { cur.d = e.target.checked; queueSave(a, f.key, { d: cur.d, t: cur.t }, team, true); } });
    cb.checked = !!cur.d;
    const tx = h('input', { type: 'text', maxlength: 200, placeholder: 'Cosa avete trovato?', value: cur.t || '', oninput: e => { cur.t = e.target.value; queueSave(a, f.key, { d: cur.d, t: cur.t }, team, false); }, onchange: e => { cur.t = e.target.value; queueSave(a, f.key, { d: cur.d, t: cur.t }, team, true); } });
    return h('div', null, h('div', { class: 'ct' }, cb, h('span', { class: 'l' }, f.label)), tx);
  }
  if (f.type === 'select') {
    const s = h('select', { 'aria-label': f.label, onchange: e => queueSave(a, f.key, e.target.value, team, true) }, h('option', { value: '' }, '— scegli —'), f.options.map(o => h('option', { value: o }, o)));
    s.value = v || '';
    return h('div', null, h('label', null, f.label), s);
  }
  const el = h(f.type === 'textarea' ? 'textarea' : 'input', { type: f.type === 'text' ? 'text' : null, maxlength: f.type === 'text' ? 200 : 1500, placeholder: f.ph || '', rows: f.rows || null, 'aria-label': f.label,
    oninput: e => queueSave(a, f.key, e.target.value, team, false), onchange: e => queueSave(a, f.key, e.target.value, team, true) });
  el.value = v || '';
  return h('div', null, h('label', null, f.label), el);
}
function formView(a, data, team, ro) {
  const def = content.lessons.flatMap(l => l.activities).find(x => x.key === a);
  if (!def) return h('div', null, 'Attività non trovata');
  return h('div', { class: 'card' },
    h('div', { class: 'row space' }, h('h2', null, def.title), ro ? null : h('span', { class: 'saved', id: 'saved' }, 'Le modifiche si salvano da sole')),
    h('p', { class: 'muted' }, def.intro),
    def.fields.map(f => fieldEl(a, f, data, team, ro)));
}

/* ================= HOME ================= */
function privacyBlock() {
  const P = content.privacy;
  const cb = h('input', { type: 'checkbox', 'aria-label': P.check, style: 'width:28px;height:28px;min-height:28px;flex:none;accent-color:var(--leaf)' });
  const box = h('details', { class: 'card', style: 'background:var(--pale);box-shadow:none;margin:14px 0 8px;padding:12px 14px' },
    h('summary', { style: 'cursor:pointer;font-weight:700;color:var(--forest)' }, P.title + ' (tocca per leggere)'),
    P.paragraphs.map(([t1, x]) => h('p', { style: 'margin:8px 0 0;font-size:16px' }, h('b', null, t1 + ': '), x)));
  const lab = h('label', { style: 'display:flex;gap:12px;align-items:center;margin:6px 0;font-weight:600' }, cb, h('span', null, P.check, h('span', { class: 'muted', style: 'font-weight:400' }, ' · ' + P.note)));
  return { el: h('div', null, box, lab), ok: () => cb.checked };
}
function errBox() { return h('div', { class: 'err', id: 'err', style: 'display:none' }); }
function showErr(m) { const e = document.getElementById('err'); if (e) { e.textContent = m; e.style.display = 'block'; } }
function viewHome() {
  const pre = (new URLSearchParams(location.search).get('c') || '').toUpperCase().slice(0, 8);
  const mode = ui.home || 'student';
  const wrap = h('div', { class: 'home' }, h('h1', null, 'BIOGLOW ', h('span', { style: 'color:#c99112' }, 'Bacheca')), h('p', { class: 'muted' }, 'Corso LEGO · FIRST LEGO League 2026-27'));
  if (mode === 'student') {
    const code = h('input', { type: 'text', maxlength: 8, value: pre, placeholder: 'Codice (5 lettere)', autocapitalize: 'characters', autocomplete: 'off', style: 'text-transform:uppercase;font-size:28px;font-weight:800;letter-spacing:.2em;text-align:center' });
    const name = h('input', { type: 'text', maxlength: 24, placeholder: 'Il tuo nome o soprannome', autocomplete: 'off' });
    const teams = h('div', { id: 'teams' });
    const pv = privacyBlock();
    const go = async () => {
      try {
        const info = await api('/api/class/' + encodeURIComponent(code.value.trim().toUpperCase()));
        if (!name.value.trim()) return showErr('Scrivi il tuo nome o soprannome');
        if (!pv.ok()) return showErr('Per continuare leggi l\'informativa privacy e spunta la casella');
        teams.replaceChildren(h('h3', { style: 'margin:16px 0 8px' }, 'Scegli la tua squadra'),
          h('div', { class: 'grid' }, info.teams.map(t => h('button', { class: 'sec', style: 'min-height:70px;font-size:22px;border-color:' + t.color, onclick: async () => {
            try {
              const r = await api('/api/join', { code: code.value.trim().toUpperCase(), name: name.value.trim(), teamId: t.id, consent: true });
              history.replaceState(null, '', '/'); saveSession({ role: 'player', code: r.code, token: r.token }); ui.home = null; snap = null; connect(); render();
            } catch (e) { showErr(e.message); }
          } }, t.icon + '  ' + t.name))));
        document.getElementById('err').style.display = 'none';
      } catch (e) { showErr(e.message); }
    };
    wrap.append(h('div', { class: 'card' }, h('h2', null, 'Entra nella classe'), h('label', null, 'Codice della classe'), code, h('label', null, 'Come ti chiami?'), name,
      h('p', { class: 'muted', style: 'margin-top:6px' }, 'Usa solo il nome o un soprannome: niente cognomi.'), pv.el, errBox(),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { onclick: go }, 'Avanti')), teams),
      h('p', { class: 'center', style: 'margin-top:26px' }, h('a', { href: '#', style: 'color:#44634f;font-size:15px', onclick: e => { e.preventDefault(); ui.home = 'teacher'; render(); } }, 'Area insegnante')));
    return wrap;
  }
  // insegnante: prima il PIN di accesso
  if (content.needKey && !ui.gateKey) {
    const gk = h('input', { type: 'password', inputmode: 'numeric', maxlength: 100, placeholder: 'PIN di accesso', autocomplete: 'off', style: 'font-size:26px;letter-spacing:.2em;text-align:center' });
    const enter = async () => {
      try { await api('/api/gate', { key: gk.value }); ui.gateKey = gk.value; render(); }
      catch (e) { showErr(e.message); }
    };
    gk.addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
    wrap.append(h('div', { class: 'card' }, h('h2', null, 'Area insegnante'), h('p', { class: 'muted' }, 'Inserisci il PIN di accesso.'), gk, errBox(),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { onclick: enter }, 'Entra'), h('button', { class: 'sec', onclick: () => { ui.home = null; render(); } }, 'Indietro'))));
    return wrap;
  }
  const sub = ui.sub || 'new';
  const tabs = h('div', { class: 'tabsmall' },
    h('button', { 'aria-pressed': String(sub === 'new'), onclick: () => { ui.sub = 'new'; render(); } }, 'Nuovo corso'),
    h('button', { 'aria-pressed': String(sub === 'in'), onclick: () => { ui.sub = 'in'; render(); } }, 'Ho già un corso'));
  const pin = h('input', { type: 'password', maxlength: 20, placeholder: 'PIN (almeno 6 caratteri)', autocomplete: sub === 'new' ? 'new-password' : 'current-password' });
  let body;
  if (sub === 'new') {
    const nm = h('input', { type: 'text', maxlength: 60, placeholder: 'Es. Corso LEGO · Classe 2A' });
    const pvt = privacyBlock();
    body = h('div', null, h('label', null, 'Nome del corso'), nm, h('label', null, 'PIN dell\'insegnante'), pin, pvt.el, errBox(),
      h('p', { class: 'muted' }, 'Il PIN ti serve per rientrare da un altro computer. Non condividerlo con gli alunni.'),
      h('div', { class: 'row' }, h('button', { onclick: async () => { try { if (!pvt.ok()) return showErr('Per continuare leggi l\'informativa privacy e spunta la casella'); const r = await api('/api/class/create', { name: nm.value, pin: pin.value, key: ui.gateKey || '', consent: true }); saveSession({ role: 'teacher', code: r.code, token: r.token }); ui.home = null; connect(); render(); } catch (e) { if (/PIN di accesso/.test(e.message)) { ui.gateKey = null; render(); } showErr(e.message); } } }, 'Crea il corso')));
  } else {
    const cd = h('input', { type: 'text', maxlength: 8, placeholder: 'Codice del corso', autocapitalize: 'characters', style: 'text-transform:uppercase;font-weight:800;letter-spacing:.2em' });
    body = h('div', null, h('label', null, 'Codice del corso'), cd, h('label', null, 'PIN'), pin, errBox(),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { onclick: async () => { try { const r = await api('/api/class/login', { code: cd.value, pin: pin.value }); saveSession({ role: 'teacher', code: r.code, token: r.token }); ui.home = null; connect(); render(); } catch (e) { showErr(e.message); } } }, 'Entra')));
  }
  wrap.append(h('div', { class: 'card' }, tabs, body), h('button', { class: 'sec', onclick: () => { ui.home = null; render(); } }, 'Indietro'));
  return wrap;
}

/* ================= INSEGNANTE ================= */
const TTABS = [['incontro', 'Incontro'], ['squadre', 'Squadre'], ['punti', 'Punti'], ['quiz', 'Quiz'], ['attivita', 'Attività'], ['risposte', 'Risposte'], ['feedback', 'Feedback'], ['giuria', 'Giuria'], ['materiali', 'Materiali'], ['sorteggio', 'Sorteggio'], ['classe', 'Classe']];
function viewTeacher() {
  const top = h('div', { class: 'top' },
    h('h1', null, 'BIOGLOW ', h('span', null, 'Bacheca')),
    h('span', { class: 'code', title: 'Codice della classe' }, snap.cls.code),
    h('nav', { class: 'tabs', role: 'tablist' }, TTABS.map(([k, n]) => h('button', { role: 'tab', 'aria-selected': String(ui.tab === k), onclick: () => { ui.tab = k; render(); } }, n))),
    h('div', { id: 'pill', class: 'pill' }),
    h('span', { class: 'conn' + (connOk ? '' : ' on') }, 'Riconnessione…'),
    h('div', { class: 'tools' }, h('button', { onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } }, 'Schermo intero')));
  const fn = { incontro: tabIncontro, squadre: tabSquadre, punti: tabPunti, quiz: tabQuiz, attivita: tabAttivita, risposte: tabRisposte, feedback: tabFeedback, giuria: tabGiuria, materiali: tabMateriali, sorteggio: tabSorteggio, classe: tabClasse }[ui.tab] || tabIncontro;
  return h('div', { style: 'display:contents' }, top, h('main', null, fn()));
}

function timerBox() {
  const t = snap.state.timer;
  const pre = [['Robot Game', 150], ['Presentazione', 300], ['Giuria', 2100], ['1 minuto', 60], ['3 minuti', 180], ['10 minuti', 600]];
  return h('div', { class: 'card center' },
    h('div', { class: 'chips' }, pre.map(p => h('button', { class: 'sec sm', onclick: () => actq('timer.set', { sec: p[1], label: p[0] }) }, p[0] + ' · ' + fmt(p[1] * 1000)))),
    h('div', { id: 'tlabel', class: 'muted', style: 'font-size:22px;min-height:1.3em;margin-top:10px' }),
    h('div', { id: 'bigtimer', class: 'big' }, fmt(timerRem())),
    h('div', { class: 'row', style: 'justify-content:center' },
      h('button', { id: 'bst', style: 'min-width:180px;min-height:64px;font-size:26px', onclick: () => actq(t.running ? 'timer.pause' : 'timer.start') }, t.running ? 'Pausa' : 'Avvia'),
      h('button', { class: 'sec', style: 'min-height:64px;font-size:26px', onclick: () => actq('timer.reset') }, 'Da capo')));
}

function tabIncontro() {
  const cur = lessonOf(snap.state.lesson), tm = snap.state.timer, ck = snap.state.checks || {};
  const today = new Date().toISOString().slice(0, 10);
  let cum = 0;
  const note = h('textarea', { placeholder: 'Cosa è andato bene, cosa riprendere…', 'aria-label': 'Note dell\'incontro', onchange: e => actq('note.set', { incontro: cur.key, text: e.target.value }) });
  note.value = (snap.state.notes || {})[cur.key] || '';
  const chk = (k, label) => h('label', { class: 'ct', style: 'margin:0;cursor:pointer' }, (() => { const c = h('input', { type: 'checkbox', 'aria-label': 'Fatto: ' + label, onchange: e => actq('check.toggle', { key: k, on: e.target.checked }) }); c.checked = !!ck[k]; return c; })());
  const nDone = cur.steps.filter((_, i) => ck[cur.key + '-s' + i]).length + (ck[cur.key + '-c'] ? 1 : 0), nTot = cur.steps.length + 1;
  return h('div', null,
    h('div', { class: 'row', style: 'margin-bottom:14px' }, content.lessons.map(l => h('button', { class: l.key === cur.key ? '' : 'sec', style: l.date === today ? 'outline:4px solid var(--gold)' : '', title: l.dateLabel + ' · ' + l.title, onclick: () => actq('lesson.set', { lesson: l.key }) }, String(l.n)))),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, h('h2', null, 'Incontro ' + cur.n + ' · ' + cur.title), h('span', { class: 'chipb', style: 'font-size:16px' }, cur.dateLabel + ' · ' + cur.time), h('span', { class: 'chipb', style: 'background:var(--pale);font-size:16px' }, cur.tipo)),
      h('p', { style: 'margin:8px 0 4px' }, cur.summary),
      h('p', { class: 'muted', style: 'margin:0' }, 'Core Value: ' + cur.core + ' · Notebook: ' + cur.en),
      h('p', { class: 'muted', style: 'margin:4px 0 0' }, cur.robotica),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.round(100 * nDone / nTot) + '%' })), h('span', { class: 'muted' }, nDone + '/' + nTot + ' fatto'))),
    h('div', { class: 'grid' },
      timerBox(),
      h('div', null, h('h3', { style: 'margin-bottom:10px' }, 'Scaletta (' + cur.dur + ' minuti)'), cur.steps.map((s, i) => {
        const da = cum; cum += s[1];
        const now = tm.label === s[0];
        return h('div', { class: 'step' + (now ? ' now' : '') }, chk(cur.key + '-s' + i, s[0]),
          h('div', { class: 'grow' }, h('b', null, (i + 1) + '. ' + s[0]), h('div', { class: 'muted' }, da + '–' + cum + ' min · ' + s[1] + ' min' + (s[2] ? ' · ' + s[2] : ''))),
          h('button', { class: now ? 'gold' : '', onclick: async () => { try { await act('timer.set', { sec: s[1] * 60, label: s[0] }); await act('timer.start'); } catch (e) { /* toast già mostrato */ } } }, now ? 'In corso' : 'Avvia'));
      }))),
    h('div', { class: 'grid', style: 'margin-top:16px' },
      h('div', { class: 'card' }, h('div', { class: 'row' }, chk(cur.key + '-c', 'consegna'), h('h3', null, 'Consegna per la prossima volta')), h('p', { style: 'margin-top:8px' }, cur.consegna)),
      h('div', { class: 'card' }, h('h3', null, 'Note dell\'incontro'), h('div', { style: 'margin-top:8px' }, note))));
}

/* ----- questionario per il pubblico (pagina pubblica) ----- */
function viewFeedback(code) {
  const F = content.feedback;
  const wrap = h('div', { class: 'home' }, h('h1', null, 'Il tuo parere'), h('p', { class: 'muted' }, 'Corso LEGO · FIRST LEGO League 2026-27'));
  if (ui.fbErr) { wrap.append(h('div', { class: 'err' }, ui.fbErr)); return wrap; }
  if (!ui.fbInfo || ui.fbCode !== code) {
    if (ui.fbCode !== code) { ui.fbCode = code; ui.fbInfo = null; api('/api/fb/' + encodeURIComponent(code)).then(i => { ui.fbInfo = i; render(true); }).catch(e => { ui.fbErr = e.message; render(true); }); }
    wrap.append(h('p', null, 'Caricamento…')); return wrap;
  }
  if (ui.fbDone) {
    wrap.append(h('div', { class: 'card center' }, h('h2', null, 'Grazie! 🌿'), h('p', null, 'Il tuo parere è stato inviato.'), h('button', { onclick: () => { ui.fbDone = false; ui.fbTeam = null; ui.fbR = [0, 0, 0]; render(true); } }, 'Invia un altro parere')));
    return wrap;
  }
  ui.fbR = ui.fbR || [0, 0, 0];
  wrap.append(h('p', null, F.intro));
  wrap.append(h('div', { class: 'card' }, h('h3', null, 'Quale squadra hai ascoltato?'), h('div', { class: 'grid', style: 'margin-top:10px' }, ui.fbInfo.teams.map(tm => h('button', { class: ui.fbTeam === tm.id ? '' : 'sec', style: 'min-height:64px;font-size:20px;border-color:' + tm.color, 'aria-pressed': String(ui.fbTeam === tm.id), onclick: () => { ui.fbTeam = tm.id; render(true); } }, tm.icon + '  ' + tm.name)))));
  F.rating.forEach((q, i) => wrap.append(h('div', { class: 'card' }, h('h3', null, q), h('div', { class: 'row', style: 'margin-top:10px' }, [1, 2, 3, 4, 5].map(v => h('button', { class: ui.fbR[i] === v ? '' : 'sec', style: 'min-width:56px', 'aria-pressed': String(ui.fbR[i] === v), 'aria-label': 'Voto ' + v, onclick: () => { ui.fbR[i] = v; render(true); } }, String(v)))), h('p', { class: 'muted', style: 'margin:6px 0 0' }, '1 = per niente · 5 = moltissimo'))));
  const c1 = h('textarea', { maxlength: 300, 'aria-label': F.open[0] }), c2 = h('textarea', { maxlength: 300, 'aria-label': F.open[1] });
  c1.value = ui.fbC1 || ''; c2.value = ui.fbC2 || '';
  c1.oninput = () => { ui.fbC1 = c1.value; }; c2.oninput = () => { ui.fbC2 = c2.value; };
  wrap.append(h('div', { class: 'card' }, h('label', { style: 'margin-top:0' }, F.open[0]), c1, h('label', null, F.open[1]), c2));
  wrap.append(errBox(), h('button', { style: 'min-height:60px;font-size:22px;width:100%', onclick: async () => {
    if (!ui.fbTeam) return showErr('Scegli la squadra che hai ascoltato');
    if (ui.fbR.some(v => !v)) return showErr('Rispondi a tutte e tre le domande con un voto da 1 a 5');
    try { await api('/api/fb', { code, team: ui.fbTeam, r: ui.fbR, c1: ui.fbC1 || '', c2: ui.fbC2 || '' }); ui.fbDone = true; ui.fbC1 = ui.fbC2 = ''; ui.fbR = [0, 0, 0]; render(true); } catch (e) { showErr(e.message); }
  } }, 'Invia il parere'));
  return wrap;
}

function tabFeedback() {
  const url = location.origin + '/?f=' + snap.cls.code, F = content.feedback;
  return h('div', null,
    h('div', { class: 'card' }, h('h2', null, 'Questionario per il pubblico esterno'),
      h('p', { class: 'muted' }, 'Incontro 7: chi ascolta la presentazione (un\'altra classe, docenti, un esperto) inquadra il QR code e lascia un parere anonimo.'),
      h('div', { class: 'row', style: 'align-items:flex-start' },
        h('img', { src: '/api/qr?text=' + encodeURIComponent(url), alt: 'QR code del questionario', style: 'width:220px;height:220px;border-radius:12px;border:2px solid var(--line)' }),
        h('div', { class: 'grow', style: 'min-width:240px' },
          h('p', { style: 'font-weight:800;word-break:break-all' }, url),
          h('button', { class: 'sec sm', onclick: async () => { try { await navigator.clipboard.writeText(url); toast('Link copiato'); } catch (e) { toast(url); } } }, 'Copia il link'),
          h('p', { class: 'muted', style: 'margin-top:12px' }, 'Domande: ' + F.rating.join(' · ') + ' (voto 1-5), più due risposte libere.')))),
    h('div', { class: 'grid' }, snap.teams.map(t => {
      const f = (snap.feedback || {})[t.id] || { n: 0, avg: [0, 0, 0], comments: [] };
      return h('div', { class: 'card' }, h('div', { class: 'row' }, logoEl(t), h('h2', { class: 'grow' }, t.name), h('span', { class: 'chipb', style: 'font-size:16px' }, f.n + (f.n === 1 ? ' parere' : ' pareri'))),
        F.rating.map((q, i) => h('div', { style: 'margin-top:12px' }, h('div', { class: 'row space' }, h('span', { style: 'font-weight:700' }, q), h('b', null, f.n ? f.avg[i].toFixed(1) + ' / 5' : '—')), h('div', { class: 'bar' }, h('i', { style: 'width:' + (f.avg[i] * 20) + '%' })))),
        f.comments.length ? h('div', { style: 'margin-top:14px' }, h('h3', null, 'Commenti'), f.comments.map(c => h('div', { class: 'val', style: 'margin-top:8px' }, c.c1 ? h('div', null, '👍 ' + c.c1) : null, c.c2 ? h('div', null, '💡 ' + c.c2) : null))) : null);
    })));
}

/* ----- simulazione di giuria ----- */
let jTeam = null, jKind = 'progetto', jDraft = null;
function tabGiuria() {
  const team = snap.teams.find(t => t.id === jTeam) || snap.teams[0]; jTeam = team.id;
  const R = content.rubrica[jKind];
  const saved = (snap.jury || []).find(j => j.team === team.id && j.kind === jKind);
  if (!jDraft || jDraft.key !== team.id + jKind) jDraft = { key: team.id + jKind, scores: Object.assign({}, saved ? saved.scores : {}), note: saved ? saved.note : '' };
  const note = h('textarea', { 'aria-label': 'Note dei giudici', placeholder: 'Cosa è piaciuto, cosa migliorare, domande fatte…', onchange: e => { jDraft.note = e.target.value; } });
  note.value = jDraft.note;
  const avg = (sc) => { const v = Object.values(sc || {}); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—'; };
  return h('div', null,
    h('p', { class: 'muted' }, 'Simulazione di giuria (incontro 10): i docenti compilano la rubrica mentre la squadra presenta. Livelli: 1 Iniziale · 2 In sviluppo · 3 Competente · 4 Eccellente. Le descrizioni sono quelle della rubrica 2025-26: confrontale con la rubrica 2026-27.'),
    h('div', { class: 'row', style: 'margin-bottom:14px' },
      h('select', { style: 'width:auto', 'aria-label': 'Squadra', onchange: e => { jTeam = Number(e.target.value); jDraft = null; render(true); } }, snap.teams.map(t => h('option', { value: t.id, selected: t.id === team.id }, t.name))),
      h('select', { style: 'width:auto', 'aria-label': 'Rubrica', onchange: e => { jKind = e.target.value; jDraft = null; render(true); } }, Object.keys(content.rubrica).map(k => h('option', { value: k, selected: k === jKind }, content.rubrica[k].titolo)))),
    h('div', { class: 'card' }, h('h2', null, team.name + ' · ' + R.titolo),
      content.aree.map(([k, nome]) => h('div', { style: 'margin-top:14px' },
        h('div', { style: 'font-weight:800' }, nome), h('div', { class: 'muted', style: 'margin-bottom:6px' }, R.voci[k]),
        h('div', { class: 'row' }, [1, 2, 3, 4].map(v => h('button', { class: jDraft.scores[k] === v ? '' : 'sec', 'aria-pressed': String(jDraft.scores[k] === v), style: 'min-width:70px', onclick: () => { jDraft.scores[k] = v; render(true); } }, String(v)))))),
      h('label', null, 'Note dei giudici'), note,
      h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { onclick: async () => { jDraft.note = note.value; await actq('jury.save', { team: team.id, kind: jKind, scores: jDraft.scores, note: jDraft.note }); toast('Salvato'); } }, 'Salva la valutazione'))),
    h('div', { class: 'card' }, h('h3', null, 'Riepilogo'),
      h('table', { style: 'width:100%;border-collapse:collapse;margin-top:8px' }, h('tbody', null, snap.teams.map(t => {
        const row = k => (snap.jury || []).find(j => j.team === t.id && j.kind === k);
        return h('tr', null, h('td', { style: 'padding:8px;border-bottom:1px solid var(--pale);font-weight:700' }, t.name),
          Object.keys(content.rubrica).map(k => h('td', { style: 'padding:8px;border-bottom:1px solid var(--pale)' }, content.rubrica[k].titolo + ': ', h('b', null, row(k) ? avg(row(k).scores) + ' / 4' : '—'))));
      })))));
}

/* ----- materiali scaricabili ----- */
let matCache = null, matErr = null;
async function fetchMateriali() {
  try {
    const r = await fetch('/api/materiali', { headers: { 'x-code': session.code, 'x-token': session.token } });
    if (!r.ok) throw new Error('Non autorizzato');
    matCache = (await r.json()).groups;
  } catch (e) { matErr = e.message; }
  render(true);
}
async function scarica(f) {
  try {
    const r = await fetch('/api/dl?f=' + encodeURIComponent(f), { headers: { 'x-code': session.code, 'x-token': session.token } });
    if (!r.ok) throw new Error('Download non riuscito');
    const b = await r.blob(), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = f.split('/').pop(); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { toast(e.message); }
}
function matLabel(name) {
  if (/slide/.test(name)) return 'Slide (PowerPoint)';
  if (/piano-insegnante/.test(name)) return 'Piano per l\'insegnante (PDF)';
  if (/scheda/.test(name)) return 'Scheda per gli alunni (PDF, da stampare)';
  if (/carte/.test(name)) return 'Carte da ritagliare (PDF)';
  if (/guida/.test(name)) return 'Guida per l\'insegnante (PDF)';
  if (/registro/.test(name)) return 'Testi per il registro (PDF)';
  if (/informativa/.test(name)) return 'Informativa privacy (PDF)';
  return name;
}
function tabMateriali() {
  if (!matCache && !matErr) { fetchMateriali(); return h('div', { class: 'card' }, 'Carico i materiali…'); }
  if (matErr) return h('div', { class: 'err' }, 'Non riesco a caricare i materiali: ' + matErr, h('div', { style: 'margin-top:10px' }, h('button', { class: 'sec sm', onclick: () => { matErr = null; matCache = null; render(true); } }, 'Riprova')));
  const cur = lessonOf(snap.state.lesson), dirOf = l => 'i' + String(l.n).padStart(2, '0');
  const fileRow = (dir, f) => h('div', { class: 'step', style: 'margin-bottom:8px' }, h('div', { class: 'grow' }, h('b', null, matLabel(f.name)), h('div', { class: 'muted' }, f.name + ' · ' + Math.round(f.size / 1024) + ' KB')), h('button', { class: 'sm', onclick: () => scarica(dir + '/' + f.name) }, 'Scarica'));
  const group = (l) => { const d = dirOf(l), files = matCache[d] || []; return files.length ? h('div', { class: 'card' }, h('h3', { style: 'margin-bottom:10px' }, 'Incontro ' + l.n + ' · ' + l.title + (l.key === cur.key ? '  (selezionato)' : '')), files.map(f => fileRow(d, f))) : null; };
  const gen = matCache.generale || [];
  return h('div', null,
    h('p', { class: 'muted' }, 'Scarica qui slide, piani e schede di ogni incontro. I file si aprono con PowerPoint, Google Presentazioni o il lettore PDF del telefono.'),
    gen.length ? h('div', { class: 'card' }, h('h3', { style: 'margin-bottom:10px' }, 'Per tutto il corso'), gen.map(f => fileRow('generale', f))) : null,
    group(cur), content.lessons.filter(l => l.key !== cur.key).map(group));
}

function joinPanel() {
  const url = location.origin + '/?c=' + snap.cls.code;
  return h('div', { class: 'card' }, h('h2', null, 'Come entrano gli alunni'),
    h('div', { class: 'row', style: 'align-items:flex-start;margin-top:10px' },
      h('img', { src: '/api/qr?text=' + encodeURIComponent(url), alt: 'QR code per entrare', style: 'width:220px;height:220px;border-radius:12px;border:2px solid var(--line)' }),
      h('div', { class: 'grow', style: 'min-width:220px' },
        h('p', { class: 'muted' }, 'Inquadrano il QR code, oppure aprono:'),
        h('p', { style: 'font-weight:800;word-break:break-all' }, location.host),
        h('p', { class: 'muted' }, 'e scrivono il codice:'),
        h('div', { style: 'font-family:Cambria,Georgia,serif;font-size:64px;font-weight:700;letter-spacing:.12em;color:var(--forest)' }, snap.cls.code),
        h('button', { class: 'sec sm', onclick: async () => { try { await navigator.clipboard.writeText(url); toast('Link copiato'); } catch (e) { toast(url); } } }, 'Copia il link'))));
}
function tabSquadre() {
  const memberRow = (m, t) => h('div', { class: 'member' }, h('span', { class: 'grow' }, m.name),
    h('select', { 'aria-label': 'Sposta ' + m.name, onchange: e => actq('player.move', { player: m.id, team: e.target.value === '' ? null : Number(e.target.value) }) },
      h('option', { value: '' }, '—'), snap.teams.map(x => h('option', { value: x.id, selected: x.id === t }, x.name))),
    h('button', { class: 'sec sm', 'aria-label': 'Rimuovi ' + m.name, onclick: async () => { if (await conferma('Rimuovere «' + m.name + '» dalla classe?')) actq('player.remove', { player: m.id }); } }, '✕'));
  return h('div', null, joinPanel(),
    h('div', { class: 'grid' }, snap.teams.map(t => h('div', { class: 'card' }, identityBlock(t),
      h('h3', { style: 'margin:16px 0 4px' }, 'Alunni (' + t.members.length + ')'),
      t.members.length ? t.members.map(m => memberRow(m, t.id)) : h('p', { class: 'muted' }, 'Nessuno ancora'),
      snap.teams.length > 1 ? h('div', { style: 'margin-top:14px' }, h('button', { class: 'sec sm', onclick: async () => { if (await conferma('Eliminare «' + t.name + '» e le sue risposte?')) actq('team.delete', { id: t.id }); } }, 'Elimina squadra')) : null))),
    snap.unassigned.length ? h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', null, 'Senza squadra'), snap.unassigned.map(m => memberRow(m, null))) : null,
    snap.teams.length < 8 ? h('div', { style: 'margin-top:16px' }, h('button', { class: 'gold', onclick: () => actq('team.add') }, '+ Aggiungi squadra')) : null);
}

function tabPunti() {
  return h('div', { class: 'grid', style: 'grid-template-columns:repeat(auto-fill,minmax(min(420px,100%),1fr))' }, snap.teams.map(t => {
    const add = n => actq('points.add', { team: t.id, delta: n, reason: 'manuale' });
    return h('div', { class: 'card' },
      h('div', { class: 'row' }, logoEl(t), h('h2', { class: 'grow' }, t.name)),
      h('div', { class: 'row', style: 'justify-content:center;margin:12px 0' },
        h('button', { class: 'sec', onclick: () => add(-1), 'aria-label': 'Togli un punto' }, '−1'), h('div', { class: 'pts', 'aria-live': 'polite' }, String(t.points)),
        h('button', { onclick: () => add(1), 'aria-label': 'Aggiungi un punto' }, '+1'), h('button', { class: 'gold', onclick: () => add(5) }, '+5')),
      h('p', { class: 'muted', style: 'margin:6px 0' }, 'Badge (tocca per assegnare o togliere)'),
      h('div', { class: 'row' }, content.badges.map(b => { const has = t.badges.includes(b); return h('button', { class: 'badge', 'aria-pressed': String(has), onclick: () => actq('badge.toggle', { team: t.id, badge: b }) }, (has ? '★ ' : '') + b); })));
  }));
}

function tabQuiz() {
  const q = snap.quiz;
  const L = lessonOf(ui.qLesson || snap.state.lesson);
  if (q.status !== 'idle') {
    const revealed = q.status === 'revealed';
    const nextIdx = (() => { const l = content.lessons.find(x => x.quiz.some(z => z.k === q.key)); if (!l) return null; const i = l.quiz.findIndex(z => z.k === q.key); return l.quiz[i + 1] ? l.quiz[i + 1].k : null; })();
    return h('div', null,
      h('div', { class: 'q' }, q.q),
      h('div', { class: 'opts' }, q.o.map((o, i) => h('div', { class: 'opt' + (revealed ? (i === q.c ? ' ok' : ' no') : '') }, h('b', { style: 'background:' + OPT_COL[i] }, 'ABCD'[i]), o, revealed ? h('small', null, String(q.dist[i]) + (q.dist[i] === 1 ? ' squadra' : ' squadre')) : null))),
      revealed ? h('div', { class: 'expl' }, q.e) : null,
      h('div', { class: 'card', style: 'margin-top:16px' },
        h('h3', { style: 'margin-bottom:10px' }, revealed ? 'Risposte delle squadre' : 'Squadre che hanno risposto'),
        h('div', { class: 'row' }, snap.teams.map(t => {
          const done = q.answered.includes(t.id);
          const good = revealed && done && q.choices[t.id] === q.c;
          return h('span', { class: 'chipb', style: 'font-size:17px;padding:6px 14px;background:' + (revealed ? (good ? '#cfeccb' : '#f3d4d1') : (done ? '#cfeccb' : '#eee')) },
            t.icon + ' ' + t.name + ' ' + (revealed ? (done ? ('ABCD'[q.choices[t.id]] + (good ? ' ✔ +' + q.pt : ' ✘')) : '— nessuna risposta') : (done ? '✔' : '…')));
        }))),
      h('div', { class: 'row', style: 'margin-top:16px' },
        revealed ? null : h('button', { class: 'gold', onclick: () => actq('quiz.reveal') }, 'Rivela la risposta'),
        revealed && nextIdx ? h('button', { onclick: () => actq('quiz.open', { key: nextIdx, pt: q.pt }) }, 'Prossima domanda ▶') : null,
        h('button', { class: 'sec', onclick: () => actq('quiz.close') }, 'Chiudi')),
      h('p', { class: 'muted', style: 'margin-top:10px' }, 'Alla rivelazione, le squadre con la risposta giusta ricevono automaticamente +' + q.pt + (q.pt === 1 ? ' punto' : ' punti') + '. Gli alunni vedono la domanda sul telefono.'));
  }
  const sel = ui.qSel && L.quiz.some(z => z.k === ui.qSel) ? ui.qSel : (L.quiz[0] && L.quiz[0].k);
  return h('div', null,
    h('div', { class: 'row', style: 'margin-bottom:14px' },
      h('select', { style: 'width:auto', 'aria-label': 'Incontro', onchange: e => { ui.qLesson = e.target.value; ui.qSel = null; render(true); } }, content.lessons.map(l => h('option', { value: l.key, selected: l.key === L.key }, 'Incontro ' + l.n + ' · ' + l.title))),
      h('select', { style: 'width:auto', 'aria-label': 'Punti', onchange: e => { ui.pt = Number(e.target.value); } }, [1, 2, 3, 5].map(n => h('option', { value: n, selected: ui.pt === n }, n + (n === 1 ? ' punto' : ' punti'))))),
    h('div', { class: 'card' }, h('h3', { style: 'margin-bottom:10px' }, 'Scegli la domanda e lanciala: compare sul telefono degli alunni e qui sulla LIM'),
      L.quiz.map((z, i) => h('div', { class: 'step' + (z.k === sel ? ' now' : ''), style: 'cursor:pointer', onclick: () => { ui.qSel = z.k; render(true); } }, h('div', { class: 'n' }, String(i + 1)), h('div', { class: 'grow' }, z.q)))),
    h('button', { style: 'min-height:64px;font-size:24px', onclick: () => actq('quiz.open', { key: sel, pt: ui.pt }) }, 'Lancia la domanda'));
}

function tabAttivita() {
  const cur = lessonOf(snap.state.lesson);
  return h('div', null, h('p', { class: 'muted' }, "Attività dell'incontro " + cur.n + '. "Apri sui telefoni" la mette in evidenza nella scheda "Oggi" di ogni alunno.'),
    h('div', { class: 'grid' }, cur.activities.map(a => {
      const open = snap.state.activity.key === a.key;
      return h('div', { class: 'card', style: open ? 'outline:4px solid var(--gold)' : '' }, h('h2', null, a.title), h('p', { class: 'muted', style: 'margin:6px 0 12px' }, a.intro),
        snap.teams.map(t => { const p = progress(a, (snap.responses[t.id] || {})[a.key]); return h('div', { class: 'row', style: 'margin:6px 0' }, logoEl(t, true), h('span', { style: 'width:110px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, t.name), h('div', { class: 'bar' }, h('i', { style: 'width:' + p + '%' })), h('span', { class: 'muted' }, p + '%')); }),
        h('div', { class: 'row', style: 'margin-top:14px' }, open ? h('button', { class: 'gold', onclick: () => actq('activity.close') }, 'Chiudi sui telefoni') : h('button', { onclick: () => actq('activity.open', { key: a.key }) }, 'Apri sui telefoni'),
          h('button', { class: 'sec', onclick: () => { ui.rLesson = cur.key; ui.rAct = a.key; ui.tab = 'risposte'; render(); } }, 'Guarda le risposte')));
    })));
}

function tabRisposte() {
  const L = lessonOf(ui.rLesson || snap.state.lesson);
  const A = L.activities.find(a => a.key === ui.rAct) || L.activities[0];
  return h('div', null,
    h('div', { class: 'row', style: 'margin-bottom:14px' },
      h('select', { style: 'width:auto', 'aria-label': 'Incontro', onchange: e => { ui.rLesson = e.target.value; ui.rAct = null; render(true); } }, content.lessons.map(l => h('option', { value: l.key, selected: l.key === L.key }, 'Incontro ' + l.n + ' · ' + l.title))),
      h('select', { style: 'width:auto', 'aria-label': 'Attività', onchange: e => { ui.rAct = e.target.value; render(true); } }, L.activities.map(a => h('option', { value: a.key, selected: a.key === A.key }, a.title)))),
    h('div', { class: 'grid' }, snap.teams.map(t => h('div', { class: 'card' }, h('div', { class: 'row', style: 'margin-bottom:6px' }, logoEl(t), h('h2', null, t.name)),
      A.fields.filter(f => f.type !== 'identity').map(f => f.type === 'heading' ? h('div', { class: 'hd' }, f.label) : fieldEl(A.key, f, (snap.responses[t.id] || {})[A.key] || {}, t.id, true))))));
}

let pool = null, drawn = '—', drawnType = '';
function tabSorteggio() {
  if (!pool) pool = { carte: content.carte.slice(), ruoli: content.ruoli.slice(), squadre: null };
  if (!pool.squadre) pool.squadre = snap.teams.map(t => t.name);
  const nom = { carte: 'Carta della rete', ruoli: 'Ruolo', squadre: 'Squadra' };
  const draw = tipo => {
    const arr = pool[tipo]; if (!arr.length) { drawn = 'Finite!'; drawnType = tipo; return render(true); }
    let n = 0; const iv = setInterval(() => { const e = document.getElementById('drawn'); if (!e) return clearInterval(iv); e.textContent = arr[Math.floor(Math.random() * arr.length)]; if (++n >= 12) { clearInterval(iv); drawn = arr.splice(Math.floor(Math.random() * arr.length), 1)[0]; drawnType = tipo; render(true); } }, 70);
  };
  return h('div', { class: 'center' },
    h('div', { class: 'chips' }, Object.keys(nom).map(k => h('button', { onclick: () => draw(k) }, 'Estrai: ' + nom[k] + ' (' + pool[k].length + ')'))),
    h('div', { class: 'muted', style: 'margin-top:14px' }, drawnType ? nom[drawnType] : 'Scegli cosa estrarre'),
    h('div', { id: 'drawn', class: 'drawn', 'aria-live': 'polite' }, drawn),
    h('div', { class: 'chips' }, Object.keys(nom).map(k => h('button', { class: 'sec sm', onclick: () => { pool[k] = k === 'carte' ? content.carte.slice() : k === 'ruoli' ? content.ruoli.slice() : snap.teams.map(t => t.name); drawn = '—'; render(true); } }, 'Rimetti tutte: ' + nom[k].toLowerCase()))));
}

function exportCsv() {
  const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = [['Squadra', 'Punti', 'Badge', 'Alunni']];
  snap.teams.forEach(t => rows.push([t.name, t.points, t.badges.join(' | '), t.members.map(m => m.name).join(' | ')]));
  rows.push([], ['Squadra', 'Attività', 'Campo', 'Risposta']);
  content.lessons.forEach(l => l.activities.forEach(a => snap.teams.forEach(t => {
    const d = (snap.responses[t.id] || {})[a.key]; if (!d) return;
    a.fields.filter(f => f.key).forEach(f => { const v = d[f.key]; if (!isFilled(f, v)) return; rows.push([t.name, a.title, f.label, f.type === 'checktext' ? (v.d ? '✔ ' : '') + v.t : f.type === 'image' ? '(foto)' : v]); });
  })));
  const blob = new Blob(['﻿' + rows.map(r => r.map(esc).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'riepilogo-' + snap.cls.code + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function tabClasse() {
  const nm = h('input', { type: 'text', maxlength: 60, value: snap.cls.name, 'aria-label': 'Nome del corso' });
  const pin = h('input', { type: 'password', maxlength: 20, placeholder: 'Nuovo PIN (minimo 6)', autocomplete: 'new-password', 'aria-label': 'Nuovo PIN' });
  return h('div', { class: 'grid' },
    h('div', { class: 'card' }, h('h2', null, 'Il corso'), h('label', null, 'Nome'), nm,
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'sm', onclick: () => actq('class.rename', { name: nm.value }).then(() => toast('Nome salvato')) }, 'Salva nome')),
      h('label', null, 'Cambia PIN'), pin, h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'sm', onclick: () => { act('class.pin', { pin: pin.value }).then(() => { pin.value = ''; toast('PIN cambiato'); }).catch(() => {}); } }, 'Cambia PIN'))),
    h('div', { class: 'card' }, h('h2', null, 'Dati'),
      h('p', { class: 'muted' }, 'Tutto è salvato online. Puoi scaricare un riepilogo con punti, badge e risposte delle squadre.'),
      h('div', { class: 'row' }, h('button', { onclick: exportCsv }, 'Scarica riepilogo (CSV)'),
        h('button', { class: 'sec', onclick: async () => { if (await conferma('Azzerare punti e badge di tutte le squadre?')) actq('class.resetPoints'); } }, 'Azzera punti e badge'))),
    h('div', { class: 'card' }, h('h2', null, 'Privacy'),
      h('p', { class: 'muted' }, 'Agli alunni si chiede solo il nome o un soprannome. Le foto caricate restano nel corso. I corsi non usati da 180 giorni vengono cancellati in automatico. Prima di usare l\'app con la classe, controlla con la scuola le regole su dati e dispositivi.')),
    h('div', { class: 'card' }, h('h2', null, 'Esci o elimina'),
      h('div', { class: 'row' }, h('button', { class: 'sec', onclick: () => endSession('Sei uscito. Per rientrare servono codice e PIN.') }, 'Esci da questo dispositivo'),
        h('button', { class: 'red', onclick: async () => { if (await conferma('Eliminare per sempre il corso, le squadre, le risposte e le foto?')) { actq('class.delete').then(() => endSession('Corso eliminato.')); } } }, 'Elimina il corso'))));
}

/* ================= ALUNNO ================= */
function viewPlayer() {
  const me = snap.me, t = snap.teams.find(x => x.id === me.teamId);
  const top = h('div', { class: 'top' },
    t ? logoEl(t, true) : null,
    h('div', { class: 'grow', style: 'min-width:0' }, h('b', { style: 'display:block;font-size:20px' }, t ? t.name : 'Scegli la squadra'), h('span', { style: 'font-size:15px;opacity:.8' }, me.name)),
    h('div', { id: 'pill', class: 'pill' }),
    t ? h('div', { class: 'mini' }, h('span', { class: 'p' }, t.points + ' pt')) : null,
    h('span', { class: 'conn' + (connOk ? '' : ' on') }, 'Riconnessione…'));
  if (!t) {
    return h('div', { style: 'display:contents' }, top, h('main', null, h('div', { class: 'card' }, h('h2', null, 'In quale squadra sei?'), h('p', { class: 'muted' }, 'Scegli la tua squadra.'),
      h('div', { class: 'grid' }, snap.teams.map(x => h('button', { class: 'sec', style: 'min-height:70px;font-size:22px;border-color:' + x.color, onclick: () => actq('me.team', { team: x.id }) }, x.icon + '  ' + x.name))))));
  }
  const tabs = [['oggi', 'Oggi'], ['quaderno', 'Quaderno'], ['squadra', 'Squadra']];
  const body = { oggi: pOggi, quaderno: pQuaderno, squadra: pSquadra }[ui.stab](t);
  return h('div', { style: 'display:contents' }, top, h('main', null, body),
    h('nav', { class: 'bottom', role: 'tablist' }, tabs.map(([k, n]) => h('button', { role: 'tab', 'aria-selected': String(ui.stab === k), onclick: () => { ui.stab = k; ui.openAct = null; render(true); window.scrollTo(0, 0); } }, n))));
}
function pOggi(t) {
  const cur = lessonOf(snap.state.lesson), ak = snap.state.activity.key;
  if (ak) return h('div', null, h('div', { class: 'ok' }, 'L\'insegnante ha aperto un\'attività per la tua squadra'), formView(ak, snap.responses[ak] || {}, t.id, false));
  return h('div', null, h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Incontro ' + cur.n), h('h2', null, cur.title), h('p', { style: 'margin-top:8px' }, cur.summary),
    h('p', { class: 'muted' }, 'Quando l\'insegnante apre un\'attività, la trovi qui. Intanto puoi guardare il tuo Quaderno.')),
    h('button', { onclick: () => { ui.stab = 'quaderno'; render(true); } }, 'Apri il Quaderno'));
}
function pQuaderno(t) {
  if (ui.openAct) return h('div', null, h('button', { class: 'sec sm', style: 'margin-bottom:12px', onclick: () => { ui.openAct = null; render(true); } }, '◀ Torna all\'elenco'), formView(ui.openAct, snap.responses[ui.openAct] || {}, t.id, false));
  const curKey = snap.state.lesson;
  return h('div', null, content.lessons.slice().sort((a, b) => (a.key === curKey ? -1 : b.key === curKey ? 1 : a.n - b.n)).map(l => h('div', { class: 'card' },
    h('h3', null, 'Incontro ' + l.n + ' · ' + l.title + (l.key === curKey ? '  (oggi)' : '')),
    l.activities.map(a => { const p = progress(a, snap.responses[a.key]); return h('div', { class: 'step', style: 'cursor:pointer;margin-top:10px', onclick: () => { ui.openAct = a.key; render(true); window.scrollTo(0, 0); } }, h('div', { class: 'grow' }, h('b', null, a.title)), h('div', { class: 'bar', style: 'max-width:90px' }, h('i', { style: 'width:' + p + '%' })), h('span', { class: 'muted' }, p + '%')); }))));
}
function pSquadra(t) {
  const nm = h('input', { type: 'text', maxlength: 24, value: snap.me.name, 'aria-label': 'Il mio nome', onchange: e => { const v = e.target.value.trim(); if (v) actq('me.rename', { name: v }); } });
  return h('div', null,
    h('div', { class: 'card' }, h('h2', { style: 'margin-bottom:10px' }, 'La nostra squadra'), identityBlock(t)),
    h('div', { class: 'card' }, h('h3', null, t.points + ' punti'), h('div', { style: 'margin-top:8px' }, t.badges.length ? t.badges.map(b => h('span', { class: 'chipb' }, '★ ' + b)) : h('span', { class: 'muted' }, 'Nessun badge ancora: continuate così!'))),
    h('div', { class: 'card' }, h('h3', null, 'Chi c\'è in squadra'), snap.members.map(m => h('div', { class: 'member' }, m.name + (m.id === snap.me.id ? ' (tu)' : ''))),
      h('label', null, 'Il mio nome'), nm),
    h('div', { class: 'card' }, h('button', { class: 'sec', onclick: () => endSession('Sei uscito dalla classe.') }, 'Esci dalla classe')));
}

/* ----- quiz sul telefono ----- */
function renderOverlay() {
  const o = $('#overlay');
  const q = snap && snap.role === 'player' && snap.quiz;
  if (!q || q.status === 'idle' || (q.status === 'revealed' && ui.dismissed[q.key] === 'revealed')) { o.replaceChildren(); return; }
  const open = q.status === 'open', mine = ui.localChoice[q.key] != null && open ? ui.localChoice[q.key] : q.myChoice;
  const t = snap.teams.find(x => x.id === snap.me.teamId);
  const sheet = h('div', { class: 'sheet' },
    h('p', { style: 'color:var(--gold);font-weight:800;font-size:18px;margin-bottom:6px' }, open ? 'Domanda per la squadra' + (t ? ' ' + t.name : '') : 'Risultato'),
    h('div', { class: 'q' }, q.q),
    h('div', { class: 'opts', style: 'grid-template-columns:1fr' }, q.o.map((txt, i) => {
      let cls = 'opt';
      if (!open) cls += i === q.c ? ' ok' : (i === q.myChoice ? '' : ' no'); else if (mine === i) cls += ' sel';
      const b = h('button', { class: cls, disabled: !open || !t, onclick: () => { ui.localChoice[q.key] = i; renderOverlay(); actq('quiz.answer', { key: q.key, choice: i }); } }, h('b', { style: 'background:' + OPT_COL[i] }, 'ABCD'[i]), txt);
      return b;
    })),
    open ? h('p', { style: 'color:#cfe;font-size:17px' }, !t ? 'Scegli prima una squadra (scheda Squadra).' : (mine != null ? 'Risposta inviata ✔ Puoi cambiarla finché la domanda è aperta. Risponde tutta la squadra insieme.' : 'Parlatene in squadra, poi tocca la risposta.')) : null,
    !open ? h('div', null, h('div', { class: q.ok ? 'ok' : 'expl', style: 'margin-bottom:10px' }, q.ok ? 'Giusto! La squadra ha guadagnato +' + q.pt + (q.pt === 1 ? ' punto' : ' punti') : (q.myChoice == null ? 'La squadra non ha risposto.' : 'Non questa volta.')),
      h('div', { class: 'expl' }, q.e), h('div', { style: 'margin-top:14px' }, h('button', { class: 'gold', onclick: () => { ui.dismissed[q.key] = 'revealed'; renderOverlay(); } }, 'Chiudi'))) : null);
  o.replaceChildren(sheet);
}

/* ================= render ================= */
function isEditing() {
  const a = document.activeElement;
  return !!(a && a.closest && a.closest('#app') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && !a.closest('.home'));
}
function render(force) {
  const app = $('#app');
  if (!content) return;
  const fbCode = (new URLSearchParams(location.search).get('f') || '').toUpperCase().slice(0, 8);
  if (fbCode) { document.body.style.zoom = ''; app.replaceChildren(viewFeedback(fbCode)); $('#overlay').replaceChildren(); return; }
  if (!session) { document.body.style.zoom = ''; app.replaceChildren(viewHome()); $('#overlay').replaceChildren(); return; }
  if (!snap) { app.replaceChildren(h('div', { class: 'home center' }, h('h2', null, 'Connessione…'), h('p', { class: 'muted' }, 'Se è la prima volta della giornata può servire fino a un minuto.'))); return; }
  if (!force && isEditing()) { pendingRender = true; renderOverlay(); updateClocks(); return; }
  pendingRender = false;
  const y = window.scrollY;
  if (snap.role === 'teacher' && window.innerWidth > 1100) document.body.style.zoom = Math.min(1.6, Math.max(1, window.innerWidth / 1366)); else document.body.style.zoom = '';
  app.replaceChildren(snap.role === 'teacher' ? viewTeacher() : viewPlayer());
  renderOverlay(); updateClocks();
  window.scrollTo(0, y);
}
document.addEventListener('focusout', () => { setTimeout(() => { if (pendingRender && !isEditing()) render(); }, 150); });

/* ================= avvio ================= */
(async function boot() {
  try { content = await api('/api/content'); } catch (e) { $('#app').textContent = 'Impossibile caricare l\'app. Riprova.'; return; }
  session = loadSession();
  render();
  if (session) connect();
})();
})();
