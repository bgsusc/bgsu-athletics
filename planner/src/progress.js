// Fill an exercise's later weeks from one starting week.
import {parseCell,formatGroup,MAX_SETS} from './parse.js';

const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export function progressText(text,{intensity=0,weight=0,reps=0,sets=0}={}){
  const {groups,errors}=parseCell(text);
  if(errors.length)return text;
  return groups.map(g=>{
    const n={...g};
    if(reps)n.reps=g.reps.map(r=>r.lo===null?r:{...r,lo:Math.max(1,r.lo+reps),hi:Math.max(1,r.hi+reps)});
    if(g.load?.kind==='pct'&&intensity)n.load={...g.load,values:g.load.values.map(v=>v.map(x=>clamp(x+intensity,1,150)))};
    if(g.load?.kind==='load'&&weight)n.load={...g.load,values:g.load.values.map(v=>v.map(x=>Math.max(0,x+weight)))};
    // Sets only change on straight sets; a listed ramp such as 5/3/1 keeps its shape.
    if(sets&&g.reps.length===1&&(!g.load||g.load.values.length===1)&&(g.count>1||g.explicit)){n.count=clamp(g.count+sets,1,MAX_SETS);n.explicit=true;}
    return formatGroup(n);
  }).join('\n');
}
// Deload: about 60% of the sets on straight work, and lighter percentages. Reps stay the same.
export function deloadText(text,drop=15){
  const {groups,errors}=parseCell(text);
  if(errors.length)return text;
  return groups.map(g=>{
    const n={...g,reps:g.reps.map(r=>({...r,plus:r.lo===null?r.plus:false}))};
    if(g.reps.length===1&&(!g.load||g.load.values.length===1)&&g.count>1){n.count=Math.max(1,Math.round(g.count*.6));n.explicit=true;}
    if(g.load?.kind==='pct')n.load={...g.load,values:g.load.values.map(v=>v.map(x=>Math.max(1,x-drop)))};
    if(g.load?.kind==='rpe')n.load={...g.load,values:g.load.values.map(v=>v.map(x=>Math.max(1,x-2)))};
    return formatGroup(n);
  }).join('\n');
}
// Each step builds on the last loading week, so a deload in the middle does not reset progress.
export function fillRight(cells,weeks,from,step,drop){
  const out=cells.slice();let base=cells[from]||'';
  for(let w=from+1;w<weeks.length;w++){
    if(weeks[w].type==='deload')out[w]=deloadText(base,drop);
    else out[w]=base=progressText(base,step);
  }
  return out;
}
