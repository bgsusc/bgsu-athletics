import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';
import {buildDemoTables} from '../src/services/demo/demo-data.js';

// Same layout as a real Kinexon player-summary export (semicolon-delimited, quoted
// headers, hh:mm:ss times, trailing team-average row), with SYNTHETIC players only.
const CSV=[
  'Name;Number;"Accumulated Hockey Load";"Hockey Load / min";"Hockey Exertions";"Time Skating";"Time Gliding"',
  '"Synthetic  Skater A";10;200.42;0.51;6;00:09:46;00:55:56',
  '"Synthetic Skater B";23;253.69;0.64;12;00:12:11;00:53:32',
  '"Synthetic Goalie C";1;197.77;0.5;0;00:12:55;00:52:47',
  '"Ø All players";-;217.29;0.55;6;00:11:37;00:54:05',
  '',
].join('\r\n');

test('kinexon export: semicolon CSV parses to one entry per player; the team-average row is skipped',()=>{
  const {api}=services();
  const rows=api.splitDelimited(CSV);
  assert.ok(api.isKinexonHockeyHeader(rows[0]));
  const {entries,skipped,error}=api.parseKinexonHockey(rows);
  assert.equal(error,null);
  assert.equal(skipped,1,'"Ø All players" skipped');
  assert.equal(entries.length,3);
  assert.deepEqual(entries[0],{name:'Synthetic Skater A',number:'10',date:null,kinexon_load:200.42,kinexon_load_per_min:0.51,
    kinexon_exertions:6,kinexon_skating_min:9.77,kinexon_gliding_min:55.93,kinexon_down_on_pads:null});
  assert.equal(entries[2].kinexon_exertions,0,'zero exertions stays 0, not blank');
});

test('kinexon export: decimal commas, mm:ss times and an optional date column are accepted',()=>{
  const {api}=services();
  const rows=api.splitDelimited('Name;Date;Accumulated Hockey Load;Hockey Load / min;Time Skating\n"Synthetic Skater A";26.11.2026;155,04;0,61;08:45');
  const {entries}=api.parseKinexonHockey(rows);
  assert.equal(entries[0].kinexon_load,155.04);
  assert.equal(entries[0].kinexon_load_per_min,0.61);
  assert.equal(entries[0].kinexon_skating_min,8.75);
  assert.equal(entries[0].date,'2026-11-26');
  assert.equal(entries[0].kinexon_exertions,null,'missing column -> blank');
});

test('kinexon export: unrecognised files are refused with a message',()=>{
  const {api}=services();
  assert.match(api.parseKinexonHockey([['Name','TRIMP'],['Synthetic Skater A','90']]).error,/not recognised/);
  assert.match(api.parseKinexonHockey([['Name','Accumulated Hockey Load']]).error,/empty/);
});

test('kinexon: session date comes from a yymmdd or yyyy-mm-dd file name when there is one',()=>{
  const {api}=services();
  assert.equal(api.kxDateFromFileName('261126_Ice_Hockey_Overview_Training.csv'),'2026-11-26');
  assert.equal(api.kxDateFromFileName('kinexon 2026-11-03 practice.csv'),'2026-11-03');
  assert.equal(api.kxDateFromFileName('export-b9c7159ffbf011f15aae8cda1da64bad.csv'),null,'hash names carry no date');
  assert.equal(api.kxDateFromFileName('261399_bad.csv'),null,'impossible month');
});

test('kinexon: preview matches players to the roster and lists the ones not on it',()=>{
  const {api}=services();
  api.ATHLETES=[{id:1,name:'Synthetic Skater A',_canonicalName:'Synthetic Skater A',pos:'F'},{id:2,name:'Synthetic Skater B',_canonicalName:'Synthetic Skater B',pos:'D'}];
  api.processKinexonHockeyRows(api.splitDelimited(CSV),'261126_practice.csv');
  assert.deepEqual(api.parsedData.map(e=>e.canonicalName),['Synthetic Skater A','Synthetic Skater B']);
  assert.equal(api.parsedData[0].kinexon_load,200.42);
});

