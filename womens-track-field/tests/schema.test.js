// Guards against the app writing a column the database does not have (Hockey hit this
// with athletes.sprint_10_date and audit_log). Compares the app's mappings with
// supabase/schema.sql (wtf_ tables in the shared Supabase project).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {services} from './support.js';

const sql=fs.readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8');
import {TABLES,BUCKETS} from '../src/services/data/shared-project.js';
import {SPORT} from '../src/sport.config.js';
function columns(table){
  const m=sql.match(new RegExp(`create table if not exists public\\.${TABLES[table]} \\(([\\s\\S]*?)\\n\\);`));
  assert.ok(m,`table ${table} in schema.sql`);
  return new Set(m[1].split(/,(?![^(]*\))/).map(s=>s.trim().split(/\s+/)[0]).filter(Boolean));
}

test('every athlete field the app saves exists in the athletes table',()=>{
  const {api}=services();
  const cols=columns('athletes');
  for(const col of [...Object.values(api.DB_FIELDS),'updated_by']) assert.ok(cols.has(col),`athletes.${col}`);
});

test('audit_log has the columns the app writes and the Change History page reads',()=>{
  const cols=columns('audit_log');
  for(const col of ['athlete_id','athlete_name','action','changed_fields','changed_by','changed_at']) assert.ok(cols.has(col),`audit_log.${col}`);
});

test('kpi_history has the columns the app writes',()=>{
  const cols=columns('kpi_history');
  for(const col of ['athlete_id','athlete_name','metric_key','test_date','value','source']) assert.ok(cols.has(col),`kpi_history.${col}`);
});

test('schema keeps every Women’s Track & Field table behind basketball-only RLS and its photo bucket private',()=>{
  for(const t of Object.values(TABLES)) assert.match(sql,new RegExp(`'${t}'`),`${t} in RLS loop`);
  assert.equal(Object.keys(TABLES).length,4);
  assert.match(sql,/enable row level security/);
  assert.equal((sql.match(new RegExp(`has_sport_access\\(''${SPORT.id}''\\)|has_sport_access\\('${SPORT.id}'\\)`,'g'))||[]).length,8,'every policy checks this sport');
  assert.match(sql,new RegExp(`values \\('${BUCKETS['athlete-photos']}','${BUCKETS['athlete-photos']}', false\\)`));
  assert.doesNotMatch(sql.replace(/--[^\n]*/g,''),/service_role|to anon|approved_coach|trackman|create table if not exists public\.(athletes|test_sessions|kpi_history|audit_log|bb_)/i,'never touches Hockey or Baseball objects');
});

test('the database accepts exactly this sport’s position codes',()=>{
  const m=sql.match(/pos text check \(pos in \(([^)]*)\)\)/);
  assert.ok(m,'position check in schema.sql');
  assert.deepEqual(m[1].split(',').map(s=>s.trim().replace(/'/g,'')),SPORT.positions);
});
