// Portal account screens: sign in, create account, forgot / reset password, request access,
// and the Access Manager (administrators only). Views are chosen by the URL hash so links
// work: #signin  #signup  #forgot  #reset  #request  #access. Logic and markup helpers live
// in access.js; the database enforces every rule (see supabase/shared/005_access_manager.sql).
import {escapeHtml,grantableSports,visibleSportsFor,renderCoachRow,sortCoaches,describeLog,friendlyError,temporaryPassword,checkNewCoach} from './access.js';
import {renderCards} from './portal.js';

const field=(id,label,type='text',extra='')=>`<label class="acc-field"><span>${label}</span><input id="${id}" type="${type}" ${extra}></label>`;

export async function startAccount({root,client,registry,sports,createIsolatedClient}){
  const bar=root.querySelector('#account-bar');
  const panel=root.querySelector('#account-panel');
  const grid=root.querySelector('#sport-grid');
  const grantable=grantableSports(registry);
  const portalUrl=()=>location.href.split('#')[0];
  let session=null, access=null, recovering=false;

  const msg=(text,kind='err')=>`<p class="acc-msg acc-${kind}" role="${kind==='err'?'alert':'status'}">${escapeHtml(text)}</p>`;
  const setMsg=(text,kind)=>{const m=panel.querySelector('.acc-msgs');if(m)m.innerHTML=text?msg(text,kind):'';};
  const busy=(btn,on)=>{if(btn){btn.disabled=on;btn.dataset.label=btn.dataset.label||btn.textContent;btn.textContent=on?'Working…':btn.dataset.label;}};

  async function loadAccess(){
    access=null;
    if(!session) return;
    const {data,error}=await client.rpc('my_access');
    if(error) console.warn('[Portal] my_access failed:',error.message);
    access=data||{email:session.user?.email,sports:[],is_admin:false,request:null};
  }

  function renderBar(){
    if(!session){
      bar.innerHTML=`<a class="acc-link" href="#signin">Coach sign in</a><a class="acc-link acc-primary" href="#signup">Create account</a>`;
      return;
    }
    bar.innerHTML=`<span class="acc-email">${escapeHtml(access?.email||session.user?.email||'')}</span>
      ${access?.is_admin?'<a class="acc-link acc-primary" href="#access">Access Manager</a>':''}
      <a class="acc-link" href="#request">Request access</a>
      <a class="acc-link" href="#reset">Change password</a>
      <button type="button" class="acc-link" data-acc="signout">Sign out</button>`;
  }

  function renderSports(){
    const list=visibleSportsFor(sports,session?access:null);
    if(session&&access&&!(access.sports||[]).length){
      grid.innerHTML=renderCards(list)+`<div class="portal-status acc-empty">${access.request&&!access.request.dismissed
        ?'Your access request has been sent. An administrator will choose your sports.'
        :'Your login is not linked to any sport yet. <a href="#request">Request access</a> and an administrator will choose your sports.'}</div>`;
      return;
    }
    grid.innerHTML=list.length?renderCards(list):'<p class="portal-status">No sport dashboards are currently available.</p>';
  }

  const views={
    signin:()=>`<h2>Coach sign in</h2><p class="acc-sub">One sign-in for every dashboard you have access to.</p>
      <form data-acc="signin">${field('acc-email','BGSU email','email','autocomplete="username" required')}${field('acc-pass','Password','password','autocomplete="current-password" required')}
      <div class="acc-msgs"></div><button class="acc-btn" type="submit">Sign in</button></form>
      <p class="acc-alt"><a href="#forgot">Forgot password?</a> · <a href="#signup">Create an account</a></p>`,
    signup:()=>`<h2>Create your account</h2><p class="acc-sub">Use your BGSU email. After you sign in, ask for the sports you need; an administrator approves them. Your account sees nothing until then.</p>
      <form data-acc="signup">${field('acc-name','Full name','text','autocomplete="name" required minlength="2" maxlength="80"')}${field('acc-email','BGSU email','email','autocomplete="username" required')}${field('acc-pass','Password (at least 8 characters)','password','autocomplete="new-password" required minlength="8"')}
      <div class="acc-msgs"></div><button class="acc-btn" type="submit">Create account</button></form>
      <p class="acc-alt">Already have one? <a href="#signin">Sign in</a></p>`,
    forgot:()=>`<h2>Reset your password</h2><p class="acc-sub">We'll email you a link to choose a new password.</p>
      <form data-acc="forgot">${field('acc-email','BGSU email','email','autocomplete="username" required')}<div class="acc-msgs"></div><button class="acc-btn" type="submit">Send reset link</button></form>
      <p class="acc-alt"><a href="#signin">Back to sign in</a></p>`,
    reset:()=>`<h2>Choose a new password</h2>
      <form data-acc="reset">${field('acc-pass','New password (at least 8 characters)','password','autocomplete="new-password" required minlength="8"')}<div class="acc-msgs"></div><button class="acc-btn" type="submit">Save password</button></form>`,
    request:()=>{
      if(!session) return `<h2>Request access</h2><p class="acc-sub">Sign in first.</p><p class="acc-alt"><a href="#signin">Sign in</a> · <a href="#signup">Create an account</a></p>`;
      const r=access?.request, mine=new Set(access?.sports||[]), asked=new Set(r?.requested_sports||[]);
      const name=r?.full_name||session.user?.user_metadata?.full_name||'';
      return `<h2>Request access</h2><p class="acc-sub">Choose the sports you work with. An administrator reviews every request.</p>
      <form data-acc="request">${field('acc-name','Full name','text',`required minlength="2" maxlength="80" value="${escapeHtml(name)}"`)}
        <fieldset class="acc-sports"><legend>Sports</legend>${grantable.map(s=>`<label class="acc-check"><input type="checkbox" value="${s.id}" ${asked.has(s.id)||mine.has(s.id)?'checked':''} ${mine.has(s.id)?'disabled':''}> ${escapeHtml(s.name)}${mine.has(s.id)?' <em>(you have this)</em>':''}</label>`).join('')}</fieldset>
        <label class="acc-field"><span>Note for the administrator (optional)</span><textarea id="acc-note" maxlength="300" rows="2">${escapeHtml(r?.note||'')}</textarea></label>
        <div class="acc-msgs">${r&&!r.dismissed?msg('Request sent. You can update it here.','ok'):''}</div><button class="acc-btn" type="submit">${r?'Update request':'Send request'}</button></form>
      <p class="acc-alt"><a href="#">Back to sports</a></p>`;
    },
    access:()=>`<h2>Access Manager</h2><p class="acc-sub">Tick the sports each coach may open, then <b>Save</b>. Changes take effect at their next page load. Everything here is recorded in the log below.</p>
      <details class="am-add"${createIsolatedClient?'':' hidden'}><summary>Add coach</summary>
        <p class="acc-sub">Creates the login now and grants the sports you tick. Give the coach the link, their email and the temporary password; they can change it after signing in (<b>Change password</b>).</p>
        <form data-acc="add-coach">${field('am-new-name','Full name','text','autocomplete="off" required minlength="2" maxlength="80"')}${field('am-new-email','Email','email','autocomplete="off" required')}
          <div class="am-pass-row">${field('am-new-pass','Temporary password (at least 8 characters)','text','autocomplete="off" required minlength="8" spellcheck="false"')}<button type="button" class="am-btn" data-acc="gen-pass">Generate</button></div>
          <fieldset class="acc-sports"><legend>Sports</legend>${grantable.map(s=>`<label class="acc-check"><input type="checkbox" value="${s.id}"> ${escapeHtml(s.name)}</label>`).join('')}</fieldset>
          <div class="am-add-msgs"></div><button class="acc-btn" type="submit">Add coach</button></form>
      </details>
      <div class="am-tools"><input id="am-search" type="search" placeholder="Search name or email" aria-label="Search coaches"><span id="am-count" class="acc-sub"></span></div>
      <div class="acc-msgs"></div><div id="am-list" class="am-list"><p class="portal-status">Loading…</p></div>
      <h3>Recent changes</h3><div id="am-log" class="am-log"></div><p class="acc-alt"><a href="#">Back to sports</a></p>`,
  };

  async function renderAccessManager(){
    if(!access?.is_admin){panel.innerHTML=`<h2>Access Manager</h2>${msg('Only administrators can open this page.')}`;return;}
    const list=panel.querySelector('#am-list'), logEl=panel.querySelector('#am-log');
    const [{data:coaches,error},{data:log}]=await Promise.all([client.rpc('admin_list_coaches'),client.rpc('admin_access_log',{p_limit:50})]);
    if(error){list.innerHTML=msg(friendlyError(error));return;}
    const rows=sortCoaches(coaches||[]);
    const draw=()=>{
      const q=(panel.querySelector('#am-search').value||'').toLowerCase();
      const shown=rows.filter(c=>!q||`${c.full_name||''} ${c.email}`.toLowerCase().includes(q));
      list.innerHTML=shown.map(c=>renderCoachRow(c,grantable,{selfId:session.user.id})).join('')||'<p class="portal-status">No matching logins.</p>';
      const pending=rows.filter(c=>(c.requested_sports||[]).length&&!c.request_dismissed).length;
      panel.querySelector('#am-count').textContent=`${rows.length} logins${pending?` · ${pending} waiting for approval`:''}`;
    };
    draw();
    panel.querySelector('#am-search').oninput=draw;
    logEl.innerHTML=(log||[]).length?`<ul>${log.map(e=>`<li><span>${escapeHtml(String(e.at).slice(0,16).replace('T',' '))}</span> ${escapeHtml(e.actor_email||'')} ${escapeHtml(describeLog(e,grantable))}</li>`).join('')}</ul>`:'<p class="acc-sub">No changes yet.</p>';
    list.onclick=async e=>{
      const chip=e.target.closest('.am-chip');
      if(chip){const on=chip.getAttribute('aria-pressed')!=='true';chip.setAttribute('aria-pressed',on);chip.classList.toggle('on',on);
        chip.closest('.am-row').querySelector('.am-save').disabled=false;return;}
      const btn=e.target.closest('[data-action]'); if(!btn) return;
      const id=btn.dataset.user, row=btn.closest('.am-row'), coach=rows.find(c=>c.user_id===id);
      const chosen=()=>[...row.querySelectorAll('.am-chip[aria-pressed="true"]')].map(c=>c.dataset.sport);
      let call;
      if(btn.dataset.action==='save') call=()=>client.rpc('admin_set_sports',{p_user_id:id,p_sports:chosen()});
      if(btn.dataset.action==='grant-requested') call=()=>client.rpc('admin_set_sports',{p_user_id:id,p_sports:[...new Set([...(coach.sports||[]),...(coach.requested_sports||[])])]});
      if(btn.dataset.action==='dismiss') call=()=>client.rpc('admin_dismiss_request',{p_user_id:id});
      if(btn.dataset.action==='make-admin'){if(!confirm(`Make ${coach.email} an administrator? They will be able to give anyone access to any sport.`))return;call=()=>client.rpc('admin_set_admin',{p_user_id:id,p_is_admin:true});}
      if(btn.dataset.action==='remove-admin') call=()=>client.rpc('admin_set_admin',{p_user_id:id,p_is_admin:false});
      if(!call) return;
      busy(btn,true);
      const {error:err}=await call();
      busy(btn,false);
      if(err){setMsg(friendlyError(err));return;}
      setMsg(`Saved for ${coach.email}.`,'ok');
      await renderAccessManager();
      if(id===session.user.id){await loadAccess();renderBar();renderSports();}
    };
  }

  async function show(){
    const view=(location.hash||'').replace('#','');
    if(recovering&&view!=='reset'){location.hash='#reset';return;}
    if(!views[view]){panel.hidden=true;panel.innerHTML='';grid.hidden=false;return;}
    if((view==='access'||(view==='reset'&&!recovering))&&!session){location.hash='#signin';return;}
    grid.hidden=true;panel.hidden=false;panel.innerHTML=views[view]();
    (panel.querySelector('#am-search')||panel.querySelector('input'))?.focus();
    if(view==='access') await renderAccessManager();
  }

  // Add coach (administrators): create the login on a separate, unsaved connection so the
  // administrator stays signed in, then grant the ticked sports with their own session.
  async function addCoach(form){
    const out=form.querySelector('.am-add-msgs');
    const say=(text,kind='err')=>{out.innerHTML=msg(text,kind);};
    const name=form.querySelector('#am-new-name').value.trim(), email=form.querySelector('#am-new-email').value.trim().toLowerCase();
    const password=form.querySelector('#am-new-pass').value;
    const chosen=[...form.querySelectorAll('.acc-sports input:checked')].map(i=>i.value);
    const problem=checkNewCoach({name,email,password}); if(problem) return say(problem);
    if(!access?.is_admin) return say('Only administrators can do that.');
    const iso=createIsolatedClient();
    try{
      const {data,error}=await iso.auth.signUp({email,password,options:{data:{full_name:name}}});
      if(error) return say(friendlyError(error));
      // An existing email comes back as a user with no identities (or the error above).
      if(!data?.user||(Array.isArray(data.user.identities)&&!data.user.identities.length)) return say(friendlyError('already registered'));
      if(data.session) await iso.rpc('request_access',{p_full_name:name,p_sports:[],p_note:'Added by administrator'});
      const {error:grantErr}=await client.rpc('admin_set_sports',{p_user_id:data.user.id,p_sports:chosen});
      if(grantErr) return say(`The login was created, but granting sports failed: ${friendlyError(grantErr)} Find ${email} in the list below and tick its sports.`);
      const sent=data.session?'':` The login must be confirmed from the email Supabase sent before it can sign in.`;
      out.innerHTML=`<div class="acc-msg acc-ok" role="status"><p>Added <b>${escapeHtml(email)}</b>${chosen.length?'':' with no sports yet'}.${escapeHtml(sent)} Send them:</p>
        <pre class="am-handoff">${escapeHtml(`Dashboard: ${portalUrl()}\nEmail: ${email}\nTemporary password: ${password}\nAfter signing in, choose Change password.`)}</pre>
        <button type="button" class="am-btn" data-acc="copy-handoff">Copy</button></div>`;
      form.querySelectorAll('input[type=text],input[type=email]').forEach(i=>{i.value='';});
      form.querySelectorAll('.acc-sports input').forEach(i=>{i.checked=false;});
      await renderAccessManager();
    }finally{try{await iso.auth.signOut({scope:'local'});}catch{}}
  }
  panel.addEventListener('click',async e=>{
    if(e.target.closest('[data-acc="gen-pass"]')){const p=panel.querySelector('#am-new-pass');p.value=temporaryPassword();p.focus();}
    const copy=e.target.closest('[data-acc="copy-handoff"]');
    if(copy){try{await navigator.clipboard.writeText(copy.parentElement.querySelector('.am-handoff').textContent);copy.textContent='Copied';}catch{copy.textContent='Select the text and copy it';}}
  });

  panel.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.target, kind=form.dataset.acc, btn=form.querySelector('button[type=submit]');
    if(kind==='add-coach'){busy(btn,true);try{await addCoach(form);}catch(err){form.querySelector('.am-add-msgs').innerHTML=msg(friendlyError(err));}finally{busy(btn,false);}return;}
    const val=id=>(panel.querySelector('#'+id)?.value||'').trim();
    setMsg('');busy(btn,true);
    try{
      if(kind==='signin'){
        const {error}=await client.auth.signInWithPassword({email:val('acc-email'),password:panel.querySelector('#acc-pass').value});
        if(error) throw error;
        location.hash='';
      }
      if(kind==='signup'){
        const email=val('acc-email');
        const {data,error}=await client.auth.signUp({email,password:panel.querySelector('#acc-pass').value,
          options:{emailRedirectTo:portalUrl()+'#request',data:{full_name:val('acc-name')}}});
        if(error) throw error;
        if(data.session) location.hash='#request';
        else setMsg(`Check ${email} for a confirmation link, then sign in and request your sports.`,'ok');
      }
      if(kind==='forgot'){
        const {error}=await client.auth.resetPasswordForEmail(val('acc-email'),{redirectTo:portalUrl()+'#reset'});
        if(error) throw error;
        setMsg('If that email has an account, a reset link is on its way.','ok');
      }
      if(kind==='reset'){
        const {error}=await client.auth.updateUser({password:panel.querySelector('#acc-pass').value});
        if(error) throw error;
        recovering=false;setMsg('Password saved. You are signed in.','ok');
        setTimeout(()=>{location.hash='';},1200);
      }
      if(kind==='request'){
        const chosen=[...panel.querySelectorAll('.acc-sports input:checked:not(:disabled)')].map(i=>i.value);
        const {error}=await client.rpc('request_access',{p_full_name:val('acc-name'),p_sports:chosen,p_note:val('acc-note')||null});
        if(error) throw error;
        await loadAccess();renderSports();
        setMsg(chosen.length?'Request sent. An administrator will review it.':'Saved. Tick at least one sport so an administrator knows what you need.','ok');
      }
    }catch(err){setMsg(friendlyError(err));}
    finally{busy(btn,false);}
  });
  bar.addEventListener('click',async e=>{
    if(e.target.closest('[data-acc="signout"]')){await client.auth.signOut();location.hash='';}
  });

  // Supabase reports the saved session (INITIAL_SESSION), sign-ins, sign-outs and password
  // recovery here. Never call Supabase from inside this callback: it runs while Supabase
  // holds its session lock, so a call made here waits on itself and the page hangs (seen
  // on reload). Defer the work to the next tick instead.
  let applied=Promise.resolve();
  client.auth.onAuthStateChange((event,s)=>{
    if(event==='PASSWORD_RECOVERY') recovering=true;
    setTimeout(()=>{applied=applied.then(async()=>{session=s;await loadAccess();renderBar();renderSports();await show();});},0);
  });
  renderBar();
  window.addEventListener('hashchange',show);
  return {get session(){return session;},get access(){return access;}};
}
