// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'womens_cross_country',
  folder: 'womens-cross-country',
  name: 'Women’s Cross Country',
  upper: 'WOMEN’S CROSS COUNTRY',
  tablePrefix: 'wxc_',
  bucket: 'womens-cross-country-photos',

  positions: ['MID','DIST'],
  posFull: {MID:'Middle Distance',DIST:'Distance'},
  defaultPos: 'DIST',
  posAliases: {MID:['MIDDLE','800','1500','MILE','800M','1500M'],DIST:['DISTANCE','LONG','5K','6K','8K','10K','XC']},
  posColors: {MID:'#FE5000',DIST:'#60A5FA'},

  norms: {
    MID: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    DIST: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['MID',0.84,'Sr'],['MID',0.77,'Jr'],['MID',0.7,'Jr'],['MID',0.63,'So'],['MID',0.57,'So'],['MID',0.5,'Fr'],['MID',0.43,'Fr'],['MID',0.36,'Sr'],['DIST',0.83,'Sr'],['DIST',0.76,'Jr'],['DIST',0.69,'Jr'],['DIST',0.62,'So'],['DIST',0.56,'So'],['DIST',0.49,'Fr'],['DIST',0.42,'Fr'],['DIST',0.35,'Sr']],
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
