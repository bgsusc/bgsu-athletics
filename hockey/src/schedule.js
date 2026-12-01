// BGSU Ice Hockey 2026-27 game schedule (public, from bgsufalcons.com/sports/mens-ice-hockey/schedule).
// Used by the Workload page to mark game days and colour them against GAME bands, and by the
// Kinexon importer to pre-select "Game" on a game date. Update this list when the schedule changes.
// at: 'Home' | 'Away' | 'Neutral'.
export const GAMES = [
  ['2026-10-02','Away','Michigan'],['2026-10-03','Home','Michigan'],
  ['2026-10-09','Neutral','Sacred Heart'],['2026-10-10','Neutral','UConn'],
  ['2026-10-16','Home','Niagara'],['2026-10-17','Home','Niagara'],
  ['2026-10-23','Away','Lake Superior State'],['2026-10-24','Away','Lake Superior State'],
  ['2026-11-06','Home','Bemidji State'],['2026-11-07','Home','Bemidji State'],
  ['2026-11-13','Away','Northern Michigan'],['2026-11-14','Away','Northern Michigan'],
  ['2026-11-20','Home','Augustana'],['2026-11-21','Home','Augustana'],
  ['2026-11-24','Away','Notre Dame'],['2026-11-27','Home','Maryville'],
  ['2026-12-04','Away','Minnesota State'],['2026-12-05','Away','Minnesota State'],
  ['2026-12-11','Home','Ferris State'],['2026-12-12','Home','Ferris State'],
  ['2026-12-28','Away','USA Hockey NTDP'],
  ['2027-01-01','Home','Denver'],['2027-01-02','Home','Denver'],
  ['2027-01-08','Home','Lake Superior State'],['2027-01-09','Home','Lake Superior State'],
  ['2027-01-15','Away','Bemidji State'],['2027-01-16','Away','Bemidji State'],
  ['2027-01-22','Home','Minnesota State'],['2027-01-23','Home','Minnesota State'],
  ['2027-02-05','Home','Northern Michigan'],['2027-02-06','Home','Northern Michigan'],
  ['2027-02-12','Away','Augustana'],['2027-02-13','Away','Augustana'],
  ['2027-02-19','Home','Michigan Tech'],['2027-02-20','Home','Michigan Tech'],
  ['2027-02-26','Away','Ferris State'],['2027-02-27','Away','Ferris State'],
  ['2027-03-05','Neutral','CCHA Quarterfinals'],['2027-03-06','Neutral','CCHA Quarterfinals'],
  ['2027-03-13','Neutral','CCHA Semifinals'],['2027-03-19','Neutral','CCHA Championship'],
].map(([date,at,opponent])=>({date,at,opponent}));

const BY_DATE=new Map(GAMES.map(g=>[g.date,g]));

// The scheduled game on an ISO date, or null.
export function gameOn(date){ return BY_DATE.get(date)||null; }

// "vs Augustana" (home), "@ Notre Dame" (away), "Sacred Heart (N)" (neutral).
export function gameLabel(g){
  if(!g) return '';
  return g.at==='Home'?`vs ${g.opponent}`:g.at==='Away'?`@ ${g.opponent}`:`${g.opponent} (N)`;
}
