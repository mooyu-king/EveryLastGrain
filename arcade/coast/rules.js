import {hunger,feed,ORBIT,appetite} from './roam.js';
// All scoring and route changes are independent of render timing and device speed.
export const MAX_BITES = 12;
export const RUSH_MS = 90000;
export const MOVES = ['graze','orbit','eat','post','cross','gulp','crust','light','whole','tower','globe','heart'];
export const FLAVORS = [
 ['Lemon sponge','#ffcc45'], ['Blueberry cream','#8385db'], ['Strawberry jam','#ec4969'],
 ['Salted caramel','#e99945'], ['Mint chip','#4ec9a7'], ['Cocoa swirl','#aa6948'],
 ['Peach mousse','#ff9777'], ['Pistachio','#abc94b'], ['Honeycomb','#ffac16']
];
// Each chart records the number of bites needed to peel the high and low crusts.
export const CHARTS = [
 ['High Window',1,4],['Tide Cellar',5,1],['Glass Lookout',2,5],
 ['Sunken Bell',6,2],['Flour Mill',3,5],['Coral Cave',7,3],['Moon Balcony',3,7],
];
export const dayUTC = (now=Date.now()) => Math.floor(now/86400000);
export const dateLabel = d => new Date(d*86400000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
// Same chart for everyone on a date. Swap the entrances on alternate weeks.
export function chart(d){
 const [name,a,b]=CHARTS[((d+3)%7+7)%7];
 const week=Math.floor((d-20815)/7);
 const flip=(week&1)===1;
 const shift=Math.abs(Math.floor(week/2))%3;
 const high=flip?b:a,low=flip?a:b;
 const extra=Math.min(7-Math.max(high,low),shift);
 return [name,high+extra,low+extra];
}
export function crewLeg(phase){
 if(phase==='snack')return 0;
 if(['posts','fork','gate','beacon'].includes(phase))return 1;
 return ['feast','tower'].includes(phase)?2:3;
}
export const helm=s=>crewLeg(s.phase)%(s.crew||1);
export const canSlice=s=>s.mass>=3&&['snack','island','tower','space'].includes(s.phase);
export function switchTool(s){
 if(!canSlice(s)||s.ended)return false;
 s.tool=s.tool==='ribbon'?'scoop':'ribbon';
 return true;
}
export const par = d => Math.min(3+chart(d)[1],4+chart(d)[2]);
export const challengeVerb = (day,score) => score===par(day)?'Match':'Beat';
export const shareCode = (day,bites) => 'bay1-'+day+'-'+bites;
export function invite(code,today=dayUTC()){
 const match=/^bay1-(\d{5})-(\d{1,2})$/.exec(code);
 if(!match)return null;
 const day=Number(match[1]),score=Number(match[2]);
 return day<=today&&day>=today-6&&score<=MAX_BITES&&(score===0||score>=par(day))?{day,score}:null;
}
export function fresh(mode='voyage',day=dayUTC(),crew=2){
 if(mode==='relay'&&![2,3,4].includes(crew))throw RangeError('Crew size');
 return {version:2,day,mode,tool:'scoop',...(mode==='relay'?{crew,turns:Array(crew).fill(0)}:{}),...(mode==='roam'?hunger():{}),phase:mode==='roam'?'island':mode==='daily'?'posts':'snack',mass:0,points:0,bites:0,posts:0,route:null,
  flight:[],sets:0,left:0,tower:0,perfect:0,hits:[],eaten:[],flavors:[],earth:0,remaining:RUSH_MS,ended:'',assist:false};
}
export function checkSave(s){
 return !!(s&&s.version===2&&s.mode==='voyage'&&['snack','posts','fork','gate','beacon','feast','tower','space','heart'].includes(s.phase)
  && !s.ended && ['points','mass','bites','posts','left','earth','day','tower','perfect','sets'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)
  && (s.tool===undefined||['scoop','ribbon'].includes(s.tool))&&s.mass<=8&&s.posts<=3&&s.left<=7&&s.earth<=100&&s.tower<=100&&((s.phase==='gate')===(s.left>0))&&[null,'high','low'].includes(s.route)
  &&Array.isArray(s.hits)&&s.hits.length<500&&s.hits.every(h=>Array.isArray(h)&&['cap','loaf','rose','mint','blue','tower','world'].includes(h[0])&&(h.length===5||(h.length===6&&h[5]===1))&&h.slice(1).every(v=>Number.isFinite(v)&&Math.abs(v)<15)&&h[4]>0&&h[4]<12)
  &&Array.isArray(s.flight)&&s.flight.length<3&&s.flight.every(k=>['House','Tree','Boat'].includes(k))
  &&Array.isArray(s.eaten)&&s.eaten.every(x=>typeof x==='string')&&Array.isArray(s.flavors)&&s.flavors.every(i=>Number.isInteger(i)&&i>=0&&i<FLAVORS.length));
}
export const size = s => s.phase==='island'?Math.round(appetite(s).scale*10)/10:s.phase==='heart'?4800:s.phase==='space'?1200+s.earth*30:s.phase==='tower'?70+s.tower:s.phase==='feast'?14+s.eaten.length*5:
 Math.round((1+Math.min(8,s.mass)*0.19+(s.posts===3?1:0)+(s.route==='low'?4:0))*10)/10;
export function toll(s,route){
 const a=s.mode==='daily'?chart(s.day):['',3,4];
 return a[route==='high'?1:2];
}
export function star(s){
 // The order of the weak spots changes with the date.
 const seed=s.day*17+(s.route==='low'?31:0);
 return ((seed%6)+(s.left-1)*[1,5,2,4][Math.floor(seed/7)%4])%6;
}
// Infer the first tool change on each structure from its cuts. Undo and old saves
// reproduce the same one-time bonus without a separate achievement flag.
export function toolBonus(s,hit){
 if(!hit||!['tower','world'].includes(hit[0]))return 0;
 const previous=s.hits.filter(h=>h[0]===hit[0]);
 return previous.length&&previous.every(h=>h[5]!==hit[5])?250:0;
}
export function act(s,kind,id,flavor,hit,percent,extra,afloat){
 if(s.ended||!MOVES.includes(kind))return false;
 const daily=s.mode==='daily',player=helm(s);
 let points=0;
 switch(kind){
  case 'graze':
   if(s.mode!=='roam'||!(points=feed(s,hit,flavor,percent,afloat)))return false;
   break;
  case 'orbit':
   if(s.phase!=='island'||s.mode!=='roam'||s.harvest<ORBIT)return false;
   s.phase='space';return true;
  case 'eat':
   if(s.phase!=='snack'||!hit)return false;
   s.hits.push(hit);
   s.mass++;
   points=25;
   if(s.phase==='snack'&&s.mass>=8)s.phase='posts';
   break;
  case 'post':
   if(s.phase!=='posts'||![1,2].includes(id)||(s.posts&id))return false;
   s.posts|=id;
   if(s.posts===3)s.phase='fork';
   points=80; break;
  case 'cross':
  case 'gulp':
   if(s.phase!=='fork')return false;
   s.route=kind==='cross'?'high':'low';
   s.left=toll(s,s.route);s.phase='gate';
   points=kind==='cross'?0:140;break;
  case 'crust':
   if(s.phase!=='gate'||!s.left)return false;
   if(id===star(s)){s.perfect++;points=155}
   else if(daily){s.bites++;points=25}
   else points=65;
   if(!--s.left)s.phase='beacon';
   break;
  case 'light':
   if(s.phase!=='beacon')return false;
   if(daily)s.ended='won';else s.phase='feast';
   points=350;break;
  case 'whole':{
   if(s.phase!=='feast'||typeof id!=='string'||s.eaten.includes(id))return false;
   s.eaten.push(id);points=200;
   const group=id.startsWith('cottage')?'House':['skiff','yacht'].includes(id)?'Boat':'Tree';
   if(s.flight.includes(group))s.flight=[];
   s.flight.push(group);
   if(s.flight.length===3){s.sets++;s.flight=[];points+=500}
   if(s.eaten.length>=10)s.phase='tower';
   break;
  }
  case 'tower':
   if(s.phase!=='tower'||!hit||!Number.isInteger(percent)||percent<s.tower||percent>100)return false;
   points=12*(percent-s.tower)+toolBonus(s,hit);s.hits.push(hit);s.tower=percent;
   if(s.tower>=55)s.phase='space';
   break;
  case 'globe':
   if(s.phase!=='space'||!hit||!Number.isInteger(percent)||percent<s.earth||percent>100)return false;
   points=35*(percent-s.earth)+toolBonus(s,hit);s.hits.push(hit);s.earth=percent;
   if(s.earth>=70)s.phase='heart';
   break;
  case 'heart':
   if(s.phase!=='heart')return false;
   s.ended='won';points=1000+(s.mode==='rush'?Math.floor(s.remaining/1000)*10:0);break;
 }
 if(kind!=='cross')s.bites++;
 if(daily&&s.bites>=MAX_BITES&&!s.ended){s.bites=MAX_BITES;s.ended='spent'}
 if(Number.isInteger(flavor)&&FLAVORS[flavor]&&!s.flavors.includes(flavor))s.flavors.push(flavor);
 if(s.mode==='relay')s.turns[player]+=points;
 s.points+=points;return true;
}
export function validBook(o){
 const sensible=n=>Number.isSafeInteger(n)&&n>=0;
 const score=n=>sensible(n)&&n<=MAX_BITES;
 return !!(o&&typeof o==='object'&&o.daily&&typeof o.daily==='object'&&!Array.isArray(o.daily)
  &&Object.values(o.daily).every(v=>v&&sensible(v.attempts)&&score(v.first)&&(v.best==null||score(v.best)))
  &&Array.isArray(o.discoveries)&&o.discoveries.every(n=>sensible(n)&&n<FLAVORS.length)
  &&sensible(o.rush??0)&&sensible(o.voyages??0));
}
export function logScore(log,s){
 const days=log.daily;
 log.discoveries=[...new Set([...log.discoveries,...s.flavors])];
 if(s.mode==='daily'&&!s.assist&&s.ended){
  const entry=days[s.day]??={first:s.ended==='won'?s.bites:0,attempts:0};
  entry.attempts++;
  if(s.ended==='won')entry.best=Math.min(entry.best||Infinity,s.bites);
 }else if(s.mode==='rush'&&s.ended)log.rush=Math.max(log.rush||0,s.points);
 else if(s.mode==='roam'&&s.ended==='won')log.feasts=(log.feasts||0)+1;
 else if(s.mode==='voyage'&&s.ended==='won')log.voyages=(log.voyages||0)+1;
 return log;
}
export function medal(log,day){
 const monday=day-((day+3)%7);
 return Array.from({length:7},(_,i)=>!!log.daily[monday+i]?.best).filter(Boolean).length;
}

// Imported saves contain the current voyage only. No scripts, links or account data.
export function parseVoyage(text){
 if(typeof text!=='string'||text.length>96000)return null;
 let file;
 try{file=JSON.parse(text)}catch{return null}
 const s=file?.voyage;
 if(file?.format!=='crumb-coast-1'||!checkSave(s)||s.day<1||s.day>100000||s.points>1000000||s.bites>550)return null;
 const phase=['snack','posts','fork','gate','beacon','feast','tower','space','heart'].indexOf(s.phase);
 if(phase===0?s.mass>=8:s.mass!==8)return null;
 if(phase===0?s.posts!==0:phase===1?s.posts===3:s.posts!==3)return null;
 if((phase>=3)!==Boolean(s.route)||s.left>toll(s,s.route))return null;
 if(s.eaten.length>10||new Set(s.eaten).size!==s.eaten.length||s.eaten.some(k=>!/^(?:cottage[0-5]|palm-?1-[0-3]|hedge-?1|yacht|skiff)$/.test(k)))return null;
 if(phase<5?s.eaten.length!==0:phase===5?s.eaten.length>=10:s.eaten.length!==10)return null;
 if((phase>=7)!==(s.tower>=55)||(phase>=8)!==(s.earth>=70))return null;
 if((phase<6&&s.tower)||(phase<7&&s.earth))return null;
 if(s.hits.some(([id],i)=>i<s.mass?['world','tower'].includes(id):id==='world'?phase<7:id!=='tower'||phase<6))return null;
 if(s.mass>s.hits.length||s.hits.some(h=>h[4]>3))return null;
 const clean=fresh('voyage',s.day);
 for(const k of ['phase','points','bites','mass','posts','left','perfect','tower','earth','route','eaten','flight','sets','flavors','hits'])clean[k]=s[k];
 clean.tool=s.tool||'scoop';
 return clean;
}
