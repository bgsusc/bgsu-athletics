// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'swimming_diving',
  folder: 'swimming-diving',
  name: 'Swimming & Diving',
  upper: 'SWIMMING & DIVING',
  tablePrefix: 'swim_',
  bucket: 'swimming-diving-photos',

  positions: ['SPR','MID','DIST','DIVE'],
  posFull: {SPR:'Sprint',MID:'Middle Distance',DIST:'Distance',DIVE:'Diving'},
  defaultPos: 'MID',
  posAliases: {SPR:['SPRINT','SPRINTER','SPRINTS','50','100'],MID:['MIDDLE','200','IM','STROKE'],DIST:['DISTANCE','500','1000','1650','MILE'],DIVE:['DIVER','DIVING','1M','3M','PLATFORM']},
  posColors: {SPR:'#FE5000',MID:'#60A5FA',DIST:'#4ADE80',DIVE:'#FCD34D'},

  norms: {
    SPR: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    MID: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    DIST: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    DIVE: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['SPR',0.84,'Sr'],['SPR',0.68,'Jr'],['SPR',0.52,'Jr'],['SPR',0.36,'So'],['MID',0.83,'Sr'],['MID',0.67,'Jr'],['MID',0.51,'Jr'],['MID',0.35,'So'],['DIST',0.82,'Sr'],['DIST',0.66,'Jr'],['DIST',0.5,'Jr'],['DIST',0.34,'So'],['DIVE',0.81,'Sr'],['DIVE',0.65,'Jr'],['DIVE',0.49,'Jr'],['DIVE',0.33,'So']],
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
