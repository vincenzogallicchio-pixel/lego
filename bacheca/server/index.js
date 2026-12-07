'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const db = require('./db');
const C = require('./content');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(__dirname, '..', 'public');
const MAT = path.join(__dirname, '..', 'materiali');
const MAX_TEAMS = 8;

/* ============ utilità ============ */
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rnd = n => crypto.randomBytes(n).toString('hex');
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode() { let s = ''; for (let i = 0; i < 5; i++) s += ALPHA[crypto.randomInt(ALPHA.length)]; return s; }
function hashPin(pin) { const salt = rnd(8); return salt + ':' + crypto.scryptSync(pin, salt, 32).toString('hex'); }
function checkPin(pin, stored) {
  const [salt, h] = stored.split(':');
  const x = crypto.scryptSync(pin, salt, 32);
  const y = Buffer.from(h, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
class UserError extends Error {}
const bad = m => { throw new UserError(m); };
function str(v, max, name) {
  if (typeof v !== 'string') bad((name || 'Valore') + ' non valido');
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (s.length > max) bad((name || 'Testo') + ' troppo lungo');
  return s;
}
function int(v, min, max, name) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) bad((name || 'Numero') + ' non valido');
  return n;
}

const hits = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length <= max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 600000)) hits.delete(k); }, 60000).unref();

/* ============ stato di classe ============ */
const defaultState = () => ({
  lesson: 'i1', checks: {}, notes: {},
  timer: { label: '', total: 0, rem: 0, running: false, endAt: 0 },
  quiz: { key: null, status: 'idle', pt: 2 },
  activity: { key: null },
});

async function getClassByCode(code) {
  const { rows } = await db.q('select * from classes where code=$1', [String(code || '').toUpperCase()]);
  return rows[0] || null;
}
async function updateState(classId, fn) {
  return db.tx(async c => {
    const { rows } = await c.query('select state from classes where id=$1 for update', [classId]);
    if (!rows[0]) bad('Classe non trovata');
    const st = Object.assign(defaultState(), rows[0].state || {});
    const out = fn(st) || st;
    await c.query('update classes set state=$2 where id=$1', [classId, out]);
    return out;
  });
}

/* ============ snapshot ============ */
async function loadAll(classId) {
  const [cls, teams, players, resp] = await Promise.all([
    db.q('select id,code,name,state from classes where id=$1', [classId]),
    db.q('select id,name,icon,color,points,badges,logo_key from teams where class_id=$1 order by pos,id', [classId]),
    db.q('select id,team_id,name from players where class_id=$1 order by id', [classId]),
    db.q('select team_id,activity,data from responses where class_id=$1', [classId]),
  ]);
  if (!cls.rows[0]) return null;
  const state = Object.assign(defaultState(), cls.rows[0].state || {});
  if (!C.LESSONS.some(l => l.key === state.lesson)) state.lesson = 'i1';
  state.checks = state.checks || {}; state.notes = state.notes || {};
  const [fbk, jur] = await Promise.all([
    db.q('select team_id,r1,r2,r3,c1,c2,at from feedback where class_id=$1 order by at desc limit 600', [classId]),
    db.q('select team_id,kind,scores,note from jury where class_id=$1', [classId]),
  ]);
  let answers = [];
  if (state.quiz.key) {
    answers = (await db.q('select team_id,choice from quiz_answers where class_id=$1 and qkey=$2', [classId, state.quiz.key])).rows;
  }
  const respByTeam = {};
  resp.rows.forEach(r => { (respByTeam[r.team_id] = respByTeam[r.team_id] || {})[r.activity] = r.data; });
  return { cls: cls.rows[0], state, teams: teams.rows, players: players.rows, respByTeam, answers, feedback: fbk.rows, jury: jur.rows };
}

const pubTeam = t => ({ id: t.id, name: t.name, icon: t.icon, color: t.color, points: t.points, badges: t.badges, logo: t.logo_key });

function quizView(all, role, teamId) {
  const qs = all.state.quiz;
  if (!qs.key || qs.status === 'idle') return { status: 'idle' };
  const Q = C.QUIZ_BY_KEY[qs.key];
  if (!Q) return { status: 'idle' };
  const revealed = qs.status === 'revealed';
  const v = { status: qs.status, key: qs.key, pt: qs.pt, q: Q.q, o: Q.o };
  if (role === 'teacher') {
    v.c = Q.c; v.e = Q.e;
    v.answered = all.answers.map(a => a.team_id);
    if (revealed) {
      v.choices = {}; v.dist = Q.o.map(() => 0);
      all.answers.forEach(a => { v.choices[a.team_id] = a.choice; if (v.dist[a.choice] !== undefined) v.dist[a.choice]++; });
    }
  } else {
    const mine = all.answers.find(a => a.team_id === teamId);
    v.myChoice = mine ? mine.choice : null;
    if (revealed) { v.c = Q.c; v.e = Q.e; v.ok = mine ? mine.choice === Q.c : null; }
  }
  return v;
}

