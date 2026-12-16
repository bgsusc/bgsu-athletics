// Women’s Soccer — Workload (Catapult GPS).
// Reads and writes the catapult_sessions table (wsoc_catapult_sessions in the shared project):
// one row per athlete + date + Catapult activity. Dependencies come from the app context.
import {SPORT,normalisePosition} from '../../sport.config.js';
import {parseCatapultRows,parseDelimited,acwr,acwrZone,dailyTotals,fmtDist,fmtSpeed,UNITS} from './catapult.js';

const TABLE='catapult_sessions';
const METRIC_LABEL={player_load:'PlayerLoad',total_distance_m:'Total distance',hsr_m:'High-speed running',sprint_m:'Sprint distance'};
const DIST_METRICS=new Set(['total_distance_m','hsr_m','sprint_m']);
const ZONES=[['high','> 1.5 · High risk','var(--red)'],['caution','1.3–1.5 · Caution','var(--yellow)'],['optimal','0.8–1.3 · Optimal','var(--green)'],['low','< 0.8 · Under-loaded','var(--blue)']];
const TICK={color:'#6A5646',font:{size:9,family:'Share Tech Mono'}};
const GRID={color:'rgba(254,80,0,0.04)'};

export function createModule(context) {
const document=context.document;
const Chart=context.Chart;
const XLSX=context.XLSX;
const setTimeout=context.setTimeout;

let ROWS=[];            // every saved Catapult session (newest first)
let loadedFrom=null;    // the Supabase client ROWS came from (reload after login / demo switch)
let loadError=null;     // 'missing' when the table has not been created yet, else a message
let pending=null;       // parsed file waiting for SAVE
let selectedDate='';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const units=()=>$('wl-units')?.value||'metric';
const metric=()=>$('wl-metric')?.value||'player_load';
const fmtDate=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'});};
const shortDate=d=>{const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString('en-US',{month:'numeric',day:'numeric'});};
const fmtMetric=(v,m)=>v==null?'—':DIST_METRICS.has(m)?fmtDist(v,units()):Math.round(v).toLocaleString('en-US');
const metricUnit=m=>DIST_METRICS.has(m)?UNITS[units()].dist:'AU';
const avg=list=>{const v=list.filter(x=>x!=null&&Number.isFinite(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:null;};
const isoAdd=(iso,days)=>{const d=new Date(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10))+days*86400000);return d.toISOString().slice(0,10);};

// ── Roster lookup ─────────────────────────────────────────────────
function rosterIndex(){
  const idx=new Map();
  for(const a of context.api.ATHLETES||[]) idx.set(context.api.nameKey(a._canonicalName||a.name),a);
  return idx;
}
function positionOf(row,idx){
  const a=idx.get(context.api.nameKey(row.athlete_name));
  return a?.pos||normalisePosition(row.position)||'—';
}
function byAthlete(){
  const m=new Map();
  for(const r of ROWS){const k=context.api.nameKey(r.athlete_name);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}
  return m;
}

// ── Load ──────────────────────────────────────────────────────────
async function loadCatapult(force=false){
  const sb=context.api.sb;
  if(!sb||!context.api.currentUser){ROWS=[];loadedFrom=null;return;}
  if(!force&&loadedFrom===sb) return;
  try{
    const {data}=await context.api.fetchAllRows(TABLE,'session_date',false);
    ROWS=(data||[]).filter(r=>context.api.isValidTestDate(r.session_date));
    loadError=null;
  } catch(e){
    ROWS=[];
    const msg=String(e?.message||e);
    loadError=/does not exist|could not find the table|schema cache|42P01|PGRST205/i.test(msg+(e?.code||''))?'missing':msg;
    console.error('Load Catapult sessions failed:',e);
  }
  loadedFrom=sb;
}

async function initWorkload(){
  const tb=$('wl-tbody');
  if(tb&&!tb.innerHTML) tb.innerHTML='<tr><td style="padding:24px;color:var(--text3);">Loading Catapult sessions…</td></tr>';
  await loadCatapult();
  populateDates();
  populateAthletes();
  setTimeout(renderWorkload,30);
}

function populateDates(){
  const sel=$('wl-date');if(!sel) return;
  const byDate=new Map();
  for(const r of ROWS){
    const e=byDate.get(r.session_date)||{names:new Set(),types:new Set()};
    e.names.add(context.api.nameKey(r.athlete_name));if(r.session_type)e.types.add(r.session_type);
    byDate.set(r.session_date,e);
  }
  const dates=[...byDate.keys()].sort().reverse();
  sel.innerHTML=dates.length
    ? dates.map(d=>{const e=byDate.get(d);return `<option value="${d}">${fmtDate(d)} · ${e.names.size} athletes · ${esc([...e.types].join('/'))}</option>`;}).join('')
    : '<option value="">No Catapult data yet</option>';
  if(!dates.includes(selectedDate)) selectedDate=dates[0]||'';
  sel.value=selectedDate;
}

function populateAthletes(){
  const sel=$('wl-athlete-sel');if(!sel) return;
  const idx=rosterIndex();
  const names=new Map();
  for(const r of ROWS){const k=context.api.nameKey(r.athlete_name);if(!names.has(k))names.set(k,idx.get(k)?._canonicalName||r.athlete_name);}
  const keep=sel.value;
  const list=[...names.entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  sel.innerHTML=list.length?list.map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join(''):'<option value="">No athletes</option>';
  if(keep&&names.has(keep)) sel.value=keep;
}

// ── Render ────────────────────────────────────────────────────────
function renderNotice(){
  const el=$('wl-notice');if(!el) return;
  if(loadError==='missing'){
    el.innerHTML=`<div class="wl-notice err">The Catapult table has not been created in the database yet. An administrator needs to run <b>womens-soccer/supabase/002_catapult_workload.sql</b> in the Supabase SQL Editor. Until then, imports cannot be saved.</div>`;
  } else if(loadError){
    el.innerHTML=`<div class="wl-notice err">Could not load Catapult sessions: ${esc(loadError)}</div>`;
  } else el.innerHTML='';
}

function dayRows(){
  if(!selectedDate) return [];
  const idx=rosterIndex(),groups=byAthlete(),m=metric();
  return ROWS.filter(r=>r.session_date===selectedDate).map(r=>{
    const k=context.api.nameKey(r.athlete_name);
    const hist=groups.get(k)||[];
    const top=Math.max(0,...hist.map(h=>h.max_velocity_ms||0));
    const a=idx.get(k);
    return {...r,_key:k,_name:a?._canonicalName||a?.name||r.athlete_name,_pos:positionOf(r,idx),
      _acwr:acwr(hist,selectedDate,m),_pctMax:r.max_velocity_ms&&top?Math.round(r.max_velocity_ms/top*100):null};
  });
}

function renderWorkload(){
  if($('wl-date')) selectedDate=$('wl-date').value;
  renderNotice();
  const rows=dayRows();
  const empty=!ROWS.length;
  $('wl-empty').style.display=empty?'block':'none';
  renderKpis(rows);
  renderFlags();
  renderTable(rows);
  renderPositions(rows);
  renderTeamChart();
  renderWorkloadAthleteChart();
}

function renderKpis(rows){
  const u=UNITS[units()];
  const fastest=rows.reduce((b,r)=>(r.max_velocity_ms||0)>(b?.max_velocity_ms||0)?r:b,null);
  const avgDur=avg(rows.map(r=>r.duration_min));
  const card=(l,v,sub,wh)=>`<div class="kpi-card"><div class="kpi-lbl">${l}</div><div class="kpi-val${wh?' wh':''}">${v}</div><div class="kpi-sub">${sub}</div></div>`;
  $('wl-kpis').innerHTML=[
    card('Athletes',rows.length,avgDur!=null?`avg ${Math.round(avgDur)} min on field`:'no session selected',true),
    card('Avg Total Distance',fmtDist(avg(rows.map(r=>r.total_distance_m)),units()),u.dist),
    card('Avg High-Speed Run',fmtDist(avg(rows.map(r=>r.hsr_m)),units()),u.dist),
    card('Avg Sprint Distance',fmtDist(avg(rows.map(r=>r.sprint_m)),units()),u.dist),
    card('Avg PlayerLoad',rows.length&&avg(rows.map(r=>r.player_load))!=null?Math.round(avg(rows.map(r=>r.player_load))):'—','arbitrary units'),
    card('Top Speed',fmtSpeed(fastest?.max_velocity_ms,units()),fastest?`${esc(fastest._name)} · ${u.speed}`:u.speed),
  ].join('');
}

// Every athlete with Catapult data in the 28 days up to the selected date, including those
// who did not take part that day (a missed week is exactly the under-loaded case).
function squadAcwr(){
  if(!selectedDate) return [];
  const idx=rosterIndex(),m=metric(),from=isoAdd(selectedDate,-27),out=[];
  const today=new Set(ROWS.filter(r=>r.session_date===selectedDate).map(r=>context.api.nameKey(r.athlete_name)));
  for(const [k,hist] of byAthlete()){
    if(!hist.some(h=>h.session_date<=selectedDate&&h.session_date>=from)) continue;
    const a=idx.get(k);
    out.push({_key:k,_name:a?._canonicalName||a?.name||hist[0].athlete_name,_acwr:acwr(hist,selectedDate,m),_absent:!today.has(k)});
  }
  return out;
}

function renderFlags(){
  $('wl-flag-note').textContent=`${METRIC_LABEL[metric()]} · 7-day total ÷ 28-day weekly average · needs 21 days of data · * = not in this session`;
  const rows=squadAcwr();
  const building=rows.filter(r=>r._acwr==null).length;
  $('wl-flags').innerHTML=ZONES.map(([z,label,color])=>{
    const who=rows.filter(r=>acwrZone(r._acwr)===z).sort((a,b)=>b._acwr-a._acwr);
    return `<div class="wl-flag"><div class="t">${label}</div><div class="n" style="color:${color}">${who.length}</div>
      <div class="who">${who.length?who.map(r=>`${esc(r._name)}${r._absent?'*':''} <span style="color:var(--text3)">${r._acwr.toFixed(2)}</span>`).join('<br>'):'<span style="color:var(--text3)">—</span>'}</div></div>`;
  }).join('')+(building?`<div style="grid-column:1/-1;font-size:10px;font-family:var(--fm);color:var(--text3);">${building} athlete${building===1?'':'s'} still building history (under 21 days of Catapult data).</div>`:'');
}

function sortRows(rows){
  const key=$('wl-sort')?.value||'player_load';
  const posOrder=SPORT.positions;
  return [...rows].sort((a,b)=>{
    if(key==='name') return a._name.localeCompare(b._name);
    if(key==='pos') return (posOrder.indexOf(a._pos)+1||99)-(posOrder.indexOf(b._pos)+1||99)||a._name.localeCompare(b._name);
    const x=key==='acwr'?a._acwr:a[key],y=key==='acwr'?b._acwr:b[key];
    return (y??-Infinity)-(x??-Infinity);
  });
}

function renderTable(rows){
  const u=UNITS[units()];
  $('wl-thead').innerHTML=`<tr><th>Athlete</th><th class="l">Pos</th><th class="l">Activity</th><th>Min</th><th>Dist (${u.dist})</th><th>HSR (${u.dist})</th><th>Sprint (${u.dist})</th><th>PlayerLoad</th><th>PL/min</th><th>Accels</th><th>Decels</th><th>Top speed (${u.speed})</th><th>% of max</th><th>ACWR</th></tr>`;
  if(!rows.length){$('wl-tbody').innerHTML=ROWS.length?'<tr><td colspan="14" style="padding:20px;color:var(--text3);text-align:left;">No sessions on this date.</td></tr>':'';return;}
  const top=f=>{const v=rows.map(r=>r[f]).filter(x=>x!=null).sort((a,b)=>b-a);return v.length>=4?v[Math.floor(v.length*0.25)]:Infinity;};
  const hot={total_distance_m:top('total_distance_m'),hsr_m:top('hsr_m'),sprint_m:top('sprint_m'),player_load:top('player_load')};
  const c=(r,f,txt)=>`<td${r[f]!=null&&r[f]>=hot[f]?' class="wl-hot"':''}>${txt}</td>`;
  $('wl-tbody').innerHTML=sortRows(rows).map(r=>`<tr>
    <td class="wl-name">${esc(r._name)}</td>
    <td class="l">${r._pos!=='—'?`<span class="pos-pill" style="background:${SPORT.posColors[r._pos]||'#888'}22;color:${SPORT.posColors[r._pos]||'var(--text2)'}">${esc(r._pos)}</span>`:'—'}</td>
    <td class="l" title="${esc(r.period_name||'')}">${esc(r.activity_name||r.session_type||'—')}${r.session_type&&r.activity_name&&r.session_type.toLowerCase()!==r.activity_name.toLowerCase()?` <span style="color:var(--text3)">· ${esc(r.session_type)}</span>`:''}</td>
    <td>${r.duration_min!=null?Math.round(r.duration_min):'—'}</td>
    ${c(r,'total_distance_m',fmtDist(r.total_distance_m,units()))}
    ${c(r,'hsr_m',fmtDist(r.hsr_m,units()))}
    ${c(r,'sprint_m',fmtDist(r.sprint_m,units()))}
    ${c(r,'player_load',r.player_load!=null?Math.round(r.player_load):'—')}
    <td>${r.player_load_per_min!=null?r.player_load_per_min.toFixed(1):'—'}</td>
    <td>${r.accels??'—'}</td>
    <td>${r.decels??'—'}</td>
    <td>${fmtSpeed(r.max_velocity_ms,units())}</td>
    <td${r._pctMax>=90?' class="wl-fast" title="90% or more of season top speed"':''}>${r._pctMax!=null?r._pctMax+'%':'—'}</td>
    <td><span class="wl-acwr z-${acwrZone(r._acwr)}">${r._acwr!=null?r._acwr.toFixed(2):'—'}</span></td>
  </tr>`).join('');
}

function renderPositions(rows){
  const u=UNITS[units()];
  const groups=SPORT.positions.map(p=>[p,rows.filter(r=>r._pos===p)]).filter(([,l])=>l.length);
  const team=rows.length?[['TEAM',rows]]:[];
  $('wl-pos').innerHTML=`<thead><tr><th>Group</th><th>Athletes</th><th>Dist (${u.dist})</th><th>HSR (${u.dist})</th><th>Sprint (${u.dist})</th><th>PlayerLoad</th><th>Accels</th><th>Decels</th><th>Top speed (${u.speed})</th></tr></thead><tbody>`+
    ([...groups,...team].map(([p,l])=>`<tr><td class="wl-name">${p==='TEAM'?'Team':esc(SPORT.posFull[p]||p)}</td><td>${l.length}</td>
      <td>${fmtDist(avg(l.map(r=>r.total_distance_m)),units())}</td><td>${fmtDist(avg(l.map(r=>r.hsr_m)),units())}</td><td>${fmtDist(avg(l.map(r=>r.sprint_m)),units())}</td>
      <td>${avg(l.map(r=>r.player_load))!=null?Math.round(avg(l.map(r=>r.player_load))):'—'}</td>
      <td>${avg(l.map(r=>r.accels))!=null?Math.round(avg(l.map(r=>r.accels))):'—'}</td><td>${avg(l.map(r=>r.decels))!=null?Math.round(avg(l.map(r=>r.decels))):'—'}</td>
      <td>${fmtSpeed(avg(l.map(r=>r.max_velocity_ms)),units())}</td></tr>`).join('')||`<tr><td colspan="9" style="padding:16px;color:var(--text3);text-align:left;">No sessions on this date.</td></tr>`)+'</tbody>';
}

function chart(id,config){
  context.api.kc(id);
  const el=$(id);if(!el) return;
  context.api.CH[id]=new Chart(el,config);
}

function renderTeamChart(){
  const end=selectedDate||ROWS[0]?.session_date;
  if(!end){context.api.kc('wl-team-chart');return;}
  const days=Array.from({length:28},(_,i)=>isoAdd(end,i-27));
  const per=days.map(d=>ROWS.filter(r=>r.session_date===d));
  const u=units();
  chart('wl-team-chart',{
    data:{labels:days.map(shortDate),datasets:[
      {type:'bar',label:'Avg PlayerLoad',data:per.map(l=>{const v=avg(l.map(r=>r.player_load));return v==null?null:Math.round(v);}),
        backgroundColor:days.map(d=>d===selectedDate?'#FE5000':'rgba(254,80,0,0.45)'),yAxisID:'y'},
      {type:'line',label:`Avg distance (${UNITS[u].dist})`,data:per.map(l=>{const v=avg(l.map(r=>r.total_distance_m));return v==null?null:Math.round(UNITS[u].d(v));}),
        borderColor:'#D9C3A5',backgroundColor:'#D9C3A5',pointRadius:2,tension:0.25,spanGaps:true,yAxisID:'y1'},
    ]},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{color:'#A08C78',font:{size:10}}}},
      scales:{x:{grid:GRID,ticks:{...TICK,maxRotation:0,autoSkip:true,maxTicksLimit:10}},
        y:{position:'left',grid:GRID,ticks:TICK,title:{display:true,text:'PlayerLoad',color:'#6A5646',font:{size:9}}},
        y1:{position:'right',grid:{drawOnChartArea:false},ticks:TICK,title:{display:true,text:UNITS[u].dist,color:'#6A5646',font:{size:9}}}}},
  });
}