test('kinexon: two sessions on one day add up; load/min stays a rate',()=>{
  const {api}=services();
  const a={kinexon_load:100,kinexon_load_per_min:0.5,kinexon_exertions:4,kinexon_skating_min:10,kinexon_gliding_min:30,kinexon_session_type:'Practice'};
  const b={kinexon_load:60,kinexon_load_per_min:0.6,kinexon_exertions:2,kinexon_skating_min:5,kinexon_gliding_min:20,kinexon_session_type:'Game'};
  const m=api.addKinexonSessions(a,b);
  assert.equal(m.kinexon_load,160);assert.equal(m.kinexon_exertions,6);assert.equal(m.kinexon_skating_min,15);assert.equal(m.kinexon_gliding_min,50);
  assert.equal(m.kinexon_load_per_min,0.54,'load-weighted: (100×0.5 + 60×0.6) ÷ 160');
  // A few stray seconds in the other group's session barely move the rate.
  assert.equal(api.addKinexonSessions({kinexon_load:2.36,kinexon_load_per_min:0.01},{kinexon_load:287.96,kinexon_load_per_min:0.68}).kinexon_load_per_min,0.67);
  assert.equal(m.kinexon_session_type,'Practice + Game');
});

test('kinexon: 7-day load, 28-day weekly average and ACWR follow the stated definitions',()=>{
  const {api}=services();
  const day=(n)=>new Date(Date.UTC(2026,10,28-n)).toISOString().slice(0,10);   // n days before 2026-11-28
  // 100 load every day for 28 days, newest first.
  const days=Array.from({length:28},(_,n)=>({test_date:day(n),kinexon_load:100}));
  const w=api.kinexonLoadWindow(days,day(0));
  assert.equal(w.acute,700);assert.equal(w.chronic,700);assert.equal(w.acwr,1);assert.equal(w.sessions7,7);
  // Double the last 7 days: acute 1400, chronic (1400 + 2100) / 4 = 875.
  const hot=days.map((d,n)=>n<7?{...d,kinexon_load:200}:d);
  const h=api.kinexonLoadWindow(hot,day(0));
  assert.equal(h.acute,1400);assert.equal(h.chronic,875);assert.equal(h.acwr,1.6);
  assert.equal(api.acwrZone(h.acwr).label,'High');
  assert.equal(api.acwrZone(1).label,'Target');assert.equal(api.acwrZone(0.7).label,'Low');assert.equal(api.acwrZone(1.4).label,'Caution');
  // Only 10 days of history: loads shown, ACWR withheld.
  const short=days.slice(0,10);
  const s=api.kinexonLoadWindow(short,day(0));
  assert.equal(s.acute,700);assert.equal(s.acwr,null);assert.equal(s.baseline,false);
  // Sessions after the end date never count.
  assert.equal(api.kinexonLoadWindow(days,day(3)).acute,700);
  assert.equal(api.kinexonLoadWindow([],day(0)).acute,null);
});

test('kinexon: Kinexon days come from kinexon_* columns only; Firstbeat history is kept separate',()=>{
  const {api}=services();
  api.SESSIONS=[
    {athlete_name:'Synthetic Skater A',test_date:'2026-11-26',kinexon_load:100,kinexon_load_per_min:0.5,kinexon_exertions:2},
    {athlete_name:'Synthetic Skater A',test_date:'2026-11-26',kinexon_load:50,kinexon_load_per_min:0.5,kinexon_exertions:1},
    {athlete_name:'Synthetic Skater A',test_date:'2026-09-01',trimp_total:90,avg_hr:150},
    {athlete_name:'Synthetic Skater A',test_date:'2026-11-20',jump_height:15,peak_power:3000},
  ];
  const kx=api.getKinexonHockeyDays()[api.normName('Synthetic Skater A')];
  assert.equal(kx.length,1,'same-day rows combined into one day');
  assert.equal(kx[0].kinexon_load,150);assert.equal(kx[0].kinexon_exertions,3);
  const fb=api.getKinexonSessions()[api.normName('Synthetic Skater A')];
  assert.deepEqual(fb.map(s=>s.test_date),['2026-09-01'],'Firstbeat view ignores Kinexon and force-plate rows');
});

