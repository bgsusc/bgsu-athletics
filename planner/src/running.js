// Speed & agility and Conditioning rows: reading a week's boxes, weekly volume, progressing weeks.
// A row has one cell per plan week: {sets, reps, work, int, rest}, each kept as the coach typed it.
//   work  distance and/or time per rep: "20", "20yd", "10+10yd" (build + fly), "15s", "1:30", "60yd 9s"
//   int   a number or range ("95", "130-150", "max"); its meaning is the row's basis
//   rest  "30s", "2min", or "30s/3min" for between reps / between sets. Words are kept, not timed.
import {goalOf,goalsOf,isThrow,findDrill,UNITS,BASIS} from './drills.js';

export const FIELDS=['sets','reps','work','int','rest'];
export const KINDS=['speed','cond'];
const uid=()=>Math.random().toString(36).slice(2,10);
export const blankCell=()=>({sets:'',reps:'',work:'',int:'',rest:''});
export const cellFilled=c=>FIELDS.some(k=>c[k].trim());
export const rowFilled=r=>r.cells.some(cellFilled);
export function newRow(kind,weeks,name='',own=[]){
  const d=findDrill(kind,name,own),goal=goalOf(kind,d?.goal);
  return {id:uid(),name,goal:goal.id,unit:d?.unit??goal.unit,basis:goal.basis,cells:Array.from({length:weeks},blankCell)};
}
export const newRuns=weeks=>Object.fromEntries(KINDS.map(k=>[k,[{id:uid(),name:'Day 1',rows:[newRow(k,weeks)]}]]));
export const runRows=plan=>KINDS.flatMap(k=>plan.run[k].flatMap(d=>d.rows));
// `id` makes ids unique across the plan; `str` trims to a length.
export function normalizeRuns(raw,weeks,{id,str}){
  const blank=newRuns(weeks);
  return Object.fromEntries(KINDS.map(k=>[k,!Array.isArray(raw?.[k])?blank[k]:raw[k].slice(0,14).map((d,i)=>({id:id(d?.id),name:str(d?.name,60)||`Day ${i+1}`,
    rows:(Array.isArray(d?.rows)?d.rows:[]).slice(0,60).map(r=>{
      const goal=goalOf(k,r?.goal);
      return {id:id(r?.id),name:str(r?.name,100),goal:goal.id,unit:Object.hasOwn(UNITS,r?.unit)?r.unit:goal.unit,basis:k==='speed'?'speed':Object.hasOwn(BASIS,r?.basis)?r.basis:goal.basis,
        cells:Array.from({length:weeks},(_,w)=>Object.fromEntries(FIELDS.map(f=>[f,str(r?.cells?.[w]?.[f],40)])))};})}))]));
}

