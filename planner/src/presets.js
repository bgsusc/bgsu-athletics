// Built-in loading schemes. Every cell is ordinary shorthand, so it can be edited after it is
// applied. `rows` = one or more exercise rows (main work, then supplemental work).
// Sources and what is/isn't taken from them: see HANDOVER.md "Presets".
const L=(n,type='load')=>({label:n,type});
const wk=(n,deloads=[])=>Array.from({length:n},(_,i)=>L(`Week ${i+1}`,deloads.includes(i+1)?'deload':'load'));
const M531=['5/5/5+ @65/75/85%TM','3/3/3+ @70/80/90%TM','5/3/1+ @75/85/95%TM'];
const PRO=['5/5/5 @65/75/85%TM','5/5/5 @70/80/90%TM','5/5/5 @75/85/95%TM'];
const DL='5/5/5 @40/50/60%TM';
const w531=[L('5s week'),L('3s week'),L('5/3/1 week'),L('Deload','deload')];
const p531=(id,name,note,main,supp)=>({id,group:'5/3/1',name,note:`${note} Percentages are of the training max (TM), set in Maxes & settings.`,weeks:w531,
  rows:[{suffix:'',cells:[...main,DL]},...(supp?[{suffix:` (${supp.name})`,cells:[...supp.cells,'']}]:[])]});
const apre=(n,a,b,rows)=>[`${a} @50%${n}RM`,`${b} @75%${n}RM`,`${n}+ @100%${n}RM`,`${n}+ @100%${n}RM (adjusted from set 3)`].join('\n');
const A10=apre(10,12,10),A6=apre(6,10,6),A3=apre(3,6,3);
export const APRE_TABLE={
  head:['Reps on set 3 / set 4','APRE 10','APRE 6','APRE 3'],
  rows:[['Take off 5–10 lb','4–6','0–2','1–2'],['Take off 0–5 lb','7–8','3–4','—'],['Keep the same','9–11','5–7','3–4'],['Add 5–10 lb','12–16','8–12','5–6'],['Add 10–15 lb','17+','13+','7+']],
};
const apreNote='Set 3 is to max reps; its result sets the load for set 4, and set 4 sets next week’s starting load (adjustment table in Help). The board plans the target reps, so expect the real volume to differ.';
// Transcribed from Dan Baker's tables as reprinted in Jovanovic, Strength Training Manual Vol. 2
// (Tables 5.23 and 5.24). One row, one cell per week.
const one=(id,group,name,note,cells,deloads=[])=>({id,group,name,note,weeks:wk(cells.length,deloads),rows:[{suffix:'',cells}]});
const baker=(id,name,note,cells,deloads)=>one(id,'Dan Baker',name,`${note} From Dan Baker’s published tables.`,cells,deloads);
const weeks=(scheme,...pcts)=>pcts.map(p=>`${scheme} @${p}%`);
const twice=c=>[...c,...c];
const RAMP=['5/5/5 @70/75/80%','3/3/3+ @72/80/88%','2/2/2+ @76/84/92%'],PEAK=['3/3/3+ @76/84/90%','2/2/2+ @80/88/94%'];
// Transcribed from the same manual, Tables 5.36-5.55 ("Perc Drop" columns).
const mladen=(id,name,note,cells,deloads)=>one(id,'Mladen Jovanović',name,`${note} From Mladen’s Strength Training Manual, Vol. 2.`,cells,deloads);
// Juggernaut waves: transcribed from the coach's "Juggernaut Method: Wave Cycling" chart, one line per wave,
// weeks in the order accumulation, intensification, realization, unload.
const JUGG={
  10:['5x10 @60%TM','5/5/10/10/10 @55/62.5/67.5/67.5/67.5%TM','5/3/1/10+ @50/60/70/75%TM','8/8/8/8 @50/55/60/65%TM'],
  8:['5x8 @65%TM','5/5/8/8/8 @60/67.5/72.5/72.5/72.5%TM','5/3/2/1/8+ @50/60/70/75/80%TM','5/5/5/5 @55/60/65/70%TM'],
  5:['6x5 @70%TM','3/3/5/5/5/5 @65/72.5/77.5/77.5/77.5/77.5%TM','5/3/2/1/1/5+ @50/60/70/75/80/85%TM','3/3/3/3 @60/65/70/75%TM'],
  3:['7x3 @75%TM','1/1/3/3/3/3/3 @70/77.5/82.5/82.5/82.5/82.5/82.5%TM','5/3/2/1/1/1/3+ @50/60/70/75/80/85/90%TM','3/2/2/1 @60/65/70/80%TM'],
};
const juggWeeks=['Accumulation','Intensification','Realization','Unload'];
const jugg=(reps,name,note)=>({id:reps.length>1?'jugg-full':`jugg-${reps[0]}`,group:'Juggernaut',name,
  note:`${note} The last realization set is for max reps, and the unload week is optional. Percentages are set to the training max (TM); make TM 100% in Maxes & settings to work from a true max.`,
  weeks:reps.flatMap(r=>juggWeeks.map((w,i)=>L(reps.length>1?`${r}s ${['Accum.','Intens.','Realiz.','Unload'][i]}`:w,i===3?'deload':'load'))),rows:[{suffix:'',cells:reps.flatMap(r=>JUGG[r])}]});
