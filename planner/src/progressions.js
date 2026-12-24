// Ready-made week-to-week progressions for the Speed & agility and Conditioning tabs.
// Only set, rep, distance, time, intensity and rest numbers are taken from the sources, with our own notes.
// Row: [drill, sets x reps per week, work, intensity, rest, {day, basis}]. A single value is used every week,
// a list gives one per week, and "-" means not done that week.
import {newRow,blankCell} from './running.js';
const w=s=>s.split(' ');
const P=(id,kind,group,name,note,rows)=>({id,kind,group,name,note,rows});
const STAFF='BGSU staff (2022 summer)',GEN='General examples',MJ='Mladen Jovanović, HIIT Manual',JJ='Joel Jamieson, Ultimate MMA Conditioning',JS='James Smith, Applied Sprint Training';
const D1={day:'Day 1'},D2={day:'Day 2'},D3={day:'Day 3'};
const ours='Methods, times and limits are Jamieson’s; the week-to-week steps are ours, inside his ranges.';
const each4=x=>[x,x,x,x];
export const PROGRESSIONS=[
  P('staff-spd-1','speed',STAFF,'Summer speed, weeks 1 to 4 (3 days)','Main drills of each day; warm-up drills are left out.',[
    ['Lean Fall Run',w('1x2ea 1x2ea - -'),'20yd','','full',D1],['Kneeling Fast Arms',w('1x3 1x3 - -'),'3-5s','','full',D1],['2-Point Start',w('1x4 1x4 - -'),'10yd','','full',D1],['Alternate Leg Bound',w('- - 1x3 1x3'),'20yd','','full',D1],['Flying 10',w('- - 1x2 1x3'),'10+10yd','','full',D1],
    ['1-2 Cut',w('1x2ea 1x2ea - -'),'','','full',D2],['L Jump',w('2x3ea 2x3ea - -'),'','','full',D2],['Push to Move vs. Band',w('2x3ea 2x3ea - -'),'','','full',D2],['Inside X',w('- - 1x2ea 1x2ea'),'','','full',D2],['Skate Hops with Stick',w('- - 2x3ea 2x3ea'),'','','full',D2],['Pro Agility (5-10-5)',w('- - 1x2ea 1x2ea'),'20yd','','full',D2],
    ['Band-Resisted March',w('1x3 1x3 - -'),'20yd','','full',D3],['Band-Resisted Run',each4('1x3'),'20yd','','full',D3],['Half-Kneeling Start',w('1x4 1x4 - -'),'10yd','','full',D3],['Med Ball Overhead Throw for Height',w('- - 3x3 3x3'),'','','full',D3],['Push-Up Start',w('- - 1x4 1x4'),'10yd','','full',D3]]),
  P('staff-spd-2','speed',STAFF,'Summer speed, weeks 5 to 8 (3 days)','Main drills of each day; warm-up drills are left out.',[
    ['Single-Leg Start',w('1x1ea 1x1ea - -'),'10yd','','full',D1],['Flying 10',w('1x3 1x4 - -'),'10+10yd','','full',D1],['Lean Fall Run',w('- - 1x2ea 1x2ea'),'20yd','','full',D1],['2-Point Start',w('- - 1x4 1x4'),'10yd','','full',D1],
    ['Inside X',w('1x2ea 1x2ea - -'),'','','full',D2],['Mini Hurdle Snake',w('1x2ea 1x2ea - -'),'','','full',D2],['Pro Agility (5-10-5)',w('1x2ea 1x2ea - -'),'20yd','','full',D2],['1-2 Cut',w('- - 1x2ea 1x2ea'),'','','full',D2],['L Jump',w('- - 2x3ea 2x3ea'),'','','full',D2],['Push to Move vs. Band',w('- - 2x3ea 2x3ea'),'','','full',D2],
    ['Ground Start',each4('1x4'),'10yd','','full',D3],['Med Ball Overhead Throw for Height',w('3x3 3x3 - -'),'','','full',D3],['Hill Sprint',w('1x4 1x4 1x5 1x5'),w('15yd 15yd 10yd 10yd'),'','full',D3]]),
  P('staff-spd-3','speed',STAFF,'Summer speed, weeks 9 to 12 (3 days)','Main drills of each day; warm-up drills are left out.',[
    ['Single-Leg Start',w('1x2ea 1x2ea - -'),'20yd','','full',D1],['Ground Start',w('1x4 1x4 - -'),'10yd','','full',D1],['Lean Fall Run',w('- - 1x2ea 1x2ea'),'20yd','','full',D1],['2-Point Start',w('- - 1x4 1x4'),'10yd','','full',D1],
    ['Inside X',w('1x2ea 1x2ea - -'),'','','full',D2],['Mini Hurdle Snake',w('1x2ea 1x2ea - -'),'','','full',D2],['Pro Agility (5-10-5)',w('1x2ea 1x2ea - -'),'20yd','','full',D2],['1-2 Cut',w('- - 1x2ea 1x2ea'),'','','full',D2],['L Jump',w('- - 2x3ea 2x3ea'),'','','full',D2],['Push to Move vs. Band',w('- - 2x3ea 2x3ea'),'','','full',D2],
    ['Alternate Leg Bound',w('1x3 1x3 - -'),'20yd','','full',D3],['Flying 10',w('1x3 1x4 - -'),'10+10yd','','full',D3],['Band-Resisted Run',w('- - 1x4 1x4'),'20yd','','full',D3],['Half-Kneeling Start',w('- - 1x4 1x4'),'10yd','','full',D3]]),
  P('staff-accel','speed','BGSU staff presentation','Linear acceleration (3 weeks)','Example block from the staff speed and agility presentation. Do the A-series first.',[
    ['Ground Start',w('1x2 1x3 -'),'5-10yd','','full'],['Half-Kneeling Start',w('- - 1x2ea'),'5-10yd','','full'],['Hill Sprint',w('1x2 1x3 -'),'10-15yd','','full'],['Sled Sprint',w('- - 1x3'),'10-15yd','','full'],['Broad Jump',w('2x3 3x3 3x3'),'','','full']]),
  P('js-hill','speed',JS,'Hill to flat sprints with stair jumps (5 weeks)','From his 2012 rugby sevens preparation, done Monday and Friday.',[
    ['Hill Sprint',w('1x3 - - - -'),'10m','','full'],['Hill Sprint',w('1x4 2x6 2x5 - -'),'20m','','full'],['Hill Sprint',w('1x3 - - - -'),'30m','','full'],['Hill / Flat Sprint',w('- - - 2x4 1x6'),'20m','','full'],['Single-Leg Stair Hop',w('2x6-10 4x6-10 - - -'),'','',''],['Stair Bound',w('- - 4-6x3 3-5x3 2-4x3'),'','','']]),
  P('js-fly','speed',JS,'Flying sprints with stair bounds (5 weeks)','From his 2012 rugby sevens preparation. The build-up gets longer while the reps come down.',[
    ['Flying Sprint',w('1x5-6 1x5-6 1x4-5 1x4-5 1x3-5'),w('10+10m 15+10m 20+10m 25+10m 30+10m'),'','full'],['Stair Bound',w('3-5x3 3-5x4 3-5x5 3-5x6 3-5x7'),'','','']]),
  P('js-sled','speed',JS,'Sled sprints with jumps (6 weeks)','From his 2013 rugby sevens preparation. Fewer sprints and more rest each week.',[
    ['Sled Sprint',w('1x6 1x5 1x4 1x3 1x3 1x3'),'30m','',w('2min 2.5min 3min 3.5min 3.5min 3.5min')],['Stair Jump',w('3x3 4x3 - - - -'),'','',''],['Hill Bound',w('- - 4x3 4x3 - -'),'','',''],['Continuous Hurdle Hops',w('- - - - 4x3 3x3'),'','','']]),
  P('gen-tech','speed',GEN,'Technique: sprint mechanics (4 weeks)','Our example. Add a rep before making the drill longer or faster.',[
    ['A-Skip',w('1x2 1x3 1x3 1x2'),w('15yd 15yd 20yd 20yd'),'','walk back'],['Straight-Leg Run',w('1x2 1x3 1x3 1x2'),w('15yd 15yd 20yd 20yd'),'','walk back'],['Ankle Dribble',w('1x2 1x3 1x3 1x2'),'20yd','','walk back'],['Wall Drill Single Switch',w('2x5ea 3x5ea 3x5ea 2x5ea'),'','','60s'],['Snap Down',w('2x5 3x5 3x5 2x5'),'','','60s']]),
  P('gen-accel','speed',GEN,'Acceleration: short to long (4 weeks)','Our example, using about 1 minute of rest per 10 yards. Week 4 drops the volume.',[
    ['Half-Kneeling Start',w('1x3ea 1x3ea 1x2ea 1x2ea'),'10yd','95','1min'],['2-Point Start',w('1x4 1x4 1x5 1x3'),w('10yd 15yd 20yd 20yd'),'95-100',w('1min 1.5min 2min 2min')],['Broad Jump',w('3x4 3x4 4x4 2x4'),'','','90s']]),
  P('gen-maxv','speed',GEN,'Max velocity: build-ups to flying sprints (4 weeks)','Our example. The last number is the fast part. Week 4 drops the volume.',[
    ['Wicket Run',w('1x4 1x4 1x5 1x3'),'30yd','85-90','2min'],['Flying Sprint',w('1x3 1x4 1x5 1x3'),w('20+10yd 20+10yd 20+10yd 25+10yd'),'95-100',w('3min 3min 3min 4min')],['Pogo Jump',w('2x10 3x10 3x12 2x10'),'','','60s'],['Hurdle Jump',w('- 3x3 4x3 3x3'),'','','90s']]),
  P('gen-agil','speed',GEN,'Agility: closed to reactive (4 weeks)','Our example. Braking first, then set cuts, then drills with a decision.',[
    ['Deceleration to Stick',w('1x3ea 1x2ea - -'),'10yd','','60s'],['Pro Agility (5-10-5)',w('- 1x2ea 1x3ea 1x2ea'),'20yd','95','2min'],['Reactive Cut to Sprint',w('- - 1x2ea 1x3ea'),'15yd','95','90s'],['Mirror Drill',w('1x4 1x4 1x6 1x6'),'6s','','45s'],['Lateral Bound and Stick',w('2x4ea 3x4ea 3x4ea 2x4ea'),'','','60s']]),
  P('gen-plyo','speed',GEN,'Plyometrics: landing to reactive (4 weeks)','Our example, following the four stages in the staff plyometrics presentation. Move on only when landings hold up.',[
    ['Altitude Landing',w('3x5 2x4 - -'),'','','60s'],['Hurdle Jump',w('- 3x4 3x4 -'),'','','90s'],['Continuous Hurdle Hops',w('- - 3x5 3x5'),'','','2min'],['Depth Jump',w('- - - 3x3'),'','','2min'],['Pogo Jump',w('2x10 2x15 3x12 2x10'),'','','60s']]),

  ...[['1',{t:'2x5 2x5 2x6 2x6',b:'2x6 2x6 2x8 2x8',s:'2x4 2x4 2x5 2x5',r:'1x8 1x8 1x10 1x10',tm:'20 20 22 22',st:null}],['2',{t:'3x5 3x5 3x6 3x6',b:'3x5 3x5 2x8 2x8',s:'3x4 3x4 3x5 3x5',r:'1x10 1x10 1x12 1x12',tm:null,st:'20min 20min 25min 25min'}],['3',{t:'4x5 4x5 4x6 4x6',b:'4x5 4x5 4x6 4x6',s:'3x6 3x6 4x5 4x5',r:'1x12 1x12 1x14 1x14',tm:'24 24 28 28',st:'25min 25min 30min 30min'}]].map(([n,x])=>
    P(`staff-cond-${n}`,'cond',STAFF,`Summer conditioning, phase ${n} (4 weeks)`,'The 60-yard tempo, assault bike and 60-yard shuttle days, with the bonus / rainy-day options as their own day.',[
      ['60-yd Tempo',w(x.t),'60yd 8-10s','85','30s/3min',D1],['Assault Bike 10/20',w(x.b),'10s','max','20s/3min',D2],['60-yd Shuttle',w(x.s),'60yd 12-14s','','45s/3min',D3],
      ['100-yd Tempo',w(x.r),'100yd 18-20s','85','60s',{day:'Bonus options'}],
      ...(x.tm?[['Treadmill Intervals',w(x.tm).map(m=>`2x${m/2}`),'30s','75-85','30s/3min',{day:'Bonus options',basis:'speed'}]]:[]),
      ...(x.st?[['Steady Bike',each4('1x1'),w(x.st),'130-155','',{day:'Bonus options'}]]:[])])),
  P('mj-tempo-1','cond',MJ,'Tempo strides, phase 1 (3 weeks)','Easy to recover from, above 130% of maximal aerobic speed.',[['Tempo Strides',w('3x6 3x8 3x10'),'15s','130','40s/2-3min',{basis:'mas'}]]),
  P('mj-tempo-2','cond',MJ,'Tempo strides, phase 2 (3 weeks)','One more set and shorter rest than phase 1.',[['Tempo Strides',w('4x6 4x8 4x10'),'15s','130','30s/2-3min',{basis:'mas'}]]),
  P('mj-ext-1','cond',MJ,'Extensive runs, 3 bouts (6 weeks)','Heart rate 140 to 160. One minute longer per bout each week.',[['Extensive Run',Array(6).fill('3x1'),[8,9,10,11,12,13].map(n=>`${n}min`),'140-160','']]),
  P('mj-ext-2','cond',MJ,'Extensive runs, 4 bouts (6 weeks)','Follows the 3-bout phase. Heart rate 140 to 160.',[['Extensive Run',Array(6).fill('4x1'),[8,9,10,11,12,13].map(n=>`${n}min`),'140-160','']]),
  P('mj-pli','cond',MJ,'Long intervals, passive rest (3 weeks)','One-minute runs at 100 to 110% of maximal aerobic speed.',[['Long Intervals, passive rest',w('1x8 1x10 1x12'),'1min','100-110','2min']]),
  P('mj-ali','cond',MJ,'Long intervals, active rest (3 weeks)','Two-minute runs with a one-minute jog at 50 to 60% between.',[['Long Intervals, active rest',w('1x6 1x7 1x8'),'2min','80-90','1min']]),
  P('mj-asi','cond',MJ,'Short intervals, active rest (3 weeks)','30 seconds on, 15 seconds easy at 50 to 60%.',[['Short Intervals, active rest',w('4x8 4x9 4x10'),'30s','90-100','15s/3-5min']]),
  P('mj-psi','cond',MJ,'Short intervals, passive rest (3 weeks)','15 seconds on, 30 seconds standing.',[['Short Intervals, passive rest',w('4x8 4x9 4x10'),'15s','120-130','30s/3-5min']]),
  P('mj-sit','cond',MJ,'Sprint intervals with turns (3 weeks)','All-out shuttles: longer sprints and fewer turns each week (4, 3, then 2 turns).',[['Shuttle Sprint Intervals',w('2x4 2x4 2x4'),w('15s 20s 25s'),'max',w('3min/5-10min 4min/5-10min 5min/5-10min')]]),
  P('mj-rst','cond',MJ,'Repeat sprints (3 weeks)','20 m sprints: fewer reps and less rest each week.',[['Repeat Sprints',w('3x10 3x8 3x6'),'20m','max',w('20s/5-10min 15s/5-10min 10s/5-10min')]]),
  P('jj-co','cond',JJ,'Cardiac output (4 weeks)',`Easy, steady work at a heart rate of 130 to 150, 1 to 3 times a week. ${ours}`,[['Easy Circuit (cardiac output)',each4('1x1'),w('30min 40min 50min 60min'),'130-150','']]),
  P('jj-thr','cond',JJ,'Threshold training (4 weeks)',`Within 5 beats of anaerobic threshold: type that heart rate in the intensity box. ${ours}`,[['Threshold Intervals',w('1x2 1x3 1x4 1x5'),'5min','','2min',{basis:'hr'}]]),
  P('jj-cpi','cond',JJ,'Cardiac power intervals (4 weeks)',`All-out reps; start the next when heart rate is back to 120 to 130. ${ours}`,[['Cardiac Power Intervals',w('1x4 1x6 1x8 1x10'),'60s','max','2-5min',{basis:'effort'}]]),
  P('jj-hri','cond',JJ,'High-resistance intervals (4 weeks)',`Hill, sled or heavy bike sprints; rest until heart rate is 130 to 140. ${ours}`,[['High-Resistance Intervals',w('1x15 1x16 1x18 1x20'),'10-12s','max','to HR 130-140',{basis:'effort'}]]),
  P('jj-hict','cond',JJ,'High-intensity continuous training (4 weeks)',`Bike or Versaclimber at the most resistance you can turn at 20 to 30 rpm. ${ours}`,[['High-Resistance Bike (HICT)',w('1x1 1x1 2x1 2x1'),w('10min 15min 10min 15min'),'150-160','5-10min']]),
  P('jj-er','cond',JJ,'Explosive repeats (3 weeks)','His sample: longer work and shorter rest each week. Squat jumps, split jumps or explosive push-ups; 8 to 10 minutes between series.',[['Explosive Repeats',w('1x8 1x8 1x8'),w('8-10s 10-12s 12-14s'),'max',w('60s 40s 30s')]]),
  P('jj-lp','cond',JJ,'Lactic power intervals (4 weeks)',`All-out reps with near-full rest. ${ours}`,[['Lactic Power Intervals',w('2x3 3x3 3x3 4x3'),w('20s 20s 30s 30s'),'max','1-3min/8-15min',{basis:'effort'}]]),
  P('jj-lc','cond',JJ,'Lactic capacity intervals (4 weeks)',`Longer reps with incomplete rest. Very demanding; use for short blocks. ${ours}`,[['Lactic Capacity Intervals',w('2x3 2x3 3x3 3x3'),w('90s 100s 90s 100s'),'max','1-2min',{basis:'effort'}]]),
  P('jj-ap','cond',JJ,'Alactic power intervals (4 weeks)',`Full-speed reps with full rest, heart rate 120 or lower before each. ${ours}`,[['Alactic Power Intervals',w('1x5 1x6 2x5 2x6'),'7-10s','max','2-5min/8-15min']]),
  P('jj-ac','cond',JJ,'Alactic capacity intervals (4 weeks)',`Fast reps with short rest; rest comes down each week. ${ours}`,[['Alactic Capacity Intervals',w('2x10 2x10 2x12 2x12'),'10-15s','max',w('90s/8-10min 60s/8-10min 60s/8-10min 45s/8-10min')]]),
  P('js-tempo','cond',JS,'100 m tempo (6 weeks)','From his 2013 rugby sevens preparation: 16 to 17 seconds a run with push-ups or abs between. Keep tempo at or below 75% of best speed.',[
    ['100 m Tempo',w('2x6 3x5 3x6 3x7 4x6 4x6'),'100m 16-17s','75','',D1],['100 m Tempo',w('1x6 1x7 1x9 1x10 2x6 2x6'),'100m 16-17s','75','',D2]]),
  P('js-ext','cond',JS,'Extensive tempo, longer runs (5 weeks)','From his 2012 rugby sevens preparation. Runs get longer while the number of runs comes down.',[
    ['Extensive Tempo',w('4x10 3x10 4x5 4x6 2x4'),w('60m 80m 140m 140m 200m'),'75','',D1],['Extensive Tempo',w('4x6 4x7 3x8 4x4 1x5'),w('100m 100m 120m 180m 200m'),'75','',D2]]),
  P('js-split','cond',JS,'Split 60s, special endurance (6 weeks)','Speed up to the limit (30 m, then 40 m, then 50 m), then hold it to 60 m.',[['Split 60s',w('3x4 3x4 3x3 3x3 2x4 2x4'),'60m','',w('90s/3min 90s/3min 2min/4min 2min/4min 2.5min/5min 2.5min/5min')]]),
];
const at=(v,i)=>(Array.isArray(v)?v[i]:v)??'';
export const weeksOf=p=>p.rows[0][1].length;
// Rows ready for a plan: [{day, row}].
export function progressionRows(p){
  return p.rows.map(([name,sr,work,int,rest,o={}])=>{
    const row=newRow(p.kind,0,name);if(o.basis)row.basis=o.basis;
    row.cells=sr.map((x,i)=>{if(x==='-')return blankCell();const [sets,reps]=x.split('x');return {sets,reps,work:at(work,i),int:at(int,i),rest:at(rest,i)};});
    return {day:o.day||'',row};
  });
}
