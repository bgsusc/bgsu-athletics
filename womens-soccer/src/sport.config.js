// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'womens_soccer',
  folder: 'womens-soccer',
  name: 'Women’s Soccer',
  upper: 'WOMEN’S SOCCER',
  tablePrefix: 'wsoc_',
  bucket: 'womens-soccer-photos',

  positions: ['GK','DEF','MID','FWD'],
  posFull: {GK:'Goalkeeper',DEF:'Defender',MID:'Midfielder',FWD:'Forward'},
  defaultPos: 'MID',
  posAliases: {GK:['G','KEEPER','GOALIE','GOALKEEPER'],DEF:['D','CB','FB','LB','RB','WB','DEFENDER','BACK'],MID:['M','CM','DM','AM','CDM','CAM','LM','RM','MIDFIELDER','MIDFIELD'],FWD:['F','FW','ST','CF','W','LW','RW','STRIKER','WINGER','FORWARD','ATTACKER']},
  posColors: {GK:'#FE5000',DEF:'#60A5FA',MID:'#4ADE80',FWD:'#FCD34D'},

  norms: {
    GK: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    DEF: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    MID: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
    FWD: {approachJump:[20,28],cmjHeight:[16,23],courtSprint:[3.6,4],laneAgility:[11.5,12.8],mileRun:[390,510],frontSquatMax:[135,205],benchMax:[85,135]},
  },

  demoRoster: [['GK',0.84,'Sr'],['GK',0.68,'Jr'],['GK',0.52,'Jr'],['GK',0.36,'So'],['DEF',0.83,'Sr'],['DEF',0.67,'Jr'],['DEF',0.51,'Jr'],['DEF',0.35,'So'],['MID',0.82,'Sr'],['MID',0.66,'Jr'],['MID',0.5,'Jr'],['MID',0.34,'So'],['FWD',0.81,'Sr'],['FWD',0.65,'Jr'],['FWD',0.49,'Jr'],['FWD',0.33,'So']],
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