test('kinexon: demo data has recent Kinexon sessions for every tested player, with Firstbeat as older history',()=>{
  const today=new Date('2026-11-27T12:00:00Z');
  const t=buildDemoTables(today);
  const kx=t.test_sessions.filter(s=>s.kinexon_load!=null);
  const fb=t.test_sessions.filter(s=>s.trimp_total!=null);
  assert.ok(kx.length>200);
  assert.ok(kx.every(s=>s.kinexon_load>0&&s.kinexon_load<900&&s.kinexon_load_per_min>0&&s.kinexon_load_per_min<3));
  const newestFb=fb.map(s=>s.test_date).sort().at(-1), oldestKx=kx.map(s=>s.test_date).sort()[0];
  assert.ok(newestFb<oldestKx,'Firstbeat history ends before Kinexon starts');
  assert.ok(new Set(kx.map(s=>s.kinexon_session_type)).has('Game'));
});

test('kinexon: 14-day calendar uses ONE scale for practices and games; game days still come from the schedule',async()=>{
  const {createModule}=await import('../src/features/workload/workload.js');
  const m=createModule({document:{},window:{},api:{}});
  const G='rgba(74,222,128,0.75)',Y='rgba(252,211,77,0.75)',R='rgba(248,113,113,0.75)';
  const B=m.KX_CAL_BANDS;
  assert.deepEqual(B,{load:[240,400],exertions:[9,20],skating:[13,20]});
  // The team's real daily averages: a heavy practice and a game are judged the same way.
  assert.equal(m.kxBandColor(303,...B.load),Y,'303 practice: moderate');
  assert.equal(m.kxBandColor(436,...B.load),R,'436 game: heavy');
  assert.equal(m.kxBandColor(181,...B.load),G,'181 practice: light');
  assert.deepEqual([8,9,20,21].map(v=>m.kxBandColor(v,...B.exertions)),[G,Y,Y,R]);
  assert.deepEqual([12.5,13,20,22].map(v=>m.kxBandColor(v,...B.skating)),[G,Y,Y,R]);
  assert.equal(m.kxBandColor(null,1,2),'var(--bg3)','no data stays neutral');
  assert.equal(m.kxDayType('2026-11-27',[{kinexon_session_type:'Practice'}]),'Game','scheduled game is still labelled a game');
  assert.equal(m.kxDayType('2026-11-28',[{kinexon_session_type:'Practice'}]),'Practice');
});

test('kinexon: the game schedule knows game days and labels them; the importer pre-selects Game',async()=>{
  const {GAMES,gameOn,gameLabel}=await import('../src/schedule.js');
  assert.ok(GAMES.length>=40);
  assert.ok(GAMES.every(g=>/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&['Home','Away','Neutral'].includes(g.at)));
  assert.equal(gameLabel(gameOn('2026-11-27')),'vs Maryville');
  assert.equal(gameLabel(gameOn('2026-11-24')),'@ Notre Dame');
  assert.equal(gameOn('2026-11-28'),null);
  const {api}=services();
  assert.match(api.kxTypeOptions('2026-11-27'),/<option selected>Game<\/option>/);
  assert.match(api.kxTypeOptions('2026-11-26'),/<option selected>Practice<\/option>/);
});

