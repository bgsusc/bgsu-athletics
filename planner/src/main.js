import './styles.css';
import {cellTotals,weekTotals,avgIntensity,METRICS,compareIndex,change,isJump} from './metrics.js';
import {parseGroup} from './parse.js';
import {linesOf,cellOf,lineText,spreadPct} from './quick.js';
import {tbDays,tbCsv} from './teambuildr.js';
import {createRunView} from './run-view.js';
import {runRows,cellFilled,blankCell} from './running.js';
import {COMMON,LIBRARY,plainName,searchLibrary} from './exercises.js';
import {fillRight} from './progress.js';
import {PRESETS,SPLITS,APRE_TABLE} from './presets.js';
import {CATEGORIES,WEEK_TYPES,EXERCISES,MAX_WEEKS,uid,newExercise,newPlan,normalizePlan,createStore,applyPreset,addWeek,planFromPreset,hasContent} from './store.js';
import {sheetWeek,planCsv,pctText,groupSets,dayNumber,dayTitle} from './sheet.js';

const app=document.getElementById('planner-app');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('en-US');
const opt=(v,label,cur)=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(label)}</option>`;
const $=(s,r=document)=>r.querySelector(s);

const store=createStore(localStorage);
let plan=(store.last()&&store.get(store.last()))||store.get(store.list()[0]?.id)||null;
const firstVisit=!plan;
// The simplest starting point: four weeks, one main lift a day, no sets yet.
function starter(name){
  const p=newPlan({name,weeks:4,days:0});
  p.days=SPLITS[0].days.map(([day,lifts])=>({id:uid(),name:day,exercises:[newExercise(lifts[0],4)]}));return p;
}
if(!plan)plan=starter('My mesocycle');
const ui={view:'quick',tbWeek:0,whole:'',extra:{},folded:{},scope:'all',metric:'vl',week:'r0',settings:false,fresh:''};
let undo=[],redo=[],lastKey=null,lastJson=JSON.stringify(plan),saveError='';

// ── Editing, saving, undo ──
function persist(){
  try{plan.updated=Date.now();store.save(plan);saveError='';}
  catch{saveError='Not saved: this browser is blocking or out of storage. Use Export to keep a copy.';}
  const s=$('#save-state');if(s){s.textContent=saveError||'Saved';s.classList.toggle('bad',!!saveError);}
}
// Call after changing `plan`. Repeated edits of the same field (key) are one undo step.
function touched(key=null){
  if(key===null||key!==lastKey){undo.push(lastJson);if(undo.length>100)undo.shift();}
  redo=[];ui.fresh='';lastKey=key;persist();lastJson=JSON.stringify(plan);
  $('#undo').disabled=false;$('#redo').disabled=true;
}
function edit(fn){fn();touched();render();}
function travel(from,to){
  if(!from.length)return;
  to.push(lastJson);plan=normalizePlan(JSON.parse(from.pop()));lastJson=JSON.stringify(plan);lastKey=null;persist();render();
}
function openPlan(p){plan=p;undo=[];redo=[];lastKey=null;lastJson=JSON.stringify(plan);ui.scope='all';ui.week='r0';ui.tbWeek=0;ui.fresh='';ui.extra={};ui.folded={};render();}
const find=id=>{for(const d of plan.days){const i=d.exercises.findIndex(e=>e.id===id);if(i>=0)return {day:d,i,ex:d.exercises[i]};}return null;};
const allPresets=()=>[...store.presets(),...PRESETS];

// ── Rendering ──
function weekDate(w){
  if(!plan.start)return '';
  const d=new Date(`${plan.start}T12:00:00`);d.setDate(d.getDate()+7*w);
  return d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
}
function deltaHtml(totals,w,get,{points=false,flag=false,unit=''}={}){
  const c=compareIndex(plan.weeks,w);if(c<0)return '';
  const now=get(totals[w]),before=get(totals[c]);
  if(points){
    if(now===null||before===null)return '';
    const d=Math.round((now-before)*10)/10;
    return `<span class="delta" title="Change from ${esc(plan.weeks[c].label)}${unit?'':', in percentage points'}">${d>0?'▲':d<0?'▼':'='}${d?` ${Math.abs(d)}${unit&&` ${unit}`}`:''}</span>`;
  }
  const p=change(now,before);if(p===null)return '';
  const r=Math.round(p),jump=flag&&isJump(p,plan,w);
  return `<span class="delta${jump?' jump':''}" title="Change from ${esc(plan.weeks[c].label)}${jump?`. Above your ${plan.jump}% limit`:''}">${jump?'⚠ ':''}${r>0?'▲':r<0?'▼':'='}${r?` ${Math.abs(r)}%`:''}</span>`;
}
const metricValue=t=>{const v=METRICS[ui.metric].get(t);return v?`${fmt(v)}${ui.metric==='vl'?` ${plan.unit}`:ui.metric==='rel'?'':` ${ui.metric}`}`:'—';};
function cellMeta(ex,w){
  const all=ex.cells.map(c=>cellTotals(c,plan,ex)),t=all[w];
  if(!t.sets&&!t.errors)return '';
  if(t.errors)return `<div class="cell-error" role="alert">⚠ Can’t read part of this. Try “4x6 @75”.</div>`;
  const weights=[...new Set(t.resolved.filter(s=>s.weight!==null).map(s=>`${s.estimated?'~':''}${Math.round(s.weight*10)/10}`))];
  const int=avgIntensity(t);
  return `${weights.length?`<div class="cell-weights">${esc(weights.join(' · '))} ${plan.unit}</div>`:''}
    <div class="cell-line"><span>${metricValue(t)}</span>${deltaHtml(all,w,METRICS[ui.metric].get,{flag:true})}</div>
    ${int!==null?`<div class="cell-line"><span>${Math.round(int*10)/10}% avg</span>${deltaHtml(all,w,avgIntensity,{points:true})}</div>`:''}`;
}
function summary(){
  const totals=weekTotals(plan,ui.scope),vals=totals.map(METRICS[ui.metric].get),top=Math.max(...vals,1);
  const ints=totals.map(avgIntensity),known=ints.filter(v=>v!==null);
  const lo=Math.max(0,Math.min(...known)-4),hi=Math.max(...known)+4;
  const y=v=>36-(v-lo)/(hi-lo||1)*30;
  return plan.weeks.map((wk,w)=>{
    const t=totals[w],v=ints[w],prev=ints[w-1],next=ints[w+1];
    const seg=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" vector-effect="non-scaling-stroke"/>`;
    const lines=v===null?'':(prev!=null?seg(0,(y(prev)+y(v))/2,50,y(v)):'')+(next!=null?seg(50,y(v),100,(y(next)+y(v))/2):'');
    const tip=`${wk.label}: ${t.sets} sets, ${fmt(t.reps)} reps, ${fmt(t.vl)} ${plan.unit} volume load, ${v===null?'no':`${Math.round(v*10)/10}%`} average intensity, ${t.peak?pctText(t.peak):'no'} peak`;
    return {vol:`<div class="bar-value"><b>${metricValue(t)}</b> ${deltaHtml(totals,w,METRICS[ui.metric].get,{flag:true})}</div><div class="bar-area" title="${esc(tip)}"><div class="bar ${wk.type}" style="height:${vals[w]/top*100}%"></div></div>`,
      int:`<div class="bar-value"><b>${v===null?'—':`${Math.round(v*10)/10}%`}</b> ${deltaHtml(totals,w,avgIntensity,{points:true})}</div><div class="line-area" title="${esc(tip)}">${v===null?'':`<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${lines}</svg><i class="dot" style="top:${y(v)/40*100}%"></i>`}</div>
        <div class="small">${t.sets} sets · ${fmt(t.reps)} reps${t.peak?` · peak ${pctText(t.peak)}`:''}</div>${t.unloaded&&ui.metric==='vl'?`<div class="small" title="Sets with no weight, such as bodyweight, timed, or % work without a max">${t.unloaded} not in volume</div>`:''}`};
  });
}
function scopeOptions(){
  const cats=CATEGORIES.filter(c=>plan.days.some(d=>d.exercises.some(e=>e.category===c&&e.name)));
  return opt('all','Whole week',ui.scope)
    +`<optgroup label="Lift group">${cats.map(c=>opt(`cat:${c}`,c,ui.scope)).join('')}</optgroup>`
    +`<optgroup label="Day">${plan.days.map(d=>opt(`day:${d.id}`,d.name,ui.scope)).join('')}</optgroup>`
    +`<optgroup label="Exercise">${plan.days.flatMap(d=>d.exercises.filter(e=>e.name).map(e=>opt(`ex:${e.id}`,`${e.name} (${d.name})`,ui.scope))).join('')}</optgroup>`;
}
function board(){
  const s=summary(),n=plan.weeks.length;
  return `<div class="board-wrap" tabindex="-1"><table class="board"><thead>
    <tr><th class="side corner">Exercise</th>${plan.weeks.map((w,i)=>`<th class="week ${w.type}"><input class="week-label" data-f="week-label" data-w="${i}" value="${esc(w.label)}" aria-label="Week ${i+1} name" maxlength="40">
      <div class="week-tools"><select data-f="week-type" data-w="${i}" aria-label="${esc(w.label)} type">${WEEK_TYPES.map(t=>opt(t,t[0].toUpperCase()+t.slice(1),w.type)).join('')}</select>
      ${weekMenu(w,i)}
      <span class="small" data-date="${i}">${weekDate(i)}</span></div></th>`).join('')}<th class="add-week">${n<MAX_WEEKS?'<button type="button" data-act="add-week">+ Week</button>':''}</th></tr>
    ${sumRows(s,plan.weeks.map((_,i)=>i),'<td></td>')}</thead>
    ${plan.days.map((d,di)=>`<tbody data-day="${d.id}"><tr class="day"><th class="side" colspan="${n+2}">${dayHead(d,di)}</th></tr>
      ${d.exercises.map((e,ei)=>exerciseRow(d,e,ei)).join('')}
      <tr class="add-row"><td class="side"><button type="button" data-act="add-ex" data-id="${d.id}">+ Exercise</button></td><td colspan="${n+1}"></td></tr></tbody>`).join('')}
    </table></div><button type="button" class="btn" data-act="add-day">+ Training day</button>`;
}
const weekMenu=(w,i)=>`<select data-act="week" data-w="${i}" aria-label="${esc(w.label)} actions"><option value="">⋯</option><option value="copy">Duplicate week</option><option value="type">${w.type==='deload'?'Mark as loading week':'Mark as deload week'}</option><option value="clear">Clear week</option>${plan.weeks.length>1?'<option value="delete">Delete week</option>':''}</select>`;
const dayHead=(d,di)=>`<div class="day-head">${dayTag(d,di)}<input data-f="day-name" data-id="${d.id}" value="${esc(d.name)}" aria-label="Day name" maxlength="60">
        <select data-act="day" data-id="${d.id}" aria-label="${esc(d.name)} actions"><option value="">⋯</option>${di?'<option value="up">Move up</option>':''}${di<plan.days.length-1?'<option value="down">Move down</option>':''}<option value="copy">Duplicate day</option><option value="delete">Delete day</option></select></div>`;