function feedbackSummary(all) {
  const out = {};
  all.teams.forEach(t => { out[t.id] = { n: 0, sum: [0, 0, 0], comments: [] }; });
  all.feedback.forEach(f => {
    const o = out[f.team_id]; if (!o) return;
    o.n++; o.sum[0] += f.r1; o.sum[1] += f.r2; o.sum[2] += f.r3;
    if ((f.c1 || f.c2) && o.comments.length < 30) o.comments.push({ c1: f.c1 || '', c2: f.c2 || '' });
  });
  Object.keys(out).forEach(k => { const o = out[k]; o.avg = o.n ? o.sum.map(s => Math.round(10 * s / o.n) / 10) : [0, 0, 0]; delete o.sum; });
  return out;
}
function teacherSnap(all) {
  const memb = {};
  all.players.forEach(p => { (memb[p.team_id || 0] = memb[p.team_id || 0] || []).push({ id: p.id, name: p.name }); });
  return {
    role: 'teacher', now: Date.now(),
    cls: { name: all.cls.name, code: all.cls.code },
    state: { lesson: all.state.lesson, timer: all.state.timer, activity: all.state.activity, checks: all.state.checks, notes: all.state.notes },
    feedback: feedbackSummary(all),
    jury: all.jury.map(j => ({ team: j.team_id, kind: j.kind, scores: j.scores, note: j.note })),
    teams: all.teams.map(t => Object.assign(pubTeam(t), { members: memb[t.id] || [] })),
    unassigned: memb[0] || [],
    responses: all.respByTeam,
    quiz: quizView(all, 'teacher'),
  };
}
function playerSnap(all, p) {
  const mine = all.teams.find(t => t.id === p.team_id);
  return {
    role: 'player', now: Date.now(),
    cls: { name: all.cls.name, code: all.cls.code },
    state: { lesson: all.state.lesson, timer: all.state.timer, activity: all.state.activity },
    me: { id: p.id, name: p.name, teamId: p.team_id },
    teams: all.teams.map(pubTeam),
    members: mine ? all.players.filter(x => x.team_id === mine.id).map(x => ({ id: x.id, name: x.name })) : [],
    responses: mine ? (all.respByTeam[mine.id] || {}) : {},
    quiz: quizView(all, 'player', p.team_id),
  };
}

/* ============ WebSocket: canali per classe ============ */
const channels = new Map(); // classId -> Set<ws>
const timers = new Map();
function scheduleBroadcast(classId) {
  if (timers.has(classId)) return;
  timers.set(classId, setTimeout(async () => {
    timers.delete(classId);
    try { await broadcast(classId); } catch (e) { console.error('broadcast', e.message); }
  }, 60));
}
async function broadcast(classId) {
  const set = channels.get(classId);
  if (!set || !set.size) return;
  const all = await loadAll(classId);
  if (!all) { set.forEach(ws => ws.close(4004, 'classe eliminata')); channels.delete(classId); return; }
  const tsnap = JSON.stringify({ t: 'state', s: teacherSnap(all) });
  set.forEach(ws => {
    if (ws.readyState !== 1) return;
    if (ws.ctx.role === 'teacher') ws.send(tsnap);
    else {
      const p = all.players.find(x => x.id === ws.ctx.playerId);
      if (!p) { ws.close(4001, 'giocatore rimosso'); return; }
      ws.ctx.teamId = p.team_id;
      ws.send(JSON.stringify({ t: 'state', s: playerSnap(all, p) }));
    }
  });
}
async function sendInitial(ws) {
  const all = await loadAll(ws.ctx.classId);
  if (!all) return ws.close(4004, 'classe non trovata');
  if (ws.ctx.role === 'teacher') ws.send(JSON.stringify({ t: 'state', s: teacherSnap(all) }));
  else {
    const p = all.players.find(x => x.id === ws.ctx.playerId);
    if (!p) return ws.close(4001, 'non autorizzato');
    ws.ctx.teamId = p.team_id;
    ws.send(JSON.stringify({ t: 'state', s: playerSnap(all, p) }));
  }
}

/* ============ azioni ============ */
const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

async function teamOf(ctx, teamIdRaw) {
  let teamId;
  if (ctx.role === 'teacher') teamId = int(teamIdRaw, 1, 2147483647, 'Squadra');
  else { teamId = ctx.teamId; if (!teamId) bad('Non sei ancora in una squadra'); }
  const { rows } = await db.q('select id from teams where id=$1 and class_id=$2', [teamId, ctx.classId]);
  if (!rows[0]) bad('Squadra non trovata');
  return teamId;
}

function cleanFieldValue(f, v) {
  switch (f.type) {
    case 'text': return str(v, 200, f.label);
    case 'textarea': return str(v, 1500, f.label);
    case 'select': { const s = str(v, 120, f.label); if (s && !f.options.includes(s)) bad('Scelta non valida'); return s; }
    case 'check': return !!v;
    case 'checktext': { if (!v || typeof v !== 'object') bad('Valore non valido'); return { d: !!v.d, t: str(v.t || '', 200, f.label) }; }
    default: return bad('Campo non modificabile');
  }
}

