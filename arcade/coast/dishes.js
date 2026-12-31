import {pastry} from './cake.js';

// The frosting is the outer skin of the same volume the player can dig into.
// All profiles are evaluated once, in normalized local coordinates.
const cream='#fff4ca',meringue='#fffbee',berry='#e7264b',choc='#602e2c',blue='#146986',gold='#ffb530',mint='#54d6b1';
const disk=(x,y,r)=>x*x+y*y<r*r;
function tug(x,y,z,n){
 const h=(y+1)*2,ax=Math.abs(x),az=Math.abs(z);
 const w=.98-Math.pow(ax,5)*.87;
 // Hull, chocolate keel, meringue wake, taffy trim and brass portholes
 if(h<1.48&&ax<.86+h*.095&&az<w*(.67+Math.min(1,h*.92)*.33)){
  if(h<.23)return 4;
  if(h<.37||h>1.34)return 1;
  if(h>1.22)return 5;
  if(az>.62){
   for(const u of [-.59,-.28,.03,.34,.65]){
    const r=Math.hypot((x-u)*3.25,h-.85);
    if(r<.155)return (h>.88&&x<u)?1:3;
    if(r<.247)return 5;
   }
  }
  return h<.51?7:0;
 }
 // Pastry deck and a frosting-topped wheelhouse
 if(h<1.62&&h>=1.46&&az<w*.98&&ax<.99)return h<1.56?4:1;
 if(h<1.5)return -1;
 if(Math.abs(x-.055)<.39&&az<.71&&h<2.86){
  if(h<1.83)return 6;
  if(h>2.07&&h<2.63&&Math.abs(x-.055)<.345&&az<.71&&
    Math.abs((x+.515)%.234-.117)<.088)return h>2.47?6:3;
  return 1;
 }
 if(h>=2.79&&h<3.08&&Math.abs(x-.055)<.45&&az<.78)return h>2.98?1:0;
 if(h>=3.02&&h<3.94&&disk((x-.21)*3.25,z*1.23,h>3.77?.39:.304))return h>3.77?4:h>3.31&&h<3.56?1:0;
 if(h>1.6&&h<2.05&&Math.abs(x+.68)<.147&&az<.49)return h>1.92?5:4;
 if(h>1.6&&h<2.2&&Math.abs(x-.69)<.06&&az<.13)return 5;
 if(h>1.58&&h<2.27&&Math.abs(x-.06)<.36&&az<.85&&az>.686){
  const a=Math.atan2(h-1.93,(x-.055)*3.25);
  const r=Math.hypot(h-1.93,(x-.055)*3.25);
  if(r>.14&&r<.36)return Math.cos(a*4)>0?0:1;
 }
 return -1;
}
function muffin(x,y,z,n){
 const r=Math.hypot(x,z),a=Math.atan2(x,z);
 if(y<-.04){
  if(r>.882+y*.22+.044*Math.cos(19*a))return -1;
  return Math.cos(19*a)>0?0:1;
 }
 if(y<.67&&r<(1-Math.pow((y-.04)/.71,2))*(.955+.052*Math.sin(8*a-y*15))){
  if(n<.062)return n<.022?3:n<.041?5:4;
  return Math.sin(a*8-y*16)>.75?1:2;
 }
 if(disk(r,(y-.764)*1.42,.301))return n<.075?5:3;
 if(y>.84&&r<.1)return 4;
 return -1;
}
function cottage(x,y,z,n){
 const a=Math.abs(x),b=Math.abs(z);
 if(y<.23&&b<.82&&a<.84){
  if(y<-.87||y>.12)return 1;
  if(a<.19&&y<-.33+.13*Math.sqrt(Math.max(0,1-25*x*x)))return 3;
  if(Math.abs(a-.53)<.172&&Math.abs(y+.35)<.18)return Math.abs(a-.53)<.044||Math.abs(y+.35)<.043?1:4;
  return y<-.75?3:0;
 }
 if(y>=.08&&y<.97-.83*a&&b<.96){
  if(y>.8-.83*a)return Math.sin(26*z)>-.74?2:3;
  if(b>.84)return n<.045?4:1;
  return 2;
 }
 if(y<.91&&Math.abs(x-.51)<.11&&Math.abs(z+.18)<.119)return 3;
 return -1;
}
function fir(x,y,z,n){
 const r=Math.hypot(x,z);
 if(y<-.55)return r<.19?2:-1;
 const q=(y+.55)*1.95;
 if(r>1-.23*Math.floor(q)-.46*(q%1)||y>.95)return -1;
 return n<.012?3:q%1<.145?1:0;
}
function gateau(x,y,z,n){
 const r=Math.hypot(x,z),a=Math.atan2(z,x);
 if(y>.81){
  if(y<.93&&r>.72&&r<.934)return Math.sin(a*14)>.12?2:1;
  return -1;
 }
 if(r>.985)return -1;
 if(y>.737||y>.566+.15*Math.sin(13*a)+.06*Math.cos(a*22)||Math.abs(y+.18)<.075)return n<.032?3:1;
 if(y<-.91)return 3;
 return y<-.24?0:2;
}
function fruit(x,y,z,n){
 const r=Math.hypot(x,z);
 if(y>.54&&y<.91&&r<.57+.22*Math.cos(Math.atan2(x,z)*6))return 2;
 return r*r+y*y*1.35<.83+.39*y?n<.097?1:0:-1;
}
const recipes={
 boat:[tug,[berry,cream,'#002c4a','#117896','#13304d',gold,'#52ced7','#bc1036']],
 bun:[muffin,['#f39c52','#ffd178','#fff3db','#f12b58',mint,gold]],
 hut:[cottage,['#f7b554',cream,berry,choc,blue]],
 pine:[fir,['#149478','#8fe3ae',choc,berry]],
 cake:[gateau,[choc,meringue,'#f47283','#f3be55']],
 fruit:[fruit,[berry,cream,'#57c341']]
};
export function buffet(root){
 const dishes=[],objects=[],floor=.66,tiles=[],treats=[];
 function add(x,z,dims,shape,flavor,step,spin=0,tint){
  const [profile,defaults]=recipes[shape]||[];
  const ground=(a,b,c,n)=>{
   if(b<.61)return b<-.42?0:2;
   if(z===7.68&&x===0){
    const stripe=Math.floor((c+1)*24);
    if(stripe%6===0)return 3;
    if(Math.abs(a)>.91||Math.abs(a)<.035)return 4;
    return Math.floor(stripe/6)%2?2:1;
   }
   if(n<.018)return 4;
   if(n<.09)return 3;
   return Math.sin(a*12+c*6)+Math.cos(c*16+a*2)<-.86?2:1;
  };
  const item=pastry({breakable:shape!=='block',id:'food'+dishes.length,dims,shape,flavor,step,profile:shape==='block'?ground:profile,skin:tint||defaults});
  const obj=item.mesh;
  obj.position.set(x,shape==='block'?floor-dims[1]/2:floor+dims[1]/2,z);
  obj.rotation.y=spin;
  obj.userData={item,action:'graze',flavor,kind:shape};
  obj.castShadow=shape!=='block';obj.receiveShadow=true;
  if(shape==='block')tiles.push(obj);
  else{
   const rx=dims[0]*(shape==='pine'?.092:.31),rz=dims[2]*(shape==='pine'?.092:.31);
   const probes=[[0,0],[rx,0],[-rx,0],[0,rz],[0,-rz]].map(([a,b])=>[
    x+a*Math.cos(spin)+b*Math.sin(spin),z+b*Math.cos(spin)-a*Math.sin(spin)
   ]);
   treats.push({obj,probes,y:obj.position.y,drop:0});
  }
  root.add(obj);dishes.push(item);objects.push(obj);
 }
 add(0,3.8,[6.5,4,2.5],'boat',2,.073,-.13);
 add(-4.7,4.3,[3,3.4,3],'bun',4,.094,.1,['#48b89a','#9ff5be','#ccffdd',berry,mint,gold]);
 add(4.8,4.8,[3.3,3.3,3.3],'cake',5,.1);
 add(-2.9,6.55,[1,1.19,1],'fruit',2,.056);
 add(2.45,6.46,[1.14,1.37,1.14],'fruit',1,.06,0,['#6946bb','#e9ceff','#8ebc4b']);
 add(-4.1,8.81,[2,2.25,2],'bun',0,.09);
 add(4.1,8.88,[2.1,2.25,2.1],'bun',6,.09);
 for(let i=0;i<2;i++){
  const side=i?1:-1;
  add(side*7.46,1.1,[4.3,4.9,4.5],'hut',i?6:8,.14,side*-.62);
  add(side*8.7,5.5,[2.78,5.6,2.78],'pine',7,.148);
  add(side*3.7,-3.35,[4.6,5.1,4.5],'hut',i?0:5,.141,side*-.3,i?[mint,cream,'#9950ae',choc,blue]:undefined);
  add(side*7.8,-4.5,[2.53,6.6,2.53],'pine',7,.132);
  add(side*9,-8.8,[3.22,4.2,3.22],'bun',1,.15,0,['#7959ad','#c297ed','#ff93ca',berry,mint,cream]);
  add(side*3.5,-8.3,[3.52,7.6,3.52],'pine',7,.146);
  add(side*8.1,9.3,[3.3,2.55,3.3],'cake',4,.138,0,[mint,cream,'#8ce58b',gold]);
  for(let k=0;k<5;k++)add(side*(1.02+k*.14),.4-k*1.67,[.96,1.12,.96],'fruit',2,.079);
 }
 add(0,-8.96,[4.4,9,4.4],'cake',8,.146,0,['#f4a832',meringue,'#e43450','#ffca58']);
 // Nine independently edible slabs keep the mesh update local to the bite.
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  const pier=z===1&&x===0;
  const topping=pier?[choc,'#e89d4a','#f8bc67','#c27a3f',cream]:[choc,(x+z)%2?'#acd866':'#92cb5b','#86c051','#c0df78','#fff7bc'];
  add(x*7.68,z*7.68,[7.68,.96,7.68],'block',pier?3:(x+z+3)%5,.16,0,topping);
  const base=objects.at(-1);base.name=pier?'wafer':'meadow';
 }
 // Check the centre and rim of each base whenever a wafer slab changes.
 // Lost supports are derived from the cut list, so undo needs no physics log.
 function settle(reset=false){
  let released=0;
  for(const dish of treats){
   const {obj,probes,y}=dish;
   if(!reset&&(!obj.visible||obj.userData.afloat))continue;
   const afloat=!probes.some(([x,z])=>tiles.some(t=>t.userData.item.supports(x-t.position.x,z-t.position.z)));
   obj.userData.afloat=afloat;
   if(afloat)released++;
   dish.drop=reset?1:0;
   obj.position.y=y-(reset&&afloat?1.23:0);
  }
  return released;
 }
 function float(dt,time,quiet){
  for(const dish of treats){
   const {obj,y}=dish;
   if(!obj.visible||!obj.userData.afloat)continue;
   const t=dish.drop=quiet?1:Math.min(1,dish.drop+dt);
   // Free fall to the water, then a damped rebound and a small swell.
   const a=t-.4;
   const depth=t<.4?1.23*(t/.4)**2:1.23+(quiet?0:.21*Math.sin(19*a)*Math.exp(-6*a)+.055*Math.sin(time*2+obj.position.z)*Math.min(1,3*a));
   obj.position.y=y-depth;
  }
 }
 function restore(hits){
  for(const b of dishes){
   const a=hits.filter(h=>h[0]===b.id);
   if(a.length||!b.mesh.geometry.attributes.position||b.mesh.userData.dirty)b.sync(a);
   b.mesh.userData.dirty=!!a.length;
  }
  settle(true);
 }
 return {objects,restore,settle,float};
}
