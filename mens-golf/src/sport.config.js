// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'mens_golf',
  folder: 'mens-golf',
  name: 'Men’s Golf',
  upper: 'MEN’S GOLF',
  tablePrefix: 'mgolf_',
  bucket: 'mens-golf-photos',

  positions: ['GOLF'],
  posFull: {GOLF:'Golfer'},
  defaultPos: 'GOLF',
  posAliases: {GOLF:['GOLFER','PLAYER']},
  posColors: {GOLF:'#FE5000'},

  norms: {
    GOLF: {approachJump:[29,37],cmjHeight:[24,31],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[215,305],benchMax:[195,275]},
  },

  demoRoster: [['GOLF',0.84,'Sr'],['GOLF',0.8,'Jr'],['GOLF',0.75,'Jr'],['GOLF',0.71,'So'],['GOLF',0.67,'So'],['GOLF',0.62,'Fr'],['GOLF',0.58,'Fr'],['GOLF',0.53,'Sr'],['GOLF',0.49,'Jr'],['GOLF',0.45,'So'],['GOLF',0.4,'Fr'],['GOLF',0.36,'Fr']],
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