function renderWorkloadAthleteChart(){
  const key=$('wl-athlete-sel')?.value;
  const end=selectedDate||ROWS[0]?.session_date;
  if(!key||!end){context.api.kc('wl-athlete-chart');return;}
  const hist=byAthlete().get(key)||[];
  const m=metric();
  const totals=dailyTotals(hist,m);
  const dn=iso=>Math.round(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10))/86400000);
  const conv=v=>v==null?null:DIST_METRICS.has(m)?Math.round(UNITS[units()].d(v)):Math.round(v);
  const days=Array.from({length:42},(_,i)=>isoAdd(end,i-41));
  const sum=(d,n)=>{let s=0;for(let k=0;k<n;k++)s+=totals.get(dn(d)-k)||0;return s;};
  const first=totals.size?Math.min(...totals.keys()):Infinity;
  chart('wl-athlete-chart',{
    data:{labels:days.map(shortDate),datasets:[
      {type:'bar',label:`Daily ${METRIC_LABEL[m]} (${metricUnit(m)})`,data:days.map(d=>conv(totals.get(dn(d))??null)),backgroundColor:days.map(d=>d===selectedDate?'#FE5000':'rgba(254,80,0,0.45)')},
      {type:'line',label:'Acute (7-day daily avg)',data:days.map(d=>dn(d)-first>=6?conv(sum(d,7)/7):null),borderColor:'#F87171',pointRadius:0,tension:0.3,spanGaps:true},
      {type:'line',label:'Chronic (28-day daily avg)',data:days.map(d=>dn(d)-first>=21?conv(sum(d,28)/28):null),borderColor:'#60A5FA',pointRadius:0,tension:0.3,spanGaps:true},
    ]},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{color:'#A08C78',font:{size:10}}}},
      scales:{x:{grid:GRID,ticks:{...TICK,maxRotation:0,autoSkip:true,maxTicksLimit:10}},y:{grid:GRID,ticks:TICK,beginAtZero:true}}},
  });
}

