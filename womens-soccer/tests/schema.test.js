// Guards against the app writing a column the database does not have (Hockey hit this
// with athletes.sprint_10_date and audit_log). Compares the app's mappings with
// supabase/schema.sql (wsoc_ tables in the shared Supabase project).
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

test('catapult_sessions has every column the Workload page saves, and a matching upgrade script',()=>{
  const cols=columns('catapult_sessions');
  const saved=['athlete_id','athlete_name','session_date','activity_name','session_type','period_name','duration_min','total_distance_m','hsr_m','sprint_m','player_load','player_load_per_min','max_velocity_ms','accels','decels','source_file','created_by'];
  for(const col of saved) assert.ok(cols.has(col),`catapult_sessions.${col}`);
  assert.match(sql,/unique \(athlete_name, session_date, activity_name\)/,'upsert key exists');
  const upgrade=fs.readFileSync(new URL('../supabase/002_catapult_workload.sql',import.meta.url),'utf8');
  const tbl=t=>t.match(/create table if not exists public\.wsoc_catapult_sessions \([\s\S]*?\n\);/)[0];
  assert.equal(tbl(upgrade),tbl(sql),'upgrade script creates the same table as schema.sql');
  assert.equal((upgrade.match(/has_sport_access\(''womens_soccer''\)/g)||[]).length,5,'all four policies check this sport');
  assert.doesNotMatch(upgrade.replace(/--[^\n]*/g,''),/drop |service_role|to anon|alter table public\.wsoc_(?!catapult)/i);
});

test('schema keeps every Women’s Soccer table behind basketball-only RLS and its photo bucket private',()=>{
  for(const t of Object.values(TABLES)) assert.match(sql,new RegExp(`'${t}'`),`${t} in RLS loop`);
  assert.equal(Object.keys(TABLES).length,5);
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