const ACTIONS = {
  /* ----- insegnante ----- */
  'lesson.set': { r: 'teacher', fn: async (x, m) => {
    const k = str(m.lesson, 8);
    if (!C.LESSONS.some(l => l.key === k)) bad('Lezione non valida');
    await updateState(x.classId, s => { s.lesson = k; s.quiz = { key: null, status: 'idle', pt: s.quiz.pt }; s.activity = { key: null }; });
  } },
  'team.add': { r: 'teacher', fn: async x => {
    const { rows } = await db.q('select count(*)::int n from teams where class_id=$1', [x.classId]);
    if (rows[0].n >= MAX_TEAMS) bad('Massimo ' + MAX_TEAMS + ' squadre');
    const n = rows[0].n + 1;
    await db.q('insert into teams(class_id,name,icon,color,pos) values($1,$2,$3,$4,$5)', [x.classId, 'Squadra ' + n, C.ICONS[(n - 1) % C.ICONS.length], C.COLORS[(n - 1) % C.COLORS.length], n]);
  } },
  'team.delete': { r: 'teacher', fn: async (x, m) => {
    const id = int(m.id, 1, 2147483647);
    await db.q('delete from teams where id=$1 and class_id=$2', [id, x.classId]);
  } },
  'team.update': { r: 'any', fn: identity },
  'team.identity': { r: 'any', fn: identity },
  'points.add': { r: 'teacher', fn: async (x, m) => {
    const id = int(m.team, 1, 2147483647); const d = int(m.delta, -50, 50, 'Punti');
    await db.tx(async c => {
      const r = await c.query('update teams set points=greatest(0,points+$3) where id=$1 and class_id=$2 returning id', [id, x.classId, d]);
      if (r.rowCount) await c.query('insert into point_log(class_id,team_id,delta,reason) values($1,$2,$3,$4)', [x.classId, id, d, str(m.reason || 'manuale', 60)]);
    });
  } },
  'badge.toggle': { r: 'teacher', fn: async (x, m) => {
    const id = int(m.team, 1, 2147483647); const b = str(m.badge, 40);
    if (!C.BADGES.includes(b)) bad('Badge non valido');
    await db.q(`update teams set badges = case when $3 = any(badges) then array_remove(badges,$3) else array_append(badges,$3) end where id=$1 and class_id=$2`, [id, x.classId, b]);
  } },
  'player.move': { r: 'teacher', fn: async (x, m) => {
    const pid = int(m.player, 1, 2147483647);
    let tid = null;
    if (m.team != null) { tid = int(m.team, 1, 2147483647); const { rows } = await db.q('select 1 from teams where id=$1 and class_id=$2', [tid, x.classId]); if (!rows[0]) bad('Squadra non trovata'); }
    await db.q('update players set team_id=$3 where id=$1 and class_id=$2', [pid, x.classId, tid]);
  } },
  'player.remove': { r: 'teacher', fn: async (x, m) => { await db.q('delete from players where id=$1 and class_id=$2', [int(m.player, 1, 2147483647), x.classId]); } },
  'timer.set': { r: 'teacher', fn: async (x, m) => {
    const sec = int(m.sec, 1, 7200, 'Secondi'); const label = str(m.label || '', 60);
    await updateState(x.classId, s => { s.timer = { label, total: sec * 1000, rem: sec * 1000, running: false, endAt: 0 }; });
  } },
  'timer.start': { r: 'teacher', fn: async x => {
    await updateState(x.classId, s => {
      const t = s.timer; if (!t.total) return;
      const now = Date.now();
      let rem = t.running ? Math.max(0, t.endAt - now) : t.rem;
      if (rem <= 0) rem = t.total;
      t.rem = rem; t.endAt = now + rem; t.running = true;
    });
  } },
  'timer.pause': { r: 'teacher', fn: async x => {
    await updateState(x.classId, s => { const t = s.timer; if (!t.running) return; t.rem = Math.max(0, t.endAt - Date.now()); t.running = false; });
  } },
  'timer.reset': { r: 'teacher', fn: async x => { await updateState(x.classId, s => { s.timer.rem = s.timer.total; s.timer.running = false; s.timer.endAt = 0; }); } },
  'quiz.open': { r: 'teacher', fn: async (x, m) => {
    const key = str(m.key, 20); if (!C.QUIZ_BY_KEY[key]) bad('Domanda non trovata');
    const pt = int(m.pt == null ? 2 : m.pt, 0, 10, 'Punti');
    await db.q('delete from quiz_answers where class_id=$1 and qkey=$2', [x.classId, key]);
    await updateState(x.classId, s => { s.quiz = { key, status: 'open', pt }; });
  } },
  'quiz.reveal': { r: 'teacher', fn: async x => {
    await db.tx(async c => {
      const { rows } = await c.query('select state from classes where id=$1 for update', [x.classId]);
      const st = Object.assign(defaultState(), rows[0].state || {});
      if (st.quiz.status !== 'open') return;
      const Q = C.QUIZ_BY_KEY[st.quiz.key];
      if (Q && st.quiz.pt > 0) {
        const winners = await c.query('select team_id from quiz_answers where class_id=$1 and qkey=$2 and choice=$3', [x.classId, st.quiz.key, Q.c]);
        for (const w of winners.rows) {
          await c.query('update teams set points=points+$2 where id=$1', [w.team_id, st.quiz.pt]);
          await c.query('insert into point_log(class_id,team_id,delta,reason) values($1,$2,$3,$4)', [x.classId, w.team_id, st.quiz.pt, 'quiz ' + st.quiz.key]);
        }
      }
      st.quiz.status = 'revealed';
      await c.query('update classes set state=$2 where id=$1', [x.classId, st]);
    });
  } },
  'quiz.close': { r: 'teacher', fn: async x => { await updateState(x.classId, s => { s.quiz = { key: null, status: 'idle', pt: s.quiz.pt }; }); } },
  'activity.open': { r: 'teacher', fn: async (x, m) => {
    const key = str(m.key, 30); if (!C.ACT_BY_KEY[key]) bad('Attività non trovata');
    await updateState(x.classId, s => { s.activity = { key }; });
  } },
  'activity.close': { r: 'teacher', fn: async x => { await updateState(x.classId, s => { s.activity = { key: null }; }); } },
  'check.toggle': { r: 'teacher', fn: async (x, m) => {
    const key = str(m.key, 20);
    if (!/^i\d{1,2}-[a-z0-9]{1,8}$/.test(key)) bad('Voce non valida');
    const on = !!m.on;
    await updateState(x.classId, s => { s.checks = s.checks || {}; if (on) s.checks[key] = 1; else delete s.checks[key]; });
  } },
  'note.set': { r: 'teacher', fn: async (x, m) => {
    const k = str(m.incontro, 6); if (!C.LESSONS.some(l => l.key === k)) bad('Incontro non valido');
    const text = str(m.text || '', 2000);
    await updateState(x.classId, s => { s.notes = s.notes || {}; if (text) s.notes[k] = text; else delete s.notes[k]; });
  } },
  'jury.save': { r: 'teacher', fn: async (x, m) => {
    const kind = str(m.kind, 10); if (!C.RUBRICA[kind]) bad('Tipo di rubrica non valido');
    const teamId = int(m.team, 1, 2147483647, 'Squadra');
    const t = await db.q('select 1 from teams where id=$1 and class_id=$2', [teamId, x.classId]); if (!t.rows[0]) bad('Squadra non trovata');
    const scores = {};
    C.AREE_RUBRICA.forEach(([k]) => { const v = m.scores && m.scores[k]; if (v != null) scores[k] = int(v, 1, 4, 'Livello'); });
    const note = str(m.note || '', 1000);
    await db.q(`insert into jury(class_id,team_id,kind,scores,note) values($1,$2,$3,$4,$5)
      on conflict (class_id,team_id,kind) do update set scores=excluded.scores, note=excluded.note, updated_at=now()`, [x.classId, teamId, kind, scores, note]);
  } },
  'class.rename': { r: 'teacher', fn: async (x, m) => { const n = str(m.name, 60); if (!n) bad('Nome mancante'); await db.q('update classes set name=$2 where id=$1', [x.classId, n]); } },
  'class.pin': { r: 'teacher', fn: async (x, m) => { const p = str(m.pin, 20); if (p.length < 6) bad('PIN troppo corto (minimo 6)'); await db.q('update classes set pin_hash=$2 where id=$1', [x.classId, hashPin(p)]); } },
  'class.resetPoints': { r: 'teacher', fn: async x => { await db.q('update teams set points=0, badges=\'{}\' where class_id=$1', [x.classId]); await db.q('delete from point_log where class_id=$1', [x.classId]); } },
  'class.delete': { r: 'teacher', fn: async x => { await db.q('delete from classes where id=$1', [x.classId]); } },

  /* ----- squadre e alunni ----- */
  'resp.save': { r: 'any', fn: async (x, m) => {
    const act = str(m.activity, 30); if (!C.ACT_BY_KEY[act]) bad('Attività non trovata');
    const teamId = await teamOf(x, m.team);
    if (!m.patch || typeof m.patch !== 'object') bad('Dati mancanti');
    const patch = {};
    for (const k of Object.keys(m.patch).slice(0, 40)) {
      const f = C.FIELDS_BY_ACT[act][k]; if (!f) continue;
      if (f.type === 'image') { if (m.patch[k] === null) patch[k] = null; continue; }
      patch[k] = cleanFieldValue(f, m.patch[k]);
    }
    if (!Object.keys(patch).length) return;
    await db.q(`insert into responses(class_id,team_id,activity,data,updated_by) values($1,$2,$3,$4,$5)
      on conflict (class_id,team_id,activity) do update set data = responses.data || excluded.data, updated_at=now(), updated_by=excluded.updated_by`,
      [x.classId, teamId, act, patch, x.role === 'teacher' ? 'insegnante' : String(x.playerName || '').slice(0, 40)]);
  } },
  'img.set': { r: 'any', fn: async (x, m) => {
    const teamId = await teamOf(x, m.team);
    if (typeof m.dataUrl !== 'string' || m.dataUrl.length > 260000 || !IMG_RE.test(m.dataUrl)) bad('Immagine non valida o troppo grande');
    const key = rnd(12);
    if (m.kind === 'logo') {
      await db.tx(async c => {
        await c.query("delete from images where team_id=$1 and kind='logo'", [teamId]);
        await c.query("insert into images(key,class_id,team_id,kind,data) values($1,$2,$3,'logo',$4)", [key, x.classId, teamId, m.dataUrl]);
        await c.query('update teams set logo_key=$2 where id=$1', [teamId, key]);
      });
    } else {
      const act = str(m.activity, 30), field = str(m.field, 30);
      const f = C.FIELDS_BY_ACT[act] && C.FIELDS_BY_ACT[act][field];
      if (!f || f.type !== 'image') bad('Campo non valido');
      const kind = 'r:' + act + ':' + field;
      await db.tx(async c => {
        await c.query('delete from images where team_id=$1 and kind=$2', [teamId, kind]);
        await c.query('insert into images(key,class_id,team_id,kind,data) values($1,$2,$3,$4,$5)', [key, x.classId, teamId, kind, m.dataUrl]);
        await c.query(`insert into responses(class_id,team_id,activity,data,updated_by) values($1,$2,$3,$4,$5)
          on conflict (class_id,team_id,activity) do update set data = responses.data || excluded.data, updated_at=now(), updated_by=excluded.updated_by`,
          [x.classId, teamId, act, { [field]: { img: key } }, x.role === 'teacher' ? 'insegnante' : String(x.playerName || '').slice(0, 40)]);
      });
    }
  } },
  'img.clear': { r: 'any', fn: async (x, m) => {
    const teamId = await teamOf(x, m.team);
    if (m.kind === 'logo') {
      await db.tx(async c => { await c.query("delete from images where team_id=$1 and kind='logo'", [teamId]); await c.query('update teams set logo_key=null where id=$1', [teamId]); });
    }
  } },
  'quiz.answer': { r: 'player', fn: async (x, m) => {
    const key = str(m.key, 20); const choice = int(m.choice, 0, 3, 'Risposta');
    if (!x.teamId) bad('Non sei ancora in una squadra');
    const { rows } = await db.q('select state from classes where id=$1', [x.classId]);
    const st = Object.assign(defaultState(), rows[0].state || {});
    if (st.quiz.status !== 'open' || st.quiz.key !== key) bad('La domanda è chiusa');
    await db.q(`insert into quiz_answers(class_id,team_id,qkey,choice) values($1,$2,$3,$4)
      on conflict (class_id,team_id,qkey) do update set choice=excluded.choice, at=now()`, [x.classId, x.teamId, key, choice]);
  } },
  'me.rename': { r: 'player', fn: async (x, m) => { const n = str(m.name, 24); if (!n) bad('Nome mancante'); await db.q('update players set name=$2 where id=$1', [x.playerId, n]); x.playerName = n; } },
  'me.team': { r: 'player', fn: async (x, m) => {
    const tid = int(m.team, 1, 2147483647);
    const { rows } = await db.q('select 1 from teams where id=$1 and class_id=$2', [tid, x.classId]); if (!rows[0]) bad('Squadra non trovata');
    await db.q('update players set team_id=$2 where id=$1', [x.playerId, tid]); x.teamId = tid;
  } },
};

