import test from 'node:test';
import assert from 'node:assert/strict';
import {services} from './support.js';

// Regression: VALD exports wrote short/long first names ("Matt X", "Maxwell Y") for roster
// players "Matthew X" / "Max Y", so the Readiness Hub showed each player twice.
// Synthetic names only.
const roster=()=>[
  {id:1,name:'Matthew Testcase',_canonicalName:'Matthew Testcase',pos:'F'},
  {id:2,name:'Max Sample',_canonicalName:'Max Sample',pos:'D'},
  {id:3,name:'Mike Twin',_canonicalName:'Mike Twin',pos:'F'},
  {id:4,name:'Michael Twin',_canonicalName:'Michael Twin',pos:'D'},
];

test('regression: first-name short forms resolve to the one roster player they belong to',()=>{
  const {api}=services();
  api.ATHLETES=roster();
  assert.equal(api.rosterAthleteFor('Matt Testcase')?.id,1);
  assert.equal(api.rosterAthleteFor('matt  testcase')?.id,1,'case and spacing');
  assert.equal(api.rosterAthleteFor('Maxwell Sample')?.id,2);
  assert.equal(api.rosterAthleteFor('Matthew Testcase')?.id,1,'exact still works');
  assert.equal(api.rosterAthleteFor('Mike Twin')?.id,3,'exact wins even when a short form is ambiguous');
  assert.equal(api.rosterAthleteFor('Mikey Twin'),null,'two possible players -> no guess');
  assert.equal(api.rosterAthleteFor('Matt Otherperson'),null,'different last name never matches');
  assert.equal(api.rosterAthleteFor('Mark Testcase'),null,'different first name never matches');
});

test('regression: sessions saved under a short form are linked to the roster player',async()=>{
  const saved=[];
  const sb={from:()=>({upsert:(rows)=>{saved.push(...rows);return Promise.resolve({error:null});},select(){return this;},eq(){return this;},is(){return Promise.resolve({data:[]});},insert:(r)=>{saved.push(r);return Promise.resolve({error:null});},delete(){return this;},in(){return Promise.resolve({});},order(){return this;},range(){return Promise.resolve({data:[],error:null});}})};
  const {api}=services();
  api.ATHLETES=roster().map(a=>({...a,_dbId:a.id*10}));
  api.sb=sb;api.currentUser={email:'synthetic@example.invalid'};
  await api.saveTestSessions([{athlete_name:'Matt Testcase',test_date:'2026-11-30',jump_height:16,peak_power:3000}]);
  assert.equal(saved[0].athlete_name,'Matthew Testcase');
  assert.equal(saved[0].athlete_id,10,'linked to the roster athlete');
});

test('regression: the Readiness Hub date list counts each player once and leaves out archived (former) players',async()=>{
  const {createModule}=await import('../src/features/readiness/readiness.js');
  const c=services();
  c.api.ATHLETES=[
    {id:1,name:'Matthew Testcase',_canonicalName:'Matthew Testcase',pos:'F'},
    {id:2,name:'Active Player',_canonicalName:'Active Player',pos:'D'},
    {id:3,name:'Former Player',_canonicalName:'Former Player',pos:'F',_archived:true},
  ];
  const v={jump_height:16,peak_power:3000,rsi_mod:0.5,takeoff_velocity:2.7,conc_impulse:220};
  c.api.SESSIONS=['Matthew Testcase','Matt Testcase','Active Player','Former Player'].map((n,i)=>({id:i,athlete_name:n,test_date:'2026-12-02',...v}));
  const mod=createModule(c);
  mod.populateReadinessDates();
  const html=c.document.getElementById('readiness-date').innerHTML;
  assert.match(html,/· 2 tested/,'Matt/Matthew counted once; the archived player is not counted');
});
