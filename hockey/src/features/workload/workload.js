// Extracted from the authoritative reference; see source line annotations.
// Dependencies are supplied per application instance, never through window.
import {gameOn,gameLabel} from '../../schedule.js';
export function createModule(context) {
const document=context.document;
const window=context.window;
const Chart=context.Chart;
const XLSX=context.XLSX;
const setTimeout=context.setTimeout;
const clearTimeout=context.clearTimeout;
const requestAnimationFrame=context.requestAnimationFrame;
// Workload sort
// Reference: originals/hockey.html:2585
const WL_SORT_KEYS = ['jumpVol','avgJumpHt','playerLoad','acuteLoad','chronicLoad','acwr'];


// Reference: originals/hockey.html:2586
function populateWLSort(){
  context.api.populateMetricSelect('wl-sort', WL_SORT_KEYS);
}


// Reference: originals/hockey.html:2844
let wlFocusAthlete=null;

// athlete id currently focused in history charts
// Reference: originals/hockey.html:2846
function initWL(){
  const signal=context.signal;
  return Promise.all([context.api.loadAllSessions(), context.api.loadAllSessionDrills(), context.api.loadKinexonDrills()]).then(()=>{
    if(signal?.aborted)return;
    console.log('WL: SESSIONS loaded, count=', context.api.SESSIONS.length, 'firstbeat=', Object.keys(context.api.getKinexonSessions()).length, 'drills=', context.api.SESSION_DRILLS.length);
    renderKX();
    renderWLKpis(); renderWLBoard(); renderWLHistory();
  });
}


// Reference: originals/hockey.html:2853
function renderWLKpis(){
  const kSessions=context.api.getKinexonSessions();

  // Populate date dropdown with all available session dates
  const allDates=[...new Set(Object.values(kSessions).flat().map(s=>s.test_date))].sort().reverse();
  const dateSel=document.getElementById('wl-date-sel');
  if(dateSel&&allDates.length){
    const currentVal=dateSel.value;
    dateSel.innerHTML=allDates.map(d=>`<option value="${d}">${context.api.fmtDate(d)||d}</option>`).join('');
    if(currentVal&&allDates.includes(currentVal)) dateSel.value=currentVal;
  } else if(dateSel){
    dateSel.innerHTML='<option value="">No sessions yet</option>';
  }

  const selectedDate=dateSel?.value||allDates[0]||null;

  // Populate athlete dropdown with athletes who have Firstbeat sessions
  const athSel=document.getElementById('wl-athlete-sel');
  if(athSel){
    const currentAth=athSel.value;
    const athWithData=context.api.rosterAthletes().filter(a=>{
      const nm=context.api.normName(a._canonicalName||a.name);
      return kSessions[nm]||Object.keys(kSessions).some(k=>k.replace(/\s+/g,' ')===nm.replace(/\s+/g,' '));
    });
    athSel.innerHTML='<option value="">Team average</option>'+
      athWithData.map(a=>`<option value="${a.id}">${a._canonicalName||a.name} (${a.pos})</option>`).join('');
    if(currentAth) athSel.value=currentAth;
  }

  const latestPerAthlete=context.api.rosterAthletes().map(a=>{
    const nm=context.api.normName(a._canonicalName||a.name);
    let sessions=kSessions[nm];
    if(!sessions){
      const key=Object.keys(kSessions).find(k=>k===nm||k.replace(/\s+/g,' ')===nm.replace(/\s+/g,' '));
      sessions=key?kSessions[key]:null;
    }
    const dated=selectedDate?sessions?.find(s=>s.test_date===selectedDate):null;
    return dated||sessions?.[0]||null;
  }).filter(Boolean);
  if(!latestPerAthlete.length){
    document.getElementById('wl-kpis').innerHTML=`<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--text3);font-family:var(--fm);font-size:11px;">No Firstbeat data yet. Import a Firstbeat export CSV/TSV to populate this page.</div>`;
    return;
  }
  const avg=k=>{const vals=latestPerAthlete.map(s=>s[k]).filter(v=>v!=null&&!isNaN(v));return vals.length?vals.reduce((s,v)=>s+v,0)/vals.length:null;};
  const kpis=[
    {label:'Avg TRIMP Total',   value:avg('trimp_total'),        fmt:v=>Math.round(v),  unit:'',         color:'#FE5000'},
    {label:'Avg HR',            value:avg('avg_hr'),             fmt:v=>Math.round(v),  unit:'bpm',      color:'#FCD34D'},
    {label:'Avg Efficiency',    value:avg('effic_score'),        fmt:v=>v.toFixed(2),   unit:'',         color:'#4ADE80'},
    {label:'Athletes Tracked',  value:latestPerAthlete.length,   fmt:v=>v,              unit:'of '+context.api.rosterAthletes().length, color:'#CDA077'},
  ];
  document.getElementById('wl-kpis').innerHTML=kpis.map(k=>`
    <div class="kpi-card">
      <div class="kpi-lbl">${k.label}</div>
      <div class="kpi-val" style="color:${k.color};">${k.value!=null?k.fmt(k.value):'—'}</div>
      <div class="kpi-sub">${k.unit}</div>
    </div>`).join('');
}


// Reference: originals/hockey.html:2911
function renderWLBoard(){
  const sortKey=document.getElementById('wl-sort')?.value||'jumpVol';
  const sortMap={jumpVol:'trimp_total',avgHR:'avg_hr',efficScore:'effic_score',duration:'session_duration_min'};
  const sessionKey=sortMap[sortKey]||'trimp_total';
  const kSessions=context.api.getKinexonSessions();
  const selectedDate=document.getElementById('wl-date-sel')?.value||null;
  const medals=['🥇','🥈','🥉'];

  const rows=context.api.rosterAthletes().map(a=>{
    const nm=context.api.normName(a._canonicalName||a.name);
    let sessions=kSessions[nm];
    if(!sessions){
      const key=Object.keys(kSessions).find(k=>k===nm||k.replace(/\s+/g,' ')===nm.replace(/\s+/g,' '));
      sessions=key?kSessions[key]:null;
    }
    // Use selected date session, fallback to most recent
    const sess=selectedDate
      ? (sessions?.find(s=>s.test_date===selectedDate)||null)
      : (sessions?.[0]||null);
    return {a, sess};
  }).filter(r=>r.sess!=null)
    .sort((x,y)=>{
      const vx=x.sess[sessionKey]??-1;
      const vy=y.sess[sessionKey]??-1;
      return vy-vx;
    });

  if(!rows.length){
    document.getElementById('wl-tbody').innerHTML=`<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text3);font-family:var(--fm);">No Firstbeat session data. Import a Firstbeat export.</td></tr>`;
    return;
  }

  document.getElementById('wl-tbody').innerHTML=rows.map(({a,sess},i)=>{
    const d=sess.test_date?context.api.fmtDate(sess.test_date):'—';

    // Traffic light color helper
    const tlColor=(v,lo,hi)=>{
      if(v==null) return 'var(--text3)';
      if(v>=hi)  return 'rgba(248,113,113,0.9)';  // red
      if(v>=lo)  return 'rgba(252,211,77,0.9)';   // yellow
      return            'rgba(74,222,128,0.9)';    // green
    };

    const td=(v,color='var(--text3)')=>v!=null&&v!==undefined
      ?`<td style="text-align:center;padding:5px 8px;font-family:var(--fm);font-size:11px;color:${color};">${v}</td>`
      :`<td style="text-align:center;padding:5px 8px;font-family:var(--fm);font-size:11px;color:var(--text3);">—</td>`;

    const durMin=sess.session_duration_min!=null?Math.round(sess.session_duration_min):null;
    const avgHR=sess.avg_hr!=null?Math.round(sess.avg_hr):null;
    const trimp=sess.trimp_total!=null?Math.round(sess.trimp_total):null;

    const isActive=wlFocusAthlete===a.id;
    return `<tr class="r${i+1}" data-onclick="wlFocusRow(${a.id})" style="cursor:pointer;${isActive?'background:rgba(254,80,0,0.06);':''}" title="Click to view session history">
      <td class="rn" style="padding:5px 8px;">${i<3?medals[i]:i+1}</td>
      <td style="padding:5px 8px;"><div style="display:flex;align-items:center;gap:7px;">${context.api.ava(a)}<div><div style="font-weight:500;">${a._canonicalName||a.name}</div><div style="font-size:9px;color:var(--text3);font-family:var(--fm);">${d}</div></div></div></td>
      <td style="padding:5px 8px;">${context.api.posPill(a.pos)}</td>
      ${td(sess.session_type||'—','var(--text3)')}
      ${td(trimp, tlColor(trimp,100,160))}
      ${td(sess.trimp_per_min!=null?sess.trimp_per_min.toFixed(2):null,'var(--text3)')}
      ${td(avgHR, tlColor(avgHR,140,165))}
      ${td(sess.effic_score!=null?sess.effic_score.toFixed(2):null,'var(--text)')}
    </tr>`;
  }).join('');

  renderDrillBreakdown();
}

// Bar chart + table of TRIMP-by-drill for the currently focused athlete on
// the currently selected date (from the sessions board above). Built from
// Firstbeat's per-drill "Lap" rows, captured separately from the day-total
// "Measurement" rows.
// Reference: originals/hockey.html:2982
function renderDrillBreakdown(){
  const label=document.getElementById('wl-drill-label');
  const tableEl=document.getElementById('wl-drill-table');
  context.api.kc('wl-drill-chart');

  const date=document.getElementById('wl-date-sel')?.value;
  if(!date){
    label.textContent='Pick a date above to see TRIMP by drill';
    tableEl.innerHTML='';
    return;
  }

  if(!wlFocusAthlete){
    renderDrillBreakdownTeamAvg(date,label,tableEl);
    return;
  }

  const athlete=context.api.ATHLETES.find(a=>a.id===wlFocusAthlete);
  if(!athlete){
    label.textContent='Pick a date above to see TRIMP by drill';
    tableEl.innerHTML='';
    return;
  }
  const drills=context.api.SESSION_DRILLS.filter(d=>d.athlete_id===athlete._dbId&&d.test_date===date);
  if(!drills.length){
    label.textContent=`${athlete._canonicalName||athlete.name} — ${context.api.fmtDate(date)||date}: no drill-level data for this date`;
    tableEl.innerHTML='';
    return;
  }
  const totalTrimp=drills.reduce((s,d)=>s+(d.trimp||0),0);
  label.textContent=`${athlete._canonicalName||athlete.name} — ${context.api.fmtDate(date)||date} — ${drills.length} drills, ${totalTrimp.toFixed(0)} TRIMP total`;

  const sorted=[...drills].sort((a,b)=>(b.trimp||0)-(a.trimp||0));
  context.api.CH['wl-drill-chart']=new Chart(document.getElementById('wl-drill-chart'),{
    type:'bar',
    data:{labels:sorted.map(d=>d.drill_name),datasets:[{
      label:'TRIMP',
      data:sorted.map(d=>d.trimp),
      backgroundColor:'rgba(254,80,0,0.7)',
      borderRadius:3,borderSkipped:false,
    }]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',
      plugins:{legend:{display:false},tooltip:{callbacks:{
        label:ctx=>`TRIMP: ${ctx.raw?.toFixed?.(1)??ctx.raw}`
      }}},
      scales:{
        x:{grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9,family:'Share Tech Mono'}}},
        y:{grid:{display:false},ticks:{color:'#BCA898',font:{size:9,family:'Share Tech Mono'}}}
      }
    }
  });

  tableEl.innerHTML=`<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:var(--fm);">
    <thead><tr style="color:var(--text3);text-align:left;">
      <th style="padding:5px 8px;">Drill</th><th style="padding:5px 8px;text-align:center;">Duration</th>
      <th style="padding:5px 8px;text-align:center;">TRIMP</th><th style="padding:5px 8px;text-align:center;">TRIMP/min</th>
      <th style="padding:5px 8px;text-align:center;">Movement Load</th><th style="padding:5px 8px;text-align:center;">Avg HR</th>
    </tr></thead><tbody>${sorted.map(d=>`<tr style="border-top:1px solid var(--border);">
      <td style="padding:5px 8px;">${d.drill_name}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--text3);">${d.duration_min!=null?d.duration_min.toFixed(1)+' min':'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--orange);">${d.trimp!=null?d.trimp.toFixed(1):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--yellow);">${d.trimp_per_min!=null?d.trimp_per_min.toFixed(2):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:#60A5FA;">${d.movement_load!=null?d.movement_load.toFixed(1):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:#F87171;">${d.avg_hr!=null?Math.round(d.avg_hr):'—'}</td>
    </tr>`).join('')}</tbody></table>`;
}

