import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';

// Regression: the hard limits for mRSI (0–1.2) and Power (800–7500 W) were never applied,
// because the range check sat behind a metric list that did not include them. A bad
// mRSI reading (e.g. 1.72 against a team median ~0.55) then showed in the Readiness table,
// moved the team averages and counted toward the readiness score. Synthetic data only.
const name='Synthetic Player';
const day=n=>new Date(Date.UTC(2026,10,29-n)).toISOString().slice(0,10);

test('regression: mRSI and Power outside their hard limits are bad readings everywhere',()=>{
  const {api}=services();
  api.SESSIONS=[];
  assert.equal(api.isOutlier('rsi_mod',1.72,name,day(0)),true,'mRSI above 1.2');
  assert.equal(api.isOutlier('rsi_mod',-0.1,name,day(0)),true,'negative mRSI');
  assert.equal(api.isOutlier('peak_power',9000,name,day(0)),true,'Power above 7500 W');
  assert.equal(api.isOutlier('peak_power',500,name,day(0)),true,'Power below 800 W');
  assert.equal(api.isOutlier('rsi_mod',0.62,name,day(0)),false,'normal mRSI kept');
  assert.equal(api.isOutlier('peak_power',5400,name,day(0)),false,'normal Power kept');
});

test('regression: a bad mRSI reading no longer counts toward the team readiness score',()=>{
  const {api}=services();
  const hist=Array.from({length:8},(_,k)=>({athlete_name:name,test_date:day(k+1),jump_height:18+(k%2)*0.4,peak_power:5300+(k%3)*40,rsi_mod:0.55+(k%2)*0.04,takeoff_velocity:2.8+(k%2)*0.03,conc_impulse:250+(k%2)*3}));
  const today={athlete_name:name,test_date:day(0),jump_height:18.2,peak_power:5320,rsi_mod:1.72,takeoff_velocity:2.81,conc_impulse:251};
  api.SESSIONS=[...hist,today];
  const r=api.computeTeamReadiness([today],[...hist,today],day(0),n=>n);
  // With the 1.72 ignored, the athlete's mean z comes from the four real metrics only.
  const withBad=api.computeTeamReadiness([{...today,rsi_mod:0.57}],[...hist,today],day(0),n=>n);
  assert.equal(r.testedCount,1);
  assert.ok(r.teamMeanZ<1,`mean z ${r.teamMeanZ} is not inflated by the bad mRSI (a 1.72 alone would add ~+25σ)`);
  assert.ok(Math.abs(r.teamMeanZ-withBad.teamMeanZ)<1,'about the same as with a normal mRSI');
});
