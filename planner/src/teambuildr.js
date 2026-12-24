// One exercise in one week, written the way TeamBuildr's Build screen takes it: a set count,
// comma-separated reps (4-6 and 5+ are accepted, A = as many as possible) and % of a tracked 1RM.
// What does not fit those boxes (weight, RPE, each side, coaching notes) goes to Notes.
import {cellTotals} from './metrics.js';
import {formatRep,formatLoad} from './parse.js';
import {csv,dayTitle} from './sheet.js';
import {tbRuns} from './running.js';

const list=v=>!v.some(Boolean)?'':v.every(x=>x===v[0])?v[0]:v.join(',');
export function tbWeek(plan,w,whole=false){
  const step=whole?1:0.5,round=p=>String(Math.round(p*100/step)*step);
  return plan.days.map((d,i)=>({name:dayTitle(d,i),exercises:d.exercises.map(e=>{
    const text=e.cells[w]||'',t=cellTotals(text,plan,e),sets=t.resolved;
    const reps=sets.map(s=>s.rep.lo===null?'A':formatRep(s.rep,s.measure));
    const pct=sets.map(s=>s.load?.kind==='pct'&&s.pct!==null?round(s.pct):'');
    const other=list(sets.map(s=>s.load&&s.load.kind!=='pct'?formatLoad(s.load,[s.load.value])+(s.load.unit==='plan'?` ${plan.unit}`:''):''));
    const notes=[other,sets.some(s=>s.each)?'each side':'',...new Set(sets.map(s=>s.note).filter(Boolean))].filter(Boolean).join('; ');
    return {id:e.id,tag:e.tag,name:e.name||'Unnamed exercise',sets:sets.length?String(sets.length):'',reps:list(reps),pct:list(pct),
      max:pct.some(Boolean)?plan.lifts.find(l=>l.id===e.lift)?.name||'':'',notes,unread:t.errors?text:''};
  }).filter(e=>e.sets||e.unread)})).filter(d=>d.exercises.length);
}
// One week in the order it is trained: each day's lifts, then its speed work and conditioning.
export function tbDays(plan,w,whole){
  const label={lift:'',speed:' speed',cond:' conditioning'},order=['lift','speed','cond'];
  const all=[...tbWeek(plan,w,whole).map(d=>({...d,kind:''})),...['speed','cond'].flatMap(k=>tbRuns(plan,w,k,dayTitle))];
  const num=d=>Number(d.name.match(/^day\s*(\d+)/i)?.[1])||99;
  return all.map(d=>({...d,title:d.name+label[d.kind||'lift']})).sort((a,b)=>num(a)-num(b)||order.indexOf(a.kind||'lift')-order.indexOf(b.kind||'lift'));
}
export function tbCsv(plan,whole){
  const rows=[['Week','Day','Order','Exercise','Sets','Reps','% of 1RM','Max','Distance / time','Notes']];
  plan.weeks.forEach((wk,w)=>tbDays(plan,w,whole).forEach(d=>d.exercises.forEach(e=>rows.push([wk.label,d.title,e.tag||'',e.name,e.sets,e.reps,e.pct||'',e.max||'',e.work||'',[e.notes,e.unread&&`Check this cell: ${e.unread}`].filter(Boolean).join('; ')]))));
  return rows.map(r=>r.map(csv).join(',')).join('\r\n');
}