// ── Export ────────────────────────────────────────────────────────
function exportWorkloadCsv(){
  const rows=sortRows(dayRows());
  if(!rows.length){context.api.toast?.('No Catapult sessions on the selected date');return;}
  const u=UNITS[units()];
  const head=['Athlete','Position','Date','Activity','Session type','Minutes',`Total distance (${u.dist})`,`HSR (${u.dist})`,`Sprint (${u.dist})`,'PlayerLoad','PlayerLoad/min','Accels','Decels',`Top speed (${u.speed})`,'% of max speed',`ACWR (${METRIC_LABEL[metric()]})`];
  const cell=v=>{if(v==null||(typeof v==='number'&&!Number.isFinite(v)))return '';const s=String(v);return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  const d=v=>v==null?null:Math.round(u.d(v));
  const lines=[head,...rows.map(r=>[r._name,r._pos,r.session_date,r.activity_name,r.session_type,r.duration_min,d(r.total_distance_m),d(r.hsr_m),d(r.sprint_m),r.player_load,r.player_load_per_min,r.accels,r.decels,r.max_velocity_ms!=null?+u.s(r.max_velocity_ms).toFixed(1):null,r._pctMax,r._acwr])];
  const a=document.createElement('a');
  a.href='data:text/csv,'+encodeURIComponent(lines.map(l=>l.map(cell).join(',')).join('\n'));
  a.download=`bgsu-${SPORT.folder}-catapult-${selectedDate}.csv`;a.click();
}

// ── Import ────────────────────────────────────────────────────────
function chooseCatapultFile(){const f=$('wl-file');if(f){f.value='';f.click();}}

function handleCatapultFile(event){
  const file=event?.target?.files?.[0];
  if(!file) return;
  const lname=file.name.toLowerCase();
  const xlsx=/\.xlsx?$/.test(lname);
  if(!xlsx&&!lname.endsWith('.csv')){showImport(`<div class="wl-notice err">Please choose a Catapult .csv or .xlsx export.</div>`,false);return;}
  const reader=new FileReader();
  reader.onerror=()=>showImport(`<div class="wl-notice err">Could not read ${esc(file.name)}.</div>`,false);
  reader.onload=e=>{
    try{
      let rows;
      if(xlsx){
        const wb=XLSX.read(e.target.result,{type:'array'});
        rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,blankrows:false}).map(r=>r.map(c=>c==null?'':String(c)));
      } else rows=parseDelimited(e.target.result);
      previewCatapult(rows,file.name);
    } catch(err){
      console.error('Catapult file parse failed:',err);
      showImport(`<div class="wl-notice err">Could not read ${esc(file.name)}: ${esc(err.message)}</div>`,false);
    }
  };
  if(xlsx) reader.readAsArrayBuffer(file); else reader.readAsText(file);
}