// Team-average view: same chart/table shape as the individual view above,
// but each "drill" bar is the AVERAGE TRIMP/duration/HR across every athlete
// who ran that drill on the selected date — lets a coach see which drills
// ran hottest across the whole team, independent of any one player.
// Reference: originals/hockey.html:3053
function renderDrillBreakdownTeamAvg(date,label,tableEl){
  const drillsOnDate=context.api.SESSION_DRILLS.filter(d=>d.test_date===date);
  if(!drillsOnDate.length){
    label.textContent=`Team average — ${context.api.fmtDate(date)||date}: no drill-level data for this date`;
    tableEl.innerHTML='';
    return;
  }
  const byDrill={};
  for(const d of drillsOnDate){
    if(!byDrill[d.drill_name]) byDrill[d.drill_name]={drill_name:d.drill_name,trimps:[],durations:[],hrs:[],trimpMins:[],movementLoads:[],athletes:new Set()};
    const g=byDrill[d.drill_name];
    if(d.trimp!=null) g.trimps.push(d.trimp);
    if(d.duration_min!=null) g.durations.push(d.duration_min);
    if(d.avg_hr!=null) g.hrs.push(d.avg_hr);
    if(d.trimp_per_min!=null) g.trimpMins.push(d.trimp_per_min);
    if(d.movement_load!=null) g.movementLoads.push(d.movement_load);
    g.athletes.add(d.athlete_id);
  }
  const avg=arr=>arr.length?arr.reduce((s,v)=>s+v,0)/arr.length:null;
  const rows=Object.values(byDrill).map(g=>({
    drill_name:g.drill_name,
    avgTrimp:avg(g.trimps),
    avgDuration:avg(g.durations),
    avgHr:avg(g.hrs),
    avgTrimpPerMin:avg(g.trimpMins),
    avgMovementLoad:avg(g.movementLoads),
    athleteCount:g.athletes.size,
  }));
  const totalAthletes=new Set(drillsOnDate.map(d=>d.athlete_id)).size;
  label.textContent=`Team average — ${context.api.fmtDate(date)||date} — ${rows.length} drills across ${totalAthletes} athletes`;

  const sorted=[...rows].sort((a,b)=>(b.avgTrimp||0)-(a.avgTrimp||0));
  context.api.CH['wl-drill-chart']=new Chart(document.getElementById('wl-drill-chart'),{
    type:'bar',
    data:{labels:sorted.map(d=>d.drill_name),datasets:[{
      label:'Avg TRIMP',
      data:sorted.map(d=>d.avgTrimp),
      backgroundColor:'rgba(254,80,0,0.7)',
      borderRadius:3,borderSkipped:false,
    }]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',
      plugins:{legend:{display:false},tooltip:{callbacks:{
        label:ctx=>`Avg TRIMP: ${ctx.raw?.toFixed?.(1)??ctx.raw}`,
        afterLabel:ctx=>`${sorted[ctx.dataIndex].athleteCount} athlete${sorted[ctx.dataIndex].athleteCount!==1?'s':''}`
      }}},
      scales:{
        x:{grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9,family:'Share Tech Mono'}}},
        y:{grid:{display:false},ticks:{color:'#BCA898',font:{size:9,family:'Share Tech Mono'}}}
      }
    }
  });

  tableEl.innerHTML=`<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:var(--fm);">
    <thead><tr style="color:var(--text3);text-align:left;">
      <th style="padding:5px 8px;">Drill</th><th style="padding:5px 8px;text-align:center;">Avg Duration</th>
      <th style="padding:5px 8px;text-align:center;">Avg TRIMP</th><th style="padding:5px 8px;text-align:center;">Avg TRIMP/min</th>
      <th style="padding:5px 8px;text-align:center;">Avg Movement Load</th><th style="padding:5px 8px;text-align:center;">Avg HR</th>
    </tr></thead><tbody>${sorted.map(d=>`<tr style="border-top:1px solid var(--border);">
      <td style="padding:5px 8px;">${d.drill_name}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--text3);">${d.avgDuration!=null?d.avgDuration.toFixed(1)+' min':'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--orange);">${d.avgTrimp!=null?d.avgTrimp.toFixed(1):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:var(--yellow);">${d.avgTrimpPerMin!=null?d.avgTrimpPerMin.toFixed(2):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:#60A5FA;">${d.avgMovementLoad!=null?d.avgMovementLoad.toFixed(1):'—'}</td>
      <td style="padding:5px 8px;text-align:center;color:#F87171;">${d.avgHr!=null?Math.round(d.avgHr):'—'}</td>
    </tr>`).join('')}</tbody></table>`;
}


