// Portal sign-in and Access Manager.
//
// Security lives in the database (supabase/shared/005_access_manager.sql): every admin_*
// function refuses non-administrators, and each sport's data only opens for logins granted
// that sport. This file is only the screens. It never sees a service key or a password
// after it is typed: sign-in, sign-up and password reset go straight to Supabase Auth.
//
// One login works everywhere: the portal and the sport dashboards share the same Supabase
// project and the same origin, so signing in here signs you in to every dashboard you
// have been granted. Volleyball still has its own project (and its own sign-in).

const escapeHtml=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export {escapeHtml};

// Sports with their own Supabase project, not covered by this sign-in.
export const SEPARATE_LOGIN=new Set(['volleyball']);

// Registry id ("mens-basketball") <-> database sport id ("mens_basketball").
export const dbSportId=registryId=>String(registryId).replace(/-/g,'_');

// Sports an administrator can grant: every registered sport on the shared project.
export function grantableSports(registry){
  return registry.filter(s=>s&&s.id&&!SEPARATE_LOGIN.has(s.id)).slice().sort((a,b)=>(a.order??0)-(b.order??0))
    .map(s=>({id:dbSportId(s.id),name:s.name,short:shortName(s.name)}));
}
export function shortName(name){
  const n=String(name).replace(/’/g,"'");
  const map={"Men's":'M',"Women's":'W'};
  const words=n.split(/\s+/);
  if(map[words[0]]) return map[words[0]]+' '+words.slice(1).join(' ').replace('Cross Country','XC').replace('Track & Field','T&F').replace('Basketball','BB');
  return n.replace('Swimming & Diving','Swim & Dive');
}

// Which sport cards a signed-in coach should see: the shared-project sports they were
// granted, plus sports with their own sign-in. (Opening a sport you were not granted signs
// you out of every dashboard, so the portal does not offer it.)
export function visibleSportsFor(sports,access){
  if(!access) return sports;
  const mine=new Set(access.sports||[]);
  return sports.filter(s=>SEPARATE_LOGIN.has(s.id)||mine.has(dbSportId(s.id)));
}

const BGSU=/@bgsu\.edu$/i;

// One Access Manager row: badges + a toggle chip per sport + actions.
export function renderCoachRow(c,grantable,{selfId}={}){
  const has=new Set(c.sports||[]), req=new Set(c.requested_sports||[]);
  const pending=req.size>0&&!c.request_dismissed;
  const badges=[
    c.is_admin?'<span class="am-badge am-admin">Administrator</span>':'',
    pending?'<span class="am-badge am-pending">Requested access</span>':'',
    c.email_confirmed?'':'<span class="am-badge am-warn" title="This login has not confirmed its email address">Email not confirmed</span>',
    BGSU.test(c.email||'')?'':'<span class="am-badge am-warn" title="Not a @bgsu.edu address: check who this is before granting">Not @bgsu.edu</span>',
  ].join('');
  const chips=grantable.map(s=>{
    const on=has.has(s.id), asked=req.has(s.id)&&!on&&pending;
    return `<button type="button" class="am-chip${on?' on':''}${asked?' asked':''}" data-user="${escapeHtml(c.user_id)}" data-sport="${escapeHtml(s.id)}" aria-pressed="${on}" title="${escapeHtml(s.name)}${asked?' (requested)':''}">${escapeHtml(s.short)}</button>`;
  }).join('');
  const isSelf=c.user_id===selfId;
  return `<div class="am-row${pending?' am-row-pending':''}" data-user="${escapeHtml(c.user_id)}">
    <div class="am-who">
      <div class="am-name">${escapeHtml(c.full_name||c.email)}</div>
      <div class="am-email">${escapeHtml(c.email)}${c.last_sign_in_at?` · last sign-in ${escapeHtml(String(c.last_sign_in_at).slice(0,10))}`:' · never signed in'}</div>
      <div class="am-badges">${badges}</div>
      ${pending&&c.note?`<div class="am-note">“${escapeHtml(c.note)}”</div>`:''}
    </div>
    <div class="am-chips" role="group" aria-label="Sports for ${escapeHtml(c.email)}">${chips}</div>
    <div class="am-actions">
      <button type="button" class="am-btn am-save" data-action="save" data-user="${escapeHtml(c.user_id)}" disabled>Save</button>
      ${pending?`<button type="button" class="am-btn" data-action="grant-requested" data-user="${escapeHtml(c.user_id)}">Grant requested</button>
      <button type="button" class="am-btn am-quiet" data-action="dismiss" data-user="${escapeHtml(c.user_id)}">Dismiss</button>`:''}
      ${isSelf?'':`<button type="button" class="am-btn am-quiet" data-action="${c.is_admin?'remove-admin':'make-admin'}" data-user="${escapeHtml(c.user_id)}">${c.is_admin?'Remove administrator':'Make administrator'}</button>`}
    </div>
  </div>`;
}

// Pending requests first, then everyone else by name.
export function sortCoaches(list){
  const pending=c=>(c.requested_sports||[]).length>0&&!c.request_dismissed;
  return list.slice().sort((a,b)=>(pending(b)-pending(a))||String(a.full_name||a.email).localeCompare(String(b.full_name||b.email)));
}

// A temporary password for a new coach: 14 characters with no look-alikes (0/O, 1/l/I).
const PW_CHARS='ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
export function temporaryPassword(randomValues=n=>crypto.getRandomValues(new Uint32Array(n))){
  return [...randomValues(14)].map(v=>PW_CHARS[v%PW_CHARS.length]).join('');
}

// Check the Add coach form before anything is sent. Returns an error message or ''.
export function checkNewCoach({name,email,password}){
  if(String(name||'').trim().length<2) return 'Enter the coach\'s full name.';
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email||'').trim())) return 'Enter a valid email address.';
  if(String(password||'').length<8) return 'The temporary password needs at least 8 characters.';
  return '';
}

export function describeLog(entry,grantable){
  const name=id=>(grantable.find(s=>s.id===id)||{}).short||id;
  const list=a=>(a||[]).map(name).join(', ')||'none';
  const d=entry.detail||{};
  switch(entry.action){
    case 'set_sports': return `set ${entry.target_email} to ${list(d.after)} (was ${list(d.before)})`;
    case 'request': return (d.sports||[]).length?`${entry.target_email} requested ${list(d.sports)}`:`saved the name for ${entry.target_email}`;
    case 'dismiss_request': return `dismissed ${entry.target_email}'s request`;
    case 'make_admin': return `made ${entry.target_email} an administrator`;
    case 'remove_admin': return `removed ${entry.target_email} as administrator`;
    default: return `${entry.action} ${entry.target_email||''}`;
  }
}

// Turn a Supabase error into something a coach can act on.
export function friendlyError(err){
  const m=String(err?.message||err||'Something went wrong');
  if(/invalid login credentials/i.test(m)) return 'Email or password is incorrect.';
  if(/email not confirmed/i.test(m)) return 'Confirm your email first: open the link in the email we sent you.';
  if(/signups not allowed|signup.*disabled/i.test(m)) return 'New accounts are switched off right now. Ask an administrator to add you.';
  if(/rate limit/i.test(m)) return 'Too many emails were sent recently. Try again in an hour, or ask an administrator.';
  if(/administrators only/i.test(m)) return 'Only administrators can do that.';
  if(/already (registered|exists)/i.test(m)) return 'That email already has a login. Find it in the list below and tick its sports.';
  if(/password.*(at least|short|weak)/i.test(m)) return 'Choose a longer password (at least 8 characters).';
  return m;
}