// Exposed for tests: parse rows, match names to the roster, show the preview.
function previewCatapult(rows,fileName='catapult.csv'){
  const parsed=parseCatapultRows(rows);
  const matched=[],unmatched=new Map(),fuzzy=new Map();let former=0;
  for(const rec of parsed.records){
    const res=context.api.findBestMatch(rec.athlete_name);
    if(!res||res.matchType==='ambiguous-last-name'){unmatched.set(rec.athlete_name,res?.matchType==='ambiguous-last-name'?'several athletes share this last name':'not on the roster');continue;}
    const a=res.athlete,canon=a._canonicalName||a.name;
    if(context.api.isFormerPlayer?.(canon)){former++;continue;}
    if(!res.exact) fuzzy.set(rec.athlete_name,canon);
    matched.push({...rec,athlete_name:canon,athlete_id:a._dbId||null,_from:rec.athlete_name,_pos:a.pos});
  }
  pending={records:matched,fileName};
  const u=UNITS[units()];
  const dates=[...new Set(matched.map(r=>r.session_date))].sort();
  const missingLabels={date:'Date',duration:'Duration',distance:'Total Distance',hsr:'High-Speed Running',sprint:'Sprint Distance',playerLoad:'Total Player Load',maxVel:'Maximum Velocity',accels:'Accelerations',decels:'Decelerations'};
  const parts=[];
  parts.push(`<div style="font-family:var(--fm);font-size:11px;color:var(--text2);margin-bottom:10px;"><b style="color:var(--text)">${esc(fileName)}</b> · ${parsed.records.length} athlete-session${parsed.records.length===1?'':'s'} read · <b style="color:var(--green)">${matched.length} matched to the roster</b>${dates.length?` · ${dates.length===1?fmtDate(dates[0]):`${fmtDate(dates[0])} → ${fmtDate(dates[dates.length-1])}`}`:''}</div>`);
  for(const w of parsed.warnings) parts.push(`<div class="wl-notice warn">${esc(w)}</div>`);
  if(parsed.missing?.length&&parsed.columns) parts.push(`<div class="wl-notice">Columns not in this export (left blank): ${parsed.missing.map(k=>missingLabels[k]).join(', ')}. Add them to your Catapult export template to fill them in.</div>`);
  if(unmatched.size) parts.push(`<div class="wl-notice warn">Not saved — ${unmatched.size} name${unmatched.size===1?'':'s'} not matched: ${[...unmatched].map(([n,why])=>`${esc(n)} <span style="color:var(--text3)">(${why})</span>`).join(', ')}. Add them in Roster Setup (or fix the spelling in Catapult), then import again.</div>`);
  if(fuzzy.size) parts.push(`<div class="wl-notice">Close-name matches — check these: ${[...fuzzy].map(([f,t])=>`${esc(f)} → <b>${esc(t)}</b>`).join(', ')}</div>`);
  if(former) parts.push(`<div class="wl-notice">${former} session${former===1?'':'s'} for former players skipped.</div>`);
  if(matched.length){
    const existing=new Set(ROWS.map(r=>`${context.api.nameKey(r.athlete_name)}|${r.session_date}|${(r.activity_name||'').toLowerCase()}`));
    const replacing=matched.filter(r=>existing.has(`${context.api.nameKey(r.athlete_name)}|${r.session_date}|${(r.activity_name||'').toLowerCase()}`)).length;
    if(replacing) parts.push(`<div class="wl-notice">${replacing} of these sessions are already saved and will be replaced with the values in this file.</div>`);
    parts.push(`<div style="overflow-x:auto;"><table class="wl-tbl"><thead><tr><th>Athlete</th><th class="l">Date</th><th class="l">Activity</th><th class="l">Type</th><th>Min</th><th>Dist (${u.dist})</th><th>HSR (${u.dist})</th><th>Sprint (${u.dist})</th><th>PlayerLoad</th><th>Accels</th><th>Decels</th><th>Top speed (${u.speed})</th></tr></thead><tbody>${
      matched.slice(0,12).map(r=>`<tr><td class="wl-name">${esc(r.athlete_name)}</td><td class="l">${r.session_date}</td><td class="l">${esc(r.activity_name||'—')}${r.period_name&&r.period_name!=='Session'?` <span style="color:var(--text3)">(${esc(r.period_name)})</span>`:''}</td><td class="l">${esc(r.session_type)}</td>
        <td>${r.duration_min!=null?Math.round(r.duration_min):'—'}</td><td>${fmtDist(r.total_distance_m,units())}</td><td>${fmtDist(r.hsr_m,units())}</td><td>${fmtDist(r.sprint_m,units())}</td>
        <td>${r.player_load!=null?Math.round(r.player_load):'—'}</td><td>${r.accels??'—'}</td><td>${r.decels??'—'}</td><td>${fmtSpeed(r.max_velocity_ms,units())}</td></tr>`).join('')
    }</tbody></table>${matched.length>12?`<div style="font-size:9px;color:var(--text3);font-family:var(--fm);margin-top:6px;">… +${matched.length-12} more</div>`:''}</div>`);
  }
  showImport(parts.join(''),matched.length>0&&loadError!=='missing');
  return {matched:matched.length,unmatched:[...unmatched.keys()],warnings:parsed.warnings};
}

