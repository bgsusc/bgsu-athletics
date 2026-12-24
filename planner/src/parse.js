// Whiteboard shorthand <-> set groups. A cell is plain text; groups are separated by a new
// line, comma or semicolon. Examples: 5x5 @75   5/3/1+ @75/85/95%TM   3x8/side @50lb
// 4x6 @RPE8   3x5 @70-75%   10+ @100%10RM   3x30s   3x10 @BW   5x3 @80 (3s eccentric)
// Anything that cannot be read is returned as an error, never guessed.
const NUM='\\d+(?:\\.\\d+)?';
const REP=`(?:amrap|max|\\d+(?:-\\d+)?\\+?)`;
const HEAD=new RegExp(`^(?:(\\d+)\\s*(?:x|sets?\\s*(?:of|x)?)\\s*)?(${REP}(?:/${REP})*)\\s*(reps?|secs?|s|mins?|yds?|yards?|m|ft)?\\s*(/\\s*(?:side|leg|arm|s)|per\\s+(?:side|leg|arm)|each(?:\\s+(?:side|leg|arm))?|ea|e/s)?$`);
const LOADS=new RegExp(`^(${NUM}(?:-${NUM}|(?:/${NUM})*))\\s*(%|lbs?|#|kgs?)?\\s*(?:of\\s+)?(tm|e?1rm|\\d+rm)?$`);
export const MAX_SETS=30;

export function splitGroups(text){
  const out=[];let depth=0,cur='';
  for(const c of String(text)){
    if(c==='(')depth++;
    if(c===')')depth=Math.max(0,depth-1);
    if(c==='\n'||(!depth&&(c===','||c===';'))){out.push(cur);cur='';if(c==='\n')depth=0;}else cur+=c;
  }
  out.push(cur);
  return out.map(s=>s.trim()).filter(Boolean);
}
function parseLoad(s){
  let m;
  if((m=s.match(new RegExp(`^(?:rpe\\s*(${NUM})(?:-(${NUM}))?|(${NUM})(?:-(${NUM}))?\\s*rpe)$`)))){
    const v=[m[1]??m[3],m[2]??m[4]].filter(x=>x!==undefined).map(Number);
    return v.every(x=>x>=1&&x<=10)?{kind:'rpe',values:[v]}:null;
  }
  if((m=s.match(new RegExp(`^(?:rir\\s*(${NUM})|(${NUM})\\s*rir)$`)))){
    const v=Number(m[1]??m[2]);return v<=9?{kind:'rpe',values:[[10-v]]}:null;
  }
  if((m=s.match(/^bw(?:\s*\+\s*\d+(?:\.\d+)?\s*(?:lbs?|#|kgs?)?)?$/)))return {kind:'bw',values:[[0]],raw:s};
  if(!(m=s.match(LOADS)))return null;
  const values=m[1].split('/').map(v=>v.split('-').map(Number));
  let unit=m[2]?(m[2]==='%'?'%':/^kg/.test(m[2])?'kg':'lb'):null;
  const basis=m[3]?m[3].replace(/^e/,''):null;
  if(unit&&unit!=='%'&&basis)return null;
  // Bare number: a percentage up to 120, otherwise a weight in the plan's unit.
  if(!unit)unit=basis||Math.max(...values.flat())<=120?'%':'plan';
  if(unit==='%'){
    if(values.flat().some(v=>v<=0||v>150))return null;
    return {kind:'pct',values,basis:basis&&basis!=='1rm'?basis:null};
  }
  return {kind:'load',values,unit};
}
const parseRep=r=>r==='amrap'||r==='max'?{lo:null,hi:null,plus:true}
  :{lo:parseInt(r,10),hi:r.includes('-')?parseInt(r.split('-')[1],10):parseInt(r,10),plus:r.endsWith('+')};

export function parseGroup(source){
  let note='';
  const body=source.replace(/\(([^)]*)\)?/g,(_,n)=>{note=[note,n.trim()].filter(Boolean).join('; ');return ' ';})
    .toLowerCase().replace(/[×*]/g,'x').replace(/[–—]/g,'-').replace(/\s*([-/+])\s*/g,'$1').replace(/\s+/g,' ').trim();
  let head=body,loadText=null;
  const at=body.indexOf('@');
  if(at>=0){head=body.slice(0,at).trim();loadText=body.slice(at+1).trim();}
  else{
    // "5x5 75%", "5x5 225lb", "4x6 rpe8": the load may follow without "@" when its unit is written.
    const m=body.match(new RegExp(`^(.+?)\\s+((?:rpe|rir)\\s*\\S+|\\S+\\s*(?:rpe|rir)|bw\\S*|${NUM}[-/\\d.]*\\s*(?:%|lbs?|#|kgs?)\\s*(?:tm|e?1rm|\\d+rm)?)$`));
    if(m){head=m[1];loadText=m[2];}
  }
  const h=head.match(HEAD);
  if(!h)return null;
  const load=loadText===null?null:parseLoad(loadText);
  if(loadText!==null&&!load)return null;
  const reps=h[2].split('/').map(parseRep),loads=load?load.values:[];
  if(reps.some(r=>r.lo===0||(r.hi!==null&&r.hi<r.lo)))return null;
  const count=h[1]?Number(h[1]):Math.max(reps.length,loads.length,1);
  if(count<1||count>MAX_SETS||(reps.length>1&&reps.length!==count)||(loads.length>1&&loads.length!==count))return null;
  const u=h[3]||'';
  const measure=!u||/^rep/.test(u)?'reps':/^s/.test(u)?'sec':/^min/.test(u)?'min':/^y/.test(u)?'yd':u;
  return {count,explicit:!!h[1],reps,measure,each:!!h[4],load,note};
}
export function parseCell(text){
  const groups=[],errors=[];
  for(const source of splitGroups(text)){
    const g=parseGroup(source);
    if(g)groups.push(g);else errors.push(source);
  }
  return {groups,errors};
}
// One entry per set, in order.
export function expandSets(groups){
  return groups.flatMap(g=>Array.from({length:g.count},(_,i)=>({
    rep:g.reps[g.reps.length>1?i:0],measure:g.measure,each:g.each,note:g.note,
    load:g.load?{...g.load,value:g.load.values[g.load.values.length>1?i:0]}:null})));
}
const num=v=>String(Math.round(v*100)/100);
export function formatRep(r,measure='reps',each=false){
  const base=r.lo===null?'AMRAP':(r.lo===r.hi?`${r.lo}`:`${r.lo}-${r.hi}`)+(r.plus?'+':'');
  const u={reps:'',sec:'s',min:'min',yd:'yd',m:'m',ft:'ft'}[measure];
  return base+u+(each?'/side':'');
}
export function formatLoad(load,values=load.values){
  const list=values.map(v=>v.map(num).join('-')).join('/');
  if(load.kind==='rpe')return `RPE${list}`;
  if(load.kind==='bw')return load.raw.toUpperCase();
  if(load.kind==='load')return list+(load.unit==='plan'?'':load.unit);
  return `${list}%${load.basis?load.basis.toUpperCase():''}`;
}
export function formatGroup(g){
  const reps=g.reps.map(r=>formatRep(r)).join('/')+formatRep({lo:0,hi:0},g.measure,g.each).slice(1);
  const single=g.count===1||(g.reps.length===g.count&&g.reps.length>1);
  const head=single&&!(g.explicit&&g.count===1)?reps:`${g.count}x${reps}`;
  return head+(g.load?` @${formatLoad(g.load)}`:'')+(g.note?` (${g.note})`:'');
}
