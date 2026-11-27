// Creates a new sport app by copying the baseline app (mens-basketball/) and writing its
// own src/sport.config.js, labels, package name and database schema. Each generated sport
// is an independent copy: nothing is shared between sports at runtime.
//
// Usage:  node tools/new-sport.mjs <sport-id ...>     (ids from SPORTS below)
//         node tools/new-sport.mjs --all             (every sport whose folder is missing)
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const ROOT=path.resolve(import.meta.dirname,'..');
const BASE='mens-basketball';

// Baseline test norms ([low, high] = 0 and 100; times reversed). PLACEHOLDER ESTIMATES.
const MEN  ={approachJump:[29,37],cmjHeight:[24,31],courtSprint:[3.25,3.60],laneAgility:[11.0,12.2],mileRun:[330,430],frontSquatMax:[215,305],benchMax:[195,275]};
const WOMEN={approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.60,4.00],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]};
const FOOTBALL={...MEN,approachJump:[30,38],cmjHeight:[26,34],frontSquatMax:[275,405],benchMax:[245,365]};
const WBB={
  G:{...WOMEN,approachJump:[22,29],cmjHeight:[17,24],courtSprint:[3.55,3.90],laneAgility:[11.3,12.5],mileRun:[380,490],frontSquatMax:[125,195],benchMax:[80,125]},
  F:{...WOMEN},
  C:{...WOMEN,approachJump:[18,26],cmjHeight:[15,21],courtSprint:[3.70,4.10],laneAgility:[11.8,13.1],mileRun:[410,530],frontSquatMax:[145,215],benchMax:[95,145]},
};
const COLORS=['#FE5000','#60A5FA','#4ADE80','#FCD34D','#A78BFA','#F472B6','#2DD4BF','#FB923C','#F87171'];

const XC_GROUPS={positions:['MID','DIST'],posFull:{MID:'Middle Distance',DIST:'Distance'},defaultPos:'DIST',
  posAliases:{MID:['MIDDLE','800','1500','MILE','800M','1500M'],DIST:['DISTANCE','LONG','5K','6K','8K','10K','XC']}};
const SOCCER_GROUPS={positions:['GK','DEF','MID','FWD'],posFull:{GK:'Goalkeeper',DEF:'Defender',MID:'Midfielder',FWD:'Forward'},defaultPos:'MID',
  posAliases:{GK:['G','KEEPER','GOALIE','GOALKEEPER'],DEF:['D','CB','FB','LB','RB','WB','DEFENDER','BACK'],MID:['M','CM','DM','AM','CDM','CAM','LM','RM','MIDFIELDER','MIDFIELD'],FWD:['F','FW','ST','CF','W','LW','RW','STRIKER','WINGER','FORWARD','ATTACKER']}};
const GOLF_GROUPS={positions:['GOLF'],posFull:{GOLF:'Golfer'},defaultPos:'GOLF',posAliases:{GOLF:['GOLFER','PLAYER']}};
const BASKETBALL_GROUPS={positions:['G','F','C'],posFull:{G:'Guard',F:'Forward',C:'Center'},defaultPos:'F',
  posAliases:{G:['PG','SG','CG','GUARD','GUARDS','POINT','COMBO'],F:['SF','PF','WING','FORWARD','FORWARDS','STRETCH'],C:['CENTER','CENTRE','CENTERS','POST','BIG','5']}};