const pickButton=e=>`<button type="button" class="pick" data-act="pick" data-id="${e.id}" title="Choose from the exercise list" aria-label="Choose ${esc(e.name||'an exercise')} from the exercise list">☰</button>`;
// ── Quick plan: a plain grid of sets, reps and % per week ──
const badField=l=>{const t=lineText(l);return !t||parseGroup(t)?'':parseGroup(lineText({...l,pct:''}))?'pct':'reps';};
// A day shows everything planned for it; a coach can fold it down to its main lift (the first exercise).
function quick(){
  const n=plan.weeks.length;
  return `<div class="board-wrap quick-wrap" tabindex="-1"><table class="quick"><thead><tr><th class="side" rowspan="2">Exercise</th>${weekHeads(3)}</tr>
    <tr class="srp">${plan.weeks.map(w=>['Sets','Reps','%'].map((x,k)=>`<th class="${k?'':'wk '}${w.type}">${x}</th>`).join('')).join('')}</tr></thead>
    ${plan.days.map((d,di)=>{
      const shown=ui.folded[d.id]?d.exercises.slice(0,1):d.exercises;
      return shown.length?shown.map((e,ei)=>quickRows(d,di,e,ei)).join(''):`<tbody class="q-day"><tr><th class="side">${dayLine(d,di)}<div class="ex-name"><select class="more" data-act="day" data-id="${d.id}" aria-label="${esc(d.name)} actions"><option value="">⋯</option>${dayOptions(di)}</select></div></th><td colspan="${n*3}"></td></tr></tbody>`;
    }).join('')}
    </table></div><div class="plan-bar"><button type="button" class="btn" data-act="add-day">+ Training day</button>${n<MAX_WEEKS?'<button type="button" class="btn" data-act="add-week">+ Week</button>':''}</div>`;
}
const weekHeads=span=>plan.weeks.map((w,i)=>`<th colspan="${span}" class="wk ${w.type}"><div class="wk-head"><input data-f="week-label" data-w="${i}" value="${esc(w.label)}" aria-label="Week ${i+1} name" maxlength="40">${weekMenu(w,i)}</div></th>`).join('');
const dayTag=(d,i)=>{const n=dayNumber(d.name,i);return n?`<span class="day-no">${n}</span>`:'';};
const dayLine=(d,di)=>{
  const more=d.exercises.length-1;
  return `<div class="day-line">${dayTag(d,di)}<input data-f="day-name" data-id="${d.id}" value="${esc(d.name)}" aria-label="Day name" maxlength="60">${more>0?`<button type="button" data-act="fold-day" data-id="${d.id}" aria-expanded="${!ui.folded[d.id]}">${ui.folded[d.id]?`+${more} more`:'Main lift only'}</button>`:''}<button type="button" data-act="add-ex" data-id="${d.id}" title="Add an exercise to this day" aria-label="Add an exercise to ${esc(d.name)}">+</button></div>`;
};
const dayOptions=(di,p='')=>`${di?`<option value="${p}up">Move day up</option>`:''}${di<plan.days.length-1?`<option value="${p}down">Move day down</option>`:''}<option value="${p}copy">Duplicate day</option><option value="${p}delete">Delete day</option>`;
function quickRows(d,di,e,ei){
  const weeks=e.cells.map(linesOf),label=e.name||'exercise',rows=Math.max(1,...weeks.map(l=>l.length))+(ui.extra[e.id]||0);
  const field=(w,l,k,name)=>{
    const line=weeks[w][l]||{},note=k==='pct'&&line.note;
    return `<td class="${k==='sets'?'wk ':''}${plan.weeks[w].type}${note?' noted':''}"><input data-f="g" data-id="${e.id}" data-w="${w}" data-l="${l}" data-k="${k}" value="${esc(line[k]??'')}"${k==='sets'?' inputmode="numeric"':''} maxlength="30" autocomplete="off" spellcheck="false"${k==='reps'&&line.note?` data-note="${esc(line.note)}"`:''}${note?` title="${esc(note)}"`:''} aria-invalid="${badField(line)===k}" aria-label="${esc(`${label}, ${plan.weeks[w].label}, line ${l+1}, ${name}`)}"></td>`;
  };
  return `<tbody class="q-ex${ei?'':' q-day'}${rows===1?' one':''}" data-ex="${e.id}">${Array.from({length:rows},(_,l)=>`<tr>${l?'':`<th class="side" rowspan="${rows}">${ei?'':dayLine(d,di)}<div class="ex-name"><input data-f="name" data-id="${e.id}" value="${esc(e.name)}" placeholder="Exercise" list="exercise-list" aria-label="Exercise name" maxlength="100">${pickButton(e)}<select class="more" data-act="ex" data-id="${e.id}" aria-label="${esc(label)} actions"><option value="">⋯</option><optgroup label="${esc(label)}"><option value="scheme">Set &amp; rep scheme…</option><option value="across">Copy first week across</option><option value="fill">Progress week to week…</option><option value="line">Add a line of sets</option>${ei?'<option value="up">Move up</option>':''}${ei<d.exercises.length-1?'<option value="down">Move down</option>':''}<option value="copy">Duplicate</option><option value="save">Save as my scheme</option><option value="clear">Clear sets</option><option value="delete">Delete</option></optgroup>${ei?'':`<optgroup label="${esc(d.name)}">${dayOptions(di,'day:')}</optgroup>`}</select></div></th>`}${plan.weeks.map((_,w)=>field(w,l,'sets','sets')+field(w,l,'reps','reps')+field(w,l,'pct','percent')).join('')}</tr>`).join('')}</tbody>`;
}
const gridInputs=(id,w)=>[...document.querySelectorAll(`input[data-f="g"][data-id="${id}"][data-w="${w}"]`)];
function readGrid(id,w){
  const lines=[];
  for(const i of gridInputs(id,w)){const l=lines[i.dataset.l]??={note:''};l[i.dataset.k]=i.value;if(i.dataset.note)l.note=i.dataset.note;}
  // A note belongs to its sets: emptying the line drops it.
  return lines;
}
function focusGrid({id,w,l,k}){const el=$(`input[data-f="g"][data-id="${id}"][data-w="${w}"][data-l="${l}"][data-k="${k}"]`);el?.focus();el?.select();return !!el;}
function addLine(id,at){ui.extra[id]=(ui.extra[id]||0)+1;render();const last=Math.max(...gridInputs(id,0).map(i=>Number(i.dataset.l)));focusGrid({id,w:0,k:'sets',...at,l:last});}
// Leaving a field: flag what can't be read, and spread "5/3/1" typed on one line over three.
function settleGrid({id,w,l}){
  const spread=spreadPct(readGrid(id,w),Number(l));
  if(spread){for(const i of gridInputs(id,w))if(i.dataset.k==='pct')i.value=spread[i.dataset.l].pct;find(id).ex.cells[w]=cellOf(spread);touched(`g:${id}:${w}`);}
  const lines=readGrid(id,w),want=linesOf(find(id).ex.cells[w]);
  if(want.length>lines.filter(l=>lineText(l)).length){const at={...document.activeElement?.dataset};ui.extra[id]=0;render();if(at.f==='g')focusGrid(at);else if(at.f)$(`[data-f="${at.f}"]${at.id?`[data-id="${at.id}"]`:''}${at.w?`[data-w="${at.w}"]`:''}`)?.focus();return;}
  for(const i of gridInputs(id,w))i.setAttribute('aria-invalid',String(badField(lines[i.dataset.l])===i.dataset.k));
}
// The main scheme menu. On a page with exercise names but no sets yet it fills those exercises;
// otherwise it lays the scheme out as a new plan and leaves the current one saved.
function pickScheme(id){
  const p=allPresets().find(x=>x.id===id),named=plan.days.flatMap(d=>d.exercises.filter(e=>e.name.trim()).map(e=>[d.id,e.id]));
  if(!p)return;
  if(p.rows[0].day||!named.length||plan.days.some(d=>d.exercises.some(hasContent)))return startPreset(id);
  edit(()=>{
    // Speed and conditioning already planned in later weeks keeps those weeks.
    const keep=Math.max(p.weeks.length,...runRows(plan).map(r=>r.cells.findLastIndex(cellFilled)+1));
    plan.weeks=[...p.weeks.map(w=>({...w})),...plan.weeks.slice(p.weeks.length,keep)];
    plan.days.forEach(d=>d.exercises.forEach(e=>{e.cells=plan.weeks.map(()=>'');}));
    runRows(plan).forEach(r=>{r.cells=plan.weeks.map((_,w)=>r.cells[w]||blankCell());});
    for(const [d,e] of named)applyPreset(plan,d,e,p);
  });
}
function blankPage(){
  if(ui.fresh===plan.id)store.remove(plan.id);
  openNew(starter('New plan'));ui.fresh=plan.id;gridInputs(plan.days[0].exercises[0].id,0)[0]?.focus();
}
function sumRows(s,ws,end=''){
  const row=k=>ws.map(w=>`<td data-sum="${k}" data-w="${w}">${s[w][k]}</td>`).join('')+end;
  return `<tr class="sum"><th class="side"><label>Totals for <select id="scope" data-ui="scope">${scopeOptions()}</select></label><label>Show <select id="metric" data-ui="metric">${Object.entries(METRICS).map(([k,m])=>opt(k,m.label,ui.metric)).join('')}</select></label></th>${row('vol')}</tr>
    <tr class="sum"><th class="side">Average intensity<div class="small">% of 1RM, weighted by reps</div></th>${row('int')}</tr>`;
}
const liftOptions=e=>opt('','No max',e.lift)+plan.lifts.map(l=>opt(l.id,`% of ${l.name||'unnamed lift'}`,e.lift)).join('');
function exerciseRow(d,e,ei){
  const label=e.name||'exercise';
  return `<tr class="ex" data-ex="${e.id}"><th class="side"><div class="ex-name"><input class="tag" data-f="tag" data-id="${e.id}" value="${esc(e.tag)}" placeholder="#" title="Order, such as A1" aria-label="Order" maxlength="6"><input data-f="name" data-id="${e.id}" value="${esc(e.name)}" placeholder="Exercise" list="exercise-list" aria-label="Exercise name" maxlength="100">${pickButton(e)}</div>
    <div class="ex-opts"><select data-f="lift" data-id="${e.id}" aria-label="Percentages of ${esc(label)} are based on" title="Percentages are based on this max">${liftOptions(e)}</select><select data-f="category" data-id="${e.id}" aria-label="Lift group">${CATEGORIES.map(c=>opt(c,c,e.category)).join('')}</select></div>
    <div class="ex-opts"><button type="button" data-act="fill" data-id="${e.id}">Fill →</button><button type="button" data-act="preset" data-id="${e.id}">Preset</button>
    <select data-act="ex" data-id="${e.id}" aria-label="${esc(label)} actions"><option value="">⋯</option>${ei?'<option value="up">Move up</option>':''}${ei<d.exercises.length-1?'<option value="down">Move down</option>':''}<option value="copy">Duplicate</option><option value="save">Save as preset</option><option value="clear">Clear sets</option><option value="delete">Delete</option></select></div></th>
    ${plan.weeks.map((w,i)=>`<td class="cell ${w.type}"><textarea data-f="cell" data-id="${e.id}" data-w="${i}" rows="${Math.max(1,(e.cells[i]||'').split('\n').length)}" spellcheck="false" maxlength="600" aria-label="${esc(label)}, ${esc(w.label)}"${ei===0&&i===0?' placeholder="4x6 @75"':''}>${esc(e.cells[i])}</textarea><div class="meta" data-meta="${e.id}" data-w="${i}">${cellMeta(e,i)}</div></td>`).join('')}<td></td></tr>`;
}
function settings(){
  return `<section class="settings" ${ui.settings?'':'hidden'}><div><h2>Maxes</h2><p class="small">Example maxes used to turn percentages into weights and volume load. Use one typical athlete or a team average.</p>
    <div class="lifts">${plan.lifts.map(l=>`<div class="lift"><input data-f="lift-name" data-id="${l.id}" value="${esc(l.name)}" aria-label="Lift name" maxlength="60"><input type="number" min="0" max="3000" data-f="lift-max" data-id="${l.id}" value="${esc(l.max)}" aria-label="${esc(l.name)} max"><button type="button" data-act="del-lift" data-id="${l.id}" aria-label="Remove ${esc(l.name)}">×</button></div>`).join('')}</div><button type="button" class="btn" data-act="add-lift">+ Lift</button></div>
    <div><h2>Settings</h2><div class="fields">
      <label>Unit <select data-f="plan-unit">${opt('lb','lb',plan.unit)}${opt('kg','kg',plan.unit)}</select></label>
      <label>Round weights to <input type="number" min="0" max="50" step="0.5" data-f="plan-round" value="${plan.round}"></label>
      <label>Training max, % of 1RM <input type="number" min="50" max="100" data-f="plan-tm" value="${plan.tm}"></label>
      <label>Flag weekly rises over, % <input type="number" min="1" max="200" data-f="plan-jump" value="${plan.jump}"></label></div></div></section>`;
}
const RANGE=4;
// ui.week is one week (0, 1, ...) or a block of four ('r0', 'r4', ...).
function sheet(){
  const n=plan.weeks.length,starts=plan.weeks.map((_,i)=>i).filter(i=>i%RANGE===0);
  const range=String(ui.week).startsWith('r'),at=Math.min(Number(String(ui.week).replace('r','')),range?starts.at(-1):n-1);
  ui.week=range?`r${at}`:String(at);
  const name=i=>{const a=plan.weeks[i].label,b=plan.weeks[Math.min(i+RANGE,n)-1].label;return a===b?a:`${a} to ${b}`;};
  const turn=(d,label)=>{const to=at+d*(range?RANGE:1);return `<button type="button" class="btn" data-act="turn" data-to="${range?'r':''}${to}" ${to<0||to>=n?'disabled':''}>${label}</button>`;};
  return `<div class="sheet-bar"><label>Weeks <select data-ui="week"><optgroup label="Side by side">${starts.map(i=>opt(`r${i}`,name(i),ui.week)).join('')}</optgroup><optgroup label="One week, set by set">${plan.weeks.map((w,i)=>opt(i,w.label,ui.week)).join('')}</optgroup></select></label>${n>(range?RANGE:1)?turn(-1,'← Earlier')+turn(1,'Later →'):''}<button type="button" class="btn" data-act="csv">Download all weeks (CSV)</button><button type="button" class="btn" data-act="print">Print</button><span class="small">Percentages here are of the true 1RM, ready to type into TeamBuildr.</span></div>
    ${range?sheetRange(at,Math.min(at+RANGE,n)):sheetOne(at)}`;
}
// ── TeamBuildr: one week at a time, each box ready to copy ──
function teambuildr(){
  const n=plan.weeks.length,w=ui.tbWeek=Math.min(Number(ui.tbWeek)||0,n-1),days=tbDays(plan,w,!!ui.whole);
  const copy=(v,label)=>v?`<button type="button" class="copy" data-copy="${esc(v)}" title="Copy ${label}">${esc(v)}</button>`:'';
  return `<div class="sheet-bar"><button type="button" class="btn" data-act="tb-week" data-to="${w-1}" ${w?'':'disabled'}>← Week</button><label>Week <select data-ui="tbWeek">${plan.weeks.map((x,i)=>opt(i,x.label,w)).join('')}</select></label><button type="button" class="btn" data-act="tb-week" data-to="${w+1}" ${w<n-1?'':'disabled'}>Week →</button>
      <label>Percentages <select data-ui="whole">${opt('','Nearest 0.5',ui.whole)}${opt('1','Whole numbers',ui.whole)}</select></label><button type="button" class="btn" data-act="tb-csv">Download all weeks (CSV)</button><button type="button" class="btn" data-act="print">Print</button></div>
    <p class="small">Click any box to copy it, then paste it into the same box in TeamBuildr. Percentages are of the 1RM shown under Max.</p>
    <h2 class="sheet-title">${esc(plan.name)}: ${esc(plan.weeks[w].label)}${plan.start?` <span class="small">${weekDate(w)}</span>`:''}</h2>
    ${days.map(d=>d.kind?`<section class="sheet-day tb"><h3>${esc(d.title)}</h3><table><thead><tr>${['Drill','Sets','Reps','Distance / time','Notes','All in one line'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${d.exercises.map(e=>`<tr><td>${e.name==='Unnamed drill'?e.name:copy(e.name,'name')}</td><td>${copy(e.sets,'sets')}</td><td>${copy(e.reps,'reps')}</td><td>${copy(e.work,'distance or time')}</td><td>${copy(e.notes,'notes')}${e.unread?`<div class="cell-error">⚠ Check ${esc(e.unread)}</div>`:''}</td><td>${copy(e.line,'the whole line')}</td></tr>`).join('')}</tbody></table></section>`:`<section class="sheet-day tb"><h3>${esc(d.title)}</h3><table><thead><tr>${['#','Exercise','Sets','Reps','%','Max','Notes'].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${d.exercises.map(e=>`<tr><td>${esc(e.tag)}</td><td>${e.name==='Unnamed exercise'?e.name:copy(e.name,'exercise')}</td><td>${copy(e.sets,'sets')}</td><td>${copy(e.reps,'reps')}</td><td>${copy(e.pct,'percentages')}</td><td>${e.pct&&!e.max?'<span class="small">Choose a max on the Board</span>':esc(e.max)}</td><td>${copy(e.notes,'notes')}${e.unread?`<div class="cell-error">⚠ Part of this can’t be read: ${esc(e.unread)}</div>`:''}</td></tr>`).join('')}</tbody></table></section>`).join('')||'<p>Nothing planned this week.</p>'}`;
}
async function copyBox(b){
  try{await navigator.clipboard.writeText(b.dataset.copy);b.classList.add('copied');$('#save-state').textContent=`Copied ${b.dataset.copy}`;}
  catch{const r=document.createRange();r.selectNodeContents(b);getSelection().removeAllRanges();getSelection().addRange(r);$('#save-state').textContent='Selected. Press Ctrl+C to copy.';}
}
const heaviest=t=>Math.max(0,...t.resolved.map(s=>s.weight||0))||null;
function sheetRange(from,to){
  const cols=plan.weeks.slice(from,to).map((w,i)=>({...w,w:from+i})),s=summary(),byWeek=cols.map(c=>sheetWeek(plan,c.w,true));
  const cell=(ex,e,c)=>{
    const all=ex.cells.map(x=>cellTotals(x,plan,ex)),t=all[c.w],top=heaviest(t),int=avgIntensity(t);
    const line=(label,value,delta)=>`<div class="cell-line"><span>${label} <b>${value}</b></span>${delta}</div>`;
    return `<td class="prog-cell ${c.type}">${e.sets.length?`<ul>${groupSets(e.sets).map(g=>`<li><b>${g.count} × ${esc(g.reps)}</b>${[g.pct,g.other].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('')}${g.weight?`<span class="wt">${esc(g.weight)}</span>`:''}${g.note?`<em>${esc(g.note)}</em>`:''}</li>`).join('')}</ul>`:''}${e.unread?`<div class="cell-error">⚠ Part of this cell can’t be read: ${esc(e.unread)}</div>`:''}
      ${t.sets?`<div class="prog-meta">${top?line('Heaviest',`${Math.round(top*10)/10} ${plan.unit}`,deltaHtml(all,c.w,heaviest,{points:true,unit:plan.unit})):''}${line(METRICS[ui.metric].label,metricValue(t),deltaHtml(all,c.w,METRICS[ui.metric].get,{flag:true}))}${int!==null?line('Intensity',`${Math.round(int*10)/10}%`,deltaHtml(all,c.w,avgIntensity,{points:true})):''}</div>`:e.unread?'':'<span class="small">—</span>'}</td>`;
  };
  return `<h2 class="sheet-title">${esc(plan.name)}</h2><div class="board-wrap"><table class="board prog" style="min-width:${210+215*cols.length}px"><thead><tr><th class="side corner">Exercise</th>${cols.map(c=>`<th class="week ${c.type}">${esc(c.label)}${c.type==='load'||c.label.toLowerCase()===c.type?'':` <span class="small">${c.type==='deload'?'Deload':'Test'}</span>`} <span class="small">${weekDate(c.w)}</span></th>`).join('')}</tr>
    ${sumRows(s,cols.map(c=>c.w))}</thead>
    ${plan.days.map((d,di)=>`<tbody><tr class="day"><th class="side" colspan="${cols.length+1}"><span class="day-name">${esc(dayTitle(d,di))}</span></th></tr>${d.exercises.map((ex,ei)=>`<tr class="prog-ex"><th class="side">${ex.tag?`${esc(ex.tag)} `:''}${esc(ex.name||'Unnamed exercise')}</th>${cols.map((c,i)=>cell(ex,byWeek[i][di].exercises[ei],c)).join('')}</tr>`).join('')}</tbody>`).join('')}</table></div>`;
}
function sheetOne(w){
  const days=sheetWeek(plan,w);
  return `<h2 class="sheet-title">${esc(plan.name)}: ${esc(plan.weeks[w].label)}</h2>
    ${days.map(d=>`<section class="sheet-day"><h3>${esc(d.name)}</h3>${d.exercises.length?d.exercises.map(e=>`<div class="sheet-ex"><h4>${e.tag?`<span>${esc(e.tag)}</span> `:''}${esc(e.name)}</h4>${e.unread?`<p class="cell-error">⚠ Part of this cell can’t be read: ${esc(e.unread)}</p>`:''}
      ${e.sets.length?`<table><tr><th>Set</th>${e.sets.map(s=>`<td>${s.n}</td>`).join('')}</tr><tr><th>Reps</th>${e.sets.map(s=>`<td><b>${esc(s.reps)}</b></td>`).join('')}</tr>${[['pct','% of 1RM'],['other','Effort'],['weight','Weight'],['note','Notes']].filter(([k])=>e.sets.some(s=>s[k])).map(([k,l])=>`<tr><th>${l}</th>${e.sets.map(s=>`<td>${esc(s[k])}</td>`).join('')}</tr>`).join('')}</table>`:''}</div>`).join(''):'<p class="small">Nothing planned.</p>'}</section>`).join('')}`;
}
const isRun=()=>ui.view==='speed'||ui.view==='cond';
const runs=createRunView({plan:()=>plan,$,esc,opt,store,touched,edit,render,dialog,deltaHtml,dayTag,weekHeads,say:t=>{const n=$('#run-note');if(n)n.textContent=t;fit();}});
// Fits the week grid to the screen: it ends above the bottom edge, and when a plan has more weeks than
// fit side by side, the ones showing are whole. 174px is the narrowest a week can be.
function fit(){
  const w=$('.quick-wrap');if(!w)return;
  w.style.maxHeight=`${Math.max(320,Math.floor(innerHeight-w.getBoundingClientRect().top-scrollY-64))}px`;
  const room=w.parentElement.clientWidth-parseFloat(getComputedStyle(w.parentElement).paddingLeft)*2-2-(w.offsetWidth-w.clientWidth-2)-$('.side',w).offsetWidth,n=Math.floor(room/174);
  const more=n>0&&plan.weeks.length>n;w.style.setProperty('--week',more?`${Math.floor(room/n)-3}px`:'0px');
  const bar=w.nextElementSibling;let note=$('.more-weeks',bar);if(!note){note=document.createElement('span');note.className='more-weeks';$('[data-act="add-week"]',bar)?.after(note);}
  note.textContent=more?`${plan.weeks.length} weeks in this plan. Swipe sideways to see the rest.`:'';
}
addEventListener('resize',fit);document.fonts?.ready.then(fit);
function render(){
  if(ui.scope.startsWith('ex:')&&!find(ui.scope.slice(3)))ui.scope='all';
  if(ui.scope.startsWith('day:')&&!plan.days.some(d=>`day:${d.id}`===ui.scope))ui.scope='all';
  const wrap=$('.board-wrap'),pos=wrap?[wrap.scrollLeft,wrap.scrollTop]:[0,0];
  const list=store.list();if(!list.some(p=>p.id===plan.id))list.unshift({id:plan.id,name:plan.name});
  const history=`<button type="button" class="btn" id="undo" data-act="undo" ${undo.length?'':'disabled'}>Undo</button><button type="button" class="btn" id="redo" data-act="redo" ${redo.length?'':'disabled'}>Redo</button>`;
  app.innerHTML=`<header class="top"><span class="mark">BGSU</span><h1>Program Planner</h1><nav><button type="button" class="${ui.view==='quick'?'on':''}" data-view="quick">Quick plan</button>${[['speed','Speed &amp; agility'],['cond','Conditioning']].map(([v,t])=>`<button type="button" class="${ui.view===v?'on':''}" data-view="${v}">${t}</button>`).join('')}<button type="button" class="${ui.view==='board'?'on':''}" data-view="board">Board</button><button type="button" class="${ui.view==='sheet'?'on':''}" data-view="sheet">Entry sheet</button><button type="button" class="${ui.view==='tb'?'on':''}" data-view="tb">TeamBuildr</button></nav><span id="save-state" class="save${saveError?' bad':''}" role="status">${esc(saveError||'Saved')}</span><button type="button" data-act="help">Help</button><a href="../">Sports Home</a></header>
    <main>${ui.view==='quick'||isRun()?`<div class="plan-bar">${isRun()?runs.bar(ui.view):`<label class="scheme">Set &amp; rep scheme <select data-ui="scheme"><option value="">Choose a scheme…</option>${presetGroups(allPresets(),'')}</select></label>`}
      <label>My plans <select data-ui="plan">${list.map(p=>opt(p.id,p.id===plan.id?plan.name:p.name,plan.id)).join('')}</select></label><label>Name <input data-f="plan-name" value="${esc(plan.name)}" maxlength="100"></label>
      ${isRun()?'':'<button type="button" class="btn" data-act="blank">Blank page</button>'}<button type="button" class="btn" data-act="print">Print</button><span class="gap"></span>${history}</div>
    ${isRun()?`<p id="run-note" class="run-note" role="status"></p>${runs.html(ui.view)}`:`${quick()}<p class="small">Tab moves across and Enter moves down. In the % box you can also type 85 TM, RPE8, BW or 225lb.</p>`}`:`<div class="plan-bar"><label>Plan <select data-ui="plan"><optgroup label="Your plans">${list.map(p=>opt(p.id,p.id===plan.id?plan.name:p.name,plan.id)).join('')}</optgroup>${presetGroups(allPresets(),'','preset:')}</select></label>
      <button type="button" class="btn primary" data-act="new">New plan</button><button type="button" class="btn" data-act="dup-plan">Duplicate</button><button type="button" class="btn" data-act="export">Export</button><button type="button" class="btn" data-act="import">Import</button><button type="button" class="btn" data-act="del-plan">Delete</button>
      <span class="gap"></span>${history}</div>
    <div class="plan-bar"><label>Name <input data-f="plan-name" value="${esc(plan.name)}" maxlength="100"></label><label>Team / group <input data-f="plan-group" value="${esc(plan.group)}" maxlength="100"></label><label>Start date <input type="date" data-f="plan-start" value="${plan.start}"></label><button type="button" class="btn" data-act="settings" aria-expanded="${ui.settings}">Maxes &amp; settings</button></div>
    ${settings()}${ui.view==='board'?board():`<div id="sheet">${ui.view==='tb'?teambuildr():sheet()}</div>`}`}</main>
    <datalist id="exercise-list">${[...new Set([...store.exercises().map(e=>e.name),...COMMON.exercises.map(e=>e.name),...Object.keys(EXERCISES)])].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><dialog id="dialog"></dialog><input type="file" id="file" accept=".json,application/json" hidden>`;
  fit();const w=$('.board-wrap');if(w){w.scrollLeft=pos[0];w.scrollTop=pos[1];}
}
// Recompute numbers in place while typing, without rebuilding the inputs.
function refresh(exId=null){
  for(const m of document.querySelectorAll('[data-meta]'))if(!exId||m.dataset.meta===exId)m.innerHTML=cellMeta(find(m.dataset.meta).ex,Number(m.dataset.w));
  if(ui.view==='quick'||isRun())return;
  if(ui.view!=='board'){$('#sheet').innerHTML=ui.view==='tb'?teambuildr():sheet();return;}
  const s=summary();for(const c of document.querySelectorAll('[data-sum]'))c.innerHTML=s[c.dataset.w][c.dataset.sum];
}

// Names appear in menus and labels. Update those in place: rebuilding the board here would
// interrupt a coach who has already clicked into the next cell and started typing.
function relabel(){
  const p=$('[data-ui="plan"]').selectedOptions[0];if(p)p.textContent=plan.name;
  const scope=$('#scope');if(scope)scope.innerHTML=scopeOptions();
  document.querySelectorAll('[data-date]').forEach(el=>{el.textContent=weekDate(Number(el.dataset.date));});
  document.querySelectorAll('select[data-f="lift"]').forEach(el=>{el.innerHTML=liftOptions(find(el.dataset.id).ex);});
  document.querySelectorAll('textarea[data-f="cell"]').forEach(el=>el.setAttribute('aria-label',`${find(el.dataset.id).ex.name||'exercise'}, ${plan.weeks[el.dataset.w].label}`));
  if(ui.view==='board')refresh();else if(ui.view!=='quick'&&!isRun())render();
}

// ── Field edits ──
const planFields={'plan-name':['name'],'plan-group':['group'],'plan-start':['start'],'plan-round':['round',0,50],'plan-tm':['tm',50,100],'plan-jump':['jump',1,200]};
app.addEventListener('input',ev=>{
  const el=ev.target,f=el.dataset.f;if(!f||el.tagName==='SELECT'||runs.input(el))return;
  const key=`${f}:${el.dataset.id||''}:${el.dataset.w||''}`;
  if(f==='cell'){
    find(el.dataset.id).ex.cells[el.dataset.w]=el.value;el.rows=Math.max(1,el.value.split('\n').length);
    touched(key);refresh(el.dataset.id);return;
  }
  if(f==='g'){
    const {id,w}=el.dataset;find(id).ex.cells[w]=cellOf(readGrid(id,w));el.setAttribute('aria-invalid','false');touched(`g:${id}:${w}`);return;
  }
  if(f==='tag'||f==='name'){
    const {ex}=find(el.dataset.id);ex[f]=el.value;
    const known=f==='name'&&lookup(el.value);
    if(known){
      ex.category=known[0];ex.lift=plan.lifts.some(l=>l.id===known[1])?known[1]:'';
      if(ui.view==='board'){const row=el.closest('tr');$('[data-f="category"]',row).value=ex.category;$('[data-f="lift"]',row).value=ex.lift;refresh();}
    }
  }else if(f==='week-label')plan.weeks[el.dataset.w].label=el.value;
  else if(f==='day-name')plan.days.find(d=>d.id===el.dataset.id).name=el.value;
  else if(f==='lift-name')plan.lifts.find(l=>l.id===el.dataset.id).name=el.value;
  else if(f==='lift-max'){const v=Number(el.value);plan.lifts.find(l=>l.id===el.dataset.id).max=v>0&&v<=3000?v:'';refresh();}
  else if(planFields[f]){
    const [k,lo,hi]=planFields[f];
    if(lo===undefined)plan[k]=el.value;
    else{const v=Number(el.value);const ok=el.value!==''&&v>=lo&&v<=hi;el.setAttribute('aria-invalid',String(!ok));if(!ok)return;plan[k]=v;refresh();}
  }
  touched(key);
});
app.addEventListener('change',ev=>{
  const el=ev.target,{f,act,ui:u,id,w}=el.dataset;
  if(el.id==='file'){importFile(el.files[0]);el.value='';return;}
  if(u){
    if(u==='prog'){runs.addProgression(el.value);$('[data-ui="prog"]').focus();return;}
    if(u==='scheme'){pickScheme(el.value);$('[data-ui="scheme"]').focus();return;}
    if(u==='plan'&&el.value.startsWith('preset:')){startPreset(el.value.slice(7));$('[data-ui="plan"]').focus();return;}
    if(u==='plan'){const p=store.get(el.value);if(p){store.open(p.id);openPlan(p);}return;}
    ui[u]=el.value;render();$(`[data-ui="${u}"]`)?.focus();return;
  }
  if(act&&el.tagName==='SELECT'){const v=el.value;el.value='';if(v)menu(act,v,id,Number(w));return;}
  // After the browser has moved focus, so a redraw can put it back.
  if(f==='g'){const at={...el.dataset};setTimeout(()=>{if(ui.view==='quick'&&find(at.id)&&gridInputs(at.id,at.w).length)settleGrid(at);});return;}
  if(runs.change(el))return;
  if(f==='lift'||f==='category'){find(id).ex[f]=el.value;touched();refresh();}
  else if(f==='week-type'){edit(()=>{plan.weeks[w].type=el.value;});$(`[data-f="week-type"][data-w="${w}"]`)?.focus();}
  // Switching units converts the maxes; weights typed with lb/kg keep their own unit.
  else if(f==='plan-unit')edit(()=>{const k=el.value==='kg'?1/2.20462262:2.20462262;if(el.value!==plan.unit){for(const l of plan.lifts)if(l.max)l.max=Math.round(l.max*k);plan.round=el.value==='kg'?2.5:5;}plan.unit=el.value;});
  else if(['name','week-label','day-name','lift-name','plan-name','plan-start'].includes(f))relabel();
});
const copyAcross=ex=>{const i=ex.cells.findIndex(c=>c.trim());if(i>=0)edit(()=>{ex.cells=ex.cells.map((c,w)=>w>i?ex.cells[i]:c);});};
const move=(list,i,d)=>{const [x]=list.splice(i,1);list.splice(i+d,0,x);};
const copyEx=e=>({...structuredClone(e),id:uid()});
function menu(act,v,id,w){
  if(runs.menu(act,v,id,ui.view))return;
  if(act==='ex'){
    const {day,i,ex}=find(id);
    if(v.startsWith('day:'))return menu('day',v.slice(4),day.id);
    if(v==='save')return savePreset(ex);if(v==='fill')return fillDialog(id);if(v==='scheme')return presetDialog(id);if(v==='line')return addLine(id);if(v==='across')return copyAcross(ex);
    if(v==='copy'||v==='down')ui.folded[day.id]=false;
    edit(()=>{
      if(v==='up')move(day.exercises,i,-1);if(v==='down')move(day.exercises,i,1);
      if(v==='copy')day.exercises.splice(i+1,0,copyEx(ex));if(v==='clear')ex.cells=ex.cells.map(()=>'');if(v==='delete')day.exercises.splice(i,1);
    });
  }else if(act==='day')edit(()=>{
    const i=plan.days.findIndex(d=>d.id===id),d=plan.days[i];
    if(v==='up')move(plan.days,i,-1);if(v==='down')move(plan.days,i,1);if(v==='delete')plan.days.splice(i,1);
    if(v==='copy'&&plan.days.length<14)plan.days.splice(i+1,0,{id:uid(),name:`${d.name} copy`.slice(0,60),exercises:d.exercises.map(copyEx)});
  });
  else if(act==='week')edit(()=>{
    const run=isRun();
    const each=fn=>plan.days.forEach(d=>d.exercises.forEach(fn));
    if(v==='copy')addWeek(plan,{...plan.weeks[w],label:`${plan.weeks[w].label} copy`.slice(0,40)},w+1,w);
    if(v==='clear'){if(run)plan.run[ui.view].forEach(d=>d.rows.forEach(r=>{r.cells[w]=blankCell();}));else each(e=>{e.cells[w]='';});}
    if(v==='delete'){plan.weeks.splice(w,1);each(e=>e.cells.splice(w,1));runRows(plan).forEach(r=>r.cells.splice(w,1));}
    if(v==='type')plan.weeks[w].type=plan.weeks[w].type==='deload'?'load':'deload';
  });
}
app.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.view){ui.view=b.dataset.view;render();return;}
  if(b.dataset.copy){copyBox(b);return;}
  const {act,id}=b.dataset;if(runs.click(act,id,ui.view))return;
  const actions={
    undo:()=>travel(undo,redo),redo:()=>travel(redo,undo),
    'add-week':()=>edit(()=>addWeek(plan)),
    'add-day':()=>{if(plan.days.length<14)edit(()=>plan.days.push({id:uid(),name:`Day ${plan.days.length+1}`,exercises:[newExercise('',plan.weeks.length)]}));},
    'add-ex':()=>{const e=newExercise('',plan.weeks.length);edit(()=>plan.days.find(d=>d.id===id).exercises.push(e));if(ui.folded[id]){ui.folded[id]=false;render();}$(`[data-f="name"][data-id="${e.id}"]`)?.focus();},
    'add-lift':()=>edit(()=>plan.lifts.push({id:uid(),name:'New lift',max:''})),
    'del-lift':()=>edit(()=>{plan.lifts=plan.lifts.filter(l=>l.id!==id);plan.days.forEach(d=>d.exercises.forEach(e=>{if(e.lift===id)e.lift='';}));}),
    'tb-week':()=>{ui.tbWeek=Number(b.dataset.to);render();},'tb-csv':()=>download(`${fileName()}-teambuildr.csv`,'\ufeff'+tbCsv(plan,!!ui.whole),'text/csv'),
    turn:()=>{ui.week=b.dataset.to;render();},
    settings:()=>{ui.settings=!ui.settings;render();},
    fill:()=>fillDialog(id),pick:()=>exerciseDialog(id),preset:()=>presetDialog(id),blank:blankPage,'fold-day':()=>{ui.folded[id]=!ui.folded[id];render();$(`[data-act="fold-day"][data-id="${id}"]`)?.focus();},new:newDialog,help:helpDialog,
    'dup-plan':()=>{const p=normalizePlan({...structuredClone(plan),id:uid(),name:`${plan.name} copy`});openPlan(p);persist();render();},
    'del-plan':()=>ask('Delete this plan?',`“${esc(plan.name)}” will be removed from this browser. This can’t be undone.`,'Delete',()=>{
      store.remove(plan.id);const next=store.get(store.list()[0]?.id);openPlan(next||newPlan());persist();render();}),
    export:()=>download(`${fileName()}.json`,JSON.stringify(plan,null,2),'application/json'),
    csv:()=>download(`${fileName()}.csv`,'\ufeff'+planCsv(plan),'text/csv'),
    import:()=>$('#file').click(),print:()=>window.print(),close:()=>$('#dialog').close(),
  };
  actions[act]?.();
});
app.addEventListener('keydown',ev=>{
  const mod=ev.ctrlKey||ev.metaKey,k=ev.key.toLowerCase(),typing=/^(INPUT|TEXTAREA)$/.test(ev.target.tagName);
  if(mod&&!typing&&(k==='z'||k==='y')){ev.preventDefault();k==='y'||ev.shiftKey?travel(redo,undo):travel(undo,redo);return;}
  if(runs.key(ev))return;
  if(ev.target.dataset.f==='g'&&!ev.altKey&&['Enter','ArrowDown','ArrowUp'].includes(ev.key)){
    const {id,w,l,k}=ev.target.dataset,to=Number(l)+(ev.key==='ArrowUp'?-1:1);ev.preventDefault();
    if(gridInputs(id,w).some(i=>Number(i.dataset.l)===to))focusGrid({id,w,l:to,k});
    else if(ev.key==='Enter')addLine(id,{w,k});
    else{const all=[...document.querySelectorAll(`input[data-f="g"][data-w="${w}"][data-k="${k}"]`)];all[all.indexOf(ev.target)+(ev.key==='ArrowUp'?-1:1)]?.focus();}
    return;
  }
  if(ev.altKey&&ev.target.dataset.f==='cell'&&/^Arrow/.test(ev.key)){
    const cells=[...document.querySelectorAll('textarea[data-f="cell"]')],n=plan.weeks.length,i=cells.indexOf(ev.target),col=i%n;
    const j=ev.key==='ArrowRight'?(col<n-1?i+1:-1):ev.key==='ArrowLeft'?(col?i-1:-1):ev.key==='ArrowDown'?i+n:i-n;
    ev.preventDefault();cells[j]?.focus();
  }
});
document.addEventListener('keydown',ev=>{if(ev.target===document.body&&(ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();ev.shiftKey?travel(redo,undo):travel(undo,redo);}});
// The same plan edited in another tab: show the newer version instead of overwriting it.
window.addEventListener('storage',ev=>{if(ev.key===store.planKey(plan.id)&&ev.newValue){const p=store.get(plan.id);if(p)openPlan(p);}});

// ── Files ──
const fileName=()=>plan.name.replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'')||'plan';
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function importFile(file){
  if(!file)return;
  try{
    if(file.size>2e6)throw new Error('That file is too large to be a plan.');
    let raw;try{raw=JSON.parse(await file.text());}catch{throw new Error('This file is not a Program Planner plan.');}
    const p=normalizePlan(raw);
    if(store.get(p.id)){p.id=uid();p.name=`${p.name} (imported)`;}
    openPlan(p);persist();render();
  }catch(e){dialog('Import failed',`<p>${esc(e.message)}</p>`,'',null);}
}

