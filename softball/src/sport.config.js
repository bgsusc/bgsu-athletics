// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'softball',
  folder: 'softball',
  name: 'Softball',
  upper: 'SOFTBALL',
  tablePrefix: 'sb_',
  bucket: 'softball-photos',

  positions: ['P','C','IF','OF'],
  posFull: {P:'Pitcher',C:'Catcher',IF:'Infielder',OF:'Outfielder'},
  defaultPos: 'IF',
  posAliases: {P:['RHP','LHP','SP','RP','PITCHER','PITCHERS'],C:['CATCHER','CATCHERS'],IF:['1B','2B','3B','SS','MI','CI','INF','INFIELD','UT','UTIL','UTILITY'],OF:['LF','CF','RF','OUTFIELD']},
  posColors: {P:'#FE5000',C:'#60A5FA',IF:'#4ADE80',OF:'#FCD34D'},

  norms: {
    P: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    C: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    IF: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    OF: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['P',0.84,'Sr'],['P',0.68,'Jr'],['P',0.52,'Jr'],['P',0.36,'So'],['C',0.83,'Sr'],['C',0.67,'Jr'],['C',0.51,'Jr'],['C',0.35,'So'],['IF',0.82,'Sr'],['IF',0.66,'Jr'],['IF',0.5,'Jr'],['IF',0.34,'So'],['OF',0.81,'Sr'],['OF',0.65,'Jr'],['OF',0.49,'Jr'],['OF',0.33,'So']],
  demoSparse: {noForcePlate:[5,13],noStrength:[4],noSpeed:[11],noTesting:[15]},
  demoPosShift: {},
};

// Map any spelling to a position code (null if unrecognised). Combo listings such as
// "G/F" use the first one. A sport with a single group accepts any non-empty value.
export function normalisePosition(raw){
  const t=String(raw||'').trim().toUpperCase().split(/[\/,\-\s]+/)[0].replace(/[^A-Z0-9]/g,'');
  if(!t) return null;
  if(SPORT.positions.includes(t)) return t;
  for(const [code,aliases] of Object.entries(SPORT.posAliases)) if(aliases.includes(t)) return code;
  if(SPORT.positions.length===1) return SPORT.positions[0];
  return null;
}

export function hexToRgba(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
