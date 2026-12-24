// The Speed & agility and Conditioning tabs: the same week-by-week grid as Quick plan.
// `ctx` is what main.js shares: the open plan, editing with undo, dialogs and small HTML helpers.
import {goalsOf,goalOf,findDrill,searchDrills,UNITS,BASIS} from './drills.js';
import {PROGRESSIONS,progressionRows,weeksOf} from './progressions.js';
import {newRow,blankCell,cellStats,cellFilled,rowFilled,runTotals,progressRow,copyAcross,FAST,distText,minText} from './running.js';
import {MAX_WEEKS,addWeek,uid} from './store.js';
import {plainName} from './exercises.js';

const KIND={speed:{work:'Distance',drill:'drill',list:'drill list'},cond:{work:'Distance or time',drill:'modality',list:'conditioning list'}};
export function createRunView(ctx){
  const {$,esc,opt,store,touched,edit,render,dialog,deltaHtml}=ctx;
  const plan=()=>ctx.plan(),own=()=>store.drills();
  const find=id=>{for(const kind of ['speed','cond'])for(const day of plan().run[kind]){const i=day.rows.findIndex(r=>r.id===id);if(i>=0)return {kind,day,i,row:day.rows[i]};}return null;};
  const each=(kind,fn)=>plan().run[kind].forEach(d=>d.rows.forEach(fn));

  // ── Weekly totals ──
  function totalRows(kind){
    const p=plan(),t=runTotals(p,kind),rows=[];
    const row=(label,get,text,o={})=>{if(t.some(x=>get(x)))rows.push({label,title:o.title||'',cells:t.map((x,w)=>get(x)?`<b>${text(get(x))}</b> ${deltaHtml(t,w,get,{flag:!o.points,points:o.points})}`:'—')});};
    const dist=v=>distText(v,p.dist),goals=goalsOf(kind);
    if(kind==='speed'){
      for(const g of goals.filter(g=>!g.plyo))row(g.name,x=>x.goalDist[g.id]||0,dist);
      row(`At ${FAST}% speed or faster`,x=>x.fast,dist,{title:'Distance at or above 95% of top speed'});
      row('Average sprint intensity',x=>x.intDist?x.intSum/x.intDist:null,v=>`${Math.round(v)}%`,{points:true,title:'Weighted by distance. Technique drills are left out.'});
      row('Jump contacts',x=>x.contacts,v=>Math.round(v),{title:'Sets x reps, both sides counted. Throws are left out.'});
      row('Plyometric distance',x=>x.goalDist.plyo||0,dist);
      row('Other reps',x=>x.drillReps,v=>Math.round(v),{title:'Drills with no distance typed'});
    }else{
      row('Work time',x=>x.work,minText);
      if(new Set(t.flatMap(x=>Object.keys(x.goalWork))).size>1)for(const g of goals)row(`· ${g.name}`,x=>x.goalWork[g.id]||0,minText);
      row('Distance',x=>x.dist,dist);
      row('Total time with rest',x=>x.total,minText,{title:'Rows with a time and a timed rest'});
      if(t.some(x=>x.untimed))rows.push({label:'Rows not in total time',title:'No time per rep, or the rest is words rather than a time',cells:t.map(x=>x.untimed||'—')});
    }
    return rows.length?rows:[{label:'Weekly totals',title:'',cells:t.map(()=>'—')}];
  }
  const totalsHtml=kind=>totalRows(kind).map(r=>`<tr><th class="side"${r.title?` title="${esc(r.title)}"`:''}>${esc(r.label)}</th>${r.cells.map((c,w)=>`<td class="wk ${plan().weeks[w].type}">${c}</td>`).join('')}</tr>`).join('');

  // ── Page ──
  const sub=(kind,r)=>r.name?`${goalOf(kind,r.goal).name.split(' / ')[0]}${kind==='cond'?` · ${BASIS[r.basis]}`:''}`:'';
  function rowHtml(kind,d,di,r,ri){
    const p=plan(),label=r.name||KIND[kind].drill;
    const box=(w,k,name,ph='')=>{const c=r.cells[w],st=cellStats(r,c,p);return `<input data-f="r" data-id="${r.id}" data-w="${w}" data-k="${k}" value="${esc(c[k])}" placeholder="${esc(ph)}" maxlength="40" autocomplete="off" spellcheck="false" aria-invalid="${st.bad.includes(k)}" aria-label="${esc(`${label}, ${p.weeks[w].label}, ${name}`)}">`;};
    return `<tbody class="r-row${ri?'':' q-day'}" data-row="${r.id}"><tr><th class="side">${ri?'':dayLine(kind,d,di)}<div class="ex-name"><input data-f="run-name" data-id="${r.id}" value="${esc(r.name)}" placeholder="${kind==='speed'?'Drill':'Modality'}" list="drill-list" aria-label="${kind==='speed'?'Drill':'Modality'} name" maxlength="100"><button type="button" class="pick" data-act="run-pick" data-id="${r.id}" title="Choose from the ${KIND[kind].list}" aria-label="Choose from the ${KIND[kind].list}">☰</button><select class="more" data-act="run-row" data-id="${r.id}" aria-label="${esc(label)} actions"><option value="">⋯</option><optgroup label="${esc(label)}"><option value="across">Copy first week across</option><option value="fill">Progress week to week…</option><option value="goal">Goal and units…</option>${ri?'<option value="up">Move up</option>':''}${ri<d.rows.length-1?'<option value="down">Move down</option>':''}<option value="copy">Duplicate</option><option value="clear">Clear weeks</option><option value="delete">Delete</option></optgroup>${ri?'':`<optgroup label="${esc(d.name)}">${dayOptions(kind,di)}</optgroup>`}</select></div><div class="goal" data-goal="${r.id}">${esc(sub(kind,r))}</div></th>
      ${p.weeks.map((w,i)=>`<td class="wk ${w.type}"><div class="run-cell">${box(i,'sets','sets')}${box(i,'reps','reps')}${box(i,'work',KIND[kind].work.toLowerCase(),i||r.name?'':r.unit)}${box(i,'int',`intensity, ${BASIS[r.basis]}`,i?'':{speed:'%',effort:'%',mas:'% MAS',hrmax:'% HR',hr:'HR',rpe:'RPE'}[r.basis])}${box(i,'rest','rest',i?'':'rest')}</div></td>`).join('')}</tr></tbody>`;
  }
  const dayOptions=(kind,di)=>`${di?'<option value="day:up">Move day up</option>':''}${di<plan().run[kind].length-1?'<option value="day:down">Move day down</option>':''}<option value="day:copy">Duplicate day</option><option value="day:delete">Delete day</option>`;
  const dayLine=(kind,d,di)=>`<div class="day-line">${ctx.dayTag(d,di)}<input data-f="run-day" data-id="${d.id}" value="${esc(d.name)}" aria-label="Day name" maxlength="60"><button type="button" data-act="run-add" data-id="${d.id}" title="Add a ${KIND[kind].drill} to this day" aria-label="Add a ${KIND[kind].drill} to ${esc(d.name)}">+</button></div>`;
  function html(kind){
    const p=plan(),n=p.weeks.length;
    return `<div class="board-wrap quick-wrap" tabindex="-1"><table class="quick runs"><thead><tr><th class="side" rowspan="2">${kind==='speed'?'Drill':'Modality'}</th>${ctx.weekHeads(1)}</tr>
      <tr class="srp">${p.weeks.map(w=>`<th class="wk ${w.type}"><div class="run-cell head"><span>Sets</span><span>Reps</span><span>${kind==='speed'?'Distance':'Work'}</span></div></th>`).join('')}</tr></thead>
      ${p.run[kind].map((d,di)=>d.rows.length?d.rows.map((r,ri)=>rowHtml(kind,d,di,r,ri)).join(''):`<tbody class="q-day"><tr><th class="side">${dayLine(kind,d,di)}<div class="ex-name"><select class="more" data-act="run-day" data-id="${d.id}" aria-label="${esc(d.name)} actions"><option value="">⋯</option>${dayOptions(kind,di)}</select></div></th><td colspan="${n}"></td></tr></tbody>`).join('')}
      <tfoot id="run-totals">${totalsHtml(kind)}</tfoot></table></div>
      <div class="plan-bar"><button type="button" class="btn" data-act="run-add-day">+ ${kind==='speed'?'Speed':'Conditioning'} day</button>${n<MAX_WEEKS?'<button type="button" class="btn" data-act="add-week">+ Week</button>':''}<span class="gap"></span>${kind==='cond'?`<label title="Turns % MAS and time into distance per rep">Team MAS, m/s <input class="num" type="number" min="1" max="8" step="0.1" data-f="plan-mas" value="${esc(p.mas)}" placeholder="optional"></label>`:''}<label>Totals in <select data-act="run-dist" data-id="x">${opt('yd','yards',p.dist)}${opt('m','meters',p.dist)}</select></label></div>
      <p class="small">${kind==='speed'?'Distance: 20, 20m, 10+10yd (build-up + fly) or 6s. Reps: 3ea counts both sides. The lower boxes are % of top speed and rest.':'Work: 60yd, 15s, 2min, or 60yd 9s for both. Rest: 30s, or 30s/3min for between reps / between sets. The lower boxes are intensity and rest.'}</p>
      <datalist id="drill-list">${[...new Set(searchDrills(kind,'',own()).flatMap(s=>s.drills.map(x=>x.name)))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  }
  const bar=kind=>{
    const list=PROGRESSIONS.filter(x=>x.kind===kind);
    return `<label class="scheme">Progression <select data-ui="prog"><option value="">Add a progression…</option>${[...new Set(list.map(x=>x.group))].map(g=>`<optgroup label="${esc(g)}">${list.filter(x=>x.group===g).map(x=>opt(x.id,x.name,'')).join('')}</optgroup>`).join('')}</select></label>`;
  };

  // ── Edits ──
  // Adds a progression without touching what is already planned; blank rows are used up first.
  function addProgression(id){
    const x=PROGRESSIONS.find(o=>o.id===id);if(!x)return;
    edit(()=>{
      const p=plan(),days=p.run[x.kind],n=weeksOf(x),before=days.some(d=>d.rows.some(r=>r.name||rowFilled(r)));
      while(p.weeks.length<Math.min(MAX_WEEKS,n)&&addWeek(p));
      // A blank tab takes the progression's own days.
      if(!before)p.run[x.kind].length=0;
      for(const {day,row} of progressionRows(x)){
        let d=days.find(o=>o.name===(day||'Day 1'))||(!day&&days[0]);
        if(!d){if(days.length>=14)return;days.push(d={id:uid(),name:day||'Day 1',rows:[]});}
        row.cells=p.weeks.map((_,i)=>row.cells[i]||blankCell());
        const at=d.rows.findIndex(r=>!r.name&&!rowFilled(r));at>=0?d.rows.splice(at,1,row):d.rows.push(row);
      }
    });
    ctx.say(`Added: ${x.name}. ${x.note}`);
  }
  function rename(id,name){
    const {row,kind}=find(id),known=findDrill(kind,name,own());row.name=name;
    if(known){const g=goalOf(kind,known.goal);Object.assign(row,{goal:g.id,unit:known.unit,basis:g.basis});}
    const s=$(`[data-goal="${id}"]`);if(s)s.textContent=sub(kind,row);
  }
  const refresh=kind=>{const t=$('#run-totals');if(t)t.innerHTML=totalsHtml(kind);};
  function mark(row){
    for(const el of document.querySelectorAll(`input[data-f="r"][data-id="${row.id}"]`))el.setAttribute('aria-invalid',String(cellStats(row,row.cells[el.dataset.w],plan()).bad.includes(el.dataset.k)));
  }
  function input(el){
    const {f,id,w,k}=el.dataset;
    if(f==='r'){const {row,kind}=find(id);row.cells[w][k]=el.value;el.setAttribute('aria-invalid','false');touched(`r:${id}:${w}:${k}`);refresh(kind);return true;}
    if(f==='run-name'){rename(id,el.value);touched(`rn:${id}`);refresh(find(id).kind);return true;}
    if(f==='run-day'){for(const kind of ['speed','cond']){const d=plan().run[kind].find(o=>o.id===id);if(d)d.name=el.value;}touched(`rd:${id}`);return true;}
    if(f==='plan-mas'){const v=Number(el.value),ok=el.value===''||v>=1&&v<=8;el.setAttribute('aria-invalid',String(!ok));if(ok){plan().mas=el.value===''?'':v;touched(f);refresh('cond');}return true;}
    return false;
  }
  function change(el){const {f,id}=el.dataset;if(f==='r'){mark(find(id).row);return true;}if(f==='run-name'){mark(find(id).row);return true;}return ['run-day','plan-mas'].includes(f);}
  const move=(list,i,d)=>{const [x]=list.splice(i,1);list.splice(i+d,0,x);};
  const copyRow=r=>({...structuredClone(r),id:uid()});
  function dayMenu(kind,id,v){
    edit(()=>{
      const days=plan().run[kind],i=days.findIndex(d=>d.id===id),d=days[i];
      if(v==='up')move(days,i,-1);if(v==='down')move(days,i,1);if(v==='delete')days.splice(i,1);
      if(v==='copy'&&days.length<14)days.splice(i+1,0,{id:uid(),name:/^day \d+$/i.test(d.name)?`Day ${days.length+1}`:`${d.name} copy`.slice(0,60),rows:d.rows.map(copyRow)});
    });
  }
  function menu(act,v,id,kindShown){
    if(act==='run-dist'){edit(()=>{plan().dist=v;});return true;}
    if(act==='run-day'){dayMenu(kindShown,id,v.slice(4));return true;}
    if(act!=='run-row')return false;
    const {kind,day,i,row}=find(id);
    if(v.startsWith('day:'))dayMenu(kind,day.id,v.slice(4));
    else if(v==='fill')fillDialog(id);else if(v==='goal')goalDialog(id);
    else edit(()=>{
      if(v==='across')row.cells=copyAcross(row);if(v==='up')move(day.rows,i,-1);if(v==='down')move(day.rows,i,1);
      if(v==='copy')day.rows.splice(i+1,0,copyRow(row));if(v==='clear')row.cells=row.cells.map(blankCell);if(v==='delete')day.rows.splice(i,1);
    });
    return true;
  }
  function click(act,id,kind){
    const p=plan();
    if(act==='run-pick'){pickDialog(id);return true;}
    if(act==='run-add'){const r=newRow(kind,p.weeks.length);edit(()=>p.run[kind].find(d=>d.id===id).rows.push(r));$(`[data-f="run-name"][data-id="${r.id}"]`)?.focus();return true;}
    if(act==='run-add-day'){if(p.run[kind].length<14)edit(()=>p.run[kind].push({id:uid(),name:`Day ${p.run[kind].length+1}`,rows:[newRow(kind,p.weeks.length)]}));return true;}
    return false;
  }
  // Enter and the arrow keys move between rows in the same box, as on Quick plan.
  function key(ev){
    const {f,w,k}=ev.target.dataset;if(f!=='r'||ev.altKey||!['Enter','ArrowDown','ArrowUp'].includes(ev.key))return false;
    ev.preventDefault();const all=[...document.querySelectorAll(`input[data-f="r"][data-w="${w}"][data-k="${k}"]`)],to=all[all.indexOf(ev.target)+(ev.key==='ArrowUp'?-1:1)];to?.focus();to?.select();return true;
  }

  // ── Dialogs ──
  function fillDialog(id){
    const {row,kind}=find(id),p=plan(),first=Math.max(0,row.cells.findIndex(cellFilled)),num=(n,label,v=0,step=1)=>`<label>${label} <input type="number" name="${n}" step="${step}" min="-100" max="100" value="${v}"></label>`;
    dialog(`Progress ${esc(row.name||`this ${KIND[kind].drill}`)} week to week`,`<div class="fields"><label>Start from <select name="from">${p.weeks.slice(0,-1).map((w,i)=>opt(i,w.label,first)).join('')}</select></label>
      ${num('reps','Reps per week',1)}${num('sets','Sets per week')}${num('work',`${KIND[kind].work} per week, in the unit typed`,0,.5)}${num('int',`Intensity per week, ${BASIS[row.basis]}`,0,.5)}${num('rest','Rest per week, seconds (minus for less)',0,5)}</div>
      <p class="small">Replaces every later week. Weeks marked as a deload get about 60% of the sets, or of the reps when there is one set, and the next week picks up from the last loading week.</p>`,'Fill',data=>{
      const n=k=>Number(data.get(k))||0;
      edit(()=>{row.cells=progressRow(row,p.weeks,n('from'),{sets:n('sets'),reps:n('reps'),work:n('work'),int:n('int'),rest:n('rest')});});
    });
  }
  function goalDialog(id){
    const {row,kind}=find(id);
    dialog(`Goal and units for ${esc(row.name||`this ${KIND[kind].drill}`)}`,`<label>Goal <select name="goal">${goalsOf(kind).map(g=>opt(g.id,g.name,row.goal)).join('')}</select></label><label>A bare number means <select name="unit">${Object.entries(UNITS).filter(([u])=>u||kind==='speed').map(([u,n])=>opt(u,n,row.unit)).join('')}</select></label>${kind==='cond'?`<label>Intensity is <select name="basis">${Object.entries(BASIS).map(([b,n])=>opt(b,n,row.basis)).join('')}</select></label>`:''}`,'Save',data=>edit(()=>{
      row.goal=data.get('goal');row.unit=data.get('unit');if(kind==='cond')row.basis=data.get('basis');}));
  }
  // Drills grouped by goal, each goal followed by the plyometrics that go with it.
  function pickDialog(id){
    const {kind,row}=find(id),goals=goalsOf(kind),word=KIND[kind].drill,known=n=>findDrill(kind,n,own());
    const d=dialog(`Choose a ${word}`,`<div class="pick-bar"><input type="search" id="pick-search" placeholder="Search" aria-label="Search" autocomplete="off"><select id="pick-group" aria-label="Goal">${opt('','All goals','')}${goals.map(g=>opt(g.id,g.name,'')).join('')}</select></div><div id="pick-list" class="pick-list"></div>
      <button type="button" class="btn" id="own-open">+ Add your own ${word}</button>
      <fieldset id="own" class="own" hidden><legend>Add your own ${word}</legend><label>Name <input id="own-name" maxlength="100" autocomplete="off"></label><label>Goal <select id="own-goal">${goals.map(g=>opt(g.id,g.name,row.goal)).join('')}</select></label><button type="button" class="btn primary" id="own-save">Save and use</button><p id="own-error" class="cell-error" role="alert"></p></fieldset>`,'',null);
    d.classList.add('picker');d.addEventListener('close',()=>d.classList.remove('picker'),{once:true});
    const q=$('#pick-search',d),g=$('#pick-group',d),list=$('#pick-list',d),form=$('#own',d),name=$('#own-name',d),error=$('#own-error',d);
    const show=()=>{
      const mine=new Set(own().filter(o=>o.kind===kind).map(o=>o.name));
      list.innerHTML=searchDrills(kind,q.value,own()).filter(s=>!g.value||s.id===g.value||s.id===`p-${g.value}`).map(s=>`<section><h3>${esc(s.name)}</h3><div>${s.drills.map(x=>`<span><button type="button" data-pick="${esc(x.name)}">${esc(x.name)}</button>${mine.has(x.name)?`<button type="button" class="own-x" data-drop="${esc(x.name)}" title="Remove from my list" aria-label="Remove ${esc(x.name)} from my list">×</button>`:''}</span>`).join('')}</div></section>`).join('')||`<p>No match for “${esc(q.value.trim())}”. <button type="button" class="btn" data-new>Add it as a new ${word}</button></p>`;
    };
    const choose=n=>{d.close();if(!find(id))return;edit(()=>rename(id,n));$(`input[data-f="r"][data-id="${id}"]`)?.focus();};
    const openForm=()=>{form.hidden=false;$('#own-open',d).hidden=true;name.value=q.value.trim();if(g.value)$('#own-goal',d).value=g.value;name.focus();form.scrollIntoView({block:'nearest'});};
    const save=()=>{
      const n=name.value.trim().replace(/\s+/g,' '),same=known(n);
      if(!n){error.textContent='Type a name first.';name.focus();return;}
      if(same&&!own().some(o=>plainName(o.name)===plainName(n))){error.textContent=`${same.name} is already in the list.`;return;}
      try{store.saveDrill({kind,name:n,goal:$('#own-goal',d).value});}catch{error.textContent='This browser would not save it. You can still type the name on the page.';return;}
      choose(n);
    };
    q.oninput=()=>{list.scrollTop=0;show();};g.onchange=q.oninput;
    list.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.drop){store.removeDrill(kind,b.dataset.drop);show();}else if('new' in b.dataset)openForm();else choose(b.dataset.pick);};
    q.onkeydown=ev=>{if(ev.key!=='Enter')return;ev.preventDefault();if(!q.value.trim())return;const b=$('[data-pick]',list);if(b)choose(b.dataset.pick);else openForm();};
    $('#own-open',d).onclick=openForm;$('#own-save',d).onclick=save;name.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();save();}};
    show();q.focus();
  }
  return {html,bar,addProgression,input,change,menu,click,key};
}
