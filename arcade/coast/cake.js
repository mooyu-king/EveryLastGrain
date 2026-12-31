import * as T from './three.module.min.js';
const palettes=[
 ['#eca641','#ffdf88','#fff1c6','#cd5b2e'],
 ['#8a657d','#d0a3d8','#fff2d1','#693965'],
 ['#e36367','#ffa895','#fff0cb','#a82144'],
 ['#ad602b','#f3a94e','#ffe4a4','#893927'],
 ['#4aa393','#91dbc2','#fff5e0','#325444'],
 ['#764132','#b36340','#ffe0ad','#432030'],
 ['#f8ac5e','#ffca8e','#fff4ca','#e04d45'],
 ['#9cbd4c','#d2db77','#fff2ce','#803c22'],
 ['#de752e','#f6bc44','#fff2ad','#9c3f27']
].map(p=>p.map(v=>new T.Color(v)));
const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const hash=(a,b,c)=>((Math.imul(a+11,73856093)^Math.imul(b+41,19349663)^Math.imul(c+12,83492791))>>>0)/4294967296;
export function pastry({id,dims,step=.1,shape='box',flavor=0,skin,profile,breakable=false}){
 const [w,h,d]=dims.map(x=>Math.ceil(x/step));
 const solid=new Uint8Array(w*h*d),surface=skin.map(c=>new T.Color(c)), layers=palettes[flavor];
 const offset=(x,y,z)=>x+w*(y+h*z);
 const inside=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<w&&y<h&&z<d;
 const center=(x,y,z)=>[(x+.5-w/2)*step,(y+.5-h/2)*step,(z+.5-d/2)*step];
 const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
 const sphere=shape==='globe';
 const indexList=[];
 for(let z=0;z<d;z++)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=(x+.5)*2/w-1,dy=(y+.5)*2/h-1,dz=(z+.5)*2/d-1;
  let color=0;
  if(profile){
   color=profile(dx,dy,dz,hash(x,y,z));if(color<0)continue;
  }else if(sphere){
   const r=dx*dx+dy*dy+dz*dz;
   if(r>1||r<.046)continue;
   const land=Math.cos(7*dx+3*dz+Math.sin(7*dy))+Math.sin(9*dz-6*dy+Math.cos(5*dx))+Math.cos(5*dy+dx*2);
   color=Math.abs(dy)>.86?3:land>.5?(land>1.45?2:1):0;
  }else if(shape==='tower'){
   if(dx*dx+dz*dz>Math.pow(.82-.17*dy,2))continue;
   color=Math.floor((dy+1)*2.5)%2;
   if(Math.abs(dx)<.13&&Math.abs((dy+.4)% .56)<.09&&dz>.3)color=2;
  }else if(shape==='cap'){
   const rad=dy>.55||dy<-.66?.98:.77;
   if(dx*dx+dz*dz>rad*rad)continue;
   color=dy<-.68?2:dy>.82||Math.abs(dy-.55)<.08?1:0;
  }else if(shape==='cake'){
   if(dx*dx+dz*dz>1)continue;
   color=dy>.65+.125*Math.sin(10*Math.atan2(dx,dz))||dy<-.74?1:0;
  }else color=dy>.78||dy<-.78?1:0;
  let n=offset(x,y,z);solid[n]=color+1;indexList.push(n);
 }
 const coating=solid.slice();
 let count=indexList.length;
 const stride=w*h;
 const baseY=breakable?indexList.reduce((v,n)=>Math.min(v,Math.floor(n/w)%h),h):0;
 const base=breakable?indexList.filter(n=>Math.floor(n/w)%h===baseY):[];
 const connected=breakable?new Uint8Array(solid.length):null;
 const queue=breakable?new Int32Array(indexList.length):null;
 // A cut across a support carries the disconnected top with it. Replaying
 // a hit tests exactly the same six face connections as a live bite.
 function breakAway(cut){
  if(!breakable)return 0;
  connected.fill(0);
  let read=0,end=0;
  const add=n=>{if(solid[n]&&!connected[n]){connected[n]=1;queue[end++]=n}};
  for(const n of base)add(n);
  while(read<end){
   const n=queue[read++],x=n%w,y=Math.floor(n/w)%h;
   if(x)add(n-1);if(x+1<w)add(n+1);
   if(y)add(n-w);if(y+1<h)add(n+w);
   if(n>=stride)add(n-stride);if(n+stride<solid.length)add(n+stride);
  }
  let extra=0;
  for(const n of indexList){
   if(!solid[n]||connected[n])continue;
   solid[n]=0;cut?.push(n);extra++;
  }
  return extra;
 }
 function geometry(cells,mask){
  const positions=[],colors=[],normals=[],indices=[];
  let vertex=0;
  for(const n of cells){
   if(!mask[n])continue;
   let x=n%w, y=Math.floor(n/w)%h,z=Math.floor(n/(w*h));
   for(let face=0;face<6;face++){
    const normal=directions[face],nx=x+normal[0],ny=y+normal[1],nz=z+normal[2];
    const near=inside(nx,ny,nz)?offset(nx,ny,nz):-1;
    if(near>=0&&mask[near])continue;
    const p=center(x,y,z),axis=face>>1,u=(axis+1)%3,v=(axis+2)%3;
    const exposed=near>=0&&coating[near];
    const t=sphere?Math.hypot(...p)/dims[0]*2:(y+.5)/h;
    const layer=sphere?t*4.7:t*(shape==='boat'?6.7:shape==='tower'?8.4:shape==='block'?4.6:3.4)+.026*Math.sin(x*.45+z*.19);
    const band=layer-Math.floor(layer);
    let c=exposed?layers[band<.16?3:band<.34||band>.9?2:band<.53?1:0]:surface[mask[n]-1];
    const noise=hash(x,y,z);
    const crust=profile?(.92+.135*noise)*(.81+.19*Math.min(1,(y+1)/h*3)): .93+.08*noise;
    const k=exposed?(.72+.32*noise)*(noise<.12?.47:1):crust;
    p[axis]+=normal[axis]*step*.5;
    for(const [du,dv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const q=p.slice();q[u]+=du*step*.5;q[v]+=dv*step*.5;
     positions.push(...q);normals.push(...normal);colors.push(c.r*k,c.g*k,c.b*k);
    }
    if(face%2)indices.push(vertex,vertex+2,vertex+1,vertex,vertex+3,vertex+2);
    else indices.push(vertex,vertex+1,vertex+2,vertex,vertex+2,vertex+3);
    vertex+=4;
   }
  }
  const geo=new T.BufferGeometry();
  for(const [name,array] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
  geo.setIndex(indices);geo.computeBoundingSphere();return geo;
 }
 function rebuild(){
  const geo=geometry(indexList,solid);
  mesh.geometry.dispose();mesh.geometry=geo;mesh.visible=count>0;
 }
 let bonusVolume=0;
 function carve([,px,py,pz,r,ribbon],cut){
  // A blade shears a broad band through the local layer. The scoop leaves a round cavity.
  const rx=ribbon?r*1.85:r,ry=ribbon?r*.44:r,rz=ribbon?r*1.65:r;
  let removed=0;
  for(const n of indexList){
   if(!solid[n])continue;
   const x=(n%w+.5-w/2)*step-px;
   if(Math.abs(x)>rx)continue;
   const y=(Math.floor(n/w)%h+.5-h/2)*step-py;
   const z=(Math.floor(n/(w*h))+.5-d/2)*step-pz;
   if(x*x/(rx*rx)+y*y/(ry*ry)+z*z/(rz*rz)<1){removed++;cut?.push(n);solid[n]=0}
  }
  const extra=removed?breakAway(cut):0;
  bonusVolume=extra*step**3;
  removed+=extra;
  count-=removed;
  return removed;
 }
 // Separate the exact occupied cells. A slice keeps the shell on the old
 // exterior and reveals sponge and filling on both newly exposed sides.
 function lift(hit){
  const taken=[];
  if(!carve(hit,taken))return null;
  const mask=new Uint8Array(solid.length);
  for(const n of taken)mask[n]=coating[n];
  const piece=new T.Mesh(geometry(taken,mask),mesh.material);
  piece.position.copy(mesh.position);piece.quaternion.copy(mesh.quaternion);piece.scale.copy(mesh.scale);
  piece.userData.volume=taken.length*step**3;
  piece.userData.extra=bonusVolume;
  rebuild();
  return piece;
 }
 function sync(hits){
  solid.set(coating);count=indexList.length;
  for(const hit of hits)if(hit[0]===id)carve(hit);
  rebuild();
 }
 // Test support against the same cells used for drawing and replay.
 function supports(x,z){
  const i=Math.floor(w/2+x/step),k=Math.floor(d/2+z/step);
  if(!inside(i,0,k))return false;
  for(let j=h-1;j>=0;j--)if(solid[offset(i,j,k)])return true;
  return false;
 }
 mesh.name=id;
 return {mesh,id,flavor,supports,carve,lift,rebuild,sync,volume:()=>count*step**3,percent:()=>Math.round(100*(1-count/indexList.length))};
}
