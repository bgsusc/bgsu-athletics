// Volume, intensity and week-to-week change. Definitions (also shown in the app's Help):
//   volume load      = sets x reps x weight (needs a max for % work, or a typed weight)
//   relative volume  = sum of reps x %1RM (needs no max; comparable across athletes)
//   average intensity= rep-weighted average %1RM
// Rep ranges use the midpoint, AMRAP sets the written minimum, per-side work counts both sides.
import {parseCell,expandSets} from './parse.js';

// Approximate %1RM for a given rep max. Used for "%6RM" style loads and to estimate RPE sets.
const RM=[[1,1],[2,.95],[3,.93],[4,.9],[5,.87],[6,.85],[7,.83],[8,.8],[9,.77],[10,.75],[11,.7],[12,.67],[15,.65],[20,.6],[30,.5]];
export function rmFactor(reps){
  if(reps<=1)return 1;
  for(let i=1;i<RM.length;i++)if(reps<=RM[i][0]){
    const [a,fa]=RM[i-1],[b,fb]=RM[i];return fa+(fb-fa)*(reps-a)/(b-a);
  }
  return .5;
}
const KG=2.20462262;
export const convert=(v,from,to)=>from===to?v:from==='kg'?v*KG:v/KG;
export const roundTo=(v,step)=>step>0?Math.round(v/step)*step:v;
const mid=v=>v.reduce((a,b)=>a+b,0)/v.length;

export function basisFactor(basis,plan){
  if(!basis)return 1;
  if(basis==='tm')return (plan.tm||90)/100;
  return rmFactor(parseInt(basis,10));
}
export function liftMax(plan,exercise){
  const v=Number(plan.lifts.find(l=>l.id===exercise.lift)?.max);
  return v>0?v:null;
}
export function resolveSet(set,plan,max){
  const {rep,load,measure}=set;
  const counted=measure==='reps'&&rep.lo!==null;
  const reps=counted?(rep.lo+rep.hi)/2*(set.each?2:1):null;
  let pct=null,weight=null,estimated=false;
  if(load?.kind==='pct')pct=mid(load.value)/100*basisFactor(load.basis,plan);
  else if(load?.kind==='rpe'&&counted&&max){pct=rmFactor((rep.lo+rep.hi)/2+10-mid(load.value));estimated=true;}
  if(pct!==null&&max)weight=roundTo(max*pct,plan.round);
  if(load?.kind==='load'){
    weight=mid(load.value.map(v=>convert(v,load.unit==='plan'?plan.unit:load.unit,plan.unit)));
    if(max)pct=weight/max;
  }
  return {...set,reps,pct,weight,estimated};
}
export const emptyTotals=()=>({sets:0,reps:0,vl:0,rel:0,pctReps:0,peak:0,unloaded:0,estimated:0,errors:0});
export function cellTotals(text,plan,exercise){
  const {groups,errors}=parseCell(text),t=emptyTotals(),max=liftMax(plan,exercise);
  t.errors=errors.length;
  t.resolved=expandSets(groups).map(s=>resolveSet(s,plan,max));
  for(const s of t.resolved){
    t.sets++;
    if(s.reps!==null)t.reps+=s.reps;
    if(s.reps!==null&&s.weight!==null)t.vl+=s.reps*s.weight;else t.unloaded++;
    if(s.reps!==null&&s.pct!==null){t.rel+=s.reps*s.pct*100;t.pctReps+=s.reps;}
    if(s.pct!==null)t.peak=Math.max(t.peak,s.pct);
    if(s.estimated)t.estimated++;
  }
  return t;
}
export function addTotals(a,b){
  for(const k of ['sets','reps','vl','rel','pctReps','unloaded','estimated','errors'])a[k]+=b[k];
  a.peak=Math.max(a.peak,b.peak);
  return a;
}
export const avgIntensity=t=>t.pctReps?t.rel/t.pctReps:null;
export const METRICS={
  vl:{label:'Volume load',get:t=>t.vl},
  rel:{label:'Relative volume',get:t=>t.rel},
  reps:{label:'Total reps',get:t=>t.reps},
  sets:{label:'Total sets',get:t=>t.sets},
};
// scope: 'all' | 'day:<id>' | 'cat:<name>' | 'ex:<id>'
export function inScope(scope,day,ex){
  if(scope==='all')return true;
  const i=scope.indexOf(':'),kind=scope.slice(0,i),v=scope.slice(i+1);
  return kind==='day'?day.id===v:kind==='cat'?ex.category===v:ex.id===v;
}
export function weekTotals(plan,scope='all'){
  return plan.weeks.map((_,w)=>{
    const t=emptyTotals();
    for(const d of plan.days)for(const e of d.exercises)if(inScope(scope,d,e))addTotals(t,cellTotals(e.cells[w]||'',plan,e));
    return t;
  });
}
// A deload is compared with the week before it; the week after a deload is compared with the
// last loading week, so the rebound is not mistaken for overload.
export function compareIndex(weeks,w){
  if(w<=0)return -1;
  if(weeks[w].type==='deload')return w-1;
  for(let i=w-1;i>=0;i--)if(weeks[i].type!=='deload')return i;
  return -1;
}
export const change=(now,before)=>before>0&&now>0?(now-before)/before*100:null;
// 'jump' only for planned loading weeks: rises above the plan's threshold.
export const isJump=(pct,plan,w)=>pct!==null&&plan.weeks[w].type!=='deload'&&pct>plan.jump;
