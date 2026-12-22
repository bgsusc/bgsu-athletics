// Plan model, repair of loaded/imported plans, and saving in this browser (localStorage).
// One key per plan, so two open tabs editing different plans cannot overwrite each other.
export const CATEGORIES=['Squat','Hinge','Single leg','Upper push','Upper pull','Olympic / power','Core / other'];
export const WEEK_TYPES=['load','deload','test'];
const DEFAULT_LIFTS=[['squat','Back Squat',300],['bench','Bench Press',225],['deadlift','Deadlift',350],['press','Overhead Press',135],['clean','Power Clean',205],['front','Front Squat',245]];
// name -> [category, lift id]
export const EXERCISES={
  'Back Squat':['Squat','squat'],'Front Squat':['Squat','front'],'Box Squat':['Squat','squat'],'Safety Bar Squat':['Squat','squat'],'Goblet Squat':['Squat',''],
  'Deadlift':['Hinge','deadlift'],'Trap Bar Deadlift':['Hinge','deadlift'],'Romanian Deadlift':['Hinge',''],'Hip Thrust':['Hinge',''],'Nordic Hamstring Curl':['Hinge',''],'Glute Ham Raise':['Hinge',''],'Back Extension':['Hinge',''],
  'Rear Foot Elevated Split Squat':['Single leg',''],'Split Squat':['Single leg',''],'Reverse Lunge':['Single leg',''],'Walking Lunge':['Single leg',''],'Lateral Lunge':['Single leg',''],'Step-Up':['Single leg',''],'Single-Leg RDL':['Single leg',''],
  'Bench Press':['Upper push','bench'],'Close-Grip Bench Press':['Upper push','bench'],'Incline Bench Press':['Upper push',''],'DB Bench Press':['Upper push',''],'Overhead Press':['Upper push','press'],'Push Press':['Upper push','press'],'Landmine Press':['Upper push',''],'Push-Up':['Upper push',''],'Dip':['Upper push',''],
  'Pull-Up':['Upper pull',''],'Chin-Up':['Upper pull',''],'Lat Pulldown':['Upper pull',''],'DB Row':['Upper pull',''],'Barbell Row':['Upper pull',''],'Chest-Supported Row':['Upper pull',''],'Inverted Row':['Upper pull',''],'Face Pull':['Upper pull',''],
  'Power Clean':['Olympic / power','clean'],'Hang Clean':['Olympic / power','clean'],'Clean Pull':['Olympic / power','clean'],'Hang Snatch':['Olympic / power',''],'Jump Squat':['Olympic / power',''],'Trap Bar Jump':['Olympic / power',''],'Box Jump':['Olympic / power',''],'Med Ball Throw':['Olympic / power',''],
  'Plank':['Core / other',''],'Pallof Press':['Core / other',''],'Farmer Carry':['Core / other',''],'Copenhagen Plank':['Core / other',''],
};
export const uid=()=>Math.random().toString(36).slice(2,10);
export function newExercise(name='',weeks=0){
  const [category,lift]=EXERCISES[name]||['Core / other',''];
  return {id:uid(),tag:'',name,category,lift,cells:Array(weeks).fill('')};
}
export function newPlan({name='New mesocycle',weeks=4,days=3}={}){
  return {version:1,id:uid(),name,group:'',start:'',unit:'lb',round:5,tm:90,jump:15,updated:Date.now(),
    lifts:DEFAULT_LIFTS.map(([id,n,max])=>({id,name:n,max})),
    weeks:Array.from({length:weeks},(_,i)=>({label:`Week ${i+1}`,type:'load'})),
    days:Array.from({length:days},(_,i)=>({id:uid(),name:`Day ${i+1}`,exercises:[newExercise('',weeks)]}))};
}
const str=(v,max=200)=>typeof v==='string'?v.slice(0,max):'';
const arr=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
const numIn=(v,lo,hi,d)=>{const n=Number(v);return v!==null&&v!==''&&Number.isFinite(n)&&n>=lo&&n<=hi?n:d;};
export const MAX_WEEKS=26;
// Returns a well-formed plan built only from known fields, or throws when it is not a plan.
export function normalizePlan(raw){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.weeks)||!Array.isArray(raw.days)||!raw.weeks.length)throw new Error('This file is not a Program Planner plan.');
  const seen=new Set(),id=v=>{let x=/^[\w-]{1,40}$/.test(v)?v:uid();while(seen.has(x))x=uid();seen.add(x);return x;};
  const weeks=arr(raw.weeks,MAX_WEEKS).map((w,i)=>({label:str(w?.label,40)||`Week ${i+1}`,type:WEEK_TYPES.includes(w?.type)?w.type:'load'}));
  const lifts=arr(raw.lifts,40).map(l=>({id:id(l?.id),name:str(l?.name,60),max:numIn(l?.max,0,3000,'')}));
  return {version:1,id:id(raw.id),name:str(raw.name,100)||'Untitled plan',group:str(raw.group,100),start:/^\d{4}-\d{2}-\d{2}$/.test(raw.start)?raw.start:'',
    unit:raw.unit==='kg'?'kg':'lb',round:numIn(raw.round,0,50,5),tm:numIn(raw.tm,50,100,90),jump:numIn(raw.jump,1,200,15),updated:numIn(raw.updated,0,1e15,Date.now()),lifts,weeks,
    days:arr(raw.days,14).map((d,i)=>({id:id(d?.id),name:str(d?.name,60)||`Day ${i+1}`,exercises:arr(d?.exercises,60).map(e=>({
      id:id(e?.id),tag:str(e?.tag,6),name:str(e?.name,100),category:CATEGORIES.includes(e?.category)?e.category:'Core / other',
      lift:lifts.some(l=>l.id===e?.lift)?e.lift:'',cells:weeks.map((_,w)=>str(e?.cells?.[w],600))}))}))};
}
export function normalizePreset(p){
  if(!p||!Array.isArray(p.weeks)||!Array.isArray(p.rows)||!p.weeks.length||!p.rows.length)return null;
  const weeks=p.weeks.slice(0,MAX_WEEKS).map((w,i)=>({label:str(w?.label,40)||`Week ${i+1}`,type:WEEK_TYPES.includes(w?.type)?w.type:'load'}));
  return {id:str(p.id,40)||uid(),group:'My presets',custom:true,name:str(p.name,80)||'My preset',note:str(p.note,400),weeks,
    rows:arr(p.rows,6).map(r=>({suffix:str(r?.suffix,40),cells:weeks.map((_,w)=>str(r?.cells?.[w],600))}))};
}
const PLAN='bgsu-planner:plan:',PRESET='bgsu-planner:presets',LAST='bgsu-planner:last';
export function createStore(storage){
  const read=k=>{try{return JSON.parse(storage.getItem(k));}catch{return null;}};
  const store={
    list(){
      const out=[];
      for(let i=0;i<storage.length;i++){
        const k=storage.key(i);if(!k?.startsWith(PLAN))continue;
        const p=read(k);if(p?.weeks&&p?.days)out.push({id:k.slice(PLAN.length),name:str(p.name)||'Untitled plan',updated:Number(p.updated)||0});
      }
      return out.sort((a,b)=>b.updated-a.updated);
    },
    get(id){try{return normalizePlan(read(PLAN+id));}catch{return null;}},
    save(plan){storage.setItem(PLAN+plan.id,JSON.stringify(plan));storage.setItem(LAST,plan.id);},
    open(id){storage.setItem(LAST,id);},
    remove(id){storage.removeItem(PLAN+id);},
    last(){return storage.getItem(LAST);},
    presets(){return arr(read(PRESET),200).map(normalizePreset).filter(Boolean);},
    savePresets(list){storage.setItem(PRESET,JSON.stringify(list));},
    planKey:id=>PLAN+id,
  };
  return store;
}
// ── Plan edits shared by the board and the "new plan" dialog ──
export const hasContent=e=>e.cells.some(c=>c.trim());
export function applyPreset(plan,dayId,exerciseId,preset,from=0){
  const day=plan.days.find(d=>d.id===dayId),at=day.exercises.findIndex(e=>e.id===exerciseId),ex=day.exercises[at];
  const others=plan.days.some(d=>d.exercises.some(e=>e!==ex&&hasContent(e)));
  const need=Math.min(MAX_WEEKS,from+preset.weeks.length);
  while(plan.weeks.length<need)addWeek(plan,{...preset.weeks[plan.weeks.length-from]});
  // Week names and deloads follow the preset only when no other row depends on them.
  if(!others)preset.weeks.forEach((w,i)=>{if(plan.weeks[from+i])plan.weeks[from+i]={...w};});
  const extra=[];
  preset.rows.forEach((row,r)=>{
    const target=r?{...newExercise('',plan.weeks.length),name:ex.name+row.suffix,category:ex.category,lift:ex.lift}:ex;
    row.cells.forEach((c,i)=>{if(from+i<plan.weeks.length)target.cells[from+i]=c;});
    if(r)extra.push(target);
  });
  day.exercises.splice(at+1,0,...extra);
}
export function addWeek(plan,week={label:`Week ${plan.weeks.length+1}`,type:'load'},at=plan.weeks.length,copyFrom=null){
  if(plan.weeks.length>=MAX_WEEKS)return false;
  plan.weeks.splice(at,0,week);
  for(const d of plan.days)for(const e of d.exercises)e.cells.splice(at,0,copyFrom===null?'':e.cells[copyFrom]);
  return true;
}
export function planFromPreset(preset,split,name){
  const plan=newPlan({name,weeks:preset.weeks.length,days:0});
  plan.weeks=preset.weeks.map(w=>({...w}));
  if(preset.rows[0].day){
    for(const r of preset.rows){
      let day=plan.days.find(d=>d.name===r.day);
      if(!day)plan.days.push(day={id:uid(),name:r.day,exercises:[]});
      day.exercises.push({...newExercise(r.exercise),name:r.exercise+r.suffix,cells:[...r.cells]});
    }
    return plan;
  }
  plan.days=split.days.map(([dayName,lifts])=>({id:uid(),name:dayName,exercises:lifts.map(l=>newExercise(l,plan.weeks.length))}));
  for(const d of plan.days)for(const e of d.exercises.slice())applyPreset(plan,d.id,e.id,preset,0);
  return plan;
}
