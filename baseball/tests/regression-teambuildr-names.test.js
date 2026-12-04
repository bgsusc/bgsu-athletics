import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';

// Regression: a Teambuildr Comparison Report with "Vertical Jump", "Broad Jump" (feet and
// inches), "60 YD Sprint" and "10yd Fly" imported nothing, because none of those exercise
// names were recognised. Same layout as the real export; synthetic names and values.
const CSV=[
  ' , ,Max 1,,,Max 2,,,Max 3,,',
  'Name,Exercise,Date,Max,Unit,Date,Max,Change,Date,Max,Change',
  'Synthetic Player A,Vertical Jump,10/20/26,38.4,Inches,10/20/26,38.4,,11/23/26,39.3,.9',
  ',Broad Jump,10/20/26,"10\'0""",Feet and Inches,10/20/26,"9\'7""",,11/23/26,"10\'0""",',
  ',60 YD Sprint,10/20/26,6.92,Seconds,10/20/26,6.92,,11/23/26,6.81,-.11',
  ',10yd Fly,10/20/26,1.12,Seconds,-,-,-,-,-,-',
  'Synthetic Player B,Vertical Jump,10/20/26,31.0,Inches,-,-,-,-,-,-',
  ',Bench Throw,10/20/26,55,Feet,-,-,-,-,-,-',
].join('\n');

test('regression: Teambuildr exercise names and spellings are recognised',()=>{
  const {api}=services();
  assert.equal(api.tbExerciseName('10yd Fly'),'10 yd fly');
  assert.equal(api.tbExerciseName('60 YD  Sprint'),'60 yd sprint');
  assert.equal(api.tbValue(`10'0"`),120);
  assert.equal(api.tbValue(`9' 7.5"`),115.5);
  assert.equal(api.tbValue('38.4'),38.4);
  assert.ok(Number.isNaN(api.tbValue('-')));
});

for(const tab of ['teambuildr','custom']){
  test(`regression: a Teambuildr Comparison Report imports its tests (on the ${tab} tab)`,()=>{
    const {api}=services();
    api.ATHLETES=[];
    api.importSrc=tab;
    api.parseCSV(CSV);
    const a=api.parsedData.find(x=>x.name==='Synthetic Player A');
    assert.ok(a,'player A parsed');
    assert.equal(a.cmjHeight,39.3,'best vertical');
    assert.equal(a.cmjHeightDate,'2026-11-23');
    assert.equal(a.broadJump,120,"best broad jump 10'0\" = 120 in");
    assert.equal(a.sixtyYard,6.81,'fastest 60');
    assert.equal(a.fly10,1.12);
    assert.equal(api.parsedData.length,2,'no extra athletes from blank name cells');
  });
}