function showImport(html,canSave){
  $('wl-import').style.display='block';
  $('wl-import-body').innerHTML=html;
  const b=$('wl-import-save');b.disabled=!canSave;b.style.opacity=canSave?'1':'0.4';
}
function cancelCatapultImport(){pending=null;$('wl-import').style.display='none';$('wl-import-body').innerHTML='';}

let saving=false;
async function saveCatapultImport(){
  if(!pending?.records?.length||saving) return;
  if(!context.api.sb||!context.api.currentUser){showImport('<div class="wl-notice err">Sign in before importing.</div>',false);return;}
  saving=true;
  const btn=$('wl-import-save');btn.disabled=true;btn.textContent='SAVING…';
  const by=context.api.currentUser?.email||null;
  const payload=pending.records.map(r=>({
    athlete_id:r.athlete_id,athlete_name:r.athlete_name,session_date:r.session_date,
    activity_name:r.activity_name||'',session_type:r.session_type,period_name:r.period_name||null,
    duration_min:r.duration_min,total_distance_m:r.total_distance_m,hsr_m:r.hsr_m,sprint_m:r.sprint_m,
    player_load:r.player_load,player_load_per_min:r.player_load_per_min,max_velocity_ms:r.max_velocity_ms,
    accels:r.accels,decels:r.decels,source_file:pending.fileName,created_by:by,
  }));
  try{
    for(let i=0;i<payload.length;i+=500){
      const {error}=await context.api.sb.from(TABLE).upsert(payload.slice(i,i+500),{onConflict:'athlete_name,session_date,activity_name'});
      if(error) throw error;
    }
    const newest=payload.map(r=>r.session_date).sort().pop();
    const n=payload.length;
    cancelCatapultImport();
    await loadCatapult(true);
    selectedDate=newest;
    populateDates();populateAthletes();renderWorkload();
    context.api.toast?.(`✓ Saved ${n} Catapult session${n===1?'':'s'}`);
  } catch(e){
    console.error('Catapult save failed:',e);
    showImport(`<div class="wl-notice err">Save failed: ${esc(e.message||e)}. Nothing was changed for the sessions that failed; try again.</div>`+$('wl-import-body').innerHTML,true);
  } finally {
    saving=false;btn.textContent='SAVE SESSIONS';
  }
}

return Object.defineProperties({}, {
  initWorkload: {enumerable:true, configurable:true, get:()=>initWorkload},
  renderWorkload: {enumerable:true, configurable:true, get:()=>renderWorkload},
  renderWorkloadAthleteChart: {enumerable:true, configurable:true, get:()=>renderWorkloadAthleteChart},
  exportWorkloadCsv: {enumerable:true, configurable:true, get:()=>exportWorkloadCsv},
  chooseCatapultFile: {enumerable:true, configurable:true, get:()=>chooseCatapultFile},
  handleCatapultFile: {enumerable:true, configurable:true, get:()=>handleCatapultFile},
  previewCatapult: {enumerable:true, configurable:true, get:()=>previewCatapult},
  cancelCatapultImport: {enumerable:true, configurable:true, get:()=>cancelCatapultImport},
  saveCatapultImport: {enumerable:true, configurable:true, get:()=>saveCatapultImport},
  CATAPULT_ROWS: {enumerable:true, configurable:true, get:()=>ROWS},
});
}
