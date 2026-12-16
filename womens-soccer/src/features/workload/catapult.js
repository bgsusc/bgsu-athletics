// Catapult (OpenField) GPS workload: file parsing, period roll-up, ACWR and unit display.
// Pure functions only (no DOM, no Supabase) so they are unit-tested in tests/catapult.test.js.
// Values are always STORED in metric: metres, metres per second, minutes, arbitrary units (PlayerLoad).

// ── Column detection ──────────────────────────────────────────────
// Catapult exports differ by account and template, so headers are matched by pattern,
// case-insensitively. Each entry: [field, test(header)]. First matching column wins,
// except accels/decels, which prefer a total or high-band (B3) column.
const norm=h=>String(h??'').replace(/\u00A0/g,' ').trim().toLowerCase().replace(/\s+/g,' ');
const base=h=>h.replace(/\([^)]*\)/g,'').replace(/[_\-]/g,' ').replace(/\s+/g,' ').trim();
const COLUMN_TESTS=[
  ['name',h=>/^(player|athlete)( name)?$|^name$|^player full name$/.test(base(h))],
  ['date',h=>/^(date|session date|activity date|start date|day)$/.test(base(h))],
  ['activity',h=>/^(activity|activity name|session|session name|session title|activity title)$/.test(base(h))],
  ['period',h=>/^(period|period name|split|split name|drill|drill name)$/.test(base(h))],
  ['position',h=>/^(position|position name)$/.test(base(h))],
  ['tags',h=>/^(session type|activity type|type|tag|tags|activity tags|game type|match day|md)$/.test(base(h))],
  ['duration',h=>/^(total duration|duration|field time|total time|session duration|period duration)$/.test(base(h))],
  ['distance',h=>/^(total distance|distance|total distance covered)$/.test(base(h))],
  ['hsr',h=>!/effort|count|per min|\/ ?min|%/.test(h)&&/high speed (running|distance)|^hsr|^hsd|velocity band 5|^vb5|band 5 .*distance/.test(base(h))],
  ['sprint',h=>!/effort|count|per min|\/ ?min|%/.test(h)&&/^sprint( distance)?$|sprint distance|velocity band 6|^vb6|band 6 .*distance/.test(base(h))],
  ['playerLoad',h=>!/per ?min|\/ ?min|slow|1d|2d|%/.test(h)&&/^(total )?player ?load( total)?$/.test(base(h))],
  ['plPerMin',h=>/player ?load.*(per ?min|\/ ?min)|^pl\/min$/.test(h)],
  ['maxVel',h=>!/%|band/.test(h)&&/max(imum)? (velocity|speed)|top speed|peak (velocity|speed)|^max vel/.test(base(h))],
];
function pickBand(headers,kind){
  const rx=kind==='accels'?/(^|[^e])accel/:/decel/;
  const cands=headers.map((h,i)=>[h,i]).filter(([h])=>rx.test(h)&&!(kind==='accels'&&/decel/.test(h))&&!/distance|per min|\/ ?min|%|max|load/.test(h));
  if(!cands.length) return -1;
  const score=h=>/total/.test(h)?3:/(b3|band 3|high)/.test(h)?2:/effort|count|^(accelerations?|decelerations?)$/.test(base(h))?1:0;
  return cands.sort((a,b)=>score(b[0])-score(a[0]))[0][1];
}