// Reference: originals/hockey.html:3120
function wlSelectAthlete(){
  const sel=document.getElementById('wl-athlete-sel');
  wlFocusAthlete=sel?.value?parseInt(sel.value):null;
  renderWLBoard();
  renderWLHistory();
}


// Reference: originals/hockey.html:3127
function wlFocusRow(athleteId){
  wlFocusAthlete=(wlFocusAthlete===athleteId||athleteId===null)?null:athleteId;
  // Sync dropdown
  const sel=document.getElementById('wl-athlete-sel');
  if(sel) sel.value=wlFocusAthlete||'';
  renderWLBoard();
  renderWLHistory();
  const btn=document.getElementById('wl-clear-focus');
  if(btn) btn.style.display=wlFocusAthlete?'block':'none';
}


// Reference: originals/hockey.html:3138
function renderWLHistory(){
  context.api.kc('wl-accel-chart'); context.api.kc('wl-jump-chart'); context.api.kc('wl-dur-chart');

  const kSessions=context.api.getKinexonSessions();
  const allDates=[...new Set(Object.values(kSessions).flat().map(s=>s.test_date))].sort();
  if(!allDates.length){
    // #wl-focus-label is not in the page template, so fall back to the calendar label instead of throwing.
    const emptyLbl=document.getElementById('wl-focus-label')||document.getElementById('wl-cal-label');
    if(emptyLbl) emptyLbl.textContent='No Firstbeat session data yet.';
    return;
  }

  const endDateEl=document.getElementById('wl-date');
  // Default end date = most recent session date
  if(endDateEl&&!endDateEl.value) endDateEl.value=allDates[allDates.length-1];
  const endDate=endDateEl?.value||allDates[allDates.length-1];

  // Build 7-day window ending on selected date
  const end=new Date(endDate+'T12:00:00');
  const days=[];
  for(let i=6;i>=0;i--){
    const d=new Date(end);
    d.setDate(d.getDate()-i);
    days.push(d.toISOString().slice(0,10));
  }

  // Only show days that either have data OR are within the window
  // But label all 7 days so the x-axis is consistent
  const dayLabels=days.map(d=>{
    const dt=new Date(d+'T12:00:00');
    return dt.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  });

  const focusAthlete=wlFocusAthlete?context.api.ATHLETES.find(a=>a.id===wlFocusAthlete):null;

  // Update focus label (keep for row-click feedback)
  const lbl=document.getElementById('wl-focus-label');
  if(lbl) lbl.textContent=focusAthlete
    ?`📍 ${focusAthlete._canonicalName||focusAthlete.name}`
    :'';

  const getSessionsForDay=(date)=>{
    if(focusAthlete){
      const nm=context.api.normName(focusAthlete._canonicalName||focusAthlete.name);
      let athSessions=kSessions[nm];
      if(!athSessions){
        const key=Object.keys(kSessions).find(k=>k.replace(/\s+/g,' ')===nm.replace(/\s+/g,' '));
        athSessions=key?kSessions[key]:[];
      }
      return (athSessions||[]).filter(s=>s.test_date===date);
    }
    // Team view: take only the BEST session per athlete for this date — not
    // every row. Each athlete's array is already sorted (real, properly-linked
    // row first; stale orphaned duplicates last), so .find() picks the correct
    // one. Flattening every row here would dilute the average with old
    // leftover duplicate rows that shouldn't count as separate athletes.
    return Object.values(kSessions)
      .map(athSessions=>athSessions.find(s=>s.test_date===date))
      .filter(Boolean);
  };

  // TRIMP — avg per athlete for team view, session value for individual
  const accelData=days.map(d=>{
    const ss=getSessionsForDay(d);
    const vals=ss.map(s=>s.trimp_total).filter(v=>v!=null&&v>0);
    if(!vals.length) return null;
    // Team view: average per athlete. Individual view: their value directly.
    return focusAthlete
      ? parseFloat(vals[0].toFixed(1))
      : parseFloat((vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1));
  });
  // Avg HR — avg per athlete for team view, session value for individual
  const hrData=days.map(d=>{
    const ss=getSessionsForDay(d);
    const vals=ss.map(s=>s.avg_hr).filter(v=>v!=null&&v>0);
    if(!vals.length) return null;
    return focusAthlete
      ? Math.round(vals[0])
      : Math.round(vals.reduce((a,b)=>a+b,0)/vals.length);
  });
  const hasSession= days.map(d=>getSessionsForDay(d).length>0);
  const jumpLabel = focusAthlete?'AVG HR':'TEAM AVG HR';
  const jTitle=document.getElementById('wl-jump-title');
  if(jTitle) jTitle.textContent=jumpLabel;
  if(!hasSession.some(Boolean)&&focusAthlete){
    if(lbl) lbl.textContent=`📍 ${focusAthlete._canonicalName||focusAthlete.name} — no data in this 7-day window, adjust date`;
  }

  const chartBase={
    responsive:true, maintainAspectRatio:false,
    plugins:{legend:{display:false}},
    scales:{
      x:{grid:{display:false},ticks:{color:'#6A5646',font:{size:9,family:'Share Tech Mono'},maxRotation:30}},
      y:{grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9}},beginAtZero:true}
    }
  };

  // TRIMP bar chart
  const accelLabel=focusAthlete?'TRIMP Total':'Avg TRIMP / Athlete';
  context.api.CH['wl-accel-chart']=new Chart(document.getElementById('wl-accel-chart'),{
    type:'bar',
    data:{labels:dayLabels,datasets:[{
      label:accelLabel,
      data:accelData,
      backgroundColor:days.map((d,i)=>hasSession[i]
        ?(d===endDate?'rgba(254,80,0,0.9)':'rgba(254,80,0,0.55)')
        :'rgba(254,80,0,0.08)'),
      borderRadius:3,borderSkipped:false,
    }]},
    options:{...chartBase,plugins:{...chartBase.plugins,
      tooltip:{callbacks:{label:ctx=>ctx.raw!=null?`${accelLabel}: ${ctx.raw}`:'No session'}}
    }}
  });

  // Update section label
  const accelTitle=document.getElementById('wl-accel-title');
  if(accelTitle) accelTitle.textContent=focusAthlete?'TRIMP LOAD':'AVG TRIMP LOAD / ATHLETE';

  // Avg HR line chart
  context.api.CH['wl-jump-chart']=new Chart(document.getElementById('wl-jump-chart'),{
    type:'line',
    data:{labels:dayLabels,datasets:[
      {label:'Avg HR (bpm)', data:hrData, borderColor:'#F87171', backgroundColor:'rgba(248,113,113,0.15)',
       fill:true, tension:0.3, pointRadius:3, pointBackgroundColor:'#F87171'},
    ]},
    options:{...chartBase,
      plugins:{legend:{display:false},tooltip:{callbacks:{
        label:ctx=>`Avg HR: ${ctx.raw??'—'} bpm`
      }}},
    }
  });
  // ── 14-day duration chart ──
  const end14=new Date(endDate+'T12:00:00');
  const days14=[];
  for(let i=13;i>=0;i--){
    const d=new Date(end14); d.setDate(d.getDate()-i);
    days14.push(d.toISOString().slice(0,10));
  }
  const day14Labels=days14.map(d=>{
    const dt=new Date(d+'T12:00:00');
    return dt.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  });
  const durData=days14.map(d=>{
    const ss=getSessionsForDay(d);
    const vals=ss.map(s=>s.session_duration_min).filter(v=>v!=null&&v>0);
    if(!vals.length) return null;
    return focusAthlete
      ? parseFloat(vals[0].toFixed(1))
      : parseFloat((vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1));
  });
  const hasDurSession=days14.map(d=>getSessionsForDay(d).some(s=>s.session_duration_min!=null&&s.session_duration_min>0));
  const durTitle=document.getElementById('wl-dur-title');
  if(durTitle) durTitle.textContent=focusAthlete
    ?`SESSION DURATION — ${focusAthlete._canonicalName||focusAthlete.name} — 14 DAYS`
    :'AVG SESSION DURATION / ATHLETE — 14 DAYS';
  context.api.CH['wl-dur-chart']=new Chart(document.getElementById('wl-dur-chart'),{
    type:'bar',
    data:{labels:day14Labels,datasets:[{
      label:'Duration (min)',
      data:durData,
      backgroundColor:days14.map((d,i)=>hasDurSession[i]
        ?(d===endDate?'rgba(205,160,119,0.9)':'rgba(205,160,119,0.5)')
        :'rgba(205,160,119,0.08)'),
      borderRadius:3,borderSkipped:false,
    }]},
    options:{
      responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>ctx.raw!=null?`${ctx.raw} min`:'No session'}}},
      scales:{
        x:{grid:{display:false},ticks:{color:'#6A5646',font:{size:9,family:'Share Tech Mono'},maxRotation:30}},
        y:{grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9}},beginAtZero:true}
      }
    }
  });
  renderWLCalendar(days14, getSessionsForDay, focusAthlete, endDate);
}


