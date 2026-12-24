// Drill and modality lists for the Speed & agility and Conditioning tabs.
// kind: 'speed' | 'cond'. Each goal has its drills; a "plyo" goal counts foot contacts instead of distance.
// "Name|unit" sets what a bare number in the distance/time box means; without it the goal's own unit is used.
import {plainName} from './exercises.js';
export const UNITS={'':'reps only',yd:'yards',m:'meters',s:'seconds',min:'minutes'};
// What the intensity number of a conditioning row means.
export const BASIS={speed:'% top speed',effort:'% effort',mas:'% MAS',hrmax:'% max HR',hr:'HR (bpm)',rpe:'RPE'};
export const GOALS={
  speed:[
    ['tech','Technique / mechanics','yd',['A-March','A-Skip','B-Skip','High Knee Run','High Knee Skip','Backward High Knee Run','Backward High Knee Skip','Ankle Dribble','Calf Dribble','Knee Dribble','Dribble Bleed','Straight-Leg Skip','Straight-Leg Run','Butt Kick','Fast-Leg Drill','Backward Reach Run','Backward Open Hip Skip','High Knee Carioca','Jingle Jangle','Med Ball Punch Run','Dowel Overhead Run','Wall Drill March|','Wall Drill Single Switch|','Wall Drill Triple Switch|','Kneeling Fast Arms|s','Fast High Knee to Sprint']],
    ['p-tech','Plyometrics for technique (landing)','',['Snap Down','Altitude Landing','Single-Leg Altitude Landing','Jump and Stick','Broad Jump and Stick','Single-Leg Hop and Stick','Line Hops','Jump Rope|s','Low Box Jump'],1],
    ['accel','Acceleration','yd',['10-yd Sprint','20-yd Sprint','30-yd Sprint','Falling Start','Lean Fall Run','2-Point Start','3-Point Start','Half-Kneeling Start','Tall-Kneeling Start','Push-Up Start','Ground Start','Single-Leg Start','Rolling Start','Med Ball Throw to Sprint','Band-Resisted March','Band-Resisted Run','Sled Sprint','Sled Push','Hill Sprint','Hill / Flat Sprint','Stair Sprint|s']],
    ['p-accel','Plyometrics for acceleration (horizontal)','',['Broad Jump','Repeat Broad Jump','Triple Broad Jump','Single-Leg Broad Jump','Alternate Leg Bound|yd','Single-Leg Bound|yd','Power Skip for Distance|yd','Stair Jump','Stair Bound','Single-Leg Stair Hop','Hill Bound','Kneeling Jump to Broad Jump','Underhand Forward Med Ball Throw','Med Ball Chest Throw for Distance','Backward Overhead Med Ball Throw'],1],
    ['maxv','Max velocity','yd',['Build-Up Sprint','Flying 10','Flying 20','Flying 30','Flying Sprint','40-yd Sprint','60-yd Sprint','Wicket Run','Sprint-Float-Sprint','Ins and Outs','Curved Sprint','Sprint with 20 m Intensity Limit']],
    ['p-maxv','Plyometrics for max velocity (vertical, stiff)','',['Pogo Jump','Single-Leg Pogo','Vertical Jump','Repeat Vertical Jump','Box Jump','Hurdle Jump','Continuous Hurdle Hops','Depth Jump','Drop Jump','Power Skip for Height|yd','Straight-Leg Bound|yd','Med Ball Overhead Throw for Height'],1],
    ['agil','Agility / change of direction','yd',['Deceleration to Stick','1-2 Cut|','45° Cut|','90° Cut|','180° Turn|','Push to Move vs. Band|','Lateral Shuffle','Lateral Shuffle to Sprint','Crossover Run','Backpedal to Sprint','Pro Agility (5-10-5)','5-5-10','L-Drill (3-Cone)','T-Drill','Square Drill','Triangle Drill','Inside X','Mirror Drill|s','Cat and Mouse|s','Partner Evasion|s','Reactive Cut to Sprint','T-Shirt Game|min','Med Ball Volleyball|min','Small-Sided Game|min']],
    ['p-agil','Plyometrics for agility (lateral, rotational)','',['Lateral Bound and Stick','Repeat Lateral Bound','Skate Hops with Stick','L Jump','Lateral Hurdle Hop','Mini Hurdle Snake','Single-Leg Lateral Hop','90° Rotational Jump','Zigzag Hop','Lateral Med Ball Throw'],1],
  ],
  cond:[
    ['base','Aerobic base','min',['Easy Run','Extensive Run','Steady Bike','Easy Row','Easy Swim','Elliptical','Incline Walk','Ruck / Loaded Walk','Jump Rope','Easy Circuit (cardiac output)','High-Resistance Bike (HICT)','Versaclimber'],'hr'],
    ['tempo','Tempo / extensive intervals','yd',['60-yd Tempo','100-yd Tempo','100 m Tempo','Extensive Tempo','Tempo Strides|s','Bike Tempo|s','Med Ball Tempo Circuit|s','Pool Tempo|s'],'speed'],
    ['hiit','Aerobic power intervals','s',['Long Intervals, passive rest','Long Intervals, active rest','Short Intervals, passive rest','Short Intervals, active rest','Threshold Intervals|min','Cardiac Power Intervals','Treadmill Intervals','Row Intervals','Ski Erg Intervals','High-Resistance Intervals','Aerobic Plyometrics','Small-Sided Conditioning Game|min'],'mas'],
    ['lactic','Sprint intervals / anaerobic capacity','s',['Sprint Intervals','Shuttle Sprint Intervals','60-yd Shuttle|yd','150-yd Shuttle|yd','300-yd Shuttle|yd','Gassers|yd','Split 60s|m','Lactic Power Intervals','Lactic Capacity Intervals'],'speed'],
    ['alactic','Repeat sprints / alactic','s',['Repeat Sprints|yd','Repeat Shuttle Sprints|yd','Assault Bike 10/20','Alactic Power Intervals','Alactic Capacity Intervals','Explosive Repeats','Hill Sprint Repeats','Sled Push Repeats|yd','Medicine Ball Repeats'],'effort'],
  ],
};
export const goalsOf=kind=>GOALS[kind].map(([id,name,unit,,extra])=>({id,name,unit,plyo:extra===1,basis:kind==='speed'?'speed':extra}));
export const goalOf=(kind,id)=>goalsOf(kind).find(g=>g.id===id)||goalsOf(kind).find(g=>g.id===(kind==='speed'?'accel':'tempo'));
export const DRILLS=Object.fromEntries(Object.entries(GOALS).map(([kind,list])=>[kind,list.map(([id,name,unit,drills])=>({id,name,drills:drills.map(x=>{
  const [n,u]=x.split('|');return {name:n,goal:id,unit:u??unit};})}))]));
export const isThrow=name=>/\b(throw|toss|slam)\b/i.test(name)&&!/to sprint/i.test(name);
export function findDrill(kind,name,own=[]){
  const n=plainName(name);if(!n)return null;
  return own.find(d=>d.kind===kind&&plainName(d.name)===n)||DRILLS[kind].flatMap(s=>s.drills).find(d=>plainName(d.name)===n)||null;
}
// A coach's own drill. Returns null when it has no name.
export function normalizeDrill(d){
  const name=typeof d?.name==='string'?d.name.slice(0,100).trim().replace(/\s+/g,' '):'';if(!name)return null;
  const kind=d.kind==='cond'?'cond':'speed',goal=goalOf(kind,d.goal);
  return {kind,name,goal:goal.id,unit:d.unit in UNITS?d.unit:goal.unit};
}
export function searchDrills(kind,query,own=[]){
  const words=plainName(query).split(' ').filter(Boolean);
  return DRILLS[kind].map(s=>({...s,drills:[...own.filter(d=>d.kind===kind&&d.goal===s.id),...s.drills].filter(d=>{
    const hay=` ${plainName(d.name)} ${plainName(s.name)}`;return words.every(w=>hay.includes(` ${w}`));})})).filter(s=>s.drills.length);
}
