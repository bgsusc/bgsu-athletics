import './portal.css';
import {sports,tools} from './sports.js';
import {startPortal} from './portal.js';

const root=document.getElementById('portal-root');
const ready=startPortal(root,sports,{tools});

// One sign-in + Access Manager, only when the build is connected to the shared Supabase
// project (deploy writes .env.production). Without it the portal is just the sport list.
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_ANON_KEY;
if(url&&key){
  Promise.all([ready,import('@supabase/supabase-js'),import('./account.js')]).then(([available,{createClient},{startAccount}])=>
    startAccount({root,client:createClient(url,key),registry:sports,sports:available,
      // Add coach: a throwaway connection that is never saved, so creating a coach's login
      // does not sign the administrator out.
      createIsolatedClient:()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'sb-add-coach-temp'}})})
  ).catch(e=>console.error('[Portal] account features unavailable:',e));
}