// Reference: originals/hockey.html:3311
function renderWLCalendar(days14, getSessionsForDay, focusAthlete, endDate){
  const cal=document.getElementById('wl-calendar');
  const lbl=document.getElementById('wl-cal-label');
  if(!cal) return;

  if(lbl) lbl.textContent=focusAthlete
    ?`${focusAthlete._canonicalName||focusAthlete.name} · click row again for team view`
    :'Team averages · click athlete row to filter';

  // Color helpers — Green/Yellow/Red thresholds
  const thresholdColor=(v, lo, hi)=>{
    if(v==null) return 'var(--bg3)';
    if(v>=hi)   return 'rgba(248,113,113,0.75)';  // red
    if(v>=lo)   return 'rgba(252,211,77,0.75)';   // yellow
    return              'rgba(74,222,128,0.75)';   // green
  };
  // TRIMP:      green <100, yellow 100-160, red >160
  const trimpColor=(v)=>thresholdColor(v,100,160);
  // Avg HR:     green <140, yellow 140-165, red >165
  const hrColor=(v)=>thresholdColor(v,140,165);
  // Duration:    green <60, yellow 60-120, red >120
  const durColor=(v)=>thresholdColor(v,60,120);

  cal.innerHTML = days14.map(date=>{
    const ss=getSessionsForDay(date);
    const hasData=ss.length>0;
    const n=focusAthlete?1:Math.max(ss.length,1);

    const trimp=hasData?(()=>{
      const vals=ss.map(s=>s.trimp_total).filter(v=>v!=null&&v>0);
      return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
    })():null;
    const avgHR=hasData?(()=>{
      const vals=ss.map(s=>s.avg_hr).filter(v=>v!=null&&v>0);
      return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
    })():null;
    const duration=hasData?(()=>{
      const vals=ss.map(s=>s.session_duration_min).filter(v=>v!=null&&v>0);
      return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
    })():null;

    const dt=new Date(date+'T12:00:00');
    const dayLabel=dt.toLocaleDateString('en-US',{weekday:'short'});
    const dateLabel=dt.toLocaleDateString('en-US',{month:'short',day:'numeric'});
    const isToday=date===new Date().toISOString().slice(0,10);
    const isEnd=date===endDate;

    return `<div style="
      background:${hasData?'var(--bg2)':'var(--bg)'};
      border:1px solid ${isEnd?'var(--orange)':isToday?'rgba(254,80,0,0.3)':'var(--border)'};
      border-radius:var(--r);
      padding:8px 6px;
      min-height:110px;
      position:relative;
      ${!hasData?'opacity:0.4;':''}
    ">
      <div style="font-family:var(--fh);font-size:9px;color:${isEnd?'var(--orange)':'var(--text3)'};letter-spacing:0.5px;margin-bottom:2px;">${dayLabel}</div>
      <div style="font-family:var(--fm);font-size:10px;color:${isEnd?'var(--orange)':'var(--text)'};margin-bottom:6px;font-weight:${isEnd?'700':'400'};">${dateLabel}</div>
      ${hasData?`
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div style="background:${trimpColor(trimp)};border-radius:3px;padding:3px 5px;">
            <div style="font-size:8px;color:rgba(255,255,255,0.6);font-family:var(--fm);">TRIMP</div>
            <div style="font-size:13px;font-family:var(--fh);color:#fff;font-weight:700;">${trimp??'—'}</div>
          </div>
          <div style="background:${hrColor(avgHR)};border-radius:3px;padding:3px 5px;">
            <div style="font-size:8px;color:rgba(255,255,255,0.6);font-family:var(--fm);">AVG HR</div>
            <div style="font-size:13px;font-family:var(--fh);color:#fff;font-weight:700;">${avgHR??'—'}</div>
          </div>
          <div style="background:${durColor(duration)};border-radius:3px;padding:3px 5px;">
            <div style="font-size:8px;color:rgba(255,255,255,0.6);font-family:var(--fm);">MIN</div>
            <div style="font-size:13px;font-family:var(--fh);color:#fff;font-weight:700;">${duration??'—'}</div>
          </div>
        </div>
      `:`<div style="font-size:9px;color:var(--text3);font-family:var(--fm);margin-top:8px;">No session</div>`}
    </div>`;
  }).join('');
}

/* ─── KINEXON (hockey load) ───
   Session board, team KPIs, position averages and a 28-day load/ACWR trend built
   from the kinexon_* columns (see services/data/workload.js). The Firstbeat
   functions above keep rendering the Firstbeat history section unchanged. */
