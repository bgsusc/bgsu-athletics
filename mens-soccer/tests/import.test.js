import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';
import {SPORT} from '../src/sport.config.js';
const P0=SPORT.positions[0], P0_ALIAS=(SPORT.posAliases[P0]||[])[0]||P0;

// Custom CSV headers are matched by "contains": similar names must not steal each other's
// column (CMJ vs vertical jump, 10 fly vs 30m), and the broad jump accepts ft' in".
test('custom CSV maps each soccer test header to its own metric',()=>{
  const {api}=services();
  api.ATHLETES=[];
  const headers=['Name','Position','10 Fly','30m Sprint','CMJ Height (in)','Vertical Jump','Broad Jump','Pull Up Est. Max','Trap Bar Deadlift Est. Max'];
  const row=['Synthetic Player',P0_ALIAS,'1.12','4.21','18.5','27.5',`8' 6"`,'235','405'];
  api.processRows([headers,row],'custom');
  const a=api.parsedData[0];
  assert.equal(a.pos,P0,`${P0_ALIAS} normalises to ${P0}`);
  assert.deepEqual({fly10:a.fly10,sprint30:a.sprint30,cmjHeight:a.cmjHeight,vertJump:a.vertJump,broadJump:a.broadJump,pullUpMax:a.pullUpMax,trapBarMax:a.trapBarMax},
    {fly10:1.12,sprint30:4.21,cmjHeight:18.5,vertJump:27.5,broadJump:102,pullUpMax:235,trapBarMax:405});
});

test('CMJ never takes the vertical jump column and vice versa, whichever comes first',()=>{
  const {api}=services();
  api.ATHLETES=[];
  api.processRows([['Name','Vertical Jump','CMJ'],['Synthetic Player','28','18']],'custom');
  assert.equal(api.parsedData[0].vertJump,28);assert.equal(api.parsedData[0].cmjHeight,18);
  api.processRows([['Name','CMJ Jump Height','Vertical'],['Synthetic Player','18','28']],'custom');
  assert.equal(api.parsedData[0].vertJump,28);assert.equal(api.parsedData[0].cmjHeight,18);
  api.processRows([['Name','Vertical Jump'],['Synthetic Player','28']],'custom');
  assert.equal(api.parsedData[0].cmjHeight,null,'no CMJ column -> blank, not the vertical jump value');
});

test('the 30m sprint never takes the 10 fly column',()=>{
  const {api}=services();
  api.ATHLETES=[];
  api.processRows([['Name','10m Fly'],['Synthetic Player','1.10']],'custom');
  assert.equal(api.parsedData[0].fly10,1.10);assert.equal(api.parsedData[0].sprint30,null);
});

test('broad jumps accept inches and feet-and-inches',()=>{
  const {api}=services();
  api.ATHLETES=[];
  for(const [raw,want] of [[`8' 6"`,102],[`8'6`,102],['8 ft 4 in',100],['101.5',101.5],[`9'`,108],['',null]]){
    api.processRows([['Name','Broad Jump'],['Synthetic Player',raw]],'custom');
    assert.equal(api.parsedData[0].broadJump,want,raw);
  }
});

test('Teambuildr exercise names map to the soccer tests (times keep the fastest)',()=>{
  const {api}=services();
  assert.equal(api.TB_EX_MAP['trap bar deadlift'],'trapBarMax');
  assert.equal(api.TB_EX_MAP['pull up'],'pullUpMax');
  assert.equal(api.TB_EX_MAP['broad jump'],'broadJump');
  assert.deepEqual([...api.TB_LOWER_IS_BETTER].sort(),['fly10','sprint30']);
});
