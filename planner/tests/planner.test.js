import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCell,formatGroup,expandSets} from '../src/parse.js';
import {cellTotals,weekTotals,avgIntensity,compareIndex,change,isJump,rmFactor} from '../src/metrics.js';
import {progressText,deloadText,fillRight} from '../src/progress.js';
import {PRESETS,SPLITS} from '../src/presets.js';
import {newPlan,newExercise,normalizePlan,applyPreset,planFromPreset,addWeek,createStore,EXERCISES,CATEGORIES} from '../src/store.js';
import {tbWeek,tbCsv} from '../src/teambuildr.js';
import {COMMON,LIBRARY,searchLibrary} from '../src/exercises.js';
import {tbDays} from '../src/teambuildr.js';
import {DRILLS,findDrill,searchDrills,goalsOf} from '../src/drills.js';
import {PROGRESSIONS,progressionRows,weeksOf} from '../src/progressions.js';
import {readWork,readRest,cellStats,runTotals,newRow,progressRow,copyAcross,cellFilled,runRows} from '../src/running.js';
import {linesOf,cellOf,spreadPct} from '../src/quick.js';
import {sheetWeek,planCsv,groupSets,dayTitle} from '../src/sheet.js';

const plan=(over={})=>({...newPlan({weeks:4,days:1}),...over});
const squat={id:'x',lift:'squat',category:'Squat',cells:[]};           // example max 300
const none={id:'y',lift:'',category:'Core / other',cells:[]};
const total=(text,ex=squat,p=plan())=>cellTotals(text,p,ex);
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} ~ ${b}`);

test('shorthand reads the ways a coach writes sets',()=>{
  for(const [text,out] of [['5x5 @75','5x5 @75%'],['5 x 5 75%','5x5 @75%'],['5/3/1+ @75/85/95%TM','5/3/1+ @75/85/95%TM'],['3x8 ea 50#','3x8/side @50lb'],
    ['4x6 rpe 7-8','4x6 @RPE7-8'],['3x5 2rir','3x5 @RPE8'],['10+ @100%10RM','10+ @100%10RM'],['3x30s','3x30s'],['3×10 @bw+25','3x10 @BW+25'],['5x3 @80 (3s down, pause)','5x3 @80% (3s down, pause)'],['3xAMRAP','3xAMRAP'],['5x5 @225','5x5 @225'],['5x5 @100kg','5x5 @100kg']]){
    const r=parseCell(text);assert.deepEqual(r.errors,[],text);assert.equal(r.groups.map(formatGroup).join('|'),out);
    assert.deepEqual(parseCell(out).groups.map(formatGroup),[out],'written form reads back the same');
  }
  assert.equal(expandSets(parseCell('5x5 @75, 3x3 @85; 1x1 @95\n10').groups).length,10);
});
test('unreadable text is reported, never guessed',()=>{
  for(const t of ['junk','5x','3x5/3 @70','5x5 @','0x5','5x0','99x5','5x5 @200%','5x5 @banana','5x5 @RPE12'])assert.equal(parseCell(t).errors.length,1,t);
  const r=parseCell('5x5 @75\nhuh');assert.equal(r.groups.length,1);assert.deepEqual(r.errors,['huh']);
});
test('volume load, relative volume and average intensity',()=>{
  const t=total('5x5 @80');assert.equal(t.vl,25*240);near(t.rel,2000);near(avgIntensity(t),80);
  const m=total('5 @60\n5 @80');near(avgIntensity(m),70);assert.equal(m.peak,.8);
  assert.equal(total('3x8/side @50lb',none).vl,3*16*50);
  assert.equal(total('3x8-10 @50lb',none).reps,27);
  const tm=total('5+ @85%TM');near(tm.peak,.765);assert.equal(tm.vl,5*230,'weights are rounded to 5');
  near(total('10 @100%10RM').peak,.75);
  const rpe=total('5 @RPE8');near(rpe.peak,rmFactor(7));assert.equal(rpe.estimated,1);
  const kg=total('1 @100kg',none);near(kg.vl,220.462262);
});
test('work without a weight is counted as missing, not as zero load',()=>{
  const t=total('3x10\n2x5 @75',squat);assert.equal(t.unloaded,3);assert.equal(t.sets,5);
  const p=total('3x5 @80',none);assert.equal(p.vl,0);assert.equal(p.unloaded,3);near(avgIntensity(p),80);
  assert.equal(avgIntensity(total('3x30s')),null);
});
test('weeks compare with the last loading week; deloads never count as jumps',()=>{
  const p=plan();p.weeks[2].type='deload';
  assert.deepEqual([0,1,2,3].map(w=>compareIndex(p.weeks,w)),[-1,0,1,1]);
  assert.equal(isJump(20,p,3),true);assert.equal(isJump(15,p,3),false);assert.equal(isJump(50,p,2),false);
  assert.equal(change(0,5),null);assert.equal(change(110,100),10);
});
test('fill progresses each week, eases deloads and resumes from the last loading week',()=>{
  const p=plan();p.weeks[2].type='deload';
  assert.deepEqual(fillRight(['5x5 @70','','',''],p.weeks,0,{intensity:2.5},15),['5x5 @70','5x5 @72.5%','3x5 @57.5%','5x5 @75%']);
  assert.equal(progressText('5/3/1+ @75/85/95%TM',{intensity:2,sets:1}),'5/3/1+ @77/87/97%TM','ramps keep their shape');
  assert.equal(progressText('3x8 @50lb',{weight:5,sets:1,reps:-1}),'4x7 @55lb');
  assert.equal(progressText('no idea',{intensity:5}),'no idea');
  assert.equal(deloadText('5x5+ @80'),'3x5 @65%');
});
test('every preset cell is readable and every week lines up',()=>{
  assert.equal(new Set(PRESETS.map(p=>p.id)).size,PRESETS.length);
  for(const p of PRESETS)for(const r of p.rows){
    assert.equal(r.cells.length,p.weeks.length,p.id);
    for(const c of r.cells)assert.deepEqual(parseCell(c).errors,[],`${p.id}: ${c}`);
  }
  for(const p of PRESETS)for(const r of p.rows)if(r.day)assert.ok(EXERCISES[r.exercise]);
  for(const s of SPLITS)for(const [,l] of s.days)for(const n of l)assert.ok(EXERCISES[n]);
  for(const [c] of Object.values(EXERCISES))assert.ok(CATEGORIES.includes(c));
});
test('5/3/1 and APRE match the published schemes',()=>{
  const cells=id=>PRESETS.find(p=>p.id===id).rows.map(r=>r.cells);
  assert.deepEqual(cells('531')[0],['5/5/5+ @65/75/85%TM','3/3/3+ @70/80/90%TM','5/3/1+ @75/85/95%TM','5/5/5 @40/50/60%TM']);
  assert.equal(cells('531-bbb')[1][0],'5x10 @50%TM');assert.equal(cells('531-bbs')[1][2],'10x5 @75%TM');
  assert.match(cells('apre6')[0][0],/^10 @50%6RM\n6 @75%6RM\n6\+ @100%6RM\n6\+/);
  assert.match(cells('apre3')[0][0],/^6 @50%3RM\n3 @75%3RM/);assert.match(cells('apre10')[0][0],/^12 @50%10RM\n10 @75%10RM/);
});
test('Baker and Jovanovic presets match the tables in Strength Training Manual Vol. 2',()=>{
  const c=id=>PRESETS.find(p=>p.id===id).rows[0].cells;
  assert.deepEqual([c('baker-linear')[0],c('baker-linear')[11]],['3x13 @63%','3x2 @96%']);
  assert.deepEqual(c('baker-block').slice(3,9),['4x10 @70%','4x5 @78%','4x5 @81%','4x5 @83%','4x5 @85%','3x3 @88%']);
  assert.deepEqual(c('baker-w5'),['3x8 @70%','5/5/5 @70/75/80%','3/3/3+ @72/80/88%','2/2/2+ @76/84/92%','3x8 @70%','5/5/5 @70/75/80%','3/3/3+ @76/84/90%','2/2/2+ @80/88/94%']);
  assert.deepEqual(c('mj-wave-753'),['7/5/3 @66/72/79%','7/5/3 @69/76/82%','7/5/3 @73/79/85%','7/5/3 @62/69/76%']);
  assert.equal(c('mj-rpyramid')[2],'6/8/10/10/10/8/6 @72/67/61/61/61/67/72%');
  assert.equal(total(c('mj-cluster-wave')[0]).reps,25);
});
test('Juggernaut presets match the wave chart and e-books',()=>{
  const p=id=>PRESETS.find(x=>x.id===id),c=(id,r=0)=>p(id).rows[r].cells;
  const reps=id=>c(id).map(x=>total(x).reps);
  assert.deepEqual(reps('jugg-10'),[50,40,19,32]);assert.deepEqual(reps('jugg-8'),[40,34,19,20]);
  assert.deepEqual(reps('jugg-5'),[30,26,17,12]);assert.deepEqual(reps('jugg-3'),[21,17,16,8]);
  assert.equal(c('jugg-10')[1],'5/5/10/10/10 @55/62.5/67.5/67.5/67.5%TM');assert.equal(c('jugg-3')[2],'5/3/2/1/1/1/3+ @50/60/70/75/80/85/90%TM');
  assert.deepEqual(c('jugg-full'),[10,8,5,3].flatMap(n=>c(`jugg-${n}`)));
  assert.deepEqual([c('cowboy-squat')[4],c('cowboy-squat',1)[6],c('cowboy-bench',2)[1]],['8x5 @65%','4/3/2/1+ @70/77.5/85/92.5%','5x8 @67.5%']);
  assert.deepEqual([0,1,2].flatMap(d=>c('smolov-jr',d)[1]),['6x3 @85%','3x9 @75%','4x7 @80%']);assert.equal(c('smolov-jr',2)[3],'6x3 @92.5%');
});
test('a whole-week preset brings its own days and lifts',()=>{
  const p=planFromPreset(PRESETS.find(x=>x.id==='cowboy-squat'),SPLITS[0],'T');
  assert.deepEqual(p.days.map(d=>[d.name,d.exercises.map(e=>[e.name,e.lift])]),[['Monday',[['Back Squat (volume)','squat']]],['Wednesday',[['Front Squat','front']]],['Friday',[['Back Squat (rep max)','squat']]]]);
  assert.equal(p.weeks[12].type,'test');
});
test('applying a preset adds supplemental rows and weeks, and protects other rows',()=>{
  const p=plan(),d=p.days[0],e=d.exercises[0];Object.assign(e,{name:'Back Squat',lift:'squat',category:'Squat'});
  applyPreset(p,d.id,e.id,PRESETS.find(x=>x.id==='531-bbb'));
  assert.deepEqual(d.exercises.map(x=>x.name),['Back Squat','Back Squat (BBB)']);assert.equal(p.weeks[3].type,'deload');
  const other=newExercise('Bench Press',4);d.exercises.push(other);
  applyPreset(p,d.id,other.id,PRESETS.find(x=>x.id==='baker-w1'));
  assert.equal(p.weeks.length,8);assert.equal(p.weeks[0].label,'5s week','existing weeks keep their names');
  for(const x of d.exercises)assert.equal(x.cells.length,8);
  assert.equal(weekTotals(p,'all').length,8);
});
test('starting from any preset and split gives a clean, countable plan',()=>{
  for(const s of PRESETS)for(const split of SPLITS){
    const p=planFromPreset(s,split,'T');assert.deepEqual(normalizePlan(structuredClone(p)),p);
    for(const t of weekTotals(p)){assert.equal(t.errors,0);assert.ok(t.vl>0,s.id);}
  }
});
test('imported plans are repaired or refused',()=>{
  for(const bad of [null,5,[],{}, {weeks:[],days:[]}])assert.throws(()=>normalizePlan(bad),/not a Program Planner plan/);
  const p=normalizePlan({id:'<x>',name:7,tm:900,weeks:[{type:'x'},{}],days:[{exercises:[{id:'a',name:'S',lift:'gone',cells:['5x5']},{id:'a'},null]}]});
  assert.equal(p.tm,90);assert.equal(p.weeks[0].type,'load');assert.deepEqual(p.days[0].exercises[0].cells,['5x5','']);assert.equal(p.days[0].exercises[0].lift,'');
  assert.equal(new Set(p.days[0].exercises.map(e=>e.id)).size,3);assert.match(p.id,/^\w+$/);
});
test('plans save, list and survive corrupt storage',()=>{
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size;}};
  const s=createStore(storage),p=plan();s.save(p);m.set('bgsu-planner:plan:bad','{oops');
  assert.deepEqual(s.list().map(x=>x.id),[p.id]);assert.deepEqual(s.get(p.id),p);assert.equal(s.get('bad'),null);
  s.remove(p.id);assert.equal(s.list().length,0);
});
test('entry sheet converts to true 1RM and CSV is spreadsheet-safe',()=>{
  const p=planFromPreset(PRESETS[0],SPLITS[1],'T');
  const e=sheetWeek(p,0)[0].exercises[0];assert.deepEqual(e.sets.map(s=>[s.reps,s.pct,s.weight]),[['5','58.5%','175 lb'],['5','67.5%','205 lb'],['5+','76.5%','230 lb']]);
  p.days[0].exercises[0].name='=HYPERLINK("x")';p.days[0].exercises[0].cells[0]='5x5 @75\nhuh';
  const csv=planCsv(p);assert.match(csv,/"'=HYPERLINK\(""x""\)"/);assert.match(csv,/Check this cell/);
});
test('side-by-side weeks group equal sets and keep empty weeks',()=>{
  const p=planFromPreset(PRESETS.find(x=>x.id==='jugg-10'),SPLITS[1],'T'),e=sheetWeek(p,1)[0].exercises[0];
  assert.deepEqual(groupSets(e.sets).map(g=>[g.count,g.reps,g.pct,g.weight]),[[1,'5','49.5%','150 lb'],[1,'5','56.3%','170 lb'],[3,'10','60.8%','180 lb']]);
  assert.deepEqual(groupSets([]),[]);
  p.days[0].exercises[0].cells[2]='';assert.equal(sheetWeek(p,2)[0].exercises.length,0);assert.equal(sheetWeek(p,2,true)[0].exercises.length,1);
});
test('quick plan lines keep every preset exactly and survive half-typed entries',()=>{
  const sets=c=>total(c).resolved.map(s=>[s.reps,s.pct,s.measure,s.each,s.note,s.rep.plus]);
  for(const p of PRESETS)for(const r of p.rows)for(const c of r.cells)assert.deepEqual(sets(cellOf(linesOf(c))),sets(c),`${p.id}: ${c}`);
  for(const c of ['3x8/side @50lb','4x6 @RPE8','3x30s','3x10 @BW','5x3 @80-85%','4x5 @225'])assert.deepEqual(sets(cellOf(linesOf(c))),sets(c),c);
  assert.deepEqual(linesOf('5/3/1+ @75/85/95%TM').map(l=>[l.sets,l.reps,l.pct]),[['1','5','75 TM'],['1','3','85 TM'],['1','1+','95 TM']]);
  assert.equal(cellOf([{sets:'5',reps:'5',pct:'75'}]),'5x5 @75');assert.equal(cellOf([{sets:'3',reps:'5/3/1',pct:'75, 85, 95'}]),'5/3/1 @75/85/95');
  assert.equal(cellOf([{sets:'1',reps:'5',pct:'75'},{sets:'1',reps:'3',pct:'85'}]),'5/3 @75/85%');assert.equal(cellOf([{sets:'',reps:'',pct:''}]),'');
  const three=linesOf('5/3/1+');three[0].pct='75/85/95 tm';assert.equal(cellOf(spreadPct(three,0)),'5/3/1+ @75/85/95%TM');
  three[2].pct='90';assert.equal(spreadPct(three,0),null);
  for(const l of [{sets:'5',reps:'',pct:''},{sets:'',reps:'',pct:'75'},{sets:'5',reps:'',pct:'75'},{sets:'5',reps:'5',pct:'7x'}]){const [b]=linesOf(cellOf([l]));assert.deepEqual([b.sets,b.reps,b.pct],[l.sets,l.reps,l.pct]);}
});
test('exercise library is grouped, has no repeats and is easy to search',()=>{
  const names=LIBRARY.flatMap(s=>s.exercises.map(e=>e.name)),lifts=newPlan().lifts.map(l=>l.id);
  assert.equal(new Set(names.map(n=>n.toLowerCase())).size,names.length);
  for(const e of COMMON.exercises)assert.ok(EXERCISES[e.name],e.name);
  for(const s of LIBRARY){assert.ok(CATEGORIES.includes(s.category),s.name);for(const e of s.exercises)assert.ok(!e.lift||lifts.includes(e.lift),e.name);}
  const hits=q=>searchLibrary(q).flatMap(s=>s.exercises.map(e=>e.name));
  assert.deepEqual(hits(''),names);assert.deepEqual(hits('bulgarian'),['Rear Foot Elevated Split Squat']);assert.ok(hits('dumbbell bench').includes('DB Bench Press'));
  assert.ok(hits('pullup').includes('Pull-Up'));assert.ok(hits('hex bar').includes('Trap Bar Deadlift'));assert.ok(hits('bicep').includes('Hammer Curl')&&!hits('bicep').includes('Lying Leg Curl'));assert.deepEqual(hits('zzz'),[]);
});
test('own exercises are saved, found by search, replaced by name and removed',()=>{
  const m=new Map(),storage={get length(){return m.size;},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},store=createStore(storage);
  store.saveExercise({name:' Falcon  Squat ',section:'Single leg',lift:'squat'});store.saveExercise({name:'  '});
  assert.deepEqual(store.exercises(),[{name:'Falcon Squat',section:'Single leg',lift:'squat'}]);
  assert.deepEqual(searchLibrary('falcon',store.exercises()).map(s=>[s.name,s.exercises.map(e=>e.name)]),[['Single leg',['Falcon Squat']]]);
  store.saveExercise({name:'falcon squat',section:'nope'});assert.deepEqual(store.exercises(),[{name:'falcon squat',section:'Squat',lift:''}]);
  store.removeExercise('falcon squat');assert.deepEqual(store.exercises(),[]);m.set('bgsu-planner:exercises','{bad');assert.deepEqual(store.exercises(),[]);
});
test('TeamBuildr page writes sets, comma-separated reps and true 1RM percentages',()=>{
  const row=(cell,whole)=>{const p=planFromPreset(PRESETS[0],SPLITS[1],'T');p.days[0].exercises[0].cells[0]=cell;const e=tbWeek(p,0,whole)[0].exercises[0];return [e.sets,e.reps,e.pct,e.max,e.notes];};
  assert.deepEqual(row('5/3/1+ @75/85/95%TM'),['3','5,3,1+','67.5,76.5,85.5','Back Squat','']);assert.deepEqual(row('5/3/1+ @75/85/95%TM',true)[2],'68,77,86');
  assert.deepEqual(row('5x5 @75'),['5','5','75','Back Squat','']);assert.deepEqual(row('5/5 @55/62.5\n3x10 @67.5'),['5','5,5,10,10,10','55,62.5,67.5,67.5,67.5','Back Squat','']);
  assert.deepEqual(row('3x8/side @50lb (slow)'),['3','8','','','50lb; each side; slow']);assert.deepEqual(row('3xAMRAP @BW'),['3','A','','','BW']);assert.deepEqual(row('4x4-6 @RPE8'),['4','4-6','','','RPE8']);assert.equal(row('3x5 @225')[4],'225 lb');
  const p=planFromPreset(PRESETS[0],SPLITS[1],'T');assert.match(tbCsv(p),/5s week,Day 1,,Back Squat,3,"5,5,5\+","58.5,67.5,76.5",Back Squat,/);
});
test('days are numbered, keeping a name the coach gave them',()=>{
  assert.deepEqual(['Day 1','Monday','day 3 upper','Daytona'].map((name,i)=>dayTitle({name},i)),['Day 1','Day 2: Monday','day 3 upper','Day 4: Daytona']);
});
test('weeks stay aligned with cells',()=>{
  const p=plan();p.days[0].exercises[0].cells=['a','b','c','d'];addWeek(p,{label:'x',type:'load'},2,1);
  assert.deepEqual(p.days[0].exercises[0].cells,['a','b','b','c','d']);
});

const c=(sets,reps,work='',int='',rest='')=>({sets,reps,work,int,rest});
const run=(name,cell,over={})=>{const kind=over.kind||'speed',r={...newRow(kind,1,name),...over};return cellStats(r,cell,{dist:'yd',mas:'',...over});};
test('distance, time and rest read the ways a coach writes them',()=>{
  for(const [t,u,dist,secs] of [['20','yd',18.288,null],['20m','yd',20,null],['10+10yd','m',18.288,null],['5-10yd','yd',6.858,null],['60yd 8-10s','yd',54.864,9],['1:30','yd',null,90],['2 min','yd',null,120],['15','s',null,15],['1km','m',1000,null],['','yd',null,null]]){
    const r=readWork(t,u);assert.ok(r,t);dist===null?assert.equal(r.dist,null):near(r.dist,dist);assert.equal(r.secs,secs,t);}
  for(const t of ['fast','20 bananas','20yd 30yd','0yd','10+yd','-5yd'])assert.equal(readWork(t,'yd'),null,t);
  assert.deepEqual(readRest('30s/3min'),{reps:30,sets:180});assert.deepEqual(readRest('40s/2-3min'),{reps:40,sets:150});assert.deepEqual(readRest('90'),{reps:90,sets:null});assert.deepEqual(readRest('walk back'),{reps:null,sets:null});assert.deepEqual(readRest('2m'),{reps:120,sets:null});assert.deepEqual(readRest('3/5min'),{reps:180,sets:300});
});
test('speed and conditioning volume',()=>{
  near(run('2-Point Start',c('1','4','10yd','95')).dist,40*.9144);near(run('Half-Kneeling Start',c('','3ea','10')).dist,60*.9144);
  assert.equal(run('Broad Jump',c('3','4')).contacts,12);assert.equal(run('L Jump',c('2','3ea')).contacts,12);assert.equal(run('Med Ball Overhead Throw for Height',c('3','3')).contacts,0);assert.equal(run('1-2 Cut',c('1','2ea')).drillReps,4);
  const t=run('60-yd Tempo',c('2','5','60yd 8-10s','85','30s/3min'),{kind:'cond'});assert.equal(t.work,90);assert.equal(t.total,90+8*30+180);near(t.dist,600*.9144);
  assert.equal(run('Extensive Run',c('3','1','8min','','2min'),{kind:'cond'}).total,24*60+240);
  assert.equal(run('Extensive Run',c('3','1','8min'),{kind:'cond'}).total,null);
  const m=run('Tempo Strides',c('3','6','15s','130','40s'),{kind:'cond',mas:4,basis:'mas'});near(m.perRep,78);assert.equal(m.est,true);
  assert.deepEqual(run('2-Point Start',c('x','4','huh','fast')).bad,['sets','work','int']);assert.equal(run('2-Point Start',c('','','','','')).filled,false);
  const p=newPlan({weeks:2,days:1});const r=p.run.speed[0].rows[0];Object.assign(r,newRow('speed',2,'2-Point Start'));r.cells=[c('1','4','10yd','95'),c('1','5','10yd','90')];
  const [a,b]=runTotals(p,'speed');near(a.goalDist.accel,40*.9144);near(a.fast,40*.9144);assert.equal(b.fast,0);assert.equal(b.intSum/b.intDist,90);
});
test('weeks progress from the last loading week, deloads drop volume',()=>{
  const r=newRow('cond',4,'Tempo Strides');r.basis='mas';r.cells[0]=c('3','6','15s','130','40s/2min');
  const out=progressRow(r,[{type:'load'},{type:'load'},{type:'deload'},{type:'load'}],0,{reps:2,rest:-5});
  assert.deepEqual(out.map(x=>[x.sets,x.reps,x.work,x.rest]),[['3','6','15s','40s/2min'],['3','8','15s','35s/2min'],['2','8','15s','35s/2min'],['3','10','15s','30s/2min']]);
  const one=newRow('speed',2,'Flying Sprint');one.cells[0]=c('1','5ea','20+10yd','98','full');
  assert.deepEqual(progressRow(one,[{type:'load'},{type:'load'}],0,{work:5,int:5})[1],c('1','5ea','25+10yd','100','full'));assert.deepEqual(progressRow(one,[{type:'load'},{type:'deload'}],0,{})[1].reps,'3ea');
  assert.deepEqual(copyAcross(one)[1],one.cells[0]);
});
test('drill lists have no repeats, every goal has drills, and search works',()=>{
  for(const kind of ['speed','cond']){const n=DRILLS[kind].flatMap(s=>s.drills.map(d=>d.name.toLowerCase()));assert.equal(new Set(n).size,n.length);assert.ok(DRILLS[kind].every(s=>s.drills.length>3));}
  assert.equal(findDrill('speed','flying 10').goal,'maxv');assert.deepEqual(searchDrills('speed','pro agility').map(s=>s.id),['agil']);assert.equal(findDrill('speed','constructor'),null);
});
test('every progression reads cleanly, from known drills, for all its weeks',()=>{
  assert.equal(new Set(PROGRESSIONS.map(x=>x.id)).size,PROGRESSIONS.length);
  for(const x of PROGRESSIONS)for(const {row} of progressionRows(x)){
    assert.ok(findDrill(x.kind,row.name),`${x.id} ${row.name}`);assert.equal(row.cells.length,weeksOf(x),x.id);
    for(const k of ['work','int','rest']){const src=x.rows.find(r=>r[0]===row.name)[{work:2,int:3,rest:4}[k]];if(Array.isArray(src))assert.equal(src.length,weeksOf(x),`${x.id} ${k}`);}
    for(const cell of row.cells)assert.deepEqual(cellStats(row,cell,{mas:''}).bad,[],`${x.id} ${row.name}`);
  }
});
test('old plans gain empty speed and conditioning pages; bad ones are repaired; weeks stay aligned',()=>{
  const old=newPlan({weeks:3,days:1});delete old.run;delete old.dist;const p=normalizePlan(JSON.parse(JSON.stringify(old)));
  assert.equal(p.run.speed[0].rows[0].cells.length,3);assert.equal(p.dist,'yd');assert.equal(p.mas,'');
  const bad=normalizePlan({...old,run:{speed:[{name:7,rows:[{goal:'nope',unit:'__proto__',cells:[{sets:5,reps:'3'}]},null]}],cond:'x'}});
  assert.deepEqual(bad.run.speed[0].rows[0].cells[0],c('','3'));assert.equal(bad.run.speed[0].rows[0].goal,'accel');assert.equal(bad.run.cond[0].rows.length,1);
  p.run.speed[0].rows[0].cells[1].reps='4';addWeek(p,{label:'x',type:'load'},1,1);assert.deepEqual(p.run.speed[0].rows[0].cells.map(x=>x.reps),['','4','4','']);
  assert.notEqual(p.run.speed[0].rows[0].cells[1],p.run.speed[0].rows[0].cells[2]);assert.ok(runRows(p).every(r=>r.cells.length===4&&r.cells.every(x=>!cellFilled(x)||x.reps==='4')));
  assert.deepEqual(normalizePlan(JSON.parse(JSON.stringify(p))).run,p.run);
});
test('TeamBuildr page lists lifts, then speed, then conditioning for each day',()=>{
  const p=planFromPreset(PRESETS[0],SPLITS[1],'T');Object.assign(p.run.speed[0].rows[0],newRow('speed',4,'Flying 10'));p.run.speed[0].rows[0].cells[0]=c('1','3','10+10yd','95-100','3min');
  Object.assign(p.run.cond[0].rows[0],newRow('cond',4,'Tempo Strides'),{basis:'mas'});p.run.cond[0].rows[0].cells[0]=c('3','6','15s','130','40s/2min');p.mas=4;
  const d=tbDays(p,0);assert.deepEqual(d.map(x=>x.title),['Day 1','Day 1 speed','Day 1 conditioning','Day 2','Day 3']);
  assert.equal(d[1].exercises[0].line,'1 x 3 x 10+10yd; 95-100% speed; 3min rest');assert.equal(d[2].exercises[0].line,'3 x 6 x 15s; 130% MAS; 40s rest, 2min between sets; about 85 yd per rep');
  assert.match(tbCsv(p),/Day 1 speed,,Flying 10,1,3,,,10\+10yd,95-100% speed; 3min rest/);
});