const kxMmss=v=>{if(v==null||isNaN(v))return null;const t=Math.round(v*60);return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;};
const kxAvg=vals=>{const v=vals.filter(x=>x!=null&&!isNaN(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:null;};

// Each roster athlete with their Kinexon day for `date` (null if none) and the
// rolling 7/28-day window ending on that date.
function kxRows(date){
  const all=context.api.getKinexonHockeyDays();
  return context.api.rosterAthletes().map(a=>{
    const days=context.api.kinexonDaysForAthlete(a,all);
    const day=date?days.find(d=>d.test_date===date)||null:null;
    return {a,days,day,win:context.api.kinexonLoadWindow(days,date)};
  });
}

function kxDates(){
  const all=context.api.getKinexonHockeyDays();
  return [...new Set(Object.values(all).flat().map(d=>d.test_date))].sort().reverse();
}

function renderKX(){
  const dates=kxDates();
  const sel=document.getElementById('kx-date-sel');
  if(sel){
    const cur=sel.value;
    sel.innerHTML=dates.length?dates.map(d=>`<option value="${d}">${context.api.fmtDate(d)||d}</option>`).join(''):'<option value="">No Kinexon sessions yet</option>';
    if(cur&&dates.includes(cur)) sel.value=cur;
  }
  const athSel=document.getElementById('kx-athlete-sel');
  if(athSel){
    const cur=athSel.value;
    const all=context.api.getKinexonHockeyDays();
    const withData=context.api.rosterAthletes().filter(a=>context.api.kinexonDaysForAthlete(a,all).length);
    athSel.innerHTML='<option value="">Team average</option>'+withData.map(a=>`<option value="${a.id}">${a._canonicalName||a.name} (${a.pos})</option>`).join('');
    if(cur&&withData.some(a=>String(a.id)===cur)) athSel.value=cur;
  }
  renderKXKpis(); renderKXBoard(); renderKXSkateGlide(); renderKXGoalies(); renderKXDrills(); renderKXTrend(); renderKXCalendar();
}

function kxSelectedDate(){return document.getElementById('kx-date-sel')?.value||kxDates()[0]||null;}

function renderKXKpis(){
  const date=kxSelectedDate();
  const el=document.getElementById('kx-kpis');
  const rows=kxRows(date).filter(r=>r.day);
  if(!rows.length){
    el.innerHTML=`<div style="grid-column:1/-1;text-align:center;padding:20px;color:var(--text3);font-family:var(--fm);font-size:11px;">No Kinexon data yet. Import a Kinexon player-summary export (Import Data → Kinexon) to populate this page.</div>`;
    return;
  }
  const high=rows.filter(r=>kx7DayFlag(r,rows).level==='high').length;
  const kpis=[
    {label:'Players Tracked',value:rows.length,fmt:v=>v,unit:'of '+context.api.rosterAthletes().length,color:'#CDA077'},
    {label:'Avg Hockey Load',value:kxAvg(rows.map(r=>r.day.kinexon_load)),fmt:v=>v.toFixed(1),unit:'accumulated',color:'#FE5000'},
    {label:'Avg Load / min',value:kxAvg(rows.map(r=>r.day.kinexon_load_per_min)),fmt:v=>v.toFixed(2),unit:'intensity',color:'#FCD34D'},
    {label:'Avg Exertions',value:kxAvg(rows.map(r=>r.day.kinexon_exertions)),fmt:v=>v.toFixed(1),unit:'high-intensity efforts',color:'#F472B6'},
    {label:'Avg Time Skating',value:kxAvg(rows.map(r=>r.day.kinexon_skating_min)),fmt:v=>kxMmss(v),unit:'min:sec',color:'#60A5FA'},
    {label:'High 7-Day Load',value:high,fmt:v=>v,unit:'players ≥120% of their group',color:high?'#F87171':'#4ADE80'},
  ];
  el.innerHTML=kpis.map(k=>`<div class="kpi-card"><div class="kpi-lbl">${k.label}</div><div class="kpi-val" style="color:${k.color};">${k.value!=null?k.fmt(k.value):'—'}</div><div class="kpi-sub">${k.unit}</div></div>`).join('');
}

// 7-day load compared with teammates in the same group (goalies vs skaters) for the
// same 7 days: >=120% of the group median is HIGH (red), >=110% ELEVATED (yellow).
// Relative, so it needs no season history; fixed thresholds can follow later.
const KX_7DAY_FLAG={elevated:1.10, high:1.20};
function kx7DayFlag(r,rows){
  const group=r.a.pos==='G'?'goalie':'skater';
  const vals=rows.filter(x=>(x.a.pos==='G')===(r.a.pos==='G')&&x.win.acute!=null).map(x=>x.win.acute).sort((p,q)=>p-q);
  if(r.win.acute==null||vals.length<2) return {level:'normal',ratio:null,group,median:null};
  const mid=vals.length>>1, median=vals.length%2?vals[mid]:(vals[mid-1]+vals[mid])/2;
  if(!(median>0)) return {level:'normal',ratio:null,group,median};
  const ratio=r.win.acute/median;
  return {level:ratio>=KX_7DAY_FLAG.high?'high':ratio>=KX_7DAY_FLAG.elevated?'elevated':'normal',ratio,group,median};
}

function renderKXBoard(){
  const date=kxSelectedDate();
  const key=document.getElementById('kx-sort')?.value||'kinexon_load';
  const val=r=>key==='acute'?r.win.acute:key==='acwr'?r.win.acwr:r.day[key];
  const rows=kxRows(date).filter(r=>r.day).sort((x,y)=>(val(y)??-1)-(val(x)??-1));
  const body=document.getElementById('kx-tbody');
  const posEl=document.getElementById('kx-pos');
  if(!rows.length){
    body.innerHTML=`<tr><td colspan="13" style="text-align:center;padding:24px;color:var(--text3);font-family:var(--fm);">No Kinexon session data. Import a Kinexon export.</td></tr>`;
    if(posEl) posEl.innerHTML='';
    return;
  }
  // Position group averages for the selected session (G / D / F).
  if(posEl){
    posEl.innerHTML=context.api.POSITIONS.map(p=>{
      const g=rows.filter(r=>r.a.pos===p);
      const load=kxAvg(g.map(r=>r.day.kinexon_load)), ex=kxAvg(g.map(r=>r.day.kinexon_exertions)), sk=kxAvg(g.map(r=>r.day.kinexon_skating_min));
      return `<div style="background:var(--bg3);border:1px solid var(--border);border-radius:var(--r);padding:8px 10px;">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">${context.api.posPill(p)}<span style="font-size:10px;color:var(--text3);font-family:var(--fm);">${context.api.POS_FULL?.[p]||p} · ${g.length}</span></div>
        <div style="font-size:11px;font-family:var(--fm);color:var(--text2);">Load <b style="color:var(--orange);">${load!=null?load.toFixed(1):'—'}</b> · Exertions <b>${ex!=null?ex.toFixed(1):'—'}</b> · Skating <b>${kxMmss(sk)??'—'}</b></div>
      </div>`;
    }).join('');
  }
  const medals=['🥇','🥈','🥉'];
  const td=(v,color='var(--text2)')=>`<td style="text-align:center;padding:5px 8px;font-family:var(--fm);font-size:11px;color:${v==null?'var(--text3)':color};">${v??'—'}</td>`;
  body.innerHTML=rows.map(({a,day,win},i)=>{
    const z=context.api.acwrZone(win.acwr);
    const acwrCell=win.acwr!=null?`${win.acwr.toFixed(2)} <span style="font-size:9px;">${z.label}</span>`:(win.acute!=null?'<span title="ACWR appears once this player has Kinexon data in all 4 weeks of the 28-day window" style="font-size:9px;">building</span>':null);
    const f7=kx7DayFlag({a,win},rows);
    return `<tr class="r${i+1}" data-onclick="kxFocusRow(${a.id})" style="cursor:pointer;" title="Click to see this player's 28-day trend">
      <td class="rn" style="padding:5px 8px;">${i<3?medals[i]:i+1}</td>
      <td style="padding:5px 8px;"><div style="display:flex;align-items:center;gap:7px;">${context.api.ava(a)}<div style="font-weight:500;">${a._canonicalName||a.name}</div></div></td>
      <td style="padding:5px 8px;">${context.api.posPill(a.pos)}</td>
      ${td(day.kinexon_session_type||null,'var(--text3)')}
      ${td(day.kinexon_load!=null?day.kinexon_load.toFixed(1):null,'var(--orange)')}
      ${td(day.kinexon_load_per_min!=null?Number(day.kinexon_load_per_min).toFixed(2):null)}
      ${td(day.kinexon_exertions!=null?Math.round(day.kinexon_exertions):null,'#F472B6')}
      ${td(kxMmss(day.kinexon_skating_min)!=null?`${kxMmss(day.kinexon_skating_min)}${day.kinexon_gliding_min>0?` <span style="font-size:9px;color:var(--text3);">${Math.round(day.kinexon_skating_min/(day.kinexon_skating_min+day.kinexon_gliding_min)*100)}%</span>`:''}`:null,'#60A5FA')}
      ${td(kxMmss(day.kinexon_gliding_min),'var(--text3)')}
      ${win.acute!=null?`<td title="${f7.ratio!=null?`${Math.round(f7.ratio*100)}% of the ${f7.group} median (${Math.round(f7.median)})`:''}" style="text-align:center;padding:5px 8px;font-family:var(--fm);font-size:11px;color:${f7.level==='high'?'#fff':f7.level==='elevated'?'#1a0a00':'var(--text2)'};background:${f7.level==='high'?'rgba(248,113,113,0.75)':f7.level==='elevated'?'rgba(252,211,77,0.75)':'transparent'};border-radius:3px;">${Math.round(win.acute)}${f7.ratio!=null&&f7.level!=='normal'?` <span style="font-size:9px;">${Math.round(f7.ratio*100)}%</span>`:''}</td>`:td(null)}
      ${td(win.chronic!=null?Math.round(win.chronic):null,'var(--text3)')}
      ${td(acwrCell,z.color)}
      ${td(a.pos==='G'&&day.kinexon_down_on_pads!=null?Math.round(day.kinexon_down_on_pads):null,'#F472B6')}
    </tr>`;
  }).join('');
}

function kxFocusRow(id){
  const sel=document.getElementById('kx-athlete-sel');
  if(sel){sel.value=String(id);renderKXTrend();renderKXCalendar();}
}

// 28 days ending on the selected session: daily load bars (one player, or the team
// average of players who skated that day) and the ACWR line for the same days.
function renderKXTrend(){
  context.api.kc('kx-trend-chart');
  const canvas=document.getElementById('kx-trend-chart');
  const end=kxSelectedDate();
  if(!end||!canvas) return;
  const all=context.api.getKinexonHockeyDays();
  const athId=document.getElementById('kx-athlete-sel')?.value;
  const athlete=athId?context.api.rosterAthletes().find(a=>String(a.id)===athId):null;
  const players=athlete?[athlete]:context.api.rosterAthletes();
  const shift=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const days=Array.from({length:28},(_,i)=>shift(end,i-27));
  const perPlayer=players.map(a=>context.api.kinexonDaysForAthlete(a,all)).filter(d=>d.length);
  const load=days.map(d=>kxAvg(perPlayer.map(ds=>ds.find(x=>x.test_date===d)?.kinexon_load??null)));
  const acwr=days.map(d=>{const v=kxAvg(perPlayer.map(ds=>context.api.kinexonLoadWindow(ds,d).acwr));return v!=null?parseFloat(v.toFixed(2)):null;});
  const label=document.getElementById('kx-trend-label');
  if(label) label.textContent=`${athlete?(athlete._canonicalName||athlete.name).toUpperCase():'TEAM AVERAGE'} · DAILY HOCKEY LOAD (BARS) · ACWR (LINE) · 28 DAYS TO ${(context.api.fmtDate(end)||end).toUpperCase()}`;
  context.api.CH['kx-trend-chart']=new Chart(canvas,{
    data:{labels:days.map(d=>d.slice(5).replace('-','/')),datasets:[
      {type:'bar',label:'Hockey Load',data:load.map(v=>v!=null?parseFloat(v.toFixed(1)):null),backgroundColor:'rgba(254,80,0,0.65)',borderRadius:3,yAxisID:'y'},
      {type:'line',label:'ACWR',data:acwr,borderColor:'#FCD34D',backgroundColor:'transparent',pointRadius:2,borderWidth:2,tension:0.3,spanGaps:true,yAxisID:'y1'},
    ]},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false}},scales:{
      x:{grid:{display:false},ticks:{color:'#6A5646',font:{size:9,family:'Share Tech Mono'},maxRotation:0,autoSkip:true,maxTicksLimit:14}},
      y:{beginAtZero:true,grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9}},title:{display:true,text:'Hockey Load',color:'#6A5646',font:{size:9}}},
      y1:{position:'right',min:0,suggestedMax:2,grid:{display:false},ticks:{color:'#FCD34D',font:{size:9}},title:{display:true,text:'ACWR',color:'#FCD34D',font:{size:9}}},
    }}
  });
}