// Same layout as Kinexon's drill (phase) export: metric blocks separated by blank rows.
const DRILL_CSV=[
  'Metric;"Phase type";"Num. phases";Observations;Min.;Average;Max.',
  '"Accumulated Hockey Load";"Drill One";1;20;24.03;33.78;48.19',
  '"Accumulated Hockey Load";"Drill Two";1;20;35.93;58.4;75.19',
  ';;;;;;',
  '"Accumulated Hockey Load / min";"Drill One";1;20;3.35;4.71;6.72',
  '"Accumulated Hockey Load / min";"Drill Two";1;20;2.31;3.76;4.84',
  ';;;;;;',
  '"Hockey Exertions";"Drill One";1;20;1;2.29;4',
  '"Time Skating (s)";"Drill One";1;20;00:01:00;00:02:01;00:04:05',
  '"Time Gliding (s)";"Drill Two";1;20;00:11:17;00:12:39;00:13:41',
  '"Down on Pads";"Drill Two";1;20;9;16.33;22',
  '',
].join('\n');

test('kinexon drills: the drill (phase) export parses to drill × metric rows with min / average / max',()=>{
  const {api}=services();
  const rows=api.splitDelimited(DRILL_CSV);
  assert.ok(api.isKinexonDrillHeader(rows[0]));
  assert.equal(api.isKinexonHockeyHeader(rows[0]),false,'not mistaken for the player summary');
  const {rows:out,drills,error}=api.parseKinexonDrills(rows);
  assert.equal(error,null);
  assert.deepEqual(drills,['Drill One','Drill Two'],'drill order kept as in the file');
  const g=(d,m)=>out.find(r=>r.drill_name===d&&r.metric===m);
  assert.deepEqual([g('Drill Two','load').min_value,g('Drill Two','load').avg_value,g('Drill Two','load').max_value],[35.93,58.4,75.19]);
  assert.equal(g('Drill One','load_per_min').avg_value,4.71,'"/ min" is not mistaken for load');
  assert.equal(g('Drill One','skating_min').avg_value,2.02,'hh:mm:ss -> minutes');
  assert.equal(g('Drill Two','gliding_min').max_value,13.68);
  assert.equal(g('Drill Two','down_on_pads').avg_value,16.33);
  assert.equal(g('Drill Two','load').drill_order,2);
  assert.equal(out.length,8,'blank separator rows skipped (8 data rows)');
});

test('kinexon: player summary reads Down on Pads; same-day sessions add it up',()=>{
  const {api}=services();
  const rows=api.splitDelimited('Name;Number;"Accumulated Hockey Load";"Hockey Load / min";"Hockey Exertions";"Time Skating";"Time Gliding";"Down on Pads"\n"Synthetic Goalie C";1;269.92;0.45;1;00:18:58;01:21:52;160\n"Synthetic Skater A";10;303.4;0.5;13;00:15:10;01:25:41;0');
  const {entries}=api.parseKinexonHockey(rows);
  assert.equal(entries[0].kinexon_down_on_pads,160);
  assert.equal(entries[1].kinexon_down_on_pads,0);
  assert.equal(entries[0].kinexon_gliding_min,81.87,'over-an-hour gliding (01:21:52) parses');
  assert.equal(api.addKinexonSessions({kinexon_load:1,kinexon_down_on_pads:100},{kinexon_load:1,kinexon_down_on_pads:60}).kinexon_down_on_pads,160);
});

test('kinexon: month.day file names ("prac12.1.csv") give the session date',()=>{
  const {api}=services();
  api.kxDateFromFileName._today='2026-12-01';
  assert.equal(api.kxDateFromFileName('prac12.1.csv'),'2026-12-01');
  assert.equal(api.kxDateFromFileName('prac2_12.1.csv'),'2026-12-01','"2_12" is not read as Feb 12');
  assert.equal(api.kxDateFromFileName('prac11.28.csv'),'2026-11-28');
  api.kxDateFromFileName._today='2027-01-05';
  assert.equal(api.kxDateFromFileName('prac12.30.csv'),'2026-12-30','late-December file opened in January is last year');
  delete api.kxDateFromFileName._today;
});

