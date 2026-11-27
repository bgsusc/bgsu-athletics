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
  const [lo,hi]=api.NORMS[P0].approachJump;
  assert.equal(api.calcCompositeVB({...base(P0),approachJump:hi}),100);
  assert.equal(api.calcCompositeVB({...base(P0),approachJump:lo}),0);
  for(const k of ['courtSprint','laneAgility','mileRun']){
    const [fast,slow]=api.NORMS[P0][k];
    assert.equal(api.calcCompositeVB({...base(P0),[k]:fast}),100,`${k}: fastest = 100`);
    assert.equal(api.calcCompositeVB({...base(P0),[k]:slow}),0,`${k}: slowest = 0`);
  }
  assert.equal(api.calcCompositeVB(base(P0)),0,'no data scores 0');
});

test('composite: each position is graded against its own ranges',()=>{
  const {api}=services();
  for(const p of SPORT.positions) for(const m of ['approachJump','cmjHeight','courtSprint','laneAgility','mileRun','frontSquatMax','benchMax']){
    const v=(api.NORMS[p][m][0]+api.NORMS[p][m][1])/2;
    assert.equal(api.calcCompositeVB({...base(p),[m]:v}),50,`${p}.${m}: the middle of its own range scores 50`);
  }
});

test('strength (front squat, bench) counts; asymmetry and RSI are shown but not scored',()=>{
  const {api}=services();
  assert.equal(api.calcCompositeVB({...base(PD),frontSquatMax:api.NORMS[PD].frontSquatMax[1],benchMax:api.NORMS[PD].benchMax[1]}),100);
  const a={...base(PD),cmjHeight:api.NORMS[PD].cmjHeight[1]};
  assert.equal(api.calcCompositeVB({...a,asymmetry:50,rsi:0.01}),api.calcCompositeVB(a));
});

test('the mile run is shown as m:ss',()=>{
  const {api}=services();
  assert.equal(api.fmtMile(375),'6:15');assert.equal(api.fmtMile(359.6),'6:00');assert.equal(api.fmtMile(420),'7:00');
  assert.equal(api.getM('mileRun').fmt(399),'6:39');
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
  for(const k of ['approachJump','cmjHeight','courtSprint','laneAgility','mileRun','frontSquatMax','benchMax','peakPower']) assert.ok(keys.includes(k),k);
  for(const k of ['sixtyYard','homeToFirst','trapBarMax','backSquatMax','medBallVelo','maxExitVelo','jumpVol','acwr']) assert.ok(!keys.includes(k),k);
});

test('demo roster: known positions, at most 12 per position, sparse indexes valid',()=>{
  const counts={};
  for(const [p] of SPORT.demoRoster){assert.ok(SPORT.positions.includes(p),p);counts[p]=(counts[p]||0)+1;}
  assert.ok(Object.values(counts).every(n=>n<=12),'suffix words run out after 12');
  for(const list of Object.values(SPORT.demoSparse)) for(const i of list) assert.ok(i>=0&&i<SPORT.demoRoster.length,`index ${i}`);
});