// 14-day red / yellow / green calendar ending on the selected session (same layout as
// Volleyball's). Each day shows the team average of players who skated that day, or one
// player's numbers when an athlete is picked. Bands are PLACEHOLDERS set from the first
// Kinexon exports (practice averages ≈160–225 load, 4–7 exertions, 10–12 min skating):
// adjust KX_CAL_BANDS when the staff settle on their own thresholds.
// ONE scale for every day, practice or game ("load is load"): the colour says how much
// the players did that day. Cut-offs split the team's daily averages from Nov 20 – Dec 3,
// 2026 (12 sessions, practices and games together) into lightest / middle / heaviest thirds:
// load 181–565, exertions 3–29, skating 10–31 min. Revisit as the season builds up.
// Game days are still labelled from the schedule (src/schedule.js); kxDayType() names them.
const KX_CAL_METRICS=[
  {id:'load',     label:'LOAD',  key:'kinexon_load',        fmt:v=>Math.round(v), name:'Load'},
  {id:'exertions',label:'EXERT', key:'kinexon_exertions',   fmt:v=>v.toFixed(1),  name:'Exertions'},
  {id:'skating',  label:'SKATE', key:'kinexon_skating_min', fmt:v=>kxMmss(v),     name:'Skating', unit:' min'},
];
const KX_CAL_BANDS={load:[240,400], exertions:[9,20], skating:[13,20]};
// Goalies' Down on Pads per day: thirds of the first 15 goalie-days (Nov 27 – Dec 3, 2026:
// 48–183 downs). Team view shows the busiest goalie that day (the starter on game days).
const KX_PADS_BAND=[100,155];
function kxDayType(date, sessions){
  if(gameOn(date)) return 'Game';
  return (sessions||[]).some(s=>/game/i.test(s.kinexon_session_type||''))?'Game':'Practice';
}
function kxBandColor(v,lo,hi){
  if(v==null||isNaN(v)) return 'var(--bg3)';
  if(v>hi)  return 'rgba(248,113,113,0.75)';  // red
  if(v>=lo) return 'rgba(252,211,77,0.75)';   // yellow
  return           'rgba(74,222,128,0.75)';   // green
}

function renderKXCalendar(){
  const cal=document.getElementById('kx-calendar');
  if(!cal) return;
  const legend=document.getElementById('kx-cal-legend');
  const bandTxt=KX_CAL_METRICS.map(m=>{const [lo,hi]=KX_CAL_BANDS[m.id];return `${m.name} <${lo} / ${lo}–${hi} / >${hi}${m.unit||''}`;}).join(' · ');
  if(legend) legend.innerHTML=
    `<span style="background:rgba(74,222,128,0.75);border-radius:3px;padding:2px 6px;color:#fff;">LOW</span>`+
    `<span style="background:rgba(252,211,77,0.75);border-radius:3px;padding:2px 6px;color:#1a0a00;">MED</span>`+
    `<span style="background:rgba(248,113,113,0.75);border-radius:3px;padding:2px 6px;color:#fff;">HIGH</span>`+
    `<span style="margin-left:6px;">${bandTxt} · Down on Pads (goalies) <${KX_PADS_BAND[0]} / ${KX_PADS_BAND[0]}–${KX_PADS_BAND[1]} / >${KX_PADS_BAND[1]} · same scale for practices and games</span>`;
  const end=kxSelectedDate();
  if(!end){cal.innerHTML=`<div style="grid-column:1/-1;text-align:center;padding:16px;color:var(--text3);font-family:var(--fm);font-size:11px;">No Kinexon sessions yet.</div>`;return;}
  const all=context.api.getKinexonHockeyDays();
  const athId=document.getElementById('kx-athlete-sel')?.value;
  const athlete=athId?context.api.rosterAthletes().find(a=>String(a.id)===athId):null;
  const goalieView=athlete?.pos==='G';
  const lbl=document.getElementById('kx-cal-label');
  if(lbl) lbl.textContent=athlete?`${athlete._canonicalName||athlete.name} · choose "Team average" above for the team view`:'Team averages · pick an athlete above or click a row to filter';
  const players=athlete?[athlete]:context.api.rosterAthletes();
  const perPlayer=players.map(a=>context.api.kinexonDaysForAthlete(a,all));
  const goalieIdx=players.map((a,i)=>a.pos==='G'?i:-1).filter(i=>i>=0);
  const lastName=a=>{const n=(a._canonicalName||a.name||'').trim().split(/\s+/);return n[n.length-1]||'';};
  const shift=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const today=new Date().toISOString().slice(0,10);
  cal.innerHTML=Array.from({length:14},(_,i)=>shift(end,i-13)).map(date=>{
    const ss=perPlayer.map(ds=>ds.find(d=>d.test_date===date)).filter(Boolean);
    const has=ss.length>0;
    const dt=new Date(date+'T12:00:00');
    const isEnd=date===end;
    const game=gameOn(date);
    const type=kxDayType(date,ss);
    // Goalies barely register exertions, so a goalie's own view leaves that tile out.
    const tiles=has?KX_CAL_METRICS.filter(m=>!(goalieView&&m.id==='exertions')).map(m=>{
      const v=kxAvg(ss.map(s=>s[m.key]));
      return `<div style="background:${kxBandColor(v,KX_CAL_BANDS[m.id][0],KX_CAL_BANDS[m.id][1])};border-radius:3px;padding:3px 5px;">
        <div style="font-size:8px;color:rgba(255,255,255,0.7);font-family:var(--fm);">${m.label}</div>
        <div style="font-size:13px;font-family:var(--fh);color:#fff;font-weight:700;">${v!=null?m.fmt(v):'—'}</div>
      </div>`;}).join(''):'';
    // Down on Pads: a goalie's own count, or the busiest goalie of the day in the team view.
    const padsTile=(()=>{
      if(!has||(athlete&&!goalieView)) return '';
      const cands=goalieIdx.map(i=>({a:players[i],v:perPlayer[i].find(d=>d.test_date===date)?.kinexon_down_on_pads}))
        .filter(x=>x.v!=null&&x.v>0).sort((x,y)=>y.v-x.v);
      if(!cands.length) return '';
      const top=cands[0];
      const who=athlete?'':` · ${lastName(top.a)}`;
      return `<div title="${athlete?'Down on pads':`Busiest goalie: ${top.a._canonicalName||top.a.name} (${cands.map(c=>`${lastName(c.a)} ${Math.round(c.v)}`).join(', ')})`}" style="background:${kxBandColor(top.v,...KX_PADS_BAND)};border-radius:3px;padding:3px 5px;">
        <div style="font-size:8px;color:rgba(255,255,255,0.7);font-family:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">PADS${who}</div>
        <div style="font-size:13px;font-family:var(--fh);color:#fff;font-weight:700;">${Math.round(top.v)}</div>
      </div>`;
    })();
    const tag=game?`<span style="color:#F472B6;font-weight:700;">GAME</span> ${gameLabel(game)}`:(has?type:'');
    return `<div style="background:${has?'var(--bg2)':'var(--bg)'};border:1px solid ${isEnd?'var(--orange)':game?'rgba(244,114,182,0.45)':date===today?'rgba(254,80,0,0.3)':'var(--border)'};border-radius:var(--r);padding:8px 6px;min-height:118px;${has||game?'':'opacity:0.4;'}">
      <div style="font-family:var(--fh);font-size:9px;color:${isEnd?'var(--orange)':'var(--text3)'};letter-spacing:0.5px;margin-bottom:2px;">${dt.toLocaleDateString('en-US',{weekday:'short'})}</div>
      <div style="font-family:var(--fm);font-size:10px;color:${isEnd?'var(--orange)':'var(--text)'};margin-bottom:2px;font-weight:${isEnd?'700':'400'};">${dt.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
      <div style="font-family:var(--fm);font-size:8px;color:var(--text3);margin-bottom:5px;min-height:10px;overflow-wrap:anywhere;">${tag}${has&&!athlete?` · ${ss.length}`:''}</div>
      ${has?`<div style="display:flex;flex-direction:column;gap:4px;">${tiles}${padsTile}</div>`:`<div style="font-size:9px;color:var(--text3);font-family:var(--fm);margin-top:8px;">${game?'No Kinexon data':'No session'}</div>`}
    </div>`;
  }).join('');
}