// A preset whose rows name a day and an exercise is a whole training week: it brings its own days,
// so it is offered for new plans only.
const row=(day,exercise,suffix,cells)=>({day,exercise,suffix,cells});
const rm=n=>`${n} @100%${n}RM (work up)`,hold=p=>`1x10s @${p}% (walkout hold, % of goal max)`;
const CHEAVY=[rm(10),rm(8),rm(5),null,rm(8),rm(5),rm(3),null,rm(5),rm(3),rm(2),null,'1 @100% (test)'];
const cowboy=cells=>({weeks:wk(13,[4,8,12]).map((w,i)=>i===12?L('Test week','test'):w),group:'Juggernaut',rows:cells});
const smolov=[[3,9,70],[4,7,75],[5,5,80],[6,3,85]],SMOLOV=Array.from({length:12},(_,i)=>{const [s,r,p]=smolov[i%4];return `${s}x${r} @${p+[0,5,7.5][Math.floor(i/4)]}%`;});

export const PRESETS=[
  p531('531','5/3/1 (original)','Last set of each day is for max reps.',M531),
  p531('531-bbb','5/3/1 Boring But Big','Main work plus 5x10 at 50% TM.',M531,{name:'BBB',cells:Array(3).fill('5x10 @50%TM')}),
  p531('531-fsl','5/3/1 First Set Last','Main work plus 5x5 at the first set’s weight.',M531,{name:'FSL',cells:['5x5 @65%TM','5x5 @70%TM','5x5 @75%TM']}),
  p531('531-ssl','5/3/1 5s PRO + Second Set Last','All main sets are 5 reps with no max-rep set, plus 5x5 at the second set’s weight.',PRO,{name:'SSL',cells:['5x5 @75%TM','5x5 @80%TM','5x5 @85%TM']}),
  p531('531-bbs','5/3/1 Boring But Strong','Main work plus 10x5 at the first set’s weight.',M531,{name:'BBS',cells:['10x5 @65%TM','10x5 @70%TM','10x5 @75%TM']}),
  {id:'351',group:'5/3/1',name:'3/5/1',note:'Same cycle with the 3s week first and max-rep sets on the 3s and 1s weeks. Percentages are of the training max (TM).',weeks:[L('3s week'),L('5s week'),L('5/3/1 week'),L('Deload','deload')],
    rows:[{suffix:'',cells:[M531[1],PRO[0],M531[2],DL]}]},
  {id:'apre10',group:'APRE',name:'APRE 10 (hypertrophy)',note:apreNote,weeks:wk(4),rows:[{suffix:'',cells:Array(4).fill(A10)}]},
  {id:'apre6',group:'APRE',name:'APRE 6 (strength / size)',note:apreNote,weeks:wk(4),rows:[{suffix:'',cells:Array(4).fill(A6)}]},
  {id:'apre3',group:'APRE',name:'APRE 3 (strength / power)',note:apreNote,weeks:wk(4),rows:[{suffix:'',cells:Array(4).fill(A3)}]},
  {id:'apre-block',group:'APRE',name:'APRE 10 → 6 → 3 (9 weeks)',note:apreNote,weeks:wk(9),rows:[{suffix:'',cells:[A10,A10,A10,A6,A6,A6,A3,A3,A3]}]},
  baker('baker-linear','Subtle linear (12 weeks)','One rep fewer and 3% heavier each week.',Array.from({length:12},(_,i)=>`3x${13-i} @${63+3*i}%`)),
  baker('baker-block','Block, linear intensification (12 weeks)','Three 4-week blocks of 10s, 5s and 3s, rising every week.',[...weeks('4x10',60,64,68,70),...weeks('4x5',78,81,83,85),...weeks('3x3',88,90,92,94)]),
  baker('baker-block-unload','Block with unload weeks (12 weeks)','The same blocks, with the fourth week of each lighter.',[...weeks('4x10',64,68,70,66),...weeks('4x5',80,83,85,75),...weeks('3x3',90,92,94,80)],[4,8,12]),
  baker('baker-undulating','Undulating (12 weeks)','Rep ranges change every two weeks.',['4x10 @64%','4x10 @68%','4x6 @76%','4x6 @80%','4x8 @72%','4x8 @76%','4x4 @84%','4x4 @88%','3x6 @82%','3x6 @85%','3x3 @92%','3x3 @94%']),
  baker('baker-wave','Wave-like (12 weeks)','Three 4-week waves, each heavier with fewer reps than the last.',['4x10 @64%','4x8 @70%','4x6 @76%','4x4 @82%','4x9 @70%','4x7 @76%','4x5 @82%','4x3 @88%','3x8 @78%','3x6 @84%','3x4 @90%','3x3 @94%']),
  baker('baker-accum','Accumulation / intensification (8 weeks)','Four weeks adding reps at 80%, then four weeks of fewer, heavier sets. Finishes at 100%.',['6x3 @80%','6x4 @80%','6x5 @80%','6x6 @80%','5x5 @85%','4x4 @90%','3x3 @95%','2x2 @100%']),
  baker('baker-w1','Wave 1: 15 / 12 / 10 / 8 (8 weeks)','A 4-week wave done twice.',twice(['3x15 @55%','3x12 @62.5%','3x10 @70%','8/8/8+ @77.5%'])),
  baker('baker-w2','Wave 2: 12 / 10 / 8 / 6 (8 weeks)','A 4-week wave done twice.',twice(['3x12 @60%','3x10 @67.5%','8/8/8+ @75%','6/6/6+ @82.5%'])),
  baker('baker-w3','Wave 3: 10 / 8 / 6 / 5 (8 weeks)','A 4-week wave done twice.',twice(['3x10 @65%','3x8 @72.5%','6/6/6+ @80%','5/5/5+ @85%'])),
  baker('baker-w4','Wave 4: 8s to a heavy double (8 weeks)','A 4-week wave done twice, ramping to one top set.',twice(['3x8 @70%','8/6/5 @70/75/80%','6/5/3+ @72/80/88%','5/3/2+ @76/84/92%'])),
  baker('baker-w5','Wave 5: 8 / 5 / 3 / 2 (8 weeks)','Two 4-week waves; the second peaks heavier.',['3x8 @70%',...RAMP,'3x8 @70%',RAMP[0],...PEAK]),
  baker('baker-w6','Wave 6: 5 / 4 / 3 / 2 (8 weeks)','Two 4-week waves with the lowest volume; the second peaks heavier.',['3x5 @70%','4/4/4 @70/75/80%',RAMP[1],RAMP[2],'3x5 @70%','4/4/4 @70/75/80%',...PEAK]),
  mladen('mj-plateau-10','Plateau 4x10','Same sets and reps, heavier each week.',weeks('4x10',52,57,61,66)),
  mladen('mj-plateau-5','Plateau 5x5','Same sets and reps, heavier each week.',weeks('5x5',69,72,76,79)),
  mladen('mj-step','Linear step 8 / 6 / 4 / 2','Four sets ramping up by 10%, with fewer reps each week.',['8/8/8/8 @37/47/57/67%','6/6/6/6 @46/56/66/76%','4/4/4/4 @55/65/75/85%','2/2/2/2 @64/74/84/94%']),
  mladen('mj-wave-864','Ascending wave 8/6/4 (3:1)','Three building weeks, then an unload. One wave is listed; repeat it for more volume.',weeks('8/6/4','63/68/75','67/72/78','71/76/82','59/65/72'),[4]),
  mladen('mj-wave-753','Ascending wave 7/5/3 (3:1)','Three building weeks, then an unload. One wave is listed; repeat it for more volume.',weeks('7/5/3','66/72/79','69/76/82','73/79/85','62/69/76'),[4]),
  mladen('mj-dwave-468','Descending wave 4/6/8 (unload in week 3)','Heaviest set first. Week 3 unloads before the hardest week.',weeks('4/6/8','75/68/63','78/72/67','72/65/59','82/76/71'),[3]),
  mladen('mj-ladder','Undulating ladder 12 / 8 / 10 (3 weeks)','Same weight within a session, climbing in reps.',['2/4/6/12 @56%','1/2/4/8 @71%','2/3/5/10 @70%']),
  mladen('mj-pyramid','Pyramid 10/8/6, adding reps','Weights stay the same; every set gains a rep each week.',['7/5/3/5/7','8/6/4/6/8','9/7/5/7/9','10/8/6/8/10'].map(r=>`${r} @66/71/76/71/66%`)),
  mladen('mj-rpyramid','Reverse pyramid 6/8/10, adding sets','Weights stay the same; one more set of 10 each week.',[1,2,3,4].map(n=>`6/8/${Array(n).fill(10).join('/')}/8/6 @72/67/${Array(n).fill(61).join('/')}/67/72%`)),
  mladen('mj-lightheavy','Light-heavy 8/4','Heavy sets alternate with fast, lighter half-rep sets. Two weeks of volume, then two of intensity.',['8/4/8/4/8 @63/53/63/53/63%','8/4/8/4/8 @67/57/67/57/67%','4/2/4/2/4 @82/72/82/72/82%','4/2/4/2/4 @85/75/85/75/85%']),
  mladen('mj-cluster','Clusters 4 x (5x2)','Four sets of 10 reps, each split into five doubles with about 15 seconds between.',[68,72,76,79].map(p=>`4x10 @${p}% (5x2, 15s breaks)`)),
  mladen('mj-cluster-wave','Cluster wave (3:1)','Sets of 12, 8 and 5 reps split into clusters with short breaks. Week 4 unloads.',[[69,76,82],[73,79,85],[77,83,88],[66,72,79]].map(([a,b,c])=>`12 @${a}% (4x3)\n8 @${b}% (4x2)\n5 @${c}% (5x1)`),[4]),
  jugg([10],'10s wave (4 weeks)','High-volume wave of 10s.'),
  jugg([8],'8s wave (4 weeks)','Volume wave of 8s.'),
  jugg([5],'5s wave (4 weeks)','Strength wave of 5s.'),
  jugg([3],'3s wave (4 weeks)','Heavy wave of 3s.'),
  jugg([10,8,5,3],'10s → 8s → 5s → 3s (16 weeks)','All four waves in order. The board uses one max for the whole plan, so plan later waves again once you raise it.'),
  {id:'cowboy-squat',name:'Cowboy Method squat (13 weeks, 3 days)',note:'High volume Monday, front squats Wednesday, a rep max Friday. Front squat percentages use the front squat max. Rep-max loads are estimates from the current max.',...cowboy([
    row('Monday','Back Squat',' (volume)',['10x5 @60%','10x4 @67.5%','10x3 @75%','5x3 @60%','8x5 @65%','8x4 @72.5%','8x3 @80%','5x3 @65%','5x5 @70%','5x4 @77.5%','5x3 @85%','5x3 @70%','']),
    row('Wednesday','Front Squat','',['5x5 @55/60/65/70/75%','5x3 @60/65/70/75/80%','5/4/3/2/1+ @65/70/75/80/85%','3x3 @60%','4x4 @60/67.5/75/82.5%','3/3/2/2 @65/72.5/80/87.5%','4/3/2/1+ @70/77.5/85/92.5%','3x3 @65%','3x3 @65/75/85%','3x2 @70/80/90%','3/2/1+ @75/85/95%','3x3 @70%','1 @100% (test, on Monday)']),
    row('Friday','Back Squat',' (rep max)',CHEAVY.map((c,i)=>c??hold({3:95,7:100,11:105}[i]))),
  ])},
  {id:'cowboy-bench',name:'Cowboy Method bench (13 weeks, 3 days)',note:'The bench version: rep max Monday, overhead press Wednesday, volume Friday. Rep-max loads are estimates from the current max. Not meant to be run with the squat version at the same time.',...cowboy([
    row('Monday','Bench Press',' (rep max)',CHEAVY.map((c,i)=>c??`3x5 @${{3:60,7:65,11:70}[i]}%`)),
    row('Wednesday','Overhead Press','',['3x5 @55/65/75%','3x3 @60/70/80%','5/3/1+ @65/75/85%','3x3 @60%','3x4 @60/70/80%','3x2 @65/75/85%','4/2/1+ @70/80/90%','3x3 @65%','3x3 @65/75/85%','3x2 @70/80/90%','3/2/1+ @75/85/95%','3x3 @70%','']),
    row('Friday','Bench Press',' (volume)',['5x10 @60%','5x8 @67.5%','5x6 @75%','3x5 @65%','4x8 @65%','4x6 @72.5%','4x5 @80%','3x5 @65%','3x5 @70%','3x4 @77.5%','3x3 @85%','3x5 @70%','']),
  ])},
  {id:'smolov-jr',group:'Juggernaut',name:'Smolov Jr. squat (4 weeks, 3 days)',note:'Four workouts rotated three times, 5% heavier the second time and 2.5% more the third, as given in the Juggernaut Squat Manual. Very high volume for lifters who have stalled; back off for a week and retest after.',weeks:wk(4),
    rows:['Monday','Wednesday','Saturday'].map((d,k)=>row(d,'Back Squat','',[0,1,2,3].map(w=>SMOLOV[w*3+k])))},
  {id:'jugg-pause',group:'Juggernaut',name:'Pause squat cycle (3 weeks)',note:'Shorter pauses as the weight goes up. From the Juggernaut Squat Manual; add it as a second squat movement.',weeks:wk(3),rows:[{suffix:'',cells:['3x5 @50% (7s pause)','3x4 @60% (5s pause)','3x3 @70% (3s pause)']}]},
  {id:'jugg-dead',group:'Juggernaut',name:'Dead squat singles (3 weeks)',note:'Singles started from pins just above parallel, with 30, 45 then 60 seconds of rest. From the Juggernaut Squat Manual.',weeks:wk(3),rows:[{suffix:'',cells:['10x1 @60% (30s rest)','7x1 @67.5% (45s rest)','4x1 @75% (60s rest)']}]},
  {id:'step31',group:'General',name:'3:1 step loading (5s)',note:'Three building weeks and a deload.',weeks:wk(4,[4]),rows:[{suffix:'',cells:['4x5 @75%','4x5 @78%','5x5 @80%','3x5 @65%']}]},
  {id:'wave321',group:'General',name:'3/2/1 wave loading',note:'Two waves per session; the second wave is heavier than the first.',weeks:wk(4,[4]),
    rows:[{suffix:'',cells:['3/2/1 @80/85/90%\n3/2/1 @82/87/92%','3/2/1 @82/87/92%\n3/2/1 @84/89/94%','3/2/1 @84/89/94%\n3/2/1 @86/91/96%','3x3 @70%']}]},
  {id:'triphasic',group:'General',name:'Triphasic-style (6 weeks)',note:'Two weeks each of eccentric, isometric and fast concentric emphasis. Percentages are planning values.',
    weeks:['Eccentric 1','Eccentric 2','Isometric 1','Isometric 2','Concentric 1','Concentric 2'].map(x=>L(x)),
    rows:[{suffix:'',cells:['4x4 @75% (5s down)','4x3 @80% (5s down)','4x4 @78% (3s pause)','4x3 @82% (3s pause)','4x3 @82% (fast)','4x2 @87% (fast)']}]},
  {id:'inseason',group:'General',name:'In-season strength (4 weeks)',note:'Low volume, moderately heavy work to hold strength between games.',weeks:wk(4,[4]),rows:[{suffix:'',cells:['3x3 @80%','3x3 @83%','3x2 @87%','2x3 @75%']}]},
];
export const SPLITS=[
  {id:'4',name:'4 days: Squat / Bench / Deadlift / Press',days:[['Lower 1',['Back Squat']],['Upper 1',['Bench Press']],['Lower 2',['Deadlift']],['Upper 2',['Overhead Press']]]},
  {id:'3',name:'3 days: Squat / Bench / Deadlift',days:[['Day 1',['Back Squat']],['Day 2',['Bench Press']],['Day 3',['Deadlift']]]},
  {id:'2',name:'2 days: Squat + Bench / Deadlift + Press',days:[['Day 1',['Back Squat','Bench Press']],['Day 2',['Deadlift','Overhead Press']]]},
];
