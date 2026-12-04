import test from 'node:test';
import assert from 'node:assert/strict';
import {sports} from '../src/sports.js';
import {dbSportId,grantableSports,visibleSportsFor,renderCoachRow,sortCoaches,describeLog,friendlyError,SEPARATE_LOGIN,temporaryPassword,checkNewCoach} from '../src/access.js';

test('access: registry ids map to database sport ids',()=>{
  assert.equal(dbSportId('mens-basketball'),'mens_basketball');
  assert.equal(dbSportId('hockey'),'hockey');
  assert.equal(dbSportId('womens-track-field'),'womens_track_field');
});

test('access: every shared-project sport is grantable; volleyball (own project) is not',()=>{
  const g=grantableSports(sports);
  assert.equal(g.length,sports.length-1);
  assert.ok(!g.some(s=>s.id==='volleyball'));
  // Must match the database list in supabase/shared/005_access_manager.sql (private.sport_ids()).
  const sql=['hockey','baseball','mens_basketball','mens_cross_country','football','mens_golf','mens_soccer','womens_basketball',
    'womens_cross_country','womens_golf','gymnastics','womens_soccer','softball','swimming_diving','womens_tennis','womens_track_field'];
  assert.deepEqual(g.map(s=>s.id).sort(),sql.sort());
  assert.ok(g.every(s=>s.short&&s.short.length<=16),'short chip labels');
});

test('access: a signed-in coach sees only granted sports plus separate-login sports',()=>{
  const list=sports.filter(s=>['hockey','volleyball','softball','baseball'].includes(s.id));
  assert.deepEqual(visibleSportsFor(list,{sports:['softball']}).map(s=>s.id).sort(),['softball','volleyball']);
  assert.deepEqual(visibleSportsFor(list,null).length,4,'signed out: every card');
  assert.deepEqual(visibleSportsFor(list,{sports:[]}).map(s=>s.id),['volleyball']);
  assert.ok(SEPARATE_LOGIN.has('volleyball'));
});

const g=grantableSports(sports);
const coach=o=>({user_id:'u1',email:'coach@bgsu.edu',full_name:'Synthetic Coach',email_confirmed:true,sports:[],requested_sports:[],request_dismissed:false,is_admin:false,last_sign_in_at:null,...o});

test('access: coach rows show grants, pending requests and warnings; text is escaped',()=>{
  const html=renderCoachRow(coach({sports:['hockey'],requested_sports:['softball'],note:'<b>hi</b>'}),g,{selfId:'admin'});
  assert.match(html,/data-sport="hockey" aria-pressed="true"/);
  assert.match(html,/am-chip asked" data-user="u1" data-sport="softball"/);
  assert.match(html,/Requested access/);
  assert.match(html,/Grant requested/);
  assert.doesNotMatch(html,/<b>hi<\/b>/,'note escaped');
  assert.match(renderCoachRow(coach({email:'someone@gmail.com',email_confirmed:false}),g),/Not @bgsu\.edu[\s\S]*|Email not confirmed/);
  assert.match(renderCoachRow(coach({email:'someone@gmail.com'}),g),/Not @bgsu\.edu/);
  assert.match(renderCoachRow(coach({email_confirmed:false}),g),/Email not confirmed/);
  assert.doesNotMatch(renderCoachRow(coach({user_id:'me',is_admin:true}),g,{selfId:'me'}),/Remove administrator/,'cannot remove yourself here');
  assert.doesNotMatch(renderCoachRow(coach({requested_sports:['softball'],request_dismissed:true}),g),/Grant requested/);
});

test('access: pending requests are listed first',()=>{
  const list=sortCoaches([coach({user_id:'a',full_name:'Aaron'}),coach({user_id:'z',full_name:'Zed',requested_sports:['hockey']})]);
  assert.deepEqual(list.map(c=>c.user_id),['z','a']);
});

test('access: log entries and errors read plainly',()=>{
  assert.equal(describeLog({action:'set_sports',target_email:'c@bgsu.edu',detail:{before:[],after:['hockey','softball']}},g),'set c@bgsu.edu to Hockey, Softball (was none)');
  assert.equal(friendlyError({message:'Invalid login credentials'}),'Email or password is incorrect.');
  assert.match(friendlyError({message:'Administrators only'}),/Only administrators/);
  assert.match(friendlyError({message:'Signups not allowed for this instance'}),/switched off/);
});

test('temporary passwords are 14 characters with no look-alike characters',()=>{
  const p=temporaryPassword();
  assert.equal(p.length,14);
  assert.doesNotMatch(p,/[0O1lI]/);
  assert.notEqual(temporaryPassword(),p,'random each time');
  assert.equal(temporaryPassword(n=>Array.from({length:n},(_,i)=>i)),'ABCDEFGHJKMNPQ','uses the supplied random values');
});
test('Add coach form is checked before anything is sent',()=>{
  assert.match(checkNewCoach({name:'',email:'a@bgsu.edu',password:'12345678'}),/full name/);
  assert.match(checkNewCoach({name:'Sam Coach',email:'not-an-email',password:'12345678'}),/valid email/);
  assert.match(checkNewCoach({name:'Sam Coach',email:'a@bgsu.edu',password:'short'}),/at least 8/);
  assert.equal(checkNewCoach({name:'Sam Coach',email:'a@bgsu.edu',password:'12345678'}),'');
});
test('existing login and name-only log entries read plainly',()=>{
  assert.match(friendlyError({message:'User already registered'}),/already has a login/);
  assert.equal(describeLog({action:'request',target_email:'n@bgsu.edu',detail:{sports:[]}},[]),'saved the name for n@bgsu.edu');
});