// Skating vs gliding minutes for every skater (goalies excluded) on the selected session.
function renderKXSkateGlide(){
  context.api.kc('kx-sg-chart');
  const canvas=document.getElementById('kx-sg-chart');
  if(!canvas) return;
  const rows=kxRows(kxSelectedDate()).filter(r=>r.day&&r.a.pos!=='G'&&(r.day.kinexon_skating_min!=null||r.day.kinexon_gliding_min!=null))
    .sort((x,y)=>(y.day.kinexon_skating_min||0)-(x.day.kinexon_skating_min||0));
  const wrap=document.getElementById('kx-sg-wrap');
  if(wrap) wrap.style.height=Math.max(160,rows.length*22+50)+'px';
  const pct=r=>{const s=r.day.kinexon_skating_min||0,g=r.day.kinexon_gliding_min||0;return s+g>0?Math.round(s/(s+g)*100):null;};
  const lbl=document.getElementById('kx-sg-label');
  const avgPct=kxAvg(rows.map(pct));
  if(lbl) lbl.textContent=rows.length?`${rows.length} skaters · team skates ${avgPct!=null?Math.round(avgPct):'—'}% of tracked time`:'no skater data for this session';
  if(!rows.length) return;
  context.api.CH['kx-sg-chart']=new Chart(canvas,{
    type:'bar',
    data:{labels:rows.map(r=>`${r.a._canonicalName||r.a.name} (${pct(r)??'—'}%)`),datasets:[
      {label:'Skating',data:rows.map(r=>+(r.day.kinexon_skating_min||0).toFixed(1)),backgroundColor:'rgba(96,165,250,0.85)',borderRadius:2,stack:'t'},
      {label:'Gliding',data:rows.map(r=>+(r.day.kinexon_gliding_min||0).toFixed(1)),backgroundColor:'rgba(205,160,119,0.35)',borderRadius:2,stack:'t'},
    ]},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,labels:{color:'#BCA898',font:{size:10,family:'Share Tech Mono'},boxWidth:10}},
      tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${kxMmss(c.parsed.x)} min`}}},
      scales:{x:{stacked:true,grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9}},title:{display:true,text:'minutes',color:'#6A5646',font:{size:9}}},
        y:{stacked:true,grid:{display:false},ticks:{color:'#BCA898',font:{size:10,family:'Share Tech Mono'},autoSkip:false}}}}
  });
}

// Goalies: down on pads for the selected session, with load and skating for context.
function renderKXGoalies(){
  const el=document.getElementById('kx-goalies');
  if(!el) return;
  const rows=kxRows(kxSelectedDate()).filter(r=>r.day&&r.a.pos==='G');
  if(!rows.length){el.innerHTML=`<div style="padding:16px;text-align:center;color:var(--text3);font-family:var(--fm);font-size:11px;">No goalie data for this session.</div>`;return;}
  const max=Math.max(1,...rows.map(r=>r.day.kinexon_down_on_pads||0));
  el.innerHTML=rows.sort((x,y)=>(y.day.kinexon_down_on_pads||0)-(x.day.kinexon_down_on_pads||0)).map(({a,day,days})=>{
    const pads=day.kinexon_down_on_pads;
    const prev=kxAvg(days.filter(d=>d.test_date<day.test_date).slice(0,10).map(d=>d.kinexon_down_on_pads));
    const diff=pads!=null&&prev!=null&&prev>0?Math.round((pads-prev)/prev*100):null;
    const perMin=pads!=null&&day.kinexon_load>0&&day.kinexon_load_per_min>0?pads/(day.kinexon_load/day.kinexon_load_per_min):null;
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid var(--border);">
      ${context.api.ava(a)}
      <div style="flex:1;min-width:0;">
        <div style="font-weight:500;">${a._canonicalName||a.name}</div>
        <div style="height:6px;background:var(--bg3);border-radius:3px;margin:5px 0 3px;overflow:hidden;"><div style="height:100%;width:${pads!=null?Math.round(pads/max*100):0}%;background:#F472B6;"></div></div>
        <div style="font-size:9px;color:var(--text3);font-family:var(--fm);">Load ${day.kinexon_load!=null?day.kinexon_load.toFixed(1):'—'} · Skating ${kxMmss(day.kinexon_skating_min)??'—'}${perMin!=null?` · ${perMin.toFixed(2)} downs/min`:''}${diff!=null?` · ${diff>=0?'+':''}${diff}% vs last ${Math.min(10,days.filter(d=>d.test_date<day.test_date).length)} sessions`:''}</div>
      </div>
      <div style="text-align:right;"><div style="font-family:var(--fh);font-size:24px;font-weight:800;color:#F472B6;line-height:1;">${pads??'—'}</div><div style="font-size:8px;color:var(--text3);font-family:var(--fm);">DOWNS</div></div>
    </div>`;
  }).join('');
}

