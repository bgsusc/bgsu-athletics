import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';
import {SPORT} from '../src/sport.config.js';

const P0=SPORT.positions[0], PD=SPORT.defaultPos;
const base=pos=>({name:'Synthetic Player',_canonicalName:'Synthetic Player',pos});

test('positions come from sport.config.js and every alias normalises to its position',()=>{
  const {api}=services();
  assert.deepEqual(api.POSITIONS,SPORT.positions);
  assert.ok(SPORT.positions.includes(PD),'default position is one of the positions');
  for(const p of SPORT.positions){
    assert.equal(api.normPos(p),p);assert.equal(api.normPos(p.toLowerCase()),p);
    assert.ok(SPORT.posFull[p]&&!/\d/.test(SPORT.posFull[p]),`${p} has a full name without digits (demo names)`);
    for(const a of SPORT.posAliases[p]||[]) assert.equal(api.normPos(a),p,`${a} -> ${p}`);
  }
  assert.equal(api.normPos(''),null);
  if(SPORT.positions.length>1) assert.equal(api.normPos('Zzzz'),null,'unknown spellings stay unknown');
});

test('composite: top of the range scores 100, bottom 0, times reversed',()=>{
  const {api}=services();
  const [lo,hi]=api.NORMS[P0].vertJump;
  assert.equal(api.calcCompositeVB({...base(P0),vertJump:hi}),100);
  assert.equal(api.calcCompositeVB({...base(P0),vertJump:lo}),0);
  for(const k of ['fly10','sprint30']){
    const [fast,slow]=api.NORMS[P0][k];
    assert.equal(api.calcCompositeVB({...base(P0),[k]:fast}),100,`${k}: fastest = 100`);
    assert.equal(api.calcCompositeVB({...base(P0),[k]:slow}),0,`${k}: slowest = 0`);
  }
  const [blo,bhi]=api.NORMS[P0].broadJump;
  assert.equal(api.calcCompositeVB({...base(P0),broadJump:bhi}),100,'broad jump: farther is better');
  assert.equal(api.calcCompositeVB({...base(P0),broadJump:blo}),0);
  assert.equal(api.calcCompositeVB(base(P0)),0,'no data scores 0');
});

test('composite: each position is graded against its own ranges',()=>{
  const {api}=services();
  for(const p of SPORT.positions) for(const m of ['vertJump','cmjHeight','fly10','sprint30','broadJump','trapBarMax','pullUpMax']){
    const v=(api.NORMS[p][m][0]+api.NORMS[p][m][1])/2;
    assert.equal(api.calcCompositeVB({...base(p),[m]:v}),50,`${p}.${m}: the middle of its own range scores 50`);
  }
});

test('strength (trap bar, pull-up) counts; asymmetry and RSI are shown but not scored',()=>{
  const {api}=services();
  assert.equal(api.calcCompositeVB({...base(PD),trapBarMax:api.NORMS[PD].trapBarMax[1],pullUpMax:api.NORMS[PD].pullUpMax[1]}),100);
  const a={...base(PD),cmjHeight:api.NORMS[PD].cmjHeight[1]};
  assert.equal(api.calcCompositeVB({...a,asymmetry:50,rsi:0.01}),api.calcCompositeVB(a));
});

test('the broad jump is shown in feet and inches; the soccer tests have soccer labels',()=>{
  const {api}=services();
  assert.equal(api.getM('broadJump').fmt(100),`8' 4"`);assert.equal(api.getM('broadJump').fmt(102.5),`8' 6.5"`);
  assert.deepEqual(['fly10','sprint30','cmjHeight','vertJump','broadJump','pullUpMax','trapBarMax'].map(k=>api.getM(k).label),
    ['10 Fly','30m Sprint','CMJ Height','Vertical Jump','Broad Jump','Pull-Up (Est. Max)','Trap Bar DL (Est. Max)']);
  assert.equal(api.getM('cmjHeight').unit,'in','CMJ height is in inches');
});

test('tiers keep the shared thresholds',()=>{
  const {api}=services();
  assert.deepEqual([80,79,63,62,45,44].map(api.calcTier),['Elite','Advanced','Advanced','Proficient','Proficient','Developing']);
});

test('every scored metric has norms for every position; no baseball or wearable metrics remain',()=>{
  const {api}=services();
  const scored=api.ALL_METRICS.filter(m=>m.group!=='score'&&!['takeoffVelocity','concImpulseAsym','eccBrakingAsym'].includes(m.key));
  for(const m of scored) for(const p of api.POSITIONS){const r=api.NORMS[p][m.key];assert.ok(Array.isArray(r)&&r[0]<r[1],`${p}.${m.key}`);}
  const keys=api.ALL_METRICS.map(m=>m.key);
  for(const k of ['vertJump','cmjHeight','fly10','sprint30','broadJump','trapBarMax','pullUpMax','peakPower']) assert.ok(keys.includes(k),k);
  for(const k of ['sixtyYard','homeToFirst','backSquatMax','medBallVelo','maxExitVelo','jumpVol','acwr','approachJump','courtSprint','laneAgility','mileRun','frontSquatMax','benchMax']) assert.ok(!keys.includes(k),k);
});

test('demo roster: known positions, at most 12 per position, sparse indexes valid',()=>{
  const counts={};
  for(const [p] of SPORT.demoRoster){assert.ok(SPORT.positions.includes(p),p);counts[p]=(counts[p]||0)+1;}
  assert.ok(Object.values(counts).every(n=>n<=12),'suffix words run out after 12');
  for(const list of Object.values(SPORT.demoSparse)) for(const i of list) assert.ok(i>=0&&i<SPORT.demoRoster.length,`index ${i}`);
});
