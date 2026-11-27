// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'womens_tennis',
  folder: 'womens-tennis',
  name: 'Women’s Tennis',
  upper: 'WOMEN’S TENNIS',
  tablePrefix: 'wten_',
  bucket: 'womens-tennis-photos',

  positions: ['TEN'],
  posFull: {TEN:'Player'},
  defaultPos: 'TEN',
  posAliases: {TEN:['PLAYER','SINGLES','DOUBLES']},
  posColors: {TEN:'#FE5000'},

  norms: {
    TEN: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['TEN',0.84,'Sr'],['TEN',0.8,'Jr'],['TEN',0.75,'Jr'],['TEN',0.71,'So'],['TEN',0.67,'So'],['TEN',0.62,'Fr'],['TEN',0.58,'Fr'],['TEN',0.53,'Sr'],['TEN',0.49,'Jr'],['TEN',0.45,'So'],['TEN',0.4,'Fr'],['TEN',0.36,'Fr']],
  demoSparse: {noForcePlate:[5,9],noStrength:[4],noSpeed:[7],noTesting:[11]},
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
