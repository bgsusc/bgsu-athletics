// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs, then refined for soccer:
// 10 Fly, 30m Sprint, CMJ Height (in), Vertical Jump, Broad Jump, Pull-Up and Trap Bar DL (est. max).
const BASE_NORMS = {fly10:[1.05,1.30],sprint30:[4.00,4.65],cmjHeight:[14,22],vertJump:[22,32],broadJump:[90,115],pullUpMax:[190,290],trapBarMax:[300,500]};

export const SPORT = {
  id: 'mens_soccer',
  folder: 'mens-soccer',
  name: 'Men’s Soccer',
  upper: 'MEN’S SOCCER',
  tablePrefix: 'msoc_',
  bucket: 'mens-soccer-photos',

  positions: ['GK','DEF','MID','FWD'],
  posFull: {GK:'Goalkeeper',DEF:'Defender',MID:'Midfielder',FWD:'Forward'},
  defaultPos: 'MID',
  posAliases: {GK:['G','KEEPER','GOALIE','GOALKEEPER'],DEF:['D','CB','FB','LB','RB','WB','DEFENDER','BACK'],MID:['M','CM','DM','AM','CDM','CAM','LM','RM','MIDFIELDER','MIDFIELD'],FWD:['F','FW','ST','CF','W','LW','RW','STRIKER','WINGER','FORWARD','ATTACKER']},
  posColors: {GK:'#FE5000',DEF:'#60A5FA',MID:'#4ADE80',FWD:'#FCD34D'},

  // Performance norms per position: [low, high] = 0 and 100 (reversed for times: [fastest, slowest]).
  // PLACEHOLDER estimates for college men's soccer until the coaches set real ones.
  // 10 Fly assumes a 10 m flying sprint; jumps are in inches; maxes are estimated 1RMs in lbs.
  norms: {
    GK:  {...BASE_NORMS,fly10:[1.08,1.34],sprint30:[4.10,4.75],vertJump:[24,34],cmjHeight:[15,23],broadJump:[94,118]},
    DEF: {...BASE_NORMS},
    MID: {...BASE_NORMS,trapBarMax:[290,470]},
    FWD: {...BASE_NORMS,fly10:[1.02,1.26],sprint30:[3.95,4.55]},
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
