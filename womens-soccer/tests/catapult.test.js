// Catapult workload: file parsing, period roll-up, unit conversion, ACWR, demo data and
// the Workload page's import preview. Synthetic names and values only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCatapultRows,parseDelimited,durationMinutes,velocityMs,makeDateParser,inferSessionType,acwr,acwrZone,fmtDist,fmtSpeed} from '../src/features/workload/catapult.js';
import {buildDemoTables} from '../src/services/demo/demo-data.js';
import {createModule} from '../src/features/workload/workload.js';
import {services} from './support.js';

const CSV=`"Exported by","Synthetic"
"Report","Session summary"

Date,Player Name,Activity Name,Period Name,Position Name,Total Duration,Total Distance (m),High Speed Running (m),Sprint Distance (m),Total Player Load,Maximum Velocity (km/h),Acceleration B3 Efforts (Gen 2),Deceleration B3 Efforts (Gen 2)
10/14/2026,Test Alpha,Training,Session,Midfielder,01:15:00,"7,512",640,110,712.4,29.5,38,41
10/14/2026,Test Bravo,Training,Warm Up,Defender,00:15:00,1500,20,0,120,18,4,5
10/14/2026,Test Bravo,Training,Main Block,Defender,00:60:00,6000,700,150,620.5,30.6,30,33
10/16/2026,Test Alpha,vs Synthetic FC,Session,MID,90:00,10010,905,201,1010,31.0,50,55
10/16/2026,Team,vs Synthetic FC,Session,,90:00,9000,800,150,900,30,40,40
10/16/2026,,vs Synthetic FC,Session,,90:00,9000,800,150,900,30,40,40
`;

test('reads a Catapult OpenField CSV with metadata lines above the header',()=>{
  const {records,warnings,missing}=parseCatapultRows(parseDelimited(CSV));
  assert.equal(records.length,3,'two athletes on day 1 (periods rolled up), one match on day 2');
  assert.deepEqual(missing,[]);
  assert.match(warnings.join(' '),/1 row skipped: no player name/);
  const alpha=records.find(r=>r.athlete_name==='Test Alpha'&&r.session_date==='2026-10-14');
  assert.equal(alpha.total_distance_m,7512,'thousands separator');
  assert.equal(alpha.duration_min,75);
  assert.equal(alpha.max_velocity_ms,8.19,'km/h converted to m/s');
  assert.equal(alpha.player_load_per_min,9.5);
  assert.equal(alpha.session_type,'Training');
  assert.equal(alpha.accels,38);assert.equal(alpha.decels,41);
});

test('period splits are added up when there is no whole-session row; top speed is the fastest split',()=>{
  const {records}=parseCatapultRows(parseDelimited(CSV));
  const b=records.find(r=>r.athlete_name==='Test Bravo');
  assert.equal(b.period_name,'2 periods');
  assert.equal(b.total_distance_m,7500);assert.equal(b.hsr_m,720);assert.equal(b.player_load,740.5);
  assert.equal(b.duration_min,75);assert.equal(b.accels,34);
  assert.equal(b.max_velocity_ms,8.5);
});

test('a match is recognised from the activity name; summary rows are ignored',()=>{
  const {records}=parseCatapultRows(parseDelimited(CSV));
  const m=records.find(r=>r.session_date==='2026-10-16');
  assert.equal(m.session_type,'Match');
  assert.ok(!records.some(r=>r.athlete_name==='Team'));
  assert.equal(inferSessionType('Recovery Session'),'Recovery');
  assert.equal(inferSessionType('Tuesday Tech','MD-3'),'Training');
  assert.equal(inferSessionType('Session 1','Match'),'Match');
});

test('yards, mph, tab-delimited files and day-first dates are handled',()=>{
  const tsv='Athlete\tDate\tSession\tDuration (mins)\tTotal Distance (yd)\tHSR Distance (yd)\tPlayer Load\tMax Speed (mph)\nTest Charlie\t25/09/2026\tTraining\t80\t1000\t100\t500\t18\nTest Charlie\t03/09/2026\tTraining\t70\t900\t90\t450\t17\n';
  const {records,missing}=parseCatapultRows(parseDelimited(tsv));
  assert.equal(records.length,2);
  const r=records[0];
  assert.equal(r.session_date,'2026-09-25');
  assert.equal(r.total_distance_m,914);assert.equal(r.hsr_m,91);
  assert.equal(r.max_velocity_ms,8.05);
  assert.equal(r.duration_min,80);
  assert.equal(records[1].session_date,'2026-09-03','whole file read day-first');
  assert.ok(missing.includes('sprint')&&missing.includes('accels'));
});