// Which column holds each field (-1 = absent), plus the unit implied by each header.
export function detectColumns(headerRow){
  const headers=headerRow.map(norm);
  const map={};
  for(const [field,test] of COLUMN_TESTS) map[field]=headers.findIndex(test);
  map.accels=pickBand(headers,'accels');
  map.decels=pickBand(headers,'decels');
  const unit=i=>i<0?'':headers[i];
  return {map,headers,
    distUnit:/\(yd|yards/.test(unit(map.distance))?'yd':/\(km\)/.test(unit(map.distance))?'km':'m',
    hsrUnit:/\(yd|yards/.test(unit(map.hsr))?'yd':'m',
    sprintUnit:/\(yd|yards/.test(unit(map.sprint))?'yd':'m',
    velUnit:/km\/h|kph|kmh/.test(unit(map.maxVel))?'kmh':/mph/.test(unit(map.maxVel))?'mph':/m\/s/.test(unit(map.maxVel))?'ms':'',
    durUnit:/\(s\)|secs|seconds/.test(unit(map.duration))?'s':/\(min|mins|minutes/.test(unit(map.duration))?'min':''};
}

// ── Value parsing ─────────────────────────────────────────────────
export function num(v){
  if(v==null) return null;
  const s=String(v).replace(/,/g,'').replace(/[^\d.\-eE]/g,'').trim();
  if(!s||s==='-'||s==='.') return null;
  const n=Number(s);return Number.isFinite(n)?n:null;
}
// "1:32:10", "92:10", "92.2" (minutes) or seconds when the header says so → minutes.
export function durationMinutes(v,unit=''){
  const s=String(v??'').trim();
  if(!s) return null;
  if(s.includes(':')){
    const p=s.split(':').map(Number);
    if(p.some(x=>!Number.isFinite(x))) return null;
    const secs=p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1];
    return +(secs/60).toFixed(2);
  }
  const n=num(s);if(n==null) return null;
  return +(unit==='s'?n/60:n).toFixed(2);
}
const toMetres=(v,u)=>v==null?null:u==='yd'?v*0.9144:u==='km'?v*1000:v;
export function velocityMs(v,unit){
  if(v==null) return null;
  if(unit==='kmh') return v/3.6;
  if(unit==='mph') return v*0.44704;
  if(unit==='ms') return v;
  return v>13?v/3.6:v;   // no unit in the header: nobody runs 13 m/s, so a bigger number is km/h
}

// Dates: ISO, US m/d/y (default) or d/m/y (when any row in the file has a day > 12), 2-digit years.
export function makeDateParser(rawDates){
  const dayFirst=rawDates.some(d=>{const m=String(d||'').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-]\d{2,4}/);return m&&+m[1]>12;});
  return v=>{
    const s=String(v??'').trim();
    let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if(m) return valid(+m[1],+m[2],+m[3]);
    m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
    if(m){const y=+m[3]<100?2000+ +m[3]:+m[3];return dayFirst?valid(y,+m[2],+m[1]):valid(y,+m[1],+m[2]);}
    const n=Number(s);
    if(Number.isFinite(n)&&n>30000&&n<80000){const d=new Date(Date.UTC(1899,11,30)+n*86400000);return d.toISOString().slice(0,10);}  // Excel serial
    return null;
  };
}
function valid(y,m,d){
  if(m<1||m>12||d<1||d>31||y<2000||y>2100) return null;
  const dt=new Date(Date.UTC(y,m-1,d));
  return dt.getUTCDate()===d?dt.toISOString().slice(0,10):null;
}

export function inferSessionType(activity,tags){
  const t=`${tags||''} ${activity||''}`.toLowerCase();
  if(/\bmatch\b|\bgame\b|\bvs\.?\b|\bv\.? [a-z]|\bmd\b(?![ +\-]?\d)|scrimmage/.test(t)) return 'Match';
  if(/recovery|regen|\bmd ?\+ ?1\b/.test(t)) return 'Recovery';
  return 'Training';
}

// ── File → session records ────────────────────────────────────────
const WHOLE_SESSION=/^(session|full session|whole session|entire session|total|totals|all|full|session total|)$/i;
const ADDITIVE=['duration_min','total_distance_m','hsr_m','sprint_m','player_load','accels','decels'];

// rows: array of arrays of cell strings (CSV or first sheet). Returns
// {records, warnings, columns, missing} where each record is one athlete/date/activity.
export function parseCatapultRows(rows){
  const warnings=[];
  let headerAt=-1,cols=null;
  for(let i=0;i<Math.min(rows.length,25);i++){
    const c=detectColumns(rows[i]||[]);
    if(c.map.name>=0&&(c.map.distance>=0||c.map.playerLoad>=0)){headerAt=i;cols=c;break;}
  }
  if(headerAt<0) return {records:[],warnings:['No Catapult header row found. The file needs a Player Name column and a Total Distance or Total Player Load column.'],columns:null,missing:[]};
  const {map}=cols;
  const data=rows.slice(headerAt+1).filter(r=>r&&r.some(c=>String(c??'').trim()));
  const parseDate=makeDateParser(map.date>=0?data.map(r=>r[map.date]):[]);
  const cell=(r,f)=>map[f]>=0?r[map[f]]:null;
  const missing=['date','duration','distance','hsr','sprint','playerLoad','maxVel','accels','decels'].filter(f=>map[f]<0);
  if(map.date<0) return {records:[],warnings:['No Date column found. Add the Date column to the Catapult export.'],columns:cols,missing};

  const periods=[];let badDate=0,noName=0;
  for(const r of data){
    const name=String(cell(r,'name')??'').trim();
    if(!name){noName++;continue;}
    if(/^(team|squad|average|avg|total|totals|mean)$/i.test(name)) continue;   // summary rows
    const date=parseDate(cell(r,'date'));
    if(!date){badDate++;continue;}
    const duration=durationMinutes(cell(r,'duration'),cols.durUnit);
    const load=num(cell(r,'playerLoad'));
    periods.push({
      athlete_name:name, session_date:date,
      activity_name:String(cell(r,'activity')??'').trim(),
      period_name:String(cell(r,'period')??'').trim(),
      position:String(cell(r,'position')??'').trim(),
      tags:String(cell(r,'tags')??'').trim(),
      duration_min:duration,
      total_distance_m:round(toMetres(num(cell(r,'distance')),cols.distUnit),0),
      hsr_m:round(toMetres(num(cell(r,'hsr')),cols.hsrUnit),0),
      sprint_m:round(toMetres(num(cell(r,'sprint')),cols.sprintUnit),0),
      player_load:round(load,1),
      player_load_per_min:round(num(cell(r,'plPerMin')),2),
      max_velocity_ms:round(velocityMs(num(cell(r,'maxVel')),cols.velUnit),2),
      accels:round(num(cell(r,'accels')),0),
      decels:round(num(cell(r,'decels')),0),
    });
  }
  if(badDate) warnings.push(`${badDate} row${badDate===1?'':'s'} skipped: date could not be read.`);
  if(noName) warnings.push(`${noName} row${noName===1?'':'s'} skipped: no player name.`);
  return {records:rollUpPeriods(periods),warnings,columns:cols,missing};
}

// One record per athlete + date + activity. A whole-session row (period "Session", "Total"
// or blank) is used as-is; otherwise the period splits are added up (top speed = fastest).
export function rollUpPeriods(periods){
  const groups=new Map();
  for(const p of periods){
    const k=`${p.athlete_name.toLowerCase()}|${p.session_date}|${p.activity_name.toLowerCase()}`;
    if(!groups.has(k)) groups.set(k,[]);
    groups.get(k).push(p);
  }
  const out=[];
  for(const list of groups.values()){
    const whole=list.filter(p=>WHOLE_SESSION.test(p.period_name));
    let rec;
    if(whole.length){
      rec={...whole.sort((a,b)=>(b.total_distance_m||0)-(a.total_distance_m||0))[0],period_name:'Session'};
    } else if(list.length===1){
      rec={...list[0]};
    } else {
      rec={...list[0],period_name:`${list.length} periods`};
      for(const f of ADDITIVE){const vals=list.map(p=>p[f]).filter(v=>v!=null);rec[f]=vals.length?round(vals.reduce((s,v)=>s+v,0),f==='player_load'?1:f==='duration_min'?2:0):null;}
      const v=list.map(p=>p.max_velocity_ms).filter(x=>x!=null);rec.max_velocity_ms=v.length?Math.max(...v):null;
      rec.player_load_per_min=null;
    }
    if(rec.player_load!=null&&rec.duration_min>0) rec.player_load_per_min=round(rec.player_load/rec.duration_min,2);
    rec.session_type=inferSessionType(rec.activity_name,rec.tags);
    delete rec.tags;
    out.push(rec);
  }
  return out.sort((a,b)=>a.session_date<b.session_date?1:a.session_date>b.session_date?-1:a.athlete_name.localeCompare(b.athlete_name));
}

function round(v,dp){if(v==null||!Number.isFinite(v)) return null;const f=10**dp;return Math.round(v*f)/f;}

// ── Acute:Chronic Workload Ratio ──────────────────────────────────
// Rolling-average model: acute = total of the last 7 days (selected day included),
// chronic = total of the last 28 days ÷ 4 (weekly average). Null until the athlete has
// 21 days of Catapult history, so new athletes are not flagged from a partial month.
const DAY=86400000;
const dayNum=iso=>Math.round(Date.UTC(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10))/DAY);
export function dailyTotals(sessions,metric){
  const byDay=new Map();
  for(const s of sessions){const v=s[metric];if(v==null)continue;const d=dayNum(s.session_date);byDay.set(d,(byDay.get(d)||0)+v);}
  return byDay;
}
export function acwr(sessions,date,metric='player_load'){
  if(!sessions.length||!date) return null;
  const totals=dailyTotals(sessions,metric);
  if(!totals.size) return null;
  const d=dayNum(date);
  const first=Math.min(...totals.keys());
  if(d-first<21) return null;
  let acute=0,chronic=0;
  for(const [day,v] of totals){if(day<=d&&day>d-7)acute+=v;if(day<=d&&day>d-28)chronic+=v;}
  chronic/=4;
  if(chronic<=0) return null;
  return +(acute/chronic).toFixed(2);
}
export function acwrZone(r){
  if(r==null) return 'none';
  if(r>1.5) return 'high';
  if(r>1.3) return 'caution';
  if(r<0.8) return 'low';
  return 'optimal';
}