// ── Reading ──
const NUM='\\d+(?:\\.\\d+)?',RANGE=`(${NUM})(?:\\s*-\\s*(${NUM}))?`;
const mid=(a,b)=>b===undefined?Number(a):(Number(a)+Number(b))/2;
const TO_M={yd:.9144,m:1,km:1000,mi:1609.344,ft:.3048},TO_S={s:1,min:60};
const unitOf=u=>({yds:'yd',yard:'yd',yards:'yd',meters:'m',sec:'s',secs:'s',mins:'min'}[u]||u);
function count(s,each){
  const m=s.trim().match(new RegExp(`^${RANGE}\\s*(ea|each|e|/side|/leg)?$`,'i'));
  return m&&mid(m[1],m[2])>0&&(each||!m[3])?mid(m[1],m[2])*(m[3]?2:1):null;
}
export function readWork(text,unit){
  let s=text.trim().toLowerCase();const out={dist:null,secs:null};if(!s)return out;
  const sum=new RegExp(`^(${NUM}(?:\\s*\\+\\s*${NUM})*)(?:\\s*-\\s*(${NUM}))?\\s*(yds?|yards?|meters|m|km|mi|ft|secs?|s|mins?)?(?![a-z])[\\s,/]*`),clock=/^(\d+):([0-5]\d)[\s,/]*/;
  while(s){
    let m=s.match(clock),v,u;
    if(m){v=Number(m[1])*60+Number(m[2]);u='s';}
    else{
      m=s.match(sum);if(!m)return null;
      const a=m[1].split('+').reduce((t,x)=>t+Number(x),0);v=m[2]?(a+Number(m[2]))/2:a;u=unitOf(m[3]||unit||'yd');
    }
    if(!(v>0))return null;
    const k=TO_M[u]?'dist':'secs';if(out[k]!==null)return null;
    out[k]=v*(TO_M[u]||TO_S[u]);s=s.slice(m[0].length);
  }
  return out;
}
// Seconds between reps and between sets; null where it is words such as "walk back" or "HR 120".
export function readRest(text){
  const one=t=>{
    const s=t.trim().toLowerCase(),c=s.match(/^(\d+):([0-5]\d)$/);if(c)return Number(c[1])*60+Number(c[2]);
    const m=s.match(new RegExp(`^${RANGE}\\s*(secs?|s|mins?|m|"|')?$`));return m?mid(m[1],m[2])*(/^(m|')/.test(m[3]||'')?60:1):null;
  };
  const [a='',b='']=text.split('/');
  // "30/90s": the unit at the end covers both.
  const u=b.match(/[a-z'"]+\s*$/i)?.[0];
  return {reps:a.trim()?one(/^\s*[\d.\s-]+$/.test(a)&&u&&one(`1${u}`)!==null?a+u:a):null,sets:b.trim()?one(b):null};
}
export function readInt(text){
  const s=text.trim().toLowerCase();if(!s)return {v:null};if(/^(max|all[- ]?out)$/.test(s))return {v:null,max:true};
  const m=s.match(new RegExp(`^${RANGE}\\s*(%|bpm)?$`));return m?{v:mid(m[1],m[2])}:null;
}
// One row in one week. dist in meters, times in seconds; null = not known from what was typed.
export function cellStats(row,cell,plan){
  const t={filled:cellFilled(cell),bad:[],sets:0,reps:0,dist:null,work:null,total:null,contacts:0,drillReps:0,int:null,perRep:null,est:false};
  if(!t.filled)return t;
  const sets=cell.sets.trim()?count(cell.sets):1,reps=cell.reps.trim()?count(cell.reps,true):1,work=readWork(cell.work,row.unit),int=readInt(cell.int);
  if(sets===null)t.bad.push('sets');if(reps===null)t.bad.push('reps');if(!work)t.bad.push('work');if(!int)t.bad.push('int');
  if(!cell.sets.trim()&&!cell.reps.trim()&&!cell.work.trim())return t;
  if(sets===null||reps===null||!work)return t;
  const n=sets*reps,goal=goalOf(row.kind||kindOf(row),row.goal);t.sets=sets;t.reps=n;
  t.int=int?(int.max&&['speed','effort','hrmax'].includes(row.basis)?100:int.v):null;
  let {dist,secs}=work;
  // % of maximal aerobic speed plus a team MAS turns time into distance and back.
  if(row.basis==='mas'&&plan.mas&&t.int&&(dist===null)!==(secs===null)){const v=plan.mas*t.int/100;if(dist===null)dist=v*secs;else secs=dist/v;t.est=true;}
  t.perRep=dist;if(dist!==null)t.dist=dist*n;
  if(secs!==null){
    t.work=secs*n;const r=readRest(cell.rest),gaps=sets*(reps-1),last=r.sets??(cell.rest.includes('/')?null:r.reps);
    if(!(gaps>0&&r.reps===null)&&!(sets>1&&last===null))t.total=t.work+(gaps>0?gaps*r.reps:0)+(sets>1?(sets-1)*last:0);
  }
  if(goal.plyo&&dist===null&&secs===null){if(!isThrow(row.name))t.contacts=n;}
  else if(dist===null&&secs===null)t.drillReps=n;
  return t;
}
const kindOf=row=>goalsOf('cond').some(g=>g.id===row.goal)?'cond':'speed';

// ── Weekly volume ──
export const FAST=95;
const add=(o,k,v)=>{o[k]=(o[k]||0)+v;};
export function runTotals(plan,kind){
  return plan.weeks.map((_,w)=>{
    const t={contacts:0,drillReps:0,fast:0,intDist:0,intSum:0,dist:0,work:0,total:0,untimed:0,bad:0,goalDist:{},goalWork:{}};
    for(const d of plan.run[kind])for(const r of d.rows){
      const c=cellStats(r,r.cells[w],plan);if(!c.filled)continue;
      if(c.bad.length)t.bad++;
      const plyo=goalOf(kind,r.goal).plyo;
      t.contacts+=c.contacts;t.drillReps+=c.drillReps;
      if(c.dist!==null){
        add(t.goalDist,plyo?'plyo':r.goal,c.dist);
        if(!plyo){t.dist+=c.dist;if(c.int!==null&&r.goal!=='tech'){t.intDist+=c.dist;t.intSum+=c.dist*c.int;if(c.int>=FAST)t.fast+=c.dist;}}
      }
      if(c.work!==null){t.work+=c.work;add(t.goalWork,r.goal,c.work);if(c.total!==null)t.total+=c.total;else t.untimed++;}
      else if(c.reps)t.untimed++;
    }
    return t;
  });
}

// ── Week to week ──
const clean=n=>String(Math.round(n*100)/100);
const bump=(s,by,lo,hi=1e6)=>s.replace(new RegExp(`^(\\s*)${RANGE}`),(_,sp,a,b)=>[a,b].filter(x=>x!==undefined).map(x=>clean(Math.min(hi,Math.max(lo,Number(x)+by)))).join('-'));
export const secsText=s=>s<120||s%30?s>=120?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:`${clean(s)}s`:`${clean(s/60)}min`;
export function progressCell(cell,row,{sets=0,reps=0,work=0,int=0,rest=0}={}){
  const c={...cell};
  if(sets&&c.sets.trim())c.sets=bump(c.sets,sets,1);
  if(reps&&c.reps.trim())c.reps=bump(c.reps,reps,1);
  if(work&&c.work.trim()&&!/^\d+:/.test(c.work))c.work=bump(c.work,work,1);
  if(int&&c.int.trim())c.int=bump(c.int,int,1,{speed:100,effort:100,hrmax:100,rpe:10}[row.basis]||250);
  if(rest&&c.rest.trim()){const r=readRest(c.rest),parts=c.rest.split('/');if(r.reps!==null){parts[0]=secsText(Math.max(5,r.reps+rest));c.rest=parts.join('/');}}
  return c;
}
// Deload: about 60% of the sets (or of the reps when there is one set) at the same speed and rest.
export function deloadCell(cell){
  const c={...cell},n=count(c.sets),k=n>1?'sets':'reps',less=x=>clean(Math.max(1,Math.round(Number(x)*.6)));
  c[k]=c[k].replace(/\d+(?:\.\d+)?/g,less);return c;
}
export function progressRow(row,weeks,from,step){
  const out=row.cells.map(c=>({...c}));let base=out[from];
  for(let w=from+1;w<weeks.length;w++)out[w]=weeks[w].type==='deload'?deloadCell(base):{...(base=progressCell(base,row,step))};
  return out;
}
export const copyAcross=row=>{const i=row.cells.findIndex(cellFilled);return i<0?row.cells:row.cells.map((c,w)=>w>i?{...row.cells[i]}:c);};

// ── In words ──
const withUnit=(s,u)=>/^[\d.\s+-]+$/.test(s)&&u?`${s} ${u}`:s;
export const workText=(cell,row)=>withUnit(cell.work.trim(),row.unit||'yd');
export function intText(cell,row){
  const s=cell.int.trim();if(!s)return '';if(!/^[\d.\s%-]+$/.test(s))return s;
  const n=s.replace(/%/g,'').trim();return {speed:`${n}% speed`,effort:`${n}% effort`,mas:`${n}% MAS`,hrmax:`${n}% max HR`,hr:`HR ${n}`,rpe:`RPE ${n}`}[row.basis];
}
export function restText(cell){
  const s=cell.rest.trim();if(!s)return '';const [a,b]=s.split('/').map(x=>/^[\d.\s-]+$/.test(x)?`${x.trim()}s`:x.trim());
  // Words such as "full" or "walk back" may contain a slash; only timed pairs are split up.
  return b&&readRest(s).sets!==null?`${a?`${a} rest, `:''}${b} between sets`:readRest(s).reps!==null&&!b?`${a} rest`:`rest: ${s}`;
}
// The rows of one week for the TeamBuildr page.
export function tbRuns(plan,w,kind,title=d=>d.name){
  return plan.run[kind].map((d,i)=>({name:title(d,i),kind,exercises:d.rows.filter(r=>cellFilled(r.cells[w])).map(r=>{
    const c=r.cells[w],st=cellStats(r,c,plan),work=workText(c,r),sets=c.sets.trim(),reps=c.reps.trim();
    const pace=st.est&&st.perRep&&readWork(c.work,r.unit).dist===null?`about ${Math.round(st.perRep/(plan.dist==='m'?1:TO_M.yd))} ${plan.dist} per rep`:'';
    const notes=[intText(c,r),restText(c),pace].filter(Boolean).join('; ');
    return {id:r.id,name:r.name||'Unnamed drill',sets,reps,work,notes,line:[[sets,reps,work].filter(Boolean).join(' x '),notes].filter(Boolean).join('; '),unread:st.bad.length?st.bad.map(k=>`${k}: ${c[k]}`).join(', '):''};
  })})).filter(d=>d.exercises.length);
}
export const distText=(m,unit)=>`${Math.round(m/(unit==='m'?1:TO_M.yd)).toLocaleString('en-US')} ${unit}`;
export const minText=s=>s<60?`${Math.round(s)} s`:`${Math.round(s/6)/10} min`;
