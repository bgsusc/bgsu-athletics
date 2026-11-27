// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Norms are PLACEHOLDER estimates until the coaches set real ones.
const BASE_NORMS = {approachJump:[31,39],cmjHeight:[25,32],courtSprint:[3.20,3.55],laneAgility:[10.9,12.0],mileRun:[345,435],frontSquatMax:[225,315],benchMax:[205,285]};

export const SPORT = {
  id: 'mens_basketball',              // private.sport_access value
  folder: 'mens-basketball',          // URL path / repo folder
  name: 'Men’s Basketball',
  upper: 'MEN’S BASKETBALL',
  tablePrefix: 'mbb_',
  bucket: 'mens-basketball-photos',

  // Positions (or event groups). Codes are short; names are shown in full.
  positions: ['G','F','C'],
  posFull: {G:'Guard',F:'Forward',C:'Center'},
  defaultPos: 'F',
  posAliases: {
    G: ['PG','SG','CG','GUARD','GUARDS','POINT','COMBO'],
    F: ['SF','PF','WING','FORWARD','FORWARDS','STRETCH'],
    C: ['CENTER','CENTRE','CENTERS','POST','BIG','5'],
  },
  posColors: {G:'#FE5000',F:'#60A5FA',C:'#4ADE80'},

  // Performance norms per position: [low, high] = 0 and 100 (reversed for times).
  norms: {
    G: {...BASE_NORMS,approachJump:[32,40],cmjHeight:[26,33],courtSprint:[3.15,3.45],laneAgility:[10.6,11.6],mileRun:[330,420],frontSquatMax:[205,295],benchMax:[185,265]},
    F: {...BASE_NORMS},
    C: {...BASE_NORMS,approachJump:[28,36],cmjHeight:[23,30],courtSprint:[3.30,3.65],laneAgility:[11.2,12.4],mileRun:[360,465],frontSquatMax:[235,325],benchMax:[215,295]},
  },

  // Synthetic Demo Mode roster: [position, quality 0-1, class year]. Up to 12 per position.
  demoRoster: [
    ['G',0.84,'Sr'],['G',0.73,'Jr'],['G',0.64,'Jr'],['G',0.55,'So'],['G',0.45,'Fr'],['G',0.36,'Fr'],
    ['F',0.80,'Sr'],['F',0.67,'Jr'],['F',0.57,'So'],['F',0.47,'So'],['F',0.38,'Fr'],
    ['C',0.76,'Sr'],['C',0.60,'Jr'],['C',0.48,'So'],['C',0.40,'Fr'],
  ],
  // Deliberately incomplete demo records (indexes into demoRoster).
  demoSparse: {noForcePlate:[5,13],noStrength:[4],noSpeed:[10],noTesting:[14]},
  demoPosShift: {C:-0.12,F:-0.05},    // bigger positions test a little lower in the demo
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
