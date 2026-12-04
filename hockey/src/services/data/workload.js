// Extracted from the authoritative reference; see source line annotations.
// Dependencies are supplied per application instance, never through window.
export function createModule(context) {
const document=context.document;
const window=context.window;
const Chart=context.Chart;
const XLSX=context.XLSX;
const setTimeout=context.setTimeout;
const clearTimeout=context.clearTimeout;
const requestAnimationFrame=context.requestAnimationFrame;
/* ─── WORKLOAD ─── */
// Get most recent Kinexon session per athlete
// Kinexon sessions are identified by having accel_load or jumps_total populated
// Reference: originals/hockey.html:2806
function getKinexonSessions(){
  const byAthlete={};
  for(const s of context.api.SESSIONS){
    // Firstbeat sessions have TRIMP or HR data populated
    const hasFirstbeat = s.trimp_total!=null || s.avg_hr!=null || s.trimp_per_min!=null || s.effic_score!=null;
    if(!hasFirstbeat) continue;
    const nm=context.api.normName(s.athlete_name);
    if(!byAthlete[nm]) byAthlete[nm]=[];
    byAthlete[nm].push(s);
  }
  for(const nm of Object.keys(byAthlete)){
    // Sorting by test_date alone leaves same-day rows in whatever order the
    // database happened to return them — which can silently prefer a stale
    // orphaned row (athlete_id null, left over from a previous broken/re-run
    // import) over the correct, properly-linked one. Break same-date ties by
    // preferring a real athlete_id first, then the most recently created row.
    byAthlete[nm].sort((a,b)=>{
      const dateCmp=b.test_date.localeCompare(a.test_date);
      if(dateCmp!==0) return dateCmp;
      const aLinked=a.athlete_id!=null?1:0, bLinked=b.athlete_id!=null?1:0;
      if(aLinked!==bLinked) return bLinked-aLinked;
      return (b.created_at||'').localeCompare(a.created_at||'');
    });
  }
  return byAthlete;
}


// Reference: originals/hockey.html:2833
function getKinexonSessionForAthlete(athlete){
  const nm=context.api.normName(athlete._canonicalName||athlete.name);
  // Try exact match first, then fuzzy
  for(const [key, sessions] of Object.entries(getKinexonSessions())){
    if(key===nm) return sessions;
    // Also try without accents / extra spaces
    if(key.replace(/\s+/g,' ')===nm.replace(/\s+/g,' ')) return sessions;
  }
  return null;
}

// ── Kinexon (hockey load) ──────────────────────────────────────────
// Kinexon numbers live in the kinexon_* columns of test_sessions (one row per
// athlete per day). NOTE: getKinexonSessions() above is the FIRSTBEAT history
// (its name predates the switch); everything below is real Kinexon data.
const KX_FIELDS=['kinexon_load','kinexon_exertions','kinexon_skating_min','kinexon_gliding_min','kinexon_down_on_pads'];

// Kinexon days per athlete: {normName: [{test_date, kinexon_*...}, ...newest first]}.
// Two rows for the same athlete and day are added together.
function getKinexonHockeyDays(){
  const by={};
  for(const s of context.api.SESSIONS){
    if(s.kinexon_load==null||isNaN(s.kinexon_load)) continue;
    const nm=context.api.normName(s.athlete_name);
    const days=by[nm]||(by[nm]={});
    const cur=days[s.test_date];
    if(!cur){days[s.test_date]={...s};continue;}
    // load/min: load-weighted average of the two rows (see addKinexonSessions in import.js)
    const la=Number(cur.kinexon_load)||0, lb=Number(s.kinexon_load)||0;
    const lpm=(la+lb>0&&(cur.kinexon_load_per_min!=null||s.kinexon_load_per_min!=null))
      ?(la*(cur.kinexon_load_per_min||0)+lb*(s.kinexon_load_per_min||0))/(la+lb):null;
    for(const k of KX_FIELDS) cur[k]=(cur[k]==null&&s[k]==null)?null:(Number(cur[k])||0)+(Number(s[k])||0);
    cur.kinexon_load_per_min=lpm;
    if(s.kinexon_session_type&&s.kinexon_session_type!==cur.kinexon_session_type) cur.kinexon_session_type=[cur.kinexon_session_type,s.kinexon_session_type].filter(Boolean).join(' + ');
  }
  const out={};
  for(const [nm,days] of Object.entries(by)) out[nm]=Object.values(days).sort((a,b)=>b.test_date.localeCompare(a.test_date));
  return out;
}

function kinexonDaysForAthlete(athlete, all=getKinexonHockeyDays()){
  return all[context.api.normName(athlete._canonicalName||athlete.name)]||[];
}

const dayShift=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};

// Rolling hockey load ending on endDate (inclusive):
//   acute   = total load over the last 7 days
//   chronic = average WEEKLY load over the last 28 days (28-day total ÷ 4)
//   acwr    = acute ÷ chronic, only once the player has Kinexon data in ALL FOUR weeks of
//             that 28-day window (a session in its first week, days 22–28 back). Before
//             that the 28-day average is built from too little data to judge against,
//             and one stray old session can no longer switch it on early.
function kinexonLoadWindow(days, endDate){
  if(!endDate) return {acute:null,chronic:null,acwr:null,baseline:false,sessions7:0};
  const from7=dayShift(endDate,-6), from28=dayShift(endDate,-27);
  let acute=0,total28=0,sessions7=0,any28=false;
  for(const d of days){
    if(d.test_date>endDate||d.test_date<from28) continue;
    any28=true; total28+=d.kinexon_load;
    if(d.test_date>=from7){acute+=d.kinexon_load;sessions7++;}
  }
  const firstWeekEnd=dayShift(endDate,-21);
  const baseline=days.some(d=>d.test_date>=from28&&d.test_date<=firstWeekEnd);
  const chronic=any28?total28/4:null;
  const acwr=(baseline&&chronic>0)?acute/chronic:null;
  return {acute:any28?acute:null,chronic,acwr,baseline,sessions7};
}

// ACWR bands (Gabbett): under 0.8 low, 0.8–1.3 target, 1.3–1.5 caution, over 1.5 high.
function acwrZone(v){
  if(v==null||isNaN(v)) return {label:'—',color:'var(--text3)'};
  if(v<0.8)  return {label:'Low',color:'#60A5FA'};
  if(v<=1.3) return {label:'Target',color:'#4ADE80'};
  if(v<=1.5) return {label:'Caution',color:'#FCD34D'};
  return {label:'High',color:'#F87171'};
}

return Object.defineProperties({}, {
  getKinexonHockeyDays: {enumerable:true, configurable:true, get:()=>getKinexonHockeyDays},
  kinexonDaysForAthlete: {enumerable:true, configurable:true, get:()=>kinexonDaysForAthlete},
  kinexonLoadWindow: {enumerable:true, configurable:true, get:()=>kinexonLoadWindow},
  acwrZone: {enumerable:true, configurable:true, get:()=>acwrZone},
  getKinexonSessions: {enumerable:true, configurable:true, get:()=>getKinexonSessions},
  getKinexonSessionForAthlete: {enumerable:true, configurable:true, get:()=>getKinexonSessionForAthlete}
});
}