export const SPORTS={
  mens_cross_country:{folder:'mens-cross-country',name:'Men’s Cross Country',short:'MXC',prefix:'mxc_',norms:MEN,...XC_GROUPS,
    card:'Weekly force plate jumps and readiness, speed, aerobic and strength testing.',icon:'shoe'},
  football:{folder:'football',name:'Football',short:'FB',prefix:'fb_',norms:FOOTBALL,
    positions:['QB','RB','WR','TE','OL','DL','LB','DB','SP'],
    posFull:{QB:'Quarterback',RB:'Running Back',WR:'Wide Receiver',TE:'Tight End',OL:'Offensive Line',DL:'Defensive Line',LB:'Linebacker',DB:'Defensive Back',SP:'Specialist'},
    defaultPos:'LB',
    posAliases:{QB:['QUARTERBACK'],RB:['HB','FB','TB','BACK','RUNNINGBACK'],WR:['SLOT','WIDEOUT','RECEIVER','X','Z'],TE:['TIGHTEND','Y'],
      OL:['OT','OG','T','G','C','LT','RT','LG','RG','OC','TACKLE','GUARD','CENTER','LINEMAN'],DL:['DT','DE','NT','NG','EDGE'],
      LB:['ILB','OLB','MLB','WLB','SLB','MIKE','WILL','SAM','LINEBACKER'],DB:['CB','S','FS','SS','NICKEL','CORNER','SAFETY'],SP:['K','P','LS','PK','KICKER','PUNTER','SNAPPER']},
    card:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength by position group.',icon:'football'},
  mens_golf:{folder:'mens-golf',name:'Men’s Golf',short:'MGOLF',prefix:'mgolf_',norms:MEN,...GOLF_GROUPS,
    card:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:'golf'},
  mens_soccer:{folder:'mens-soccer',name:'Men’s Soccer',short:'MSOC',prefix:'msoc_',norms:MEN,...SOCCER_GROUPS,
    card:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:'soccer'},
  womens_basketball:{folder:'womens-basketball',name:'Women’s Basketball',short:'WBB',prefix:'wbb_',normsByPos:WBB,...BASKETBALL_GROUPS,
    card:'Weekly force plate jumps and readiness, approach and standing vertical, court sprint, lane agility, mile run and strength.',icon:'basketball'},
  womens_cross_country:{folder:'womens-cross-country',name:'Women’s Cross Country',short:'WXC',prefix:'wxc_',norms:WOMEN,...XC_GROUPS,
    card:'Weekly force plate jumps and readiness, speed, aerobic and strength testing.',icon:'shoe'},
  womens_golf:{folder:'womens-golf',name:'Women’s Golf',short:'WGOLF',prefix:'wgolf_',norms:WOMEN,...GOLF_GROUPS,
    card:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:'golf'},
  gymnastics:{folder:'gymnastics',name:'Gymnastics',short:'GYM',prefix:'gym_',norms:WOMEN,
    positions:['AA','SPEC'],posFull:{AA:'All-Around',SPEC:'Specialist'},defaultPos:'AA',
    posAliases:{AA:['ALL','ALLAROUND','ALLAROUNDER'],SPEC:['VT','UB','BB','FX','VAULT','BARS','BEAM','FLOOR','SPECIALIST','EVENT']},
    card:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:'gymnastics'},
  womens_soccer:{folder:'womens-soccer',name:'Women’s Soccer',short:'WSOC',prefix:'wsoc_',norms:WOMEN,...SOCCER_GROUPS,
    card:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:'soccer'},
  softball:{folder:'softball',name:'Softball',short:'SB',prefix:'sb_',norms:WOMEN,
    positions:['P','C','IF','OF'],posFull:{P:'Pitcher',C:'Catcher',IF:'Infielder',OF:'Outfielder'},defaultPos:'IF',
    posAliases:{P:['RHP','LHP','SP','RP','PITCHER','PITCHERS'],C:['CATCHER','CATCHERS'],IF:['1B','2B','3B','SS','MI','CI','INF','INFIELD','UT','UTIL','UTILITY'],OF:['LF','CF','RF','OUTFIELD']}},
  swimming_diving:{folder:'swimming-diving',name:'Swimming & Diving',short:'SWIM',prefix:'swim_',norms:WOMEN,
    positions:['SPR','MID','DIST','DIVE'],posFull:{SPR:'Sprint',MID:'Middle Distance',DIST:'Distance',DIVE:'Diving'},defaultPos:'MID',
    posAliases:{SPR:['SPRINT','SPRINTER','SPRINTS','50','100'],MID:['MIDDLE','200','IM','STROKE'],DIST:['DISTANCE','500','1000','1650','MILE'],DIVE:['DIVER','DIVING','1M','3M','PLATFORM']},
    card:'Weekly force plate jumps and readiness, power, speed and strength testing by event group.',icon:'swim'},
  womens_tennis:{folder:'womens-tennis',name:'Women’s Tennis',short:'WTEN',prefix:'wten_',norms:WOMEN,
    positions:['TEN'],posFull:{TEN:'Player'},defaultPos:'TEN',posAliases:{TEN:['PLAYER','SINGLES','DOUBLES']},
    card:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:'tennis'},
  womens_track_field:{folder:'womens-track-field',name:'Women’s Track & Field',short:'WTF',prefix:'wtf_',norms:WOMEN,
    positions:['SPR','DIST','JUMP','THROW','MULTI'],posFull:{SPR:'Sprints and Hurdles',DIST:'Distance',JUMP:'Jumps',THROW:'Throws',MULTI:'Multi-Events'},defaultPos:'SPR',
    posAliases:{SPR:['SPRINT','SPRINTS','SPRINTER','HURDLES','HURDLE','HURDLER','100','200','400'],DIST:['DISTANCE','MID','MIDDLE','800','1500','5K','10K','STEEPLE'],
      JUMP:['JUMPS','JUMPER','LJ','TJ','HJ','PV','VAULT'],THROW:['THROWS','THROWER','SHOT','DISCUS','JAV','JAVELIN','HAMMER','WEIGHT'],MULTI:['MULTIS','HEP','HEPTATHLON','PENT','PENTATHLON']},
    card:'Weekly force plate jumps and readiness, speed, power and strength testing by event group.',icon:'track'},
};
for(const [id,s] of Object.entries(SPORTS)){s.id=id;s.card=s.card||'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.';s.icon=s.icon||'softball';}

// About 15 demo athletes spread over the positions (at least 2 each, at most 12).
function demoRoster(positions){
  const per=Math.max(2,Math.min(12,Math.ceil(15/positions.length)));
  const years=['Sr','Jr','Jr','So','So','Fr','Fr','Sr','Jr','So','Fr','Fr'];
  const rows=[];
  positions.forEach((p,pi)=>{for(let k=0;k<per;k++){const q=Math.round((0.84-k*(0.48/Math.max(1,per-1))-pi*0.01)*100)/100;rows.push([p,Math.max(0.3,q),years[k%years.length]]);}});
  return rows;
}
function demoSparse(n){
  const pick=(i,used)=>{let j=Math.max(0,Math.min(n-1,i));while(used.has(j))j=(j+1)%n;used.add(j);return j;};
  const used=new Set();
  const noTesting=[pick(n-1,used)], noForcePlate=[pick(5,used),pick(n-3,used)], noStrength=[pick(4,used)], noSpeed=[pick(n-5,used)];
  return {noForcePlate,noStrength,noSpeed,noTesting};
}
const J=v=>JSON.stringify(v).replace(/"([A-Za-z_][A-Za-z0-9_]*)":/g,'$1:').replace(/"/g,"'");

function configSource(s){
  const roster=demoRoster(s.positions);
  const norms=s.normsByPos||Object.fromEntries(s.positions.map(p=>[p,s.norms]));
  const colors=Object.fromEntries(s.positions.map((p,i)=>[p,COLORS[i%COLORS.length]]));
  const normLines=s.positions.map(p=>`    ${/^[A-Za-z_]\w*$/.test(p)?p:`'${p}'`}: ${J(norms[p])},`).join('\n');
  return `// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: '${s.id}',
  folder: '${s.folder}',
  name: '${s.name}',
  upper: '${s.name.toUpperCase()}',
  tablePrefix: '${s.prefix}',
  bucket: '${s.folder}-photos',

  positions: ${J(s.positions)},
  posFull: ${J(s.posFull)},
  defaultPos: '${s.defaultPos}',
  posAliases: ${J(s.posAliases)},
  posColors: ${J(colors)},

  norms: {
${normLines}
  },

  demoRoster: ${J(roster)},
  demoSparse: ${J(demoSparse(roster.length))},
  demoPosShift: {},
};

// Map any spelling to a position code (null if unrecognised). Combo listings such as
// "G/F" use the first one. A sport with a single group accepts any non-empty value.
export function normalisePosition(raw){
  const t=String(raw||'').trim().toUpperCase().split(/[\\/,\\-\\s]+/)[0].replace(/[^A-Z0-9]/g,'');
  if(!t) return null;
  if(SPORT.positions.includes(t)) return t;
  for(const [code,aliases] of Object.entries(SPORT.posAliases)) if(aliases.includes(t)) return code;
  if(SPORT.positions.length===1) return SPORT.positions[0];
  return null;
}

export function hexToRgba(hex,a){const n=parseInt(hex.slice(1),16);return \`rgba(\${n>>16&255},\${n>>8&255},\${n&255},\${a})\`;}
`;
}

// One pass, longest names first, so a replacement is never applied to its own output
// (e.g. "mens-basketball" inside the new "womens-basketball").
function relabel(text,s){
  const map=new Map([
    ['MEN’S BASKETBALL',s.name.toUpperCase()],['Men’s Basketball',s.name],["Men's Basketball",s.name],
    ['mens-basketball-photos',`${s.folder}-photos`],['mens-basketball-app',`${s.folder}-app`],
    ['bgsu-mens-basketball',`bgsu-${s.folder}`],['002_add_mens_basketball.sql','003_add_all_sports.sql'],
    ['mens-basketball',s.folder],['mens_basketball',s.id],['[MBB:',`[${s.short}:`],['VITE_MBB_',`VITE_${s.short}_`],['mbb_',s.prefix],
  ]);
  const keys=[...map.keys()].sort((x,y)=>y.length-x.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const re=new RegExp(keys.join('|'),'g');
  let out=text.replace(re,m=>map.get(m));
  // The database only accepts this sport's position codes.
  out=out.replace("pos text check (pos in ('G','F','C'))",`pos text check (pos in (${s.positions.map(p=>`'${p}'`).join(',')}))`);
  return out;
}

function docs(s){
  const groups=s.positions.map(p=>`${p} (${s.posFull[p]})`).join(', ');
  return {
'README.md':`# BGSU ${s.name} — S&C Performance Analytics

Independent Vite / vanilla-JS app generated from the Men's Basketball baseline
(\`tools/new-sport.mjs\`). It shares no code with any other sport at runtime.

- **Baseline tests:** weekly VALD force plate jumps (Force Plate + Readiness Hub), approach jump,
  standing vertical, sprint, agility, mile run, front squat, bench press. Refine for this sport.
- **Positions / event groups:** ${groups}.
- Sport settings live in \`src/sport.config.js\`.

\`\`\`bash
npm ci && npm run dev     # add #demo for synthetic Demo Mode
npm test                  # unit tests (synthetic data)
BGSU_BROWSER=/path/to/chrome npm run test:demo
\`\`\`
`,
'AGENTS.md':`# ${s.name} application instructions

- Read HANDOVER.md before editing. ${s.name} is independent: never import from another sport's folder.
- Sport settings (positions, norms, demo roster, table prefix) live in src/sport.config.js.
- Never commit .env files, Supabase keys, athlete names, photos or data. Tests use synthetic data only.
- If you add or rename an athlete field, update supabase/schema.sql too; tests/schema.test.js enforces it.
- Required checks from ${s.folder}/: npm test; npm run build; BGSU_BROWSER=<chrome> npm run test:demo.
`,
'HANDOVER.md':`# ${s.name} handover

## Origin
Generated ${new Date().toISOString().slice(0,10)} from the Men's Basketball baseline by \`tools/new-sport.mjs\`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for ${s.name}.

## Settings (src/sport.config.js)
- Sport id \`${s.id}\`, tables \`${s.prefix}*\`, photo bucket \`${s.folder}-photos\`.
- Positions / event groups: ${groups}. Default for unknown: ${s.defaultPos}.
- Norms: PLACEHOLDER estimates (${s.normsByPos?'per position':'same for every group'}).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply \`../supabase/shared/003_add_all_sports.sql\`, then \`supabase/schema.sql\`.
Grant access: \`select private.grant_sport('coach@…','${s.id}');\`.
Connect the live site by adding \`${s.folder}\` to \`supabase/shared/connected-sports.txt\`
(the deploy then uses the Hockey project's variables) and allowing
\`https://bgsusc.github.io/bgsu-athletics/${s.folder}/\` in that project's Redirect URLs.
`};
}

export function generate(s){
  const dest=path.join(ROOT,s.folder);
  if(fs.existsSync(dest)) throw new Error(`${s.folder}/ already exists`);
  const files=execFileSync('git',['ls-files',BASE],{cwd:ROOT,encoding:'utf8'}).split('\n').filter(Boolean);
  for(const f of files){
    const rel=f.slice(BASE.length+1), out=path.join(dest,rel);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    const buf=fs.readFileSync(path.join(ROOT,f));
    const text=/\.(png|jpe?g|gif|ico|woff2?)$/i.test(f)?null:buf.toString('utf8');
    fs.writeFileSync(out,text==null?buf:relabel(text,s));
  }
  fs.writeFileSync(path.join(dest,'src/sport.config.js'),configSource(s));
  for(const [name,body] of Object.entries(docs(s))) fs.writeFileSync(path.join(dest,name),body);
  // Comments that described the Men's Basketball origin
  for(const f of execFileSync('grep',['-rl','started from the Baseball app',path.join(dest,'src')],{encoding:'utf8'}).split('\n').filter(Boolean)){
    fs.writeFileSync(f,fs.readFileSync(f,'utf8').replaceAll('started from the Baseball app','generated from the Men’s Basketball baseline'));
  }
  return dest;
}

if(import.meta.url===`file://${process.argv[1]}`){
  const args=process.argv.slice(2);
  const ids=args.includes('--all')?Object.keys(SPORTS).filter(id=>!fs.existsSync(path.join(ROOT,SPORTS[id].folder))):args;
  for(const id of ids){
    const s=SPORTS[id]; if(!s) throw new Error(`Unknown sport ${id}`);
    console.log('created',path.relative(ROOT,generate(s)));
  }
}