// ── Display units ────────────────────────────────────────────────
export const UNITS={
  metric:{dist:'m',speed:'km/h',d:v=>v,s:v=>v*3.6},
  imperial:{dist:'yd',speed:'mph',d:v=>v*1.0936133,s:v=>v*2.2369363},
};
export function fmtDist(v,u='metric'){return v==null?'—':Math.round(UNITS[u].d(v)).toLocaleString('en-US');}
export function fmtSpeed(v,u='metric'){return v==null?'—':UNITS[u].s(v).toFixed(1);}

// ── CSV text → rows ──────────────────────────────────────────────
// Quoted fields, embedded commas/newlines, and comma / tab / semicolon delimiters (sniffed).
export function parseDelimited(text){
  const t=String(text||'').replace(/^\uFEFF/,'');
  const sample=t.split(/\r?\n/).slice(0,25);
  const count=(c)=>sample.reduce((s,l)=>s+(l.split(c).length-1),0);
  const delim=[',','\t',';'].sort((a,b)=>count(b)-count(a))[0];
  const rows=[];let row=[],field='',q=false;
  for(let i=0;i<t.length;i++){
    const ch=t[i];
    if(q){
      if(ch==='"'){if(t[i+1]==='"'){field+='"';i++;}else q=false;}
      else field+=ch;
    } else if(ch==='"') q=true;
    else if(ch===delim){row.push(field);field='';}
    else if(ch==='\n'||ch==='\r'){
      if(ch==='\r'&&t[i+1]==='\n') i++;
      row.push(field);rows.push(row);row=[];field='';
    } else field+=ch;
  }
  if(field!==''||row.length){row.push(field);rows.push(row);}
  return rows.filter(r=>r.some(c=>c.trim()!==''));
}
