// Browser check for the portal's sign-in screens and Access Manager, against a FAKE
// Supabase (every request to mock-supabase.test is answered here; nothing real is touched).
// Synthetic accounts only. Run: node tests/access-check.js (BGSU_BROWSER = Chrome/Chromium).
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {sports} from '../src/sports.js';

process.env.VITE_SUPABASE_URL='https://mock-supabase.test';
process.env.VITE_SUPABASE_ANON_KEY='mock-anon-key';
const PORT=5176, ORIGIN=`http://127.0.0.1:${PORT}`;
const users={
  'coach@bgsu.edu':{id:'00000000-0000-4000-8000-000000000001',password:'synthetic-pass-1',sports:['softball'],is_admin:false},
  'admin@bgsu.edu':{id:'00000000-0000-4000-8000-000000000002',password:'synthetic-pass-2',sports:['hockey','softball'],is_admin:true},
};
const calls=[];
const byToken=t=>Object.entries(users).find(([,u])=>t===`token-${u.id}`);
const json=(route,status,body)=>route.fulfill({status,contentType:'application/json',body:body===undefined?'':JSON.stringify(body)});

async function mockSupabase(route){
  const req=route.request(), url=new URL(req.url()), path=url.pathname;
  const auth=(req.headers()['authorization']||'').replace('Bearer ','');
  const me=byToken(auth);
  const body=req.postData()?JSON.parse(req.postData()):{};
  calls.push({path,body,as:me?.[0]||null});
  if(path==='/auth/v1/token'){
    const u=users[body.email];
    if(!u||u.password!==body.password) return json(route,400,{error:'invalid_grant',error_description:'Invalid login credentials',msg:'Invalid login credentials'});
    const now=Math.floor(Date.now()/1000);
    return json(route,200,{access_token:`token-${u.id}`,token_type:'bearer',expires_in:3600,expires_at:now+3600,refresh_token:'r-'+u.id,
      user:{id:u.id,aud:'authenticated',role:'authenticated',email:body.email,user_metadata:{},app_metadata:{},created_at:'2026-12-01T00:00:00Z'}});
  }
  if(path==='/auth/v1/logout') return route.fulfill({status:204});
  if(path==='/auth/v1/signup'){
    if(users[body.email]) return json(route,422,{code:'user_already_exists',error_code:'user_already_exists',msg:'User already registered'});
    const id=`00000000-0000-4000-8000-0000000000${10+Object.keys(users).length}`;
    users[body.email]={id,password:body.password,sports:[],is_admin:false};
    const user={id,aud:'authenticated',role:'authenticated',email:body.email,user_metadata:body.data||{},app_metadata:{},identities:[{id,provider:'email'}],created_at:'2026-12-04T00:00:00Z'};
    const now=Math.floor(Date.now()/1000);
    return json(route,200,{access_token:`token-${id}`,token_type:'bearer',expires_in:3600,expires_at:now+3600,refresh_token:'r-'+id,user});
  }
  if(path==='/auth/v1/user'&&me) return json(route,200,{id:me[1].id,aud:'authenticated',role:'authenticated',email:me[0]});
  if(!me) return json(route,401,{message:'JWT required'});
  const [email,u]=me;
  const rpc=path.replace('/rest/v1/rpc/','');
  if(rpc==='my_access') return json(route,200,{email,sports:u.sports,is_admin:u.is_admin,request:u.request||null});
  if(rpc==='request_access'){u.request={full_name:body.p_full_name,requested_sports:body.p_sports,note:body.p_note,dismissed:false};return route.fulfill({status:204});}
  if(rpc.startsWith('admin_')&&!u.is_admin) return json(route,403,{code:'42501',message:'Administrators only'});
  if(rpc==='admin_list_coaches') return json(route,200,Object.entries(users).map(([e,x])=>({user_id:x.id,email:e,full_name:x.request?.full_name||null,
    created_at:'2026-12-01',last_sign_in_at:null,email_confirmed:true,sports:x.sports,requested_sports:x.request?.requested_sports||[],note:x.request?.note||null,
    request_dismissed:!!x.request?.dismissed,request_at:null,is_admin:x.is_admin})));
  if(rpc==='admin_access_log') return json(route,200,[]);
  if(rpc==='admin_set_sports'){const t=Object.values(users).find(x=>x.id===body.p_user_id);t.sports=[...new Set(body.p_sports)].sort();if(t.request)t.request.dismissed=true;return json(route,200,t.sports);}
  return json(route,404,{message:'unknown '+rpc});
}

