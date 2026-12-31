// Free Feast never uses the voyage's per-click growth counter.
// Values are in model coordinates. A cubic metre weighs 1,000 game grams.
export const ORBIT = 8500;
export const TIERS=[100,430,1250,3100,6000];
// One fruit, one baked treat and one landmark, in any order. Pick three
// different places so a single held scoop never supplies a whole order.
export const orderFor=day=>[
 [2,1,3][day%3],[4,5,6][Math.floor(day/3)%3],[7,8,0][(day*2+Math.floor(day/7))%3]
];
export function updateOrder(s,day){
 if(!s.daysServed)s.daysServed=[];
 if(s.orderDay!==day){
  s.orderDay=day;
  s.orderFound=s.daysServed.includes(day)?orderFor(day):[];
 }
}
export function hunger(){
 return {orderDay:null,orderFound:[],daysServed:[],weight:0,perks:[],tastes:[],burst:0,harvest:0,position:null};
}
export const readyPerks=s=>TIERS.filter(x=>x<=s.harvest).length+(s.daysServed?.length||0)-s.perks.length;
export const boost=(s,type)=>s.perks.filter(k=>type===k).length;
export function learn(s,type){
 if(s.phase!=='island'||readyPerks(s)<1||!['power','swift','reach'].includes(type))return false;
 s.perks.push(type);return true;
}
export function appetite(s){
 const f=Math.min(1,Math.sqrt(s.harvest/ORBIT));
 const scale=1+5.4*f;
 const radius=(.39+1.52*f)*(1+.14*boost(s,'power'))*(s.burst?1.42:1);
 const reach=(5.8+19*f)*(1+.27*boost(s,'reach'));
 return {scale,radius,reach,pace:1+.18*boost(s,'swift')};
}
export function feed(s,hit,flavor,volume,afloat=false){
 if(!Number.isFinite(volume)||volume<=0||!hit||s.phase!=='island')return 0;
 const grams=Math.max(1,Math.round(volume*1000));
 const base=Math.max(1,Math.round(82*Math.sqrt(volume)));
 const energy=afloat?Math.round(base*1.5):base;
 s.hits.push(hit);
 s.weight+=grams;
 if(s.orderDay!==null&&s.orderDay!==undefined&&orderFor(s.orderDay).includes(flavor)&&!s.orderFound.includes(flavor)){
  s.orderFound.push(flavor);
  if(s.orderFound.length===3)s.daysServed.push(s.orderDay);
 }
 s.harvest+=energy;
 if(s.burst)s.burst--;
 else{
  if(!s.tastes.includes(flavor))s.tastes.push(flavor);
  if(s.tastes.length===3){s.tastes=[];s.burst=4;s.sets++}
 }
 s.mass=Math.min(8,s.mass+1);
 return energy;
}
export function validFeast(s){
 if(!s||s.mode!=='roam'||s.ended||s.version!==2||!['island','space','heart'].includes(s.phase))return false;
 if(!['harvest','mass','weight','day','points','bites','burst','sets','earth'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false;
 if(s.mass>8||s.earth>100||s.burst>4||s.harvest>s.points||!['scoop','ribbon'].includes(s.tool))return false;
 if(!Array.isArray(s.perks)||readyPerks(s)<0||s.perks.some(x=>!['power','swift','reach'].includes(x)))return false;
 if(s.position!=null&&(!Array.isArray(s.position)||s.position.length!==4||!s.position.every(v=>Number.isFinite(v)&&Math.abs(v)<100)))return false;
 if(s.daysServed!==undefined&&(!Array.isArray(s.daysServed)||!s.daysServed.every(Number.isSafeInteger)||!Array.isArray(s.orderFound)))return false;
 if(![s.tastes,s.flavors].every(a=>Array.isArray(a)&&a.every(k=>Number.isInteger(k)&&k>=0&&k<9)))return false;
 return Array.isArray(s.hits)&&s.hits.length<5000&&s.hits.every(h=>Array.isArray(h)&&
  /^(?:food\d{1,3}|world)$/.test(h[0])&&(h.length===5||h.length===6&&h[5]===1)&&h[4]>0&&h[4]<=5&&h.slice(1).every(x=>Number.isFinite(x)&&Math.abs(x)<30));
}
