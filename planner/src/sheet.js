// Entry sheet: every set of one week written out, for typing into TeamBuildr. Percentages are
// converted to %1RM (a 5/3/1 set of 85% of a 90% training max is listed as 76.5%).
import {cellTotals} from './metrics.js';
import {formatRep,formatLoad} from './parse.js';

// Every day is numbered. A day with its own name, such as Monday or Upper, reads "Day 2: Upper".
export const dayNumber=(name,i)=>/^day\s*\d/i.test(name.trim())?'':`Day ${i+1}`;
export const dayTitle=(d,i)=>[dayNumber(d.name,i),d.name].filter(Boolean).join(': ');
export const pctText=p=>`${Math.round(p*1000)/10}%`;
// `all` keeps exercises with nothing planned that week, so weeks line up side by side.
export function sheetWeek(plan,w,all=false){
  return plan.days.map((d,i)=>({name:dayTitle(d,i),exercises:d.exercises.map(e=>{
    const t=cellTotals(e.cells[w]||'',plan,e);
    return {tag:e.tag,name:e.name||'Unnamed exercise',unread:t.errors?e.cells[w]:'',sets:t.resolved.map((s,i)=>({n:i+1,reps:formatRep(s.rep,s.measure,s.each),
      pct:s.pct!==null&&!s.estimated&&s.load?.kind==='pct'?pctText(s.pct):'',
      weight:s.weight!==null?`${Math.round(s.weight*10)/10} ${plan.unit}${s.estimated?' est.':''}`:'',
      other:s.load&&['rpe','bw'].includes(s.load.kind)?formatLoad(s.load,[s.load.value]):'',note:s.note}))};
  }).filter(e=>all||e.sets.length||e.unread)}));
}
// Neighbouring sets that are the same become one line: 5 x 10.
export function groupSets(sets){
  const out=[];
  for(const {n,...s} of sets){
    const last=out.at(-1);
    if(last&&Object.keys(s).every(k=>last[k]===s[k]))last.count++;else out.push({...s,count:1});
  }
  return out;
}
// Text cells starting with = + - @ are prefixed so a spreadsheet does not run them as formulas.
export const csv=v=>{let s=String(v);if(/^[=+\-@\t]/.test(s))s=`'${s}`;return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};
export function planCsv(plan){
  const rows=[['Week','Day','Order','Exercise','Set','Reps','% of 1RM','Weight','RPE / BW','Notes']];
  plan.weeks.forEach((wk,w)=>sheetWeek(plan,w).forEach(d=>d.exercises.forEach(e=>{
    e.sets.forEach(s=>rows.push([wk.label,d.name,e.tag,e.name,s.n,s.reps,s.pct,s.weight,s.other,s.note]));
    if(e.unread)rows.push([wk.label,d.name,e.tag,e.name,'','','','','',`Check this cell: ${e.unread}`]);
  })));
  return rows.map(r=>r.map(csv).join(',')).join('\r\n');
}
