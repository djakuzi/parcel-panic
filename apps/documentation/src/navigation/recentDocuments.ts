export type RecentDocument={route:string;title:string};
const key=(base:string)=>'pp:recent:'+base;
export function getRecent(base:string):RecentDocument[]{try{const v=JSON.parse(localStorage.getItem(key(base))||'[]');return Array.isArray(v)?v.filter(x=>typeof x?.route==='string'&&x.route.startsWith(base)&&typeof x.title==='string').slice(0,5):[]}catch{return[]}}
export function recordRecent(base:string,route:string,title:string){if(route===base)return;try{localStorage.setItem(key(base),JSON.stringify([{route,title},...getRecent(base).filter(x=>x.route!==route)].slice(0,5)))}catch{}}
export function clearRecent(base:string){try{localStorage.removeItem(key(base))}catch{}}