// Drill breakdown: Kinexon's team summary per drill (min / average / max) for the selected date.
const KX_DRILL_COLS=[
  {key:'load',label:'Hockey Load',fmt:v=>v.toFixed(1)},
  {key:'load_per_min',label:'Load / min',fmt:v=>v.toFixed(2)},
  {key:'exertions',label:'Exertions',fmt:v=>v.toFixed(1)},
  {key:'skating_min',label:'Skating',fmt:v=>kxMmss(v)},
  {key:'gliding_min',label:'Gliding',fmt:v=>kxMmss(v)},
  {key:'down_on_pads',label:'Down on Pads',fmt:v=>v.toFixed(1)},
];
function kxDrillsFor(date){
  const rows=(context.api.KINEXON_DRILLS||[]).filter(r=>r.test_date===date);
  const names=[...new Map(rows.slice().sort((a,b)=>(a.drill_order||0)-(b.drill_order||0)).map(r=>[r.drill_name,r.drill_order])).keys()];
  return names.map(n=>({name:n,type:rows.find(r=>r.drill_name===n)?.session_type||null,
    m:Object.fromEntries(rows.filter(r=>r.drill_name===n).map(r=>[r.metric,r]))}));
}
function renderKXDrills(){
  context.api.kc('kx-drill-chart');
  const date=kxSelectedDate();
  const tbl=document.getElementById('kx-drill-table'), canvas=document.getElementById('kx-drill-chart'), lbl=document.getElementById('kx-drill-label');
  if(!tbl||!canvas) return;
  const drills=date?kxDrillsFor(date):[];
  if(!drills.length){
    if(lbl) lbl.textContent=`No drill breakdown for ${date?context.api.fmtDate(date)||date:'this session'} — import the Kinexon drill (phase) export for that date.`;
    tbl.innerHTML='';return;
  }
  const key=document.getElementById('kx-drill-metric')?.value||'load';
  const col=KX_DRILL_COLS.find(c=>c.key===key)||KX_DRILL_COLS[0];
  if(lbl) lbl.textContent=`${col.label}: team average per drill (bar) and lowest–highest player (shaded) · ${context.api.fmtDate(date)||date}`;
  const has=d=>d.m[key]&&d.m[key].avg_value!=null;
  context.api.CH['kx-drill-chart']=new Chart(canvas,{
    type:'bar',
    data:{labels:drills.map(d=>d.name),datasets:[
      {label:'Range',data:drills.map(d=>has(d)&&d.m[key].min_value!=null&&d.m[key].max_value!=null?[Number(d.m[key].min_value),Number(d.m[key].max_value)]:null),backgroundColor:'rgba(254,80,0,0.15)',borderColor:'rgba(254,80,0,0.4)',borderWidth:1,grouped:false,barPercentage:0.85,order:2},
      {label:'Team average',data:drills.map(d=>has(d)?Number(d.m[key].avg_value):null),backgroundColor:'rgba(254,80,0,0.8)',grouped:false,barPercentage:0.45,borderRadius:3,order:1},
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>{
      const r=drills[c.dataIndex].m[key];if(!r) return '';
      return c.datasetIndex===1?`Average ${col.fmt(Number(r.avg_value))}`:`Range ${r.min_value!=null?col.fmt(Number(r.min_value)):'—'} – ${r.max_value!=null?col.fmt(Number(r.max_value)):'—'}`;}}}},
      scales:{x:{grid:{display:false},ticks:{color:'#BCA898',font:{size:9,family:'Share Tech Mono'},maxRotation:30,autoSkip:false}},
        y:{beginAtZero:true,grid:{color:'rgba(254,80,0,0.04)'},ticks:{color:'#6A5646',font:{size:9}}}}}
  });
  const cell=(d,c)=>{const r=d.m[c.key];if(!r||r.avg_value==null) return '<td style="padding:5px 8px;text-align:center;color:var(--text3);">—</td>';
    return `<td style="padding:5px 8px;text-align:center;font-family:var(--fm);"><span style="color:${c.key===key?'var(--orange)':'var(--text)'};font-weight:${c.key===key?700:400};">${c.fmt(Number(r.avg_value))}</span>`+
      (r.min_value!=null&&r.max_value!=null?`<div style="font-size:9px;color:var(--text3);">${c.fmt(Number(r.min_value))}–${c.fmt(Number(r.max_value))}</div>`:'')+`</td>`;};
  const cols=KX_DRILL_COLS.filter(c=>drills.some(d=>d.m[c.key]));
  const obs=d=>Object.values(d.m).find(r=>r.observations!=null)?.observations;
  tbl.innerHTML=`<table style="width:100%;border-collapse:collapse;font-size:11px;">
    <thead><tr style="background:var(--orange);color:#fff;"><th style="padding:6px 8px;text-align:left;font-family:var(--fh);font-size:10px;">#</th><th style="padding:6px 8px;text-align:left;font-family:var(--fh);font-size:10px;">Drill</th>${cols.map(c=>`<th style="padding:6px 8px;text-align:center;font-family:var(--fh);font-size:10px;">${c.label}${c.key==='down_on_pads'?' (G)':''}</th>`).join('')}<th style="padding:6px 8px;text-align:center;font-family:var(--fh);font-size:10px;">Players</th></tr></thead>
    <tbody>${drills.map((d,i)=>`<tr style="border-bottom:1px solid var(--border);"><td style="padding:5px 8px;color:var(--text3);font-family:var(--fm);">${i+1}</td><td style="padding:5px 8px;font-weight:500;">${d.name}</td>${cols.map(c=>cell(d,c)).join('')}<td style="padding:5px 8px;text-align:center;color:var(--text3);font-family:var(--fm);">${obs(d)??'—'}</td></tr>`).join('')}</tbody></table>
    <div style="font-size:9px;color:var(--text3);font-family:var(--fm);margin-top:6px;">Team average with the lowest–highest player underneath, from Kinexon's drill (phase) export. Down on Pads is the goalies' average.</div>`;
}

return Object.defineProperties({}, {
  renderKXSkateGlide: {enumerable:true, configurable:true, get:()=>renderKXSkateGlide},
  renderKXGoalies: {enumerable:true, configurable:true, get:()=>renderKXGoalies},
  renderKXDrills: {enumerable:true, configurable:true, get:()=>renderKXDrills},
  kxDrillsFor: {enumerable:true, configurable:true, get:()=>kxDrillsFor},
  renderKXCalendar: {enumerable:true, configurable:true, get:()=>renderKXCalendar},
  KX_CAL_BANDS: {enumerable:true, configurable:true, get:()=>KX_CAL_BANDS},
  KX_PADS_BAND: {enumerable:true, configurable:true, get:()=>KX_PADS_BAND},
  kxDayType: {enumerable:true, configurable:true, get:()=>kxDayType},
  kxBandColor: {enumerable:true, configurable:true, get:()=>kxBandColor},
  renderKX: {enumerable:true, configurable:true, get:()=>renderKX},
  renderKXKpis: {enumerable:true, configurable:true, get:()=>renderKXKpis},
  renderKXBoard: {enumerable:true, configurable:true, get:()=>renderKXBoard},
  renderKXTrend: {enumerable:true, configurable:true, get:()=>renderKXTrend},
  kxFocusRow: {enumerable:true, configurable:true, get:()=>kxFocusRow},
  kxRows: {enumerable:true, configurable:true, get:()=>kxRows},
  kx7DayFlag: {enumerable:true, configurable:true, get:()=>kx7DayFlag},
  WL_SORT_KEYS: {enumerable:true, configurable:true, get:()=>WL_SORT_KEYS},
  populateWLSort: {enumerable:true, configurable:true, get:()=>populateWLSort},
  wlFocusAthlete: {enumerable:true, configurable:true, get:()=>wlFocusAthlete, set:value=>{wlFocusAthlete=value;}},
  initWL: {enumerable:true, configurable:true, get:()=>initWL},
  renderWLKpis: {enumerable:true, configurable:true, get:()=>renderWLKpis},
  renderWLBoard: {enumerable:true, configurable:true, get:()=>renderWLBoard},
  renderDrillBreakdown: {enumerable:true, configurable:true, get:()=>renderDrillBreakdown},
  renderDrillBreakdownTeamAvg: {enumerable:true, configurable:true, get:()=>renderDrillBreakdownTeamAvg},
  wlSelectAthlete: {enumerable:true, configurable:true, get:()=>wlSelectAthlete},
  wlFocusRow: {enumerable:true, configurable:true, get:()=>wlFocusRow},
  renderWLHistory: {enumerable:true, configurable:true, get:()=>renderWLHistory},
  renderWLCalendar: {enumerable:true, configurable:true, get:()=>renderWLCalendar}
});
}