test('files without a name or date column are rejected with a clear message',()=>{
  assert.match(parseCatapultRows([['Foo','Bar'],['1','2']]).warnings[0],/No Catapult header row/);
  assert.match(parseCatapultRows([['Player Name','Total Distance'],['A','100']]).warnings[0],/No Date column/);
});

test('value helpers',()=>{
  assert.equal(durationMinutes('1:30:00'),90);assert.equal(durationMinutes('45:30'),45.5);assert.equal(durationMinutes('5400','s'),90);assert.equal(durationMinutes(''),null);
  assert.equal(velocityMs(30),30/3.6,'unitless big number is km/h');assert.equal(velocityMs(8.2),8.2);
  const p=makeDateParser(['1/2/2026']);assert.equal(p('1/2/2026'),'2026-01-02');assert.equal(p('2026-02-30'),null);assert.equal(p('1/2/26'),'2026-01-02');
  assert.equal(fmtDist(1000,'imperial'),'1,094');assert.equal(fmtSpeed(10,'metric'),'36.0');assert.equal(fmtDist(null),'—');
});

test('ACWR: 7-day total ÷ 28-day weekly average, only after 21 days of history',()=>{
  const day=k=>new Date(Date.UTC(2026,9,1+k)).toISOString().slice(0,10);
  const steady=Array.from({length:28},(_,k)=>({session_date:day(k),player_load:500}));
  assert.equal(acwr(steady,day(27)),1);
  assert.equal(acwr(steady.slice(0,10),day(9)),null,'not enough history');
  const spike=steady.map((s,k)=>k>=21?{...s,player_load:1000}:s);
  assert.equal(acwr(spike,day(27)),1.6);
  assert.equal(acwrZone(1.6),'high');assert.equal(acwrZone(1.4),'caution');assert.equal(acwrZone(1),'optimal');assert.equal(acwrZone(0.5),'low');assert.equal(acwrZone(null),'none');
  const rest=steady.filter((s,k)=>k<21);
  assert.equal(acwr(rest,day(27)),0,'a week off reads 0');
});

test('demo Catapult data covers every ACWR zone and only demo athletes',()=>{
  const t=buildDemoTables(new Date('2026-12-16T12:00:00Z'));
  const names=new Set(t.athletes.map(a=>a.canonical_name));
  assert.ok(t.catapult_sessions.length>300);
  assert.ok(t.catapult_sessions.every(s=>names.has(s.athlete_name)&&s.total_distance_m>0&&s.player_load>0));
  const latest=[...new Set(t.catapult_sessions.map(s=>s.session_date))].sort().pop();
  const zones=new Set([...names].map(n=>acwrZone(acwr(t.catapult_sessions.filter(s=>s.athlete_name===n),latest))));
  for(const z of ['high','caution','optimal','low','none']) assert.ok(zones.has(z),`demo has an athlete in zone ${z}`);
});

test('import preview matches names to the roster and lists the ones it cannot save',()=>{
  const ctx=services();
  ctx.api.ATHLETES=[{id:0,name:'Test Alpha',_canonicalName:'Test Alpha',pos:'MID',_dbId:7},{id:1,name:'Test Bravo',_canonicalName:'Test Bravo',pos:'DEF',_dbId:8}];
  const wl=createModule({...ctx,document:ctx.document});
  const res=wl.previewCatapult(parseDelimited(CSV.replace(/Test Bravo/g,'Unknown Person')),'synthetic.csv');
  assert.equal(res.matched,2);
  assert.deepEqual(res.unmatched,['Unknown Person']);
  assert.match(ctx.document.getElementById('wl-import-body').innerHTML,/Unknown Person.*not on the roster/);
});
