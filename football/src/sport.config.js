// Everything that makes this app a specific sport. Each sport folder has its OWN copy of
// this file (no code is shared between sports); the rest of the app reads it.
// Generated from the Men's Basketball baseline by tools/new-sport.mjs. Tests, positions
// and norms are a BASELINE: refine them for this sport. Norms are PLACEHOLDER estimates.
export const SPORT = {
  id: 'football',
  folder: 'football',
  name: 'Football',
  upper: 'FOOTBALL',
  tablePrefix: 'fb_',
  bucket: 'football-photos',

  positions: ['QB','RB','WR','TE','OL','DL','LB','DB','SP'],
  posFull: {QB:'Quarterback',RB:'Running Back',WR:'Wide Receiver',TE:'Tight End',OL:'Offensive Line',DL:'Defensive Line',LB:'Linebacker',DB:'Defensive Back',SP:'Specialist'},
  defaultPos: 'LB',
  posAliases: {QB:['QUARTERBACK'],RB:['HB','FB','TB','BACK','RUNNINGBACK'],WR:['SLOT','WIDEOUT','RECEIVER','X','Z'],TE:['TIGHTEND','Y'],OL:['OT','OG','T','G','C','LT','RT','LG','RG','OC','TACKLE','GUARD','CENTER','LINEMAN'],DL:['DT','DE','NT','NG','EDGE'],LB:['ILB','OLB','MLB','WLB','SLB','MIKE','WILL','SAM','LINEBACKER'],DB:['CB','S','FS','SS','NICKEL','CORNER','SAFETY'],SP:['K','P','LS','PK','KICKER','PUNTER','SNAPPER']},
  posColors: {QB:'#FE5000',RB:'#60A5FA',WR:'#4ADE80',TE:'#FCD34D',OL:'#A78BFA',DL:'#F472B6',LB:'#2DD4BF',DB:'#FB923C',SP:'#F87171'},

  norms: {
    QB: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    RB: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    WR: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    TE: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    OL: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    DL: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    LB: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    DB: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
    SP: {approachJump:[30,38],cmjHeight:[26,34],courtSprint:[3.25,3.6],laneAgility:[11,12.2],mileRun:[330,430],frontSquatMax:[275,405],benchMax:[245,365]},
  },

  demoRoster: [['QB',0.84,'Sr'],['QB',0.36,'Jr'],['RB',0.83,'Sr'],['RB',0.35,'Jr'],['WR',0.82,'Sr'],['WR',0.34,'Jr'],['TE',0.81,'Sr'],['TE',0.33,'Jr'],['OL',0.8,'Sr'],['OL',0.32,'Jr'],['DL',0.79,'Sr'],['DL',0.31,'Jr'],['LB',0.78,'Sr'],['LB',0.3,'Jr'],['DB',0.77,'Sr'],['DB',0.3,'Jr'],['SP',0.76,'Sr'],['SP',0.3,'Jr']],
  demoSparse: {noForcePlate:[5,15],noStrength:[4],noSpeed:[13],noTesting:[17]},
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