// ── Dialogs ──
function dialog(title,body,action,onOk){
  const d=$('#dialog');
  d.innerHTML=`<form method="dialog"><h2>${title}</h2>${body}<div class="dialog-actions"><button type="button" class="btn" data-act="close">${action?'Cancel':'Close'}</button>${action?`<button type="submit" class="btn primary">${action}</button>`:''}</div></form>`;
  $('form',d).onsubmit=ev=>{ev.preventDefault();const data=new FormData(ev.target);d.close();onOk?.(data);};
  d.showModal();return d;
}
const ask=(title,text,action,ok)=>dialog(title,`<p>${text}</p>`,action,ok);
// Presets that bring their own training days only make sense for a new plan.
const presetGroups=(list,cur,prefix='')=>[...new Set(list.map(p=>p.group))].map(g=>`<optgroup label="${esc(g)}">${list.filter(p=>p.group===g).map(p=>opt(prefix+p.id,p.name,cur)).join('')}</optgroup>`).join('');
const presetSelect=(cur,wholeWeek)=>{
  const list=allPresets().filter(p=>wholeWeek||!p.rows[0].day);
  return `<label>Preset <select name="preset" id="preset-select">${presetGroups(list,cur)}</select></label><div id="preset-info" class="preset-info"></div>`;
};
function wirePresetInfo(d,allowDelete){
  const sel=$('#preset-select',d),show=()=>{
    const p=allPresets().find(x=>x.id===sel.value),box=$('#preset-info',d);if(!p){box.innerHTML='';return;}
    box.innerHTML=`<p>${esc(p.note)}</p><div class="scroll"><table><tr>${p.rows[0].day?'<th></th>':''}${p.weeks.map(w=>`<th>${esc(w.label)}</th>`).join('')}</tr>${p.rows.map(r=>`<tr>${r.day?`<th>${esc(r.day)}: ${esc(r.exercise+r.suffix)}</th>`:''}${r.cells.map(c=>`<td>${esc(c).replace(/\n/g,'<br>')||'—'}</td>`).join('')}</tr>`).join('')}</table></div>${p.custom&&allowDelete?'<button type="button" class="btn" id="preset-delete">Delete this preset</button>':''}`;
    const split=$('#split-field',d);if(split)split.hidden=!!p.rows[0].day;
    const del=$('#preset-delete',d);if(del)del.onclick=()=>{store.savePresets(store.presets().filter(x=>x.id!==p.id));sel.selectedOptions[0].remove();show();};
  };
  sel.onchange=show;show();
}
function presetDialog(id){
  const {day,ex}=find(id);
  const d=dialog(`Use a preset for ${esc(ex.name||'this exercise')}`,`${presetSelect('531')}<label>Start in <select name="from">${plan.weeks.map((w,i)=>opt(i,w.label,0)).join('')}</select></label><p class="small">Replaces the sets in those weeks and adds weeks if the plan is too short. You can undo it.</p>`,'Apply',data=>{
    const p=allPresets().find(x=>x.id===data.get('preset'));if(p)edit(()=>applyPreset(plan,day.id,id,p,Number(data.get('from'))));});
  wirePresetInfo(d,true);
}
// name -> [category, lift id] for the coach's own exercises and the built-in ones.
function lookup(name){
  const own=store.exercises().find(e=>e.name===name);
  return own?[LIBRARY.find(s=>s.name===own.section).category,own.lift]:EXERCISES[name];
}
// Grouped exercise list. Search narrows it; the category menu shows one section. Coaches add their own below it.
function exerciseDialog(id){
  const MINE='My exercises',sections=LIBRARY.map(s=>s.name);
  const d=dialog('Choose an exercise',`<div class="pick-bar"><input type="search" id="pick-search" placeholder="Search, such as split squat" aria-label="Search exercises" autocomplete="off"><select id="pick-group" aria-label="Category"></select></div><div id="pick-list" class="pick-list"></div>
    <button type="button" class="btn" id="own-open">+ Add your own exercise</button>
    <fieldset id="own" class="own" hidden><legend>Add your own exercise</legend><label>Name <input id="own-name" maxlength="100" autocomplete="off"></label><label>Category <select id="own-section">${sections.map(n=>opt(n,n,'')).join('')}</select></label><label>Percentages based on <select id="own-lift">${opt('','No max','')}${plan.lifts.map(l=>opt(l.id,l.name,'')).join('')}</select></label><button type="button" class="btn primary" id="own-save">Save and use</button><p id="own-error" class="cell-error" role="alert"></p></fieldset>`,'',null);
  d.classList.add('picker');d.addEventListener('close',()=>d.classList.remove('picker'),{once:true});
  const q=$('#pick-search',d),g=$('#pick-group',d),list=$('#pick-list',d),form=$('#own',d),name=$('#own-name',d),error=$('#own-error',d);
  const show=()=>{
    const own=store.exercises(),mine=own.length?[{name:MINE,exercises:own}]:[],pick=g.value;
    g.innerHTML=opt('','All categories',pick)+[...mine,COMMON,...LIBRARY].map(s=>opt(s.name,s.name,pick)).join('');
    const found=[...(q.value.trim()?[]:[...mine,COMMON]),...searchLibrary(q.value,own).filter(s=>g.value!==MINE&&g.value!==COMMON.name||q.value.trim())].filter(s=>!g.value||s.name===g.value||q.value.trim()&&!sections.includes(g.value));
    list.innerHTML=found.map(s=>`<section><h3>${esc(s.name)}</h3><div>${s.exercises.map(e=>`<span><button type="button" data-pick="${esc(e.name)}">${esc(e.name)}</button>${s.name===MINE?`<button type="button" class="own-x" data-drop="${esc(e.name)}" title="Remove from my exercises" aria-label="Remove ${esc(e.name)} from my exercises">×</button>`:''}</span>`).join('')}</div></section>`).join('')||`<p>No match for “${esc(q.value.trim())}”. <button type="button" class="btn" data-new>Add it as a new exercise</button></p>`;
  };
  const choose=n=>{
    d.close();const found=find(id);if(!found)return;
    edit(()=>{const [category,lift]=lookup(n);Object.assign(found.ex,{name:n,category,lift:plan.lifts.some(l=>l.id===lift)?lift:''});});
    (ui.view==='quick'?$(`input[data-f="g"][data-id="${id}"]`):$(`textarea[data-id="${id}"]`))?.focus();
  };
  const openForm=()=>{form.hidden=false;$('#own-open',d).hidden=true;name.value=q.value.trim();if(sections.includes(g.value))$('#own-section',d).value=g.value;name.focus();form.scrollIntoView({block:'nearest'});};
  const save=()=>{
    const n=name.value.trim().replace(/\s+/g,' ');
    if(!n){error.textContent='Type a name first.';name.focus();return;}
    const same=Object.keys(EXERCISES).find(x=>plainName(x)===plainName(n));
    if(same){error.textContent=`${same} is already in the list.`;q.value=same;g.value='';show();return;}
    try{store.saveExercise({name:n,section:$('#own-section',d).value,lift:$('#own-lift',d).value});}
    catch{error.textContent='This browser would not save the exercise. You can still type its name in the exercise box.';return;}
    choose(n);
  };
  q.oninput=()=>{list.scrollTop=0;show();};g.onchange=q.oninput;
  list.onclick=ev=>{
    const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.drop){store.removeExercise(b.dataset.drop);if(g.value===MINE&&!store.exercises().length)g.value='';show();}
    else if('new' in b.dataset)openForm();
    else choose(b.dataset.pick);
  };
  q.onkeydown=ev=>{if(ev.key!=='Enter')return;ev.preventDefault();if(!q.value.trim())return;const b=$('[data-pick]',list);if(b)choose(b.dataset.pick);else openForm();};
  $('#own-open',d).onclick=openForm;$('#own-save',d).onclick=save;name.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();save();}};
  show();q.focus();
}
function fillDialog(id){
  const {ex}=find(id),first=Math.max(0,ex.cells.findIndex(c=>c.trim()));
  const kind=/(lb|kg|#)/i.test(ex.cells[first]);
  dialog(`Fill weeks for ${esc(ex.name||'this exercise')}`,`<div class="fields"><label>Start from <select name="from">${plan.weeks.slice(0,-1).map((w,i)=>opt(i,w.label,first)).join('')}</select></label>
    <label>Intensity, points per week <input type="number" name="intensity" step="0.5" min="-20" max="20" value="2.5"></label>
    <label>Typed weight, ${plan.unit} per week <input type="number" name="weight" step="0.5" min="-100" max="100" value="${kind?5:0}"></label>
    <label>Reps per week <input type="number" name="reps" min="-5" max="5" value="0"></label>
    <label>Sets per week <input type="number" name="sets" min="-5" max="5" value="0"></label>
    <label>Deload weeks: lower intensity by <input type="number" name="drop" min="0" max="50" value="15"></label></div>
    <p class="small">Replaces every later week. Weeks marked Deload get about 60% of the sets at the lighter intensity, and the next week picks up from the last loading week.</p>`,'Fill',data=>{
    const n=k=>Number(data.get(k))||0;
    edit(()=>{ex.cells=fillRight(ex.cells,plan.weeks,n('from'),{intensity:n('intensity'),weight:n('weight'),reps:n('reps'),sets:n('sets')},n('drop'));});
  });
}
function savePreset(ex){
  dialog('Save as preset',`<label>Name <input name="name" required maxlength="80" value="${esc(ex.name)}"></label><p class="small">Saves this row’s sets and week names so you can use them on any lift or plan. Kept in this browser.</p>`,'Save',data=>{
    try{store.savePresets([...store.presets(),{id:uid(),name:String(data.get('name')),note:'',weeks:plan.weeks,rows:[{suffix:'',cells:ex.cells}]}]);}
    catch{dialog('Not saved','<p>This browser is blocking or out of storage.</p>','',null);}
  });
}
// A new plan keeps the maxes, settings and team of the plan on screen.
function openNew(p){
  for(const k of ['unit','round','tm','jump','dist','mas'])p[k]=plan[k];
  p.lifts=structuredClone(plan.lifts);p.group=plan.group;
  openPlan(normalizePlan(p));persist();render();
}
// Picked straight from the Plan menu. A preset nobody has changed yet is replaced by the next one
// picked, so looking through the presets does not fill the list of saved plans.
function startPreset(id){
  const preset=allPresets().find(p=>p.id===id);if(!preset)return;
  if(ui.fresh===plan.id)store.remove(plan.id);
  const used=store.list().map(p=>p.name);let name=preset.name,i=2;while(used.includes(name))name=`${preset.name} (${i++})`;
  openNew(planFromPreset(preset,SPLITS[0],name));ui.fresh=plan.id;
}
function newDialog(){
  const d=dialog('New plan',`<label>Name <input name="name" required maxlength="100" value="New mesocycle"></label>
    <label>Start with <select name="kind" id="new-kind"><option value="preset">A preset program</option><option value="blank">A blank board</option></select></label>
    <div id="new-preset">${presetSelect('531',true)}<label id="split-field">Training days <select name="split">${SPLITS.map(s=>opt(s.id,s.name,'4')).join('')}</select></label></div>
    <div id="new-blank" class="fields" hidden><label>Weeks <input type="number" name="weeks" min="1" max="${MAX_WEEKS}" value="4"></label><label>Training days <input type="number" name="days" min="1" max="7" value="3"></label></div>
    <p class="small">Your current maxes and settings carry over.</p>`,'Create',data=>{
    const name=String(data.get('name'));
    const p=data.get('kind')==='blank'?newPlan({name,weeks:Number(data.get('weeks'))||4,days:Number(data.get('days'))||3})
      :planFromPreset(allPresets().find(x=>x.id===data.get('preset'))||PRESETS[0],SPLITS.find(s=>s.id===data.get('split')),name);
    openNew(p);
  });
  wirePresetInfo(d,false);
  $('#new-kind',d).onchange=e=>{$('#new-preset',d).hidden=e.target.value==='blank';$('#new-blank',d).hidden=e.target.value!=='blank';};
}
function helpDialog(){
  const rows=[['5x5 @75','5 sets of 5 at 75% of 1RM'],['5/3/1+ @75/85/95%TM','Three sets at different loads, last one max reps, % of training max'],['4x6 @RPE8','By effort (RPE or RIR)'],['3x8/side @50lb','Each side, with a set weight'],['10+ @100%10RM','Percent of a 10-rep max'],['3x30s · 3x20yd · 3x10 @BW','Time, distance, bodyweight'],['5x3 @80 (3s down)','Put notes in brackets']];
  dialog('How to use the planner',`<p><b>Quick plan</b> is the simple grid: type sets, reps and % for each week, or pick a scheme for the whole page or for one exercise. It starts with one main lift per day; + adds an exercise to that day. “Main lift only” folds a day down to its first exercise. The ☰ button beside an exercise opens the full list by category, where you can also add your own exercises. <b>Board</b> and <b>Entry sheet</b> show the same plan with volume, intensity and weights. <b>Speed &amp; agility</b> and <b>Conditioning</b> are the same kind of grid for sprints, agility, plyometrics and conditioning, with weekly volume at the bottom; they share this plan’s weeks. <b>TeamBuildr</b> lists each week the way TeamBuildr takes it, ready to copy box by box.</p><p>On the board, type sets into a week the way you’d write them on a whiteboard. Put different set groups on new lines.</p><table class="help">${rows.map(([a,b])=>`<tr><td><code>${esc(a)}</code></td><td>${esc(b)}</td></tr>`).join('')}</table>
    <p>A bare number after @ up to 120 is a percentage; above that it is a weight. Alt + arrow keys move between cells.</p>
    <h3>What the numbers mean</h3><ul><li><b>Volume load:</b> sets × reps × weight. Needs a max or a typed weight.</li><li><b>Relative volume:</b> reps × % of 1RM, added up. Needs no max, so it suits whole-team planning.</li><li><b>Average intensity:</b> average % of 1RM, weighted by reps.</li><li><b>▲ ▼:</b> change from the last loading week. ⚠ marks a rise over your limit.</li><li>Rep ranges count at the midpoint, max-rep sets at the written number, and “/side” counts both sides. Weights marked ~ are estimated from RPE.</li></ul>
    <h3>Speed and conditioning totals</h3><ul><li>Distance is sets × reps × distance. Build-up distance counts, “3ea” counts both sides, and ranges count at the midpoint.</li><li>Jump contacts are sets × reps for plyometrics with no distance; throws are left out.</li><li>Work time needs a time per rep, such as 15s or 60yd 9s. Total time adds timed rests.</li><li>With a team MAS (maximal aerobic speed), % MAS work turns time into distance.</li></ul>
    <h3>APRE adjustments</h3><table class="help"><tr>${APRE_TABLE.head.map(h=>`<th>${h}</th>`).join('')}</tr>${APRE_TABLE.rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>
    <h3>Saving</h3><p>Plans are saved only in this browser on this computer. Use Export to back up a plan or move it to another device.</p>`,'',null);
}
render();
if(firstVisit)persist();
