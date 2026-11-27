// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'womens_track_field',
  folder: 'womens-track-field',
  name: 'Women’s Track & Field',
  upper: 'WOMEN’S TRACK & FIELD',
  tablePrefix: 'wtf_',
  bucket: 'womens-track-field-photos',

  positions: ['SPR','DIST','JUMP','THROW','MULTI'],
  posFull: {SPR:'Sprints and Hurdles',DIST:'Distance',JUMP:'Jumps',THROW:'Throws',MULTI:'Multi-Events'},
  defaultPos: 'SPR',
  posAliases: {SPR:['SPRINT','SPRINTS','SPRINTER','HURDLES','HURDLE','HURDLER','100','200','400'],DIST:['DISTANCE','MID','MIDDLE','800','1500','5K','10K','STEEPLE'],JUMP:['JUMPS','JUMPER','LJ','TJ','HJ','PV','VAULT'],THROW:['THROWS','THROWER','SHOT','DISCUS','JAV','JAVELIN','HAMMER','WEIGHT'],MULTI:['MULTIS','HEP','HEPTATHLON','PENT','PENTATHLON']},
  posColors: {SPR:'#FE5000',DIST:'#60A5FA',JUMP:'#4ADE80',THROW:'#FCD34D',MULTI:'#A78BFA'},

  norms: {
    SPR: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    DIST: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    JUMP: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    THROW: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    MULTI: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['SPR',0.84,'Sr'],['SPR',0.6,'Jr'],['SPR',0.36,'Jr'],['DIST',0.83,'Sr'],['DIST',0.59,'Jr'],['DIST',0.35,'Jr'],['JUMP',0.82,'Sr'],['JUMP',0.58,'Jr'],['JUMP',0.34,'Jr'],['THROW',0.81,'Sr'],['THROW',0.57,'Jr'],['THROW',0.33,'Jr'],['MULTI',0.8,'Sr'],['MULTI',0.56,'Jr'],['MULTI',0.32,'Jr']],
  demoSparse: {noForcePlate:[5,12],noStrength:[4],noSpeed:[10],noTesting:[14]},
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
