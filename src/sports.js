// Central sports registry. To add a sport: create its independent app folder at the
// repository root (own index.html, package.json, vite config), add an entry below,
// and nothing else: the dev/build/preview tools read this registry (folder = path).
// `path` is relative to the portal and must end with "/". A card only appears when the
// entry is enabled AND an application actually responds at that path.
const hockeyIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 8l16 38c1 3 4 5 8 5h14"/><path d="M20 8h-6"/><ellipse cx="18" cy="54" rx="9" ry="3.5" fill="currentColor" stroke="none"/></svg>';
const baseballIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M18 14c6 8 6 28 0 36M46 14c-6 8-6 28 0 36"/><path d="M20 21l4-2M21 28l4-1M21 36l4 1M20 43l4 2M44 21l-4-2M43 28l-4-1M43 36l-4 1M44 43l-4 2" stroke-width="2.5"/></svg>';
const basketballIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M9 32h46M32 9v46"/><path d="M16 15c8 8 8 26 0 34M48 15c-8 8-8 26 0 34"/></svg>';
const volleyballIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M32 9c-8 8-10 20-4 30M9 28c12-4 24 0 29 10M44 10c-4 10 0 22 10 28M20 51c4-9 14-14 25-11"/></svg>';

const shoeIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 40c6 0 10-2 14-8l4-6 8 4c4 2 8 4 14 5 6 1 9 4 9 8v3H8z"/><path d="M8 48h49M30 28l-3 5M36 31l-3 5"/></svg>';
const footballIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="32" cy="32" rx="25" ry="15" transform="rotate(-35 32 32)"/><path d="M24 40l16-16M27 31l6 6M31 27l6 6M23 35l6 6"/></svg>';
const golfIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 56V8l22 9-22 9"/><ellipse cx="30" cy="56" rx="16" ry="4"/></svg>';
const soccerIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M32 21l9 7-3 11H26l-3-11z"/><path d="M32 21V9M41 28l11-4M38 39l7 10M26 39l-7 10M23 28l-11-4"/></svg>';
const gymnasticsIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="12" r="5"/><path d="M32 18v18M32 24l-14-8M32 24l14-8M32 36l-10 18M32 36l10 18M10 56h44"/></svg>';
const softballIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M18 14c6 8 6 28 0 36M46 14c-6 8-6 28 0 36"/></svg>';
const swimIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="44" cy="20" r="5"/><path d="M14 32l14-8 10 6 8-4"/><path d="M6 44c6-4 10-4 16 0s10 4 16 0 10-4 16 0M6 54c6-4 10-4 16 0s10 4 16 0 10-4 16 0"/></svg>';
const tennisIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="23"/><path d="M14 17c10 6 10 24 0 30M50 17c-10 6-10 24 0 30"/></svg>';
const trackIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="40" cy="11" r="5"/><path d="M38 18l-8 14 10 6-4 16M30 32l-10 4M38 22l10 6M24 54h12"/></svg>';

export const sports=[
  {id:'hockey',name:'Hockey',description:'Force plate, readiness, workload and performance analytics.',icon:hockeyIcon,path:'hockey/',enabled:true,order:1},
  {id:'volleyball',name:'Volleyball',description:'Jump testing, readiness, Kinexon workload and leaderboards.',icon:volleyballIcon,path:'volleyball/',enabled:true,order:2},
  {id:'baseball',name:'Baseball',description:'Speed, strength and force plate testing with Trackman exit and pitch velocity.',icon:baseballIcon,path:'baseball/',enabled:true,order:3},
  {id:'mens-basketball',name:'Men\'s Basketball',description:'Weekly force plate jumps and readiness, approach and standing vertical, court sprint, lane agility, mile run and strength.',icon:basketballIcon,path:'mens-basketball/',enabled:true,order:4},
  {id:'football',name:'Football',description:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength by position group.',icon:footballIcon,path:'football/',enabled:true,order:5},
  {id:'mens-cross-country',name:'Men\'s Cross Country',description:'Weekly force plate jumps and readiness, speed, aerobic and strength testing.',icon:shoeIcon,path:'mens-cross-country/',enabled:true,order:6},
  {id:'mens-golf',name:'Men\'s Golf',description:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:golfIcon,path:'mens-golf/',enabled:true,order:7},
  {id:'mens-soccer',name:'Men\'s Soccer',description:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:soccerIcon,path:'mens-soccer/',enabled:true,order:8},
  {id:'womens-basketball',name:'Women\'s Basketball',description:'Weekly force plate jumps and readiness, approach and standing vertical, court sprint, lane agility, mile run and strength.',icon:basketballIcon,path:'womens-basketball/',enabled:true,order:9},
  {id:'womens-cross-country',name:'Women\'s Cross Country',description:'Weekly force plate jumps and readiness, speed, aerobic and strength testing.',icon:shoeIcon,path:'womens-cross-country/',enabled:true,order:10},
  {id:'womens-golf',name:'Women\'s Golf',description:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:golfIcon,path:'womens-golf/',enabled:true,order:11},
  {id:'gymnastics',name:'Gymnastics',description:'Weekly force plate jumps and readiness, power, speed and strength testing.',icon:gymnasticsIcon,path:'gymnastics/',enabled:true,order:12},
  {id:'womens-soccer',name:'Women\'s Soccer',description:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:soccerIcon,path:'womens-soccer/',enabled:true,order:13},
  {id:'softball',name:'Softball',description:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:softballIcon,path:'softball/',enabled:true,order:14},
  {id:'swimming-diving',name:'Swimming & Diving',description:'Weekly force plate jumps and readiness, power, speed and strength testing by event group.',icon:swimIcon,path:'swimming-diving/',enabled:true,order:15},
  {id:'womens-tennis',name:'Women\'s Tennis',description:'Weekly force plate jumps and readiness, speed, agility, conditioning and strength.',icon:tennisIcon,path:'womens-tennis/',enabled:true,order:16},
  {id:'womens-track-field',name:'Women\'s Track & Field',description:'Weekly force plate jumps and readiness, speed, power and strength testing by event group.',icon:trackIcon,path:'womens-track-field/',enabled:true,order:17}
];

// Coach tools that are not a sport: no athlete data, no sign-in, not part of sport access.
// Built, tested and served exactly like a sport folder.
const plannerIcon='<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="10" width="48" height="36" rx="3"/><path d="M18 38v-6M28 38V28M38 38V23M48 38V18M22 56l4-10M42 56l-4-10"/></svg>';
export const tools=[
  {id:'planner',name:'Program Planner',description:'Lay out a mesocycle, see volume and intensity week to week, and start from 5/3/1, APRE, Dan Baker, Mladen Jovanović and Juggernaut presets.',icon:plannerIcon,path:'planner/',enabled:true,order:1}
];