const server=await createServer({root:process.cwd(),server:{port:PORT,strictPort:true,host:'127.0.0.1',hmr:false,watch:null}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.BGSU_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const sportPaths=new Set(sports.map(s=>`/${s.path}`));
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='mock-supabase.test') return mockSupabase(route);
    if(u.hostname==='127.0.0.1'&&sportPaths.has(u.pathname)) return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body><div id="sport-app"></div></body></html>'});
    if(u.hostname==='127.0.0.1') return route.continue();
    if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')) return route.abort();
    throw new Error('unexpected external request '+u.href);
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const shot=async name=>{if(process.env.ACCESS_SHOTS)await page.screenshot({path:`${process.env.ACCESS_SHOTS}/${name}.png`});};
  const cards=()=>page.locator('.sport-card').evaluateAll(n=>n.map(x=>x.dataset.sport));
  const signIn=async(email,password)=>{
    await page.goto(ORIGIN+'/#signin');await page.waitForSelector('#acc-email');
    await page.fill('#acc-email',email);await page.fill('#acc-pass',password);await page.click('form[data-acc="signin"] button[type=submit]');
  };

  // 1. Signed out: every sport, sign-in and create-account links.
  await page.goto(ORIGIN+'/');await page.waitForSelector('.sport-card');await page.waitForSelector('#account-bar a[href="#signin"]');
  assert.equal((await cards()).length,sports.length,'signed out: every sport card');
  assert.equal(await page.locator('#account-bar a[href="#signup"]').count(),1);
  assert.equal(await page.locator('#account-bar a[href="#access"]').count(),0,'no Access Manager link when signed out');
  await page.goto(ORIGIN+'/#signup');await page.waitForSelector('form[data-acc="signup"]');await shot('1-create-account');

  // 2. Wrong password: plain message, still signed out.
  await signIn('coach@bgsu.edu','wrong');
  await page.waitForSelector('.acc-err');
  assert.match(await page.locator('.acc-err').innerText(),/Email or password is incorrect/);

  // 3. Coach: sees only their sport (+ volleyball, own sign-in); no Access Manager.
  await signIn('coach@bgsu.edu','synthetic-pass-1');
  await page.waitForFunction(()=>document.querySelector('#account-bar .acc-email'));
  await page.waitForFunction(()=>!document.querySelector('#sport-grid').hidden);
  assert.deepEqual((await cards()).sort(),['softball','volleyball']);
  assert.equal(await page.locator('#account-bar a[href="#access"]').count(),0,'coach: no Access Manager link');
  await page.goto(ORIGIN+'/#access');await page.waitForSelector('#account-panel .acc-err');
  assert.match(await page.locator('#account-panel').innerText(),/Only administrators/);
  // Request hockey.
  await page.goto(ORIGIN+'/#request');await page.waitForSelector('form[data-acc="request"]');
  assert.equal(await page.locator('.acc-sports input[value="softball"]').isDisabled(),true,'already-granted sport is shown as owned');
  await page.fill('#acc-name','Synthetic Coach');
  await page.check('.acc-sports input[value="hockey"]');
  await page.fill('#acc-note','Assistant coach');await shot('2-request-access');
  await page.click('form[data-acc="request"] button[type=submit]');
  await page.waitForSelector('#account-panel .acc-ok');
  const req=calls.find(c=>c.path==='/rest/v1/rpc/request_access');
  assert.deepEqual(req.body,{p_full_name:'Synthetic Coach',p_sports:['hockey'],p_note:'Assistant coach'});
  assert.ok(!calls.some(c=>c.path.startsWith('/rest/v1/rpc/admin_')&&c.as==='coach@bgsu.edu'&&c.path!=='/rest/v1/rpc/admin_list_coaches'),'coach never changes access');
  // Reload: the saved sign-in is restored (this used to hang), still only the coach's sports.
  await page.goto(ORIGIN+'/');await page.waitForSelector('[data-acc="signout"]',{timeout:10000});
  await page.waitForFunction(()=>document.querySelectorAll('.sport-card').length===2);
  assert.deepEqual((await cards()).sort(),['softball','volleyball'],'after reload: still signed in, same sports');
  await page.click('[data-acc="signout"]');
  await page.waitForSelector('#account-bar a[href="#signin"]');
  assert.equal((await cards()).length,sports.length,'signed out again: every card');

  // 4. Administrator: Access Manager lists the request; grant it.
  await signIn('admin@bgsu.edu','synthetic-pass-2');
  await page.waitForSelector('#account-bar a[href="#access"]');
  await page.click('#account-bar a[href="#access"]');
  await page.waitForSelector('.am-row');
  assert.equal(await page.locator('.am-row').count(),2);
  const coachRow=page.locator('.am-row',{hasText:'coach@bgsu.edu'});
  assert.match(await coachRow.innerText(),/Requested access/);await shot('3-access-manager');
  assert.equal(await page.locator('.am-row').first().getAttribute('data-user'),users['coach@bgsu.edu'].id,'pending request listed first');
  await coachRow.getByRole('button',{name:'Grant requested'}).click();
  await page.waitForSelector('#account-panel .acc-ok');
  const set=calls.filter(c=>c.path==='/rest/v1/rpc/admin_set_sports').at(-1);
  assert.deepEqual({u:set.body.p_user_id,s:[...set.body.p_sports].sort()},{u:users['coach@bgsu.edu'].id,s:['hockey','softball']});
  // Toggle a chip off and save.
  const row2=page.locator('.am-row',{hasText:'coach@bgsu.edu'});
  await row2.locator('.am-chip[data-sport="softball"]').click();
  assert.equal(await row2.locator('.am-save').isDisabled(),false,'save enabled after a change');
  await row2.locator('.am-save').click();
  await page.waitForFunction(()=>document.querySelectorAll('.acc-ok').length>0);
  await page.waitForTimeout(300);
  assert.deepEqual(users['coach@bgsu.edu'].sports,['hockey']);
  assert.equal(await page.locator('.am-row',{hasText:'admin@bgsu.edu'}).getByRole('button',{name:/administrator/}).count(),0,'admin cannot demote themself from here');

  // 4b. Add coach: creates the login on a separate connection, grants sports, admin stays signed in.
  await page.click('.am-add summary');
  await page.fill('#am-new-name','Synthetic New Coach');
  await page.fill('#am-new-email','New.Coach@bgsu.edu');
  await page.click('[data-acc="gen-pass"]');
  const temp=await page.inputValue('#am-new-pass');
  assert.equal(temp.length,14,'generated temporary password');
  await page.check('.am-add .acc-sports input[value="womens_soccer"]');
  await page.check('.am-add .acc-sports input[value="softball"]');await shot('4-add-coach');
  await page.click('form[data-acc="add-coach"] button[type=submit]');
  await page.waitForSelector('.am-handoff');await shot('5-add-coach-done');
  const added=users['new.coach@bgsu.edu'];
  assert.ok(added,'login created (email lower-cased)');
  assert.equal(added.password,temp);
  assert.deepEqual(added.sports,['softball','womens_soccer'],'sports granted immediately');
  const grant=calls.filter(c=>c.path==='/rest/v1/rpc/admin_set_sports').at(-1);
  assert.equal(grant.as,'admin@bgsu.edu','sports granted with the administrator\'s own session');
  assert.equal(calls.find(c=>c.path==='/rest/v1/rpc/request_access'&&c.as==='new.coach@bgsu.edu').body.p_full_name,'Synthetic New Coach');
  assert.match(await page.locator('.am-handoff').innerText(),new RegExp(`Email: new.coach@bgsu.edu[\\s\\S]*Temporary password: ${temp}`));
  await page.waitForSelector('.am-row[data-user="'+added.id+'"]');
  assert.match(await page.locator('#account-bar .acc-email').innerText(),/admin@bgsu.edu/,'administrator still signed in');
  assert.equal(await page.locator('#am-new-email').inputValue(),'','form cleared');
  // Same email again: plain message, nothing created.
  await page.fill('#am-new-name','Synthetic Again');await page.fill('#am-new-email','coach@bgsu.edu');await page.fill('#am-new-pass','another-pass-9');
  await page.click('form[data-acc="add-coach"] button[type=submit]');
  await page.waitForFunction(()=>/already has a login/.test(document.querySelector('.am-add-msgs').innerText));
  // Reload: still the administrator (the temporary connection did not replace the saved sign-in).
  await page.goto(ORIGIN+'/#access');await page.waitForSelector('.am-row');
  assert.equal(await page.locator('.am-row').count(),3);
  assert.match(await page.locator('#account-bar .acc-email').innerText(),/admin@bgsu.edu/);

  // 4c. The new coach signs in with the temporary password and sees exactly their sports.
  await page.click('[data-acc="signout"]');await page.waitForSelector('#account-bar a[href="#signin"]');
  await signIn('new.coach@bgsu.edu',temp);
  await page.waitForFunction(()=>document.querySelectorAll('.sport-card').length===3);
  assert.deepEqual((await cards()).sort(),['softball','volleyball','womens-soccer']);
  assert.equal(await page.locator('#account-bar a[href="#reset"]').count(),1,'Change password link');
  await page.click('[data-acc="signout"]');await page.waitForSelector('#account-bar a[href="#signin"]');
  await signIn('admin@bgsu.edu','synthetic-pass-2');await page.waitForSelector('#account-bar a[href="#access"]');
  await page.goto(ORIGIN+'/#access');await page.waitForSelector('.am-row');await page.click('.am-add summary');

  // 5. Phone width: no sideways scrolling on the Access Manager.
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no horizontal scroll at 390px');

  assert.deepEqual(errors,[],'no page errors');
  console.log(`PASS portal sign-in + Access Manager (${calls.length} fake Supabase calls, coach and administrator flows)`);
}finally{await browser?.close();await server.close();}
