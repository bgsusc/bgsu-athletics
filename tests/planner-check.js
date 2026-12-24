// Program Planner in a real browser, from the built dist/ (run `npm run build` first).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {preview} from 'vite';
import {chromium} from 'playwright-core';

assert.ok(fs.existsSync('dist/planner/index.html'),'run npm run build first');
const port=Number(process.env.PORT||5176),origin=`http://127.0.0.1:${port}`;
const server=await preview({root:process.cwd(),appType:'mpa',preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.BGSU_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:950},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']}),errors=[],external=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(['127.0.0.1'].includes(u.hostname)||/^(data|blob):/.test(u.protocol))return r.continue();external.push(u.hostname);return r.abort();});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('test-results',{recursive:true});
  const shot=n=>page.screenshot({path:`test-results/planner-${n}.png`});
  const meta=(ex,w)=>page.locator('tr.ex').nth(ex).locator('.meta').nth(w).innerText();
  const cell=(ex,w)=>page.locator('tr.ex').nth(ex).locator('textarea').nth(w);

  // Portal card opens it.
  await page.goto(origin+'/');await page.locator('[data-tool="planner"]').click();await page.waitForSelector('.quick');
  assert.equal(new URL(page.url()).pathname,'/planner/');

  // Quick plan: the first page is only sets, reps and % per week. Scheme menu, typing, keyboard, copy across.
  const g=(ex,w,l,k)=>page.locator('.q-ex').nth(ex).locator(`input[data-w="${w}"][data-l="${l}"][data-k="${k}"]`),vals=async(ex,w,l)=>Promise.all(['sets','reps','pct'].map(k=>g(ex,w,l,k).inputValue()));
  const view=v=>page.locator(`[data-view="${v}"]`).click(),names=()=>page.locator('[data-ui="scheme"] option').count();
  const rowMenu=(ex,v)=>page.locator('.q-ex .more').nth(ex).selectOption(v);
  assert.ok(await names()>45,'every scheme is in the main menu');
  // It starts bare: one main lift per day, four weeks, no sets.
  assert.deepEqual(await page.locator('.q-ex [data-f="name"]').evaluateAll(n=>n.map(x=>x.value)),['Back Squat','Bench Press','Deadlift','Overhead Press']);assert.equal(await page.locator('.wk-head').count(),4);await shot('start');
  await page.locator('[data-act="blank"]').click();assert.equal(await page.locator('.q-ex').count(),4);
  for(const t of ['5','5','70','5','5','75'])  {await page.keyboard.type(t);await page.keyboard.press('Tab');}
  assert.deepEqual([await vals(0,0,0),await vals(0,1,0)],[['5','5','70'],['5','5','75']]);
  await g(0,1,0,'pct').click();await page.keyboard.press('Enter');await page.keyboard.type('80');await page.keyboard.press('Shift+Tab');await page.keyboard.type('3');await page.keyboard.press('Shift+Tab');await page.keyboard.type('1');
  await g(0,2,0,'reps').fill('5/3/1+');await g(0,2,0,'pct').click();await page.waitForTimeout(50);await g(0,2,0,'pct').fill('75/85/95 TM');await page.keyboard.press('Tab');await page.waitForTimeout(50);
  assert.deepEqual(await vals(0,2,2),['1','1+','95 TM']);assert.equal(await page.evaluate(()=>`${document.activeElement.dataset.w}${document.activeElement.dataset.k}`),'3sets','typing place is kept');
  await g(0,3,0,'sets').fill('4');await page.keyboard.press('Tab');await page.waitForTimeout(50);assert.equal(await g(0,3,0,'reps').getAttribute('aria-invalid'),'true');
  await page.keyboard.type('6');await page.keyboard.press('Tab');await page.keyboard.type('72.5');await shot('quick');
  await view('board');assert.deepEqual(await page.locator('tr.ex').first().locator('textarea').evaluateAll(n=>n.map(x=>x.value)),['5x5 @70','5x5 @75\n1x3 @80','5/3/1+ @75/85/95%TM','4x6 @72.5']);
  await view('quick');await rowMenu(0,'across');assert.deepEqual(await vals(0,3,0),['5','5','70']);await page.locator('#undo').click();assert.deepEqual(await vals(0,3,0),['4','6','72.5']);
  await rowMenu(1,'scheme');await page.selectOption('#preset-select','mj-plateau-5');await page.locator('dialog [type="submit"]').click();assert.deepEqual(await vals(1,1,0),['5','5','72']);assert.deepEqual(await vals(0,0,0),['5','5','70'],'other exercises stay');
  // Exercise list: browse by category, search, pick; the pick sets the max its percentages use.
  await page.locator('[data-act="pick"]').nth(2).click();assert.equal(await page.locator('.pick-list h3').first().innerText(),'Most common lifts');assert.equal(await page.locator('[data-pick]').first().innerText(),'Back Squat');assert.ok(await page.locator('.pick-list section').count()>15);await shot('exercises');
  await page.selectOption('#pick-group','Olympic lifts');assert.equal(await page.locator('.pick-list section').count(),1);await page.locator('[data-pick="Hang Power Clean"]').click();
  assert.equal(await page.locator('[data-f="name"]').nth(2).inputValue(),'Hang Power Clean');
  await page.locator('[data-act="pick"]').nth(3).click();await page.keyboard.type('bulgarian');await page.keyboard.press('Enter');assert.equal(await page.locator('[data-f="name"]').nth(3).inputValue(),'Rear Foot Elevated Split Squat');
  await view('board');assert.equal(await page.locator('[data-f="lift"]').nth(2).inputValue(),'clean');assert.equal(await page.locator('[data-f="category"]').nth(3).inputValue(),'Single leg');await view('quick');
  // Add an exercise that is not listed; it stays in the list after a reload and can be removed.
  await page.locator('[data-act="pick"]').nth(3).click();await page.keyboard.type('Falcon Squat');await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#own-name'),'Falcon Squat');await page.selectOption('#own-section','Single leg');await page.selectOption('#own-lift','squat');await shot('own-exercise');
  await page.fill('#own-name','bench press');await page.click('#own-save');assert.match(await page.innerText('#own-error'),/Bench Press is already in the list/);
  await page.fill('#own-name','Falcon Squat');await page.click('#own-save');assert.equal(await page.locator('[data-f="name"]').nth(3).inputValue(),'Falcon Squat');
  await page.reload();await view('board');assert.equal(await page.locator('[data-f="category"]').nth(3).inputValue(),'Single leg');assert.equal(await page.locator('[data-f="lift"]').nth(3).inputValue(),'squat');await view('quick');
  await page.locator('[data-act="pick"]').first().click();assert.equal(await page.locator('.pick-list h3').first().innerText(),'My exercises');await shot('my-exercises');await page.locator('[data-drop="Falcon Squat"]').click();
  assert.equal(await page.locator('.pick-list h3').first().innerText(),'Most common lifts');await page.locator('dialog [data-act="close"]').click();assert.equal(await page.locator('[data-f="name"]').nth(3).inputValue(),'Falcon Squat');
  // TeamBuildr page: each box copies in TeamBuildr's format.
  await view('tb');await page.locator('[data-act="tb-week"]').last().click();await page.locator('[data-act="tb-week"]').last().click();
  assert.match(await page.locator('.tb tbody tr').first().innerText(),/Back Squat[\s\S]*3[\s\S]*5,3,1\+[\s\S]*67\.5,76\.5,85\.5/);
  await page.locator('.copy').nth(3).click();await page.waitForSelector('.copied');assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'67.5,76.5,85.5');await shot('teambuildr');
  await page.selectOption('[data-ui="whole"]','1');assert.match(await page.locator('.tb').first().innerText(),/68,77,86/);await view('quick');
  // Speed and Conditioning: same grid. Type, copy across, progress, pick a drill, add progressions, weekly totals.
  const r=(row,w,k)=>page.locator('.r-row').nth(row).locator(`input[data-w="${w}"][data-k="${k}"]`),weekReps=async row=>page.locator('.r-row').nth(row).locator('input[data-k="reps"]').evaluateAll(n=>n.map(x=>x.value)),tot=()=>page.locator('#run-totals').innerText();
  const runMenu=(row,v)=>page.locator('.r-row .more').nth(row).selectOption(v);
  await view('speed');assert.equal(await page.locator('.r-row').count(),1);await shot('speed-start');
  await page.locator('[data-act="run-pick"]').click();await page.selectOption('#pick-group','accel');assert.equal(await page.locator('.pick-list section').count(),2,'acceleration drills and their plyometrics');await shot('drills');await page.locator('[data-pick="2-Point Start"]').click();
  for(const t of ['2','3','10','95','1min']){await page.keyboard.type(t);await page.keyboard.press('Tab');}
  assert.match(await tot(),/Acceleration\s+60 yd/);await runMenu(0,'fill');await page.locator('dialog [type="submit"]').click();
  assert.deepEqual(await weekReps(0),['3','4','5','6']);assert.match(await tot(),/60 yd\s+80 yd ⚠ ▲ 33%/);
  await page.locator('#undo').click();assert.deepEqual(await weekReps(0),['3','','','']);await page.locator('#redo').click();
  await r(0,1,'work').fill('soon');await page.keyboard.press('Tab');assert.equal(await r(0,1,'work').getAttribute('aria-invalid'),'true');await r(0,1,'work').fill('10');
  await page.locator('[data-act="run-add"]').click();await page.keyboard.type('Falcon Hop');await page.locator('[data-act="run-pick"]').nth(1).click();await page.keyboard.type('Falcon Hop');await page.keyboard.press('Enter');await page.selectOption('#own-goal','p-accel');await page.click('#own-save');
  await r(1,0,'reps').fill('5');assert.match(await tot(),/Jump contacts\s+5/);
  await page.selectOption('[data-ui="prog"]','gen-maxv');assert.equal(await page.locator('.r-row').count(),6);assert.deepEqual(await weekReps(0),['3','4','5','6'],'what was planned stays');assert.match(await tot(),/Max velocity/);await shot('speed');
  await view('cond');await page.selectOption('[data-ui="prog"]','mj-tempo-1');assert.deepEqual(await weekReps(0),['6','8','10','']);assert.match(await tot(),/Work time\s+4\.5 min/);
  await page.locator('[data-f="plan-mas"]').fill('4');assert.match(await tot(),/Distance\s+1,535 yd/);await shot('conditioning');
  await page.reload();await view('cond');assert.deepEqual(await weekReps(0),['6','8','10','']);await view('tb');assert.match(await page.locator('#sheet').innerText(),/Day 1 speed[\s\S]*2-Point Start[\s\S]*Day 1 conditioning[\s\S]*Tempo Strides/);await shot('teambuildr-runs');
  await page.setViewportSize({width:1000,height:650});for(const v of ['quick','speed','cond']){await view(v);assert.deepEqual(await page.evaluate(()=>{const w=document.querySelector('.board-wrap');return [w.scrollWidth-w.clientWidth,document.querySelector('.top').offsetHeight<70];}),[0,true],`four weeks and the menu fit an iPad: ${v}`);}
  // A long plan on a large iPad: the grid ends above the bottom of the screen and no week is cut in half.
  await page.setViewportSize({width:1372,height:892});await view('quick');const wasWeeks=await page.locator('.wk-head').count();for(let i=wasWeeks;i<12;i++)await page.click('[data-act="add-week"]');
  for(const v of ['quick','speed','cond']){await view(v);assert.deepEqual(await page.evaluate(()=>{const w=document.querySelector('.board-wrap'),b=w.getBoundingClientRect(),right=b.left+w.clientWidth;return {below:Math.max(0,b.bottom-innerHeight),cut:[...document.querySelectorAll('.wk-head')].map(h=>h.closest('th').getBoundingClientRect()).filter(r=>r.left<right-8&&r.right>right+8).length};}),{below:0,cut:0},`whole weeks on a large iPad: ${v}`);await shot(`ipad-${v}`);}
  await view('quick');for(let i=wasWeeks;i<12;i++)await page.click('#undo');
  await page.setViewportSize({width:390,height:800});await view('speed');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'speed page fits a phone');await page.setViewportSize({width:1440,height:950});await view('quick');
  // Exercise names first, then one scheme for the whole page; on a filled page the scheme opens as its own plan.
  await page.locator('[data-act="blank"]').click();await page.locator('[data-f="name"]').first().fill('Bench Press');await page.locator('[data-f="name"]').nth(1).fill('Hip Thrust');
  await page.selectOption('[data-ui="scheme"]','baker-w1');assert.equal(await page.locator('.wk-head').count(),8);assert.deepEqual([await vals(1,1,0),await vals(2,0,0)],[['3','12','62.5'],['3','15','55']]);
  await page.selectOption('[data-ui="scheme"]','cowboy-squat');assert.equal(await page.locator('.q-ex').count(),3);
  const mine=page.locator('[data-ui="plan"]');assert.equal(await mine.locator('option').count(),4);
  // A template's accessory rows stay visible; a day can be folded to its main lift.
  await page.selectOption('[data-ui="scheme"]','531-bbb');assert.equal(await page.locator('.q-ex').count(),8);await shot('bbb');
  await page.locator('[data-act="fold-day"]').first().click();assert.equal(await page.locator('.q-ex').count(),7);await page.locator('[data-act="fold-day"]').first().click();assert.equal(await page.locator('.q-ex').count(),8);
  await page.locator('[data-act="add-ex"]').nth(1).click();await page.keyboard.type('Dip');assert.equal(await page.locator('.q-ex').count(),9);
  await rowMenu(4,'delete');assert.equal(await page.locator('.q-ex').count(),8);
  // Leave one saved plan with 5/3/1 BBB on it.
  await page.locator('[data-f="plan-name"]').fill('Example: 5/3/1 Boring But Big');await view('board');
  for(const o of await page.locator('[data-ui="plan"] optgroup[label="Your plans"] option').evaluateAll(n=>n.map(x=>[x.value,x.textContent]))){
    if(o[1].startsWith('Example'))continue;await page.selectOption('[data-ui="plan"]',o[0]);await page.locator('[data-act="del-plan"]').click();await page.locator('dialog [type="submit"]').click();}
  assert.equal(await page.locator('tr.ex').count(),8,'4 lifts + 4 BBB rows');
  await shot('board');

  // Pick a preset straight from the Plan menu; an unchanged one is replaced by the next pick, an edited one is kept.
  const planMenu=page.locator('[data-ui="plan"]'),saved=()=>planMenu.locator('optgroup[label="Your plans"] option').allInnerTexts();
  await planMenu.selectOption('preset:cowboy-squat');assert.equal(await page.locator('tr.ex').count(),3);
  await planMenu.selectOption('preset:jugg-10');assert.equal(await cell(0,0).inputValue(),'5x10 @60%TM');
  assert.deepEqual((await saved()).sort(),['10s wave (4 weeks)','Example: 5/3/1 Boring But Big']);
  await cell(0,0).fill('5x10 @62%TM');await planMenu.selectOption('preset:jugg-full');assert.equal((await saved()).length,3);
  // Four weeks side by side, then the next four, then one week set by set.
  await page.locator('[data-view="sheet"]').click();assert.equal(await page.locator('.prog .week').count(),4);
  const first=page.locator('.prog-ex').first().locator('td');
  assert.match(await first.nth(1).innerText(),/3 × 10[\s\S]*60\.8%[\s\S]*180 lb[\s\S]*Heaviest 180 lb[\s\S]*▲ 20 lb/);
  assert.equal(await page.evaluate(()=>{const w=document.querySelector('.board-wrap');return w.scrollWidth<=w.clientWidth;}),true,'four weeks fit without scrolling');await shot('weeks');
  await page.getByRole('button',{name:'Later'}).click();assert.match(await page.locator('.prog .week').first().innerText(),/8s Accum/);
  await page.locator('[data-act="settings"]').click();await page.locator('[data-f="lift-max"]').first().fill('400');assert.match(await first.first().innerText(),/235 lb/);
  await page.locator('[data-f="lift-max"]').first().fill('300');await page.locator('[data-act="settings"]').click();
  await page.selectOption('[data-ui="week"]','0');assert.equal(await page.locator('.prog').count(),0);assert.match(await page.locator('.sheet-ex').first().innerText(),/54%/);
  await page.locator('[data-view="board"]').click();

  // A blank board: type sets, see numbers and week-to-week change, fill, undo.
  await page.locator('[data-act="new"]').click();await page.selectOption('#new-kind','blank');
  await page.fill('dialog [name="name"]','Off-season block 1');await page.fill('dialog [name="days"]','1');await page.locator('dialog [type="submit"]').click();
  await page.locator('[data-f="name"]').first().fill('Back Squat');
  assert.equal(await page.locator('[data-f="lift"]').first().inputValue(),'squat');
  await cell(0,0).click();await page.keyboard.type('5x5 @70');
  assert.match(await meta(0,0),/210 lb[\s\S]*5,250 lb[\s\S]*70% avg/);
  await cell(0,1).click();await page.keyboard.type('5x5 @90');
  assert.match(await meta(0,1),/⚠ ▲ 29%/);
  await cell(0,1).fill('5x5 @');assert.match(await meta(0,1),/Can’t read/);
  await page.selectOption('[data-f="week-type"][data-w="3"]','deload');
  await page.locator('[data-act="fill"]').click();await page.locator('dialog [type="submit"]').click();
  assert.deepEqual(await page.locator('tr.ex textarea').evaluateAll(n=>n.map(x=>x.value)),['5x5 @70','5x5 @72.5%','5x5 @75%','3x5 @60%']);
  await page.locator('#undo').click();assert.equal(await cell(0,1).inputValue(),'5x5 @');
  await page.locator('#redo').click();assert.equal(await cell(0,1).inputValue(),'5x5 @72.5%');

  // Tab from one cell to the next keeps typing where the coach is; Alt+arrows move too.
  await cell(0,0).click();await page.keyboard.press('Alt+ArrowRight');await page.keyboard.press('Alt+ArrowRight');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.w),'2');
  // Click straight from a renamed field into a cell: focus survives the redraw.
  await page.locator('[data-f="week-label"]').first().fill('Intro');await cell(0,1).click();await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>`${document.activeElement.dataset.f}${document.activeElement.dataset.w}`),'cell1');

  // Presets: apply, save own, use it.
  await page.locator('[data-act="add-ex"]').click();await page.keyboard.type('Bench Press');
  await page.locator('[data-act="preset"]').nth(1).click();assert.equal(await page.locator('#preset-select option[value="cowboy-squat"]').count(),0);await page.selectOption('#preset-select','apre6');await shot('preset');await page.locator('dialog [type="submit"]').click();
  assert.match(await cell(1,0).inputValue(),/6\+ @100%6RM/);
  await page.locator('select[data-act="ex"]').first().selectOption('save');await page.fill('dialog [name="name"]','My wave');await page.locator('dialog [type="submit"]').click();
  await page.locator('[data-act="preset"]').nth(1).click();await page.locator('#preset-select').selectOption({label:'My wave'});await page.locator('dialog [type="submit"]').click();
  assert.equal(await cell(1,0).inputValue(),'5x5 @70');

  // Scope, metric, reload keeps the plan.
  await page.selectOption('#scope','cat:Squat');await page.selectOption('#metric','rel');
  assert.match(await page.locator('[data-sum="vol"]').first().innerText(),/1,750/);
  await page.reload();await page.locator('[data-view="board"]').click();
  assert.equal(await page.locator('[data-f="plan-name"]').inputValue(),'Off-season block 1');assert.equal(await cell(0,3).inputValue(),'3x5 @60%');

  // Entry sheet, CSV, export -> import.
  await page.locator('[data-view="sheet"]').click();assert.match(await page.locator('.prog-ex').first().innerText(),/70%[\s\S]*210 lb/);await shot('sheet');
  let [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="csv"]').click()]);assert.equal(dl.suggestedFilename(),'Off-season-block-1.csv');
  [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-act="export"]').click()]);
  const file=await dl.path();fs.copyFileSync(file,'test-results/plan.json');
  await page.setInputFiles('#file','test-results/plan.json');
  await page.waitForFunction(()=>/imported/.test(document.querySelector('[data-f="plan-name"]').value));
  await page.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});
  await page.waitForSelector('dialog[open]');assert.match(await page.locator('dialog').innerText(),/not a Program Planner plan/);await page.locator('dialog [data-act="close"]').click();
  // Text from a plan file is shown as text, never run as HTML.
  const evil=JSON.parse(fs.readFileSync('test-results/plan.json','utf8'));evil.name='<img src=x onerror=window.pwned=1>';evil.weeks[0].label=evil.name.slice(0,40);evil.days[0].name=evil.name;evil.days[0].exercises[0].name=evil.name;evil.days[0].exercises[0].cells[0]=evil.name;
  await page.setInputFiles('#file',{name:'e.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(evil))});await page.waitForTimeout(200);
  await page.locator('[data-view="board"]').click();await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.pwned),undefined);assert.equal(await page.locator('main img').count(),0);

  // Settings change the numbers; help opens; delete asks first; phone width does not overflow the page.
  await page.locator('[data-act="settings"]').click();await page.locator('[data-f="lift-max"]').first().fill('400');await shot('settings');
  assert.match(await meta(0,1),/290 lb/);
  await page.locator('[data-act="help"]').click();assert.match(await page.locator('dialog').innerText(),/APRE adjustments/);await shot('help');await page.locator('dialog [data-act="close"]').click();
  const before=(await saved()).length;
  await page.locator('[data-act="del-plan"]').click();await page.locator('dialog [type="submit"]').click();
  assert.equal((await saved()).length,before-1);
  await page.locator('[data-act="settings"]').click();
  await page.setViewportSize({width:390,height:800});await view('quick');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no page overflow on a phone');await shot('quick-phone');await page.locator('[data-act="pick"]').first().click();await shot('exercises-phone');await page.locator('dialog [data-act="close"]').click();await view('board');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no page overflow on a phone');await shot('phone');
  await page.setViewportSize({width:1440,height:950});await page.locator('a[href="../"]').click();await page.waitForSelector('.sport-card');await shot('portal');
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(external)].filter(h=>!/^fonts\.(googleapis|gstatic)\.com$/.test(h)),[],'nothing is sent anywhere');
  console.log('PASS Program Planner browser check');
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