test('kinexon: demo data has goalie Down on Pads and a drill breakdown per recent session',()=>{
  const t=buildDemoTables(new Date('2026-11-27T12:00:00Z'));
  const goalieNames=new Set(t.athletes.filter(a=>a.pos==='G').map(a=>a.canonical_name));
  const kx=t.test_sessions.filter(s=>s.kinexon_load!=null);
  assert.ok(kx.filter(s=>goalieNames.has(s.athlete_name)).every(s=>s.kinexon_down_on_pads>0));
  assert.ok(kx.filter(s=>!goalieNames.has(s.athlete_name)).every(s=>s.kinexon_down_on_pads===0));
  assert.ok(t.kinexon_drills.length>100);
  assert.ok(t.kinexon_drills.every(r=>r.min_value<=r.avg_value&&r.avg_value<=r.max_value));
  assert.ok(new Set(t.kinexon_drills.map(r=>r.metric)).size===6);
});

test('kinexon: the default session date is the LOCAL date, not tomorrow in UTC',()=>{
  const {api}=services();
  // 9:59 p.m. on Nov 27 local time: the UTC date is already Nov 28 in Ohio.
  const evening=new Date(2026,10,27,21,59);
  assert.equal(api.kxLocalToday(evening),'2026-11-27');
});

test('kinexon: Down on Pads on the 14-day calendar is coloured on its own goalie scale',async()=>{
  const {createModule}=await import('../src/features/workload/workload.js');
  const m=createModule({document:{},window:{},api:{}});
  const G='rgba(74,222,128,0.75)',Y='rgba(252,211,77,0.75)',R='rgba(248,113,113,0.75)';
  assert.deepEqual(m.KX_PADS_BAND,[100,155]);
  assert.deepEqual([48,100,155,183].map(v=>m.kxBandColor(v,...m.KX_PADS_BAND)),[G,Y,Y,R]);
});

test('kinexon: ACWR waits for data in all 4 weeks of the window; one stray old session does not switch it on',()=>{
  const {api}=services();
  const day=n=>new Date(Date.UTC(2026,11,3-n)).toISOString().slice(0,10);      // n days before 2026-12-03
  const recent=Array.from({length:14},(_,n)=>({test_date:day(n),kinexon_load:200}));
  const stray={test_date:'2026-01-30',kinexon_load:185};                         // mis-dated import
  const w=api.kinexonLoadWindow([...recent,stray],day(0));
  assert.equal(w.acute,1400);assert.equal(w.baseline,false);assert.equal(w.acwr,null,'2 weeks + a stray January session: no ACWR yet');
  const full=Array.from({length:28},(_,n)=>({test_date:day(n),kinexon_load:200}));
  assert.equal(api.kinexonLoadWindow(full,day(0)).acwr,1,'4 full weeks: ACWR shown');
});

test('kinexon: 7-day load is flagged against teammates in the same group (skaters vs goalies)',async()=>{
  const {createModule}=await import('../src/features/workload/workload.js');
  const m=createModule({document:{},window:{},api:{}});
  const r=(pos,acute)=>({a:{pos},win:{acute}});
  const rows=[r('F',1000),r('D',1000),r('F',1000),r('F',1150),r('D',1250),r('G',2000),r('G',2100),r('G',1000)];
  assert.equal(m.kx7DayFlag(rows[0],rows).level,'normal');
  assert.equal(m.kx7DayFlag(rows[3],rows).level,'elevated','115% of the skater median');
  assert.equal(m.kx7DayFlag(rows[4],rows).level,'high','125% of the skater median');
  assert.equal(m.kx7DayFlag(rows[6],rows).level,'normal','goalies are compared with goalies (2100 vs 2000 median)');
  assert.equal(m.kx7DayFlag(r('F',null),rows).level,'normal');
});
