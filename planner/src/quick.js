// The Quick plan grid: a cell's shorthand as lines of sets / reps / %, and back to shorthand.
import {splitGroups,parseGroup,expandSets,formatRep,formatLoad} from './parse.js';

const loadText=l=>{
  if(!l)return '';
  const t=formatLoad(l,[l.value]);
  return l.kind==='pct'?t.replace(/%(?=\d)/,'% ').replace(/%(?=TM|$)/,l.basis?' ':''):t;
};
// Unreadable or half-typed text comes back as the coach typed it, so nothing is lost.
function rawLine(s){
  const m=s.match(/^(?:(\d+)x)?([^@()]*?)\s*(?:@\s*([^()]*?))?\s*(?:\(([^)]*)\)?)?$/);
  return m?{sets:m[1]||'',reps:m[2]==='?'?'':m[2],pct:m[3]||'',note:m[4]||''}:{sets:'',reps:s,pct:'',note:''};
}
export function linesOf(cell){
  const out=[];
  for(const source of splitGroups(cell)){
    const g=parseGroup(source);
    if(!g){out.push(rawLine(source));continue;}
    let last=null;
    for(const s of expandSets([g])){
      const line={reps:formatRep(s.rep,s.measure,s.each),pct:loadText(s.load),note:s.note};
      if(last&&last.reps===line.reps&&last.pct===line.pct)last.sets++;
      else out.push(last={sets:1,...line});
    }
  }
  return out.map(l=>({...l,sets:String(l.sets)}));
}
const clean=v=>String(v??'').replace(/\s*[,;]\s*/g,'/').replace(/[@()\n]/g,' ').trim();
const LIST=/^\d+\+?(\/\d+\+?)+$/;
export function lineText({sets,reps,pct,note}){
  let n=String(sets??'').replace(/\D/g,'');const r=clean(reps),p=clean(pct);
  if(!n&&!r&&!p)return '';
  // "3 sets" of "5/3/1" is one rep number per set.
  if(LIST.test(r)&&n)n='';
  return `${n?`${n}x`:''}${r||'?'}${p?` @${p}`:''}${note?` (${note})`:''}`;
}
// "75/85/95 TM" typed beside the first of three lines fills the % of all three. Null when it does not fit.
export function spreadPct(lines,at){
  const m=clean(lines[at]?.pct).match(/^(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)+)\s*%?\s*(tm|\d+rm)?$/i);if(!m)return null;
  const v=m[1].split('/'),below=lines.slice(at+1,at+v.length);
  if(below.length!==v.length-1||below.some(l=>!l?.reps||l.pct)||!/^1?$/.test(lines[at].sets??''))return null;
  return lines.map((l,i)=>i>=at&&i<at+v.length?{...l,pct:v[i-at]+(m[2]?` ${m[2].toUpperCase()}`:'')}:l);
}
// Ramping single sets go back to one tidy group: 5/3/1+ @75/85/95%TM.
export function cellOf(lines){
  const out=[];let run=[];
  const flush=()=>{
    if(run.length>1)out.push(`${run.map(x=>x.reps).join('/')} @${run.map(x=>x.v).join('/')}%${run[0].basis}`);
    else if(run.length)out.push(run[0].text);
    run=[];
  };
  for(const l of lines){
    const text=lineText(l);if(!text)continue;
    const reps=clean(l.reps),m=clean(l.pct).match(/^(\d+(?:\.\d+)?)\s*(%?)\s*(tm|\d+rm)?$/i);
    const single=/^1?$/.test(String(l.sets??'').trim())&&!l.note&&/^\d+\+?$/.test(reps)&&m&&(m[2]||m[3]||Number(m[1])<=120);
    if(!single){flush();out.push(text);continue;}
    const item={reps,v:m[1],basis:(m[3]||'').toUpperCase(),text};
    if(run.length&&run[0].basis!==item.basis)flush();
    run.push(item);
  }
  flush();
  return out.join('\n');
}