async function identity(x, m) {
  const teamId = await teamOf(x, m.team != null ? m.team : m.id);
  const sets = [], vals = [teamId];
  if (m.name != null) { const n = str(m.name, 28, 'Nome'); if (!n) bad('Nome mancante'); vals.push(n); sets.push('name=$' + vals.length); }
  if (m.icon != null) { if (!C.ICONS.includes(m.icon)) bad('Simbolo non valido'); vals.push(m.icon); sets.push('icon=$' + vals.length); }
  if (m.color != null) { if (!C.COLORS.includes(m.color)) bad('Colore non valido'); vals.push(m.color); sets.push('color=$' + vals.length); }
  if (!sets.length) return;
  await db.q('update teams set ' + sets.join(',') + ' where id=$1', vals);
}

/* ============ HTTP ============ */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
function json(res, code, obj) {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(b);
}
function readBody(req, max = 20000) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > max) { reject(new UserError('Richiesta troppo grande')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch (e) { reject(new UserError('Richiesta non valida')); } });
    req.on('error', reject);
  });
}
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' ws: wss:; frame-ancestors 'self'",
};

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const ip = ipOf(req);

  if (p === '/api/health') return json(res, 200, { ok: true });
  if (p === '/api/content') return json(res, 200, Object.assign(C.publicContent(), { needKey: !!process.env.TEACHER_KEY }));

  if (p === '/api/qr' && req.method === 'GET') {
    const text = String(url.searchParams.get('text') || '').slice(0, 300);
    if (!/^https?:\/\//.test(text)) return json(res, 400, { error: 'testo non valido' });
    const svg = await QRCode.toString(text, { type: 'svg', margin: 1, width: 360, color: { dark: '#1F5139', light: '#FFFFFF' } });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600' });
    return res.end(svg);
  }

  if (p.startsWith('/img/') && req.method === 'GET') {
    const key = p.slice(5);
    if (!/^[a-f0-9]{24}$/.test(key)) { res.writeHead(404); return res.end(); }
    const { rows } = await db.q('select data from images where key=$1', [key]);
    if (!rows[0]) { res.writeHead(404); return res.end(); }
    const m = /^data:(image\/[a-z]+);base64,(.*)$/.exec(rows[0].data);
    res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    return res.end(Buffer.from(m[2], 'base64'));
  }

  if (p === '/api/gate' && req.method === 'POST') {
    if (!rateLimit('gate:' + ip, 10, 600000)) return json(res, 429, { error: 'Troppi tentativi, aspetta qualche minuto' });
    const b = await readBody(req);
    if (!process.env.TEACHER_KEY) return json(res, 200, { ok: true });
    const given = Buffer.from(String(b.key || '').slice(0, 100)), want = Buffer.from(process.env.TEACHER_KEY);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return json(res, 403, { error: 'PIN di accesso non corretto' });
    return json(res, 200, { ok: true });
  }

  if (p === '/api/class/create' && req.method === 'POST') {
    if (!rateLimit('create:' + ip, 10, 3600000)) return json(res, 429, { error: 'Troppe richieste, riprova più tardi' });
    const b = await readBody(req);
    if (process.env.TEACHER_KEY) {
      const given = Buffer.from(String(b.key || '').slice(0, 100)), want = Buffer.from(process.env.TEACHER_KEY);
      if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return json(res, 403, { error: 'PIN di accesso non corretto' });
    }
    if (b.consent !== true) bad('Per continuare leggi e accetta l\'informativa privacy');
    const name = str(b.name, 60, 'Nome del corso'); if (!name) bad('Scrivi un nome per il corso');
    const pin = str(b.pin, 20, 'PIN'); if (pin.length < 6) bad('Il PIN deve avere almeno 6 caratteri');
    const token = rnd(24);
    let code, row;
    for (let i = 0; i < 8 && !row; i++) {
      code = newCode();
      try {
        const r = await db.q('insert into classes(code,name,pin_hash,teacher_tokens,state,consent_at,consent_version) values($1,$2,$3,$4,$5,now(),$6) returning id', [code, name, hashPin(pin), [sha(token)], defaultState(), C.PRIVACY.version]);
        row = r.rows[0];
      } catch (e) { if (e.code !== '23505') throw e; }
    }
    if (!row) bad('Non riesco a creare il codice, riprova');
    for (let n = 1; n <= 2; n++) await db.q('insert into teams(class_id,name,icon,color,pos) values($1,$2,$3,$4,$5)', [row.id, 'Squadra ' + n, C.ICONS[n - 1], C.COLORS[n - 1], n]);
    return json(res, 200, { code, token, name });
  }

  if (p === '/api/class/login' && req.method === 'POST') {
    const b = await readBody(req);
    const code = String(b.code || '').toUpperCase().slice(0, 8);
    if (!rateLimit('login:' + ip, 20, 600000) || !rateLimit('loginc:' + code, 15, 600000)) return json(res, 429, { error: 'Troppi tentativi, aspetta qualche minuto' });
    const cls = await getClassByCode(code);
    if (!cls || !checkPin(String(b.pin || '').slice(0, 20), cls.pin_hash)) return json(res, 401, { error: 'Codice o PIN non corretti' });
    const token = rnd(24);
    const tokens = [sha(token)].concat((cls.teacher_tokens || []).slice(0, 4));
    await db.q('update classes set teacher_tokens=$2, last_seen=now() where id=$1', [cls.id, tokens]);
    return json(res, 200, { code: cls.code, token, name: cls.name });
  }

  if (p.startsWith('/api/class/') && req.method === 'GET') {
    const code = p.slice(11).toUpperCase().slice(0, 8);
    if (!rateLimit('info:' + ip, 60, 60000)) return json(res, 429, { error: 'Troppe richieste' });
    const cls = await getClassByCode(code);
    if (!cls) return json(res, 404, { error: 'Codice non trovato' });
    const t = await db.q('select id,name,icon,color from teams where class_id=$1 order by pos,id', [cls.id]);
    return json(res, 200, { name: cls.name, teams: t.rows });
  }

  if (p === '/api/join' && req.method === 'POST') {
    if (!rateLimit('join:' + ip, 60, 600000)) return json(res, 429, { error: 'Troppe richieste, riprova tra poco' });
    const b = await readBody(req);
    const cls = await getClassByCode(b.code);
    if (!cls) return json(res, 404, { error: 'Codice non trovato' });
    if (b.consent !== true) bad('Per entrare leggi e accetta l\'informativa privacy');
    const name = str(b.name, 24, 'Nome'); if (!name) bad('Scrivi il tuo nome o soprannome');
    let teamId = null;
    if (b.teamId != null) {
      teamId = int(b.teamId, 1, 2147483647);
      const t = await db.q('select 1 from teams where id=$1 and class_id=$2', [teamId, cls.id]); if (!t.rows[0]) bad('Squadra non trovata');
    }
    const cnt = await db.q('select count(*)::int n from players where class_id=$1', [cls.id]);
    if (cnt.rows[0].n >= 120) bad('Classe piena');
    const token = rnd(24);
    const r = await db.q('insert into players(class_id,team_id,name,token_hash,consent_at,consent_version) values($1,$2,$3,$4,now(),$5) returning id', [cls.id, teamId, name, sha(token), C.PRIVACY.version]);
    scheduleBroadcast(cls.id);
    return json(res, 200, { token, playerId: r.rows[0].id, code: cls.code });
  }

  if (p === '/api/check' && req.method === 'POST') {
    if (!rateLimit('check:' + ip, 60, 60000)) return json(res, 429, { error: 'Troppe richieste' });
    const b = await readBody(req);
    const cls = await getClassByCode(b.code);
    let ok = false;
    if (cls) {
      const th = sha(String(b.token || ''));
      if (b.role === 'teacher') ok = (cls.teacher_tokens || []).includes(th);
      else ok = !!(await db.q('select 1 from players where class_id=$1 and token_hash=$2', [cls.id, th])).rows[0];
    }
    return ok ? json(res, 200, { ok: true }) : json(res, 401, { error: 'Sessione non valida' });
  }

  // questionario di feedback (pubblico, anonimo)
  if (p.startsWith('/api/fb/') && req.method === 'GET') {
    if (!rateLimit('fbg:' + ip, 60, 60000)) return json(res, 429, { error: 'Troppe richieste' });
    const cls = await getClassByCode(p.slice(8));
    if (!cls) return json(res, 404, { error: 'Codice non trovato' });
    const t = await db.q('select id,name,icon,color from teams where class_id=$1 order by pos,id', [cls.id]);
    return json(res, 200, { name: cls.name, teams: t.rows, feedback: C.FEEDBACK });
  }
  if (p === '/api/fb' && req.method === 'POST') {
    if (!rateLimit('fbp:' + ip, 30, 3600000)) return json(res, 429, { error: 'Hai già inviato diversi pareri: grazie!' });
    const b = await readBody(req);
    const cls = await getClassByCode(b.code);
    if (!cls) return json(res, 404, { error: 'Codice non trovato' });
    const teamId = int(b.team, 1, 2147483647, 'Squadra');
    const t = await db.q('select 1 from teams where id=$1 and class_id=$2', [teamId, cls.id]); if (!t.rows[0]) bad('Squadra non trovata');
    if (!Array.isArray(b.r) || b.r.length !== 3) bad('Rispondi alle tre domande con un voto');
    const r = b.r.map(v => int(v, 1, 5, 'Voto'));
    const c1 = str(b.c1 || '', 300), c2 = str(b.c2 || '', 300);
    const cnt = await db.q('select count(*)::int n from feedback where class_id=$1', [cls.id]);
    if (cnt.rows[0].n >= 1500) bad('Questionario chiuso');
    await db.q('insert into feedback(class_id,team_id,r1,r2,r3,c1,c2) values($1,$2,$3,$4,$5,$6,$7)', [cls.id, teamId, r[0], r[1], r[2], c1, c2]);
    scheduleBroadcast(cls.id);
    return json(res, 200, { ok: true });
  }

  // materiali scaricabili (solo insegnante)
  if ((p === '/api/materiali' || p === '/api/dl') && req.method === 'GET') {
    const code = String(req.headers['x-code'] || '').toUpperCase().slice(0, 8), token = String(req.headers['x-token'] || '');
    if (!rateLimit('dl:' + ip, 120, 60000)) return json(res, 429, { error: 'Troppe richieste' });
    const cls = await getClassByCode(code);
    if (!cls || !(cls.teacher_tokens || []).includes(sha(token))) return json(res, 401, { error: 'Non autorizzato' });
    if (p === '/api/materiali') {
      const groups = {};
      try {
        for (const d of fs.readdirSync(MAT)) {
          const dp = path.join(MAT, d);
          if (!fs.statSync(dp).isDirectory()) continue;
          groups[d] = fs.readdirSync(dp).filter(f => /\.(pptx|pdf)$/.test(f)).sort().map(f => ({ name: f, size: fs.statSync(path.join(dp, f)).size }));
        }
      } catch (e) { /* cartella assente */ }
      return json(res, 200, { groups });
    }
    const f = String(url.searchParams.get('f') || '');
    if (!/^(i\d\d|generale)\/[a-z0-9._-]+\.(pptx|pdf)$/.test(f)) return json(res, 400, { error: 'File non valido' });
    const fp = path.normalize(path.join(MAT, f));
    if (!fp.startsWith(MAT) || !fs.existsSync(fp)) return json(res, 404, { error: 'File non trovato' });
    const mime = f.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    res.writeHead(200, { 'Content-Type': mime, 'Content-Disposition': 'attachment; filename="' + path.basename(fp) + '"', 'Cache-Control': 'no-store' });
    return fs.createReadStream(fp).pipe(res);
  }

  // file statici
  let rel = p === '/' ? '/index.html' : p;
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { // SPA: tutto il resto torna alla home
      if (path.extname(rel)) { res.writeHead(404); return res.end('Non trovato'); }
      return fs.readFile(path.join(PUBLIC, 'index.html'), (e2, d2) => {
        if (e2) { res.writeHead(500); return res.end(); }
        res.writeHead(200, Object.assign({ 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' }, SECURITY));
        res.end(d2);
      });
    }
    res.writeHead(200, Object.assign({ 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, SECURITY));
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(e => {
    if (e instanceof UserError) return json(res, 400, { error: e.message });
    console.error('http', e);
    json(res, 500, { error: 'Errore del server' });
  });
});

/* ============ WebSocket ============ */
const wss = new WebSocketServer({ noServer: true, maxPayload: 400 * 1024 });
server.on('upgrade', async (req, socket, head) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname !== '/ws') return socket.destroy();
    const code = String(url.searchParams.get('code') || '').toUpperCase();
    const token = String(url.searchParams.get('token') || '');
    const role = url.searchParams.get('role');
    if (!rateLimit('ws:' + ipOf(req), 120, 60000)) return socket.destroy();
    const cls = await getClassByCode(code);
    let ctx = null;
    if (cls) {
      if (role === 'teacher' && (cls.teacher_tokens || []).includes(sha(token))) ctx = { role: 'teacher', classId: cls.id };
      else if (role === 'player') {
        const { rows } = await db.q('select id,team_id,name from players where class_id=$1 and token_hash=$2', [cls.id, sha(token)]);
        if (rows[0]) ctx = { role: 'player', classId: cls.id, playerId: rows[0].id, teamId: rows[0].team_id, playerName: rows[0].name };
      }
    }
    if (!ctx) { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
    wss.handleUpgrade(req, socket, head, ws => { ws.ctx = ctx; wss.emit('connection', ws); });
  } catch (e) { console.error('upgrade', e.message); socket.destroy(); }
});

wss.on('connection', ws => {
  const ctx = ws.ctx;
  ws.isAlive = true; ws.bucket = [];
  ws.on('pong', () => { ws.isAlive = true; });
  if (!channels.has(ctx.classId)) channels.set(ctx.classId, new Set());
  channels.get(ctx.classId).add(ws);
  if (ctx.role === 'teacher') db.q("update classes set last_seen=now() where id=$1 and last_seen < now() - interval '1 hour'", [ctx.classId]).catch(() => {});
  sendInitial(ws).catch(e => console.error('initial', e.message));
  ws.on('close', () => { const s = channels.get(ctx.classId); if (s) { s.delete(ws); if (!s.size) channels.delete(ctx.classId); } });
  ws.on('error', () => {});
  ws.on('message', async raw => {
    const now = Date.now();
    ws.bucket = ws.bucket.filter(t => now - t < 10000); ws.bucket.push(now);
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (e) { return; }
    const reply = o => { if (ws.readyState === 1) ws.send(JSON.stringify(Object.assign({ id: msg.id }, o))); };
    if (ws.bucket.length > 60) return reply({ ok: false, error: 'Troppi messaggi, rallenta' });
    const a = ACTIONS[msg.a];
    if (!a) return reply({ ok: false, error: 'Azione sconosciuta' });
    if (a.r === 'teacher' && ctx.role !== 'teacher') return reply({ ok: false, error: 'Non permesso' });
    if (a.r === 'player' && ctx.role !== 'player') return reply({ ok: false, error: 'Non permesso' });
    try {
      await a.fn(ctx, msg);
      reply({ ok: true });
      if (msg.a === 'class.delete') { const s = channels.get(ctx.classId); if (s) s.forEach(w => w.close(4004, 'classe eliminata')); return; }
      scheduleBroadcast(ctx.classId);
    } catch (e) {
      if (e instanceof UserError) return reply({ ok: false, error: e.message });
      console.error('azione', msg.a, e);
      reply({ ok: false, error: 'Errore del server' });
    }
  });
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; try { ws.ping(); } catch (e) { /* ignore */ } }), 25000).unref();

/* ============ avvio ============ */
async function main() {
  await db.init();
  // privacy: elimina le classi non usate da 180 giorni
  db.q("delete from classes where last_seen < now() - interval '180 days'").catch(() => {});
  setInterval(() => db.q("delete from classes where last_seen < now() - interval '180 days'").catch(() => {}), 86400000).unref();
  server.listen(PORT, () => console.log('Bacheca BIOGLOW in ascolto sulla porta ' + PORT));
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { server, main };
