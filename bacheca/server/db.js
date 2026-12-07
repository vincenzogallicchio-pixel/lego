'use strict';
const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Manca la variabile DATABASE_URL (stringa di connessione Postgres/Supabase).');
  process.exit(1);
}
// SSL attivo di default (Supabase lo richiede); si disattiva solo in locale con PGSSL=disable
const ssl = process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false };
const pool = new Pool({ connectionString: url, ssl, max: Number(process.env.PGPOOL || 5) });
pool.on('error', e => console.error('pg pool error:', e.message));

const SCHEMA = `
create table if not exists classes(
  id serial primary key,
  code text unique not null,
  name text not null,
  pin_hash text not null,
  teacher_tokens text[] not null default '{}',
  state jsonb not null default '{}',
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists teams(
  id serial primary key,
  class_id int not null references classes(id) on delete cascade,
  name text not null,
  icon text not null default '🌿',
  color text not null default '#3E9B4F',
  points int not null default 0,
  badges text[] not null default '{}',
  logo_key text,
  pos int not null default 0
);
create table if not exists players(
  id serial primary key,
  class_id int not null references classes(id) on delete cascade,
  team_id int references teams(id) on delete set null,
  name text not null,
  token_hash text not null,
  joined_at timestamptz not null default now()
);
create table if not exists responses(
  class_id int not null references classes(id) on delete cascade,
  team_id int not null references teams(id) on delete cascade,
  activity text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text,
  primary key(class_id, team_id, activity)
);
create table if not exists quiz_answers(
  class_id int not null references classes(id) on delete cascade,
  team_id int not null references teams(id) on delete cascade,
  qkey text not null,
  choice int not null,
  at timestamptz not null default now(),
  primary key(class_id, team_id, qkey)
);
create table if not exists point_log(
  id serial primary key,
  class_id int not null references classes(id) on delete cascade,
  team_id int not null references teams(id) on delete cascade,
  delta int not null,
  reason text,
  at timestamptz not null default now()
);
create table if not exists images(
  key text primary key,
  class_id int not null references classes(id) on delete cascade,
  team_id int references teams(id) on delete cascade,
  kind text not null,
  data text not null,
  created_at timestamptz not null default now()
);
create index if not exists players_class on players(class_id);
create index if not exists teams_class on teams(class_id);
create index if not exists images_team on images(team_id, kind);

alter table classes add column if not exists consent_at timestamptz;
alter table classes add column if not exists consent_version text;
alter table players add column if not exists consent_at timestamptz;
alter table players add column if not exists consent_version text;
create table if not exists feedback(
  id serial primary key,
  class_id int not null references classes(id) on delete cascade,
  team_id int not null references teams(id) on delete cascade,
  r1 int not null, r2 int not null, r3 int not null,
  c1 text, c2 text,
  at timestamptz not null default now()
);
create index if not exists feedback_class on feedback(class_id, team_id);
create table if not exists jury(
  class_id int not null references classes(id) on delete cascade,
  team_id int not null references teams(id) on delete cascade,
  kind text not null,
  scores jsonb not null default '{}',
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key(class_id, team_id, kind)
);
`;

async function init() {
  await pool.query(SCHEMA);
}

const q = (text, params) => pool.query(text, params);

async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    try { await c.query('rollback'); } catch (_) { /* ignore */ }
    throw e;
  } finally {
    c.release();
  }
}

module.exports = { pool, q, tx, init };
