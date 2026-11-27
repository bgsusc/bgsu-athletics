// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'womens_basketball',
  folder: 'womens-basketball',
  name: 'Women’s Basketball',
  upper: 'WOMEN’S BASKETBALL',
  tablePrefix: 'wbb_',
  bucket: 'womens-basketball-photos',

  positions: ['G','F','C'],
  posFull: {G:'Guard',F:'Forward',C:'Center'},
  defaultPos: 'F',
  posAliases: {G:['PG','SG','CG','GUARD','GUARDS','POINT','COMBO'],F:['SF','PF','WING','FORWARD','FORWARDS','STRETCH'],C:['CENTER','CENTRE','CENTERS','POST','BIG','5']},
  posColors: {G:'#FE5000',F:'#60A5FA',C:'#4ADE80'},

  norms: {
    G: {approachJump:[22,29],cmjHeight:[17,24],courtSprint:[3.55,3.9],laneAgility:[11.3,12.5],mileRun:[380,490],frontSquatMax:[125,195],benchMax:[80,125]},
    F: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    C: {approachJump:[18,26],cmjHeight:[15,21],courtSprint:[3.7,4.1],laneAgility:[11.8,13.1],mileRun:[410,530],frontSquatMax:[145,215],benchMax:[95,145]},
  },

  demoRoster: [['G',0.84,'Sr'],['G',0.72,'Jr'],['G',0.6,'Jr'],['G',0.48,'So'],['G',0.36,'So'],['F',0.83,'Sr'],['F',0.71,'Jr'],['F',0.59,'Jr'],['F',0.47,'So'],['F',0.35,'So'],['C',0.82,'Sr'],['C',0.7,'Jr'],['C',0.58,'Jr'],['C',0.46,'So'],['C',0.34,'So']],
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
