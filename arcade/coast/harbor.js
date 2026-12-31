import * as T from './three.module.min.js';
import {buffet} from './dishes.js';
import {feeding} from './feeding.js';
import {appetite} from './roam.js';
import {pastry} from './cake.js';
import {star,canSlice} from './rules.js';
const PI=Math.PI, TAU=PI*2, V=T.Vector3, clamp=T.MathUtils.clamp;
const gold='#ffc237',cherry='#ed4934',slate='#1f4059',cream='#fff6dc',cedar='#a75730',wood='#df944f',moss='#78b937';
const mat=new T.MeshLambertMaterial({vertexColors:true});
const unit=new T.BoxGeometry(),dot=new T.SphereGeometry(1,14,9);
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
function part(p,geo,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.userData.paint=c;p.add(o);return o;
}
const box=(p,x,y,z,w,h,d,c)=>part(p,unit,c,x,y,z,w,h,d);
const ball=(p,x,y,z,w,h,d,c)=>part(p,dot,c,x,y,z,w,h,d);
const cyl=(p,x,y,z,t,b,h,c,n=20)=>part(p,new T.CylinderGeometry(t,b,h,n),c,x,y,z);
function pipe(p,a,b,r,c){
 const av=new V(...a),bv=new V(...b),v=bv.clone().sub(av),m=bv.add(av).multiplyScalar(.5);
 const o=cyl(p,m.x,m.y,m.z,r,r,v.length(),c,8);
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o;
}
function ring(p,x,y,z,r,s,c){
 const t=part(p,new T.TorusGeometry(r,s,8,32),c,x,y,z);t.rotation.x=PI/2;return t;
}
// Batch small painted details once so each independently edible prop costs one draw.
function bake(g){
 const pos=[],norm=[],col=[],idx=[];
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert(),tmp=new V(),m=new T.Matrix4(),nm=new T.Matrix3();
 g.traverse(o=>{
  if(o.userData.paint===undefined)return;
  const {position,normal}=o.geometry.attributes;
  const start=pos.length/3,color=new T.Color(o.userData.paint);
  m.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(m);
  for(let i=0;i<position.count;i++){
   tmp.fromBufferAttribute(position,i).applyMatrix4(m);pos.push(tmp.x,tmp.y,tmp.z);
   tmp.fromBufferAttribute(normal,i).applyMatrix3(nm);norm.push(tmp.x,tmp.y,tmp.z);
   col.push(color.r,color.g,color.b);
  }
  if(o.geometry.index)for(const i of o.geometry.index.array)idx.push(start+i);
  else for(let i=0;i<position.count;i++)idx.push(start+i);
  if(o.geometry!==unit&&o.geometry!==dot)o.geometry.dispose();
 });
 g.clear();
 const geo=new T.BufferGeometry();
 for(const [key,arr] of [['position',pos],['normal',norm],['color',col]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3));
 geo.setIndex(idx);const o=new T.Mesh(geo,mat);o.castShadow=true;o.receiveShadow=true;g.add(o);return g;
}
function bush(p,x,y,z,r){
 ball(p,x,y,z,r,.85*r,r,'#459756');
 for(let i=0;i<4;i++){
  const a=i*TAU/4;
  ball(p,x+Math.sin(a)*.54*r,y+.38*r,z+Math.cos(a)*.54*r,r*.66,r*.63,r*.7,i%2?moss:'#97cb42');
  ball(p,x+Math.sin(a)*r,y+.71*r,z+Math.cos(a)*r,.1*r,.12*r,.1*r,i%2?cream:gold);
 }
}

function pine(p,x,y,z,h){
 cyl(p,x,y+h*.23,z,.09,.14,h*.48,cedar);
 for(let i=0;i<3;i++)cyl(p,x,y+h*(.42+.18*i),z,.03,(.3-.05*i)*h,.55*h,['#187766','#2aa671','#69bd53'][i],9);
}
function house(p,w,c,roof){
 const h=w*.81,z=w*.41;
 box(p,0,h/2,0,w,h,2*z,c);
 box(p,0,.09,0,w+.08,.18,2*z+.08,cedar);
 for(let i=-1;i<2;i+=2){
  box(p,i*w*.275,h*1.19,0,w*.72,.14,w*.96,roof).rotation.z=-i*.57;
  for(let j=0;j<7;j++)box(p,i*w*.275,h*1.19+.07,w*(j-3)*.145,w*.71,.03,.045,roof).rotation.z=-i*.57;
  box(p,i*w*.31,h*.54,z,.22*w,.29*w,.08,cream);
  box(p,i*w*.31,h*.54,z+.045,.17*w,.225*w,.045,slate);
  box(p,i*w*.31,h*.54,z+.09,.025,.24*w,.04,cream);
  box(p,i*w*.31,h*.54,z+.09,.18*w,.025,.04,cream);
  box(p,i*w*.31,h*.36,z+.1,.25*w,.09,.18,cedar);
 }
 for(let i=0;i<14;i++)box(p,0,h+.02+i*w*.022,0,(1-i/14)*w,w*.03,2*z,c);
 cyl(p,0,h*1.4,0,.07,.07,.96*w,roof).rotation.x=PI/2;
 box(p,w*.27,h*1.28,-w*.16,.14*w,.43*w,.15*w,cream);
 box(p,w*.27,h*1.51,-w*.16,.18*w,.08*w,.19*w,roof);
 box(p,0,h*.34,z+.01,w*.23,h*.69,.09,slate);
 ball(p,.075*w,h*.38,z+.074,.04,.04,.04,gold);
}
function sail(p,scale,c){
 const g=group(p);g.scale.setScalar(scale);
 cyl(g,0,0,0,1.2,.8,.43,c,12).scale.z=.42;
 cyl(g,0,.19,0,1.23,1.23,.09,cream,12).scale.z=.42;
 pipe(g,[0,0,0],[0,2.5,0],.044,cedar);
 for(const i of [-1,1]){
  const shape=new T.Shape();shape.moveTo(i*.08,.45);shape.lineTo(i*.08,i===1?2.37:1.96);shape.quadraticCurveTo(i*.7,1.37,i*1.03,.51);
  const geo=new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:false});
  part(g,geo,i===1?cream:gold,0,0,0);
 }
 box(g,.21,2.48,0,.46,.23,.04,cherry);
}
function beacon(g){
 const colors=[cream,cherry,cream,cherry,cream];
 for(let i=0;i<5;i++)cyl(g,0,.72+1.44*i,0,1.68-.135*i,1.815-.135*i,1.45,colors[i],36);
 for(const a of [0,1.57,-1.57,3.14]){
  const pane=group(g);pane.rotation.y=a;
  for(let j=0;j<3;j++){
   const y=1.99+j*1.9,z=1.81-y*.094;
   box(pane,0,y,z,.51,.74,.16,slate);
   box(pane,0,y,z+.09,.37,.57,.08,'#76c9dc');
   box(pane,0,y,z+.14,.05,.64,.04,cream);
   box(pane,0,y,z+.14,.4,.06,.04,cream);
  }
 }
 cyl(g,0,.16,0,1.93,2.1,.32,slate);
 cyl(g,0,7.2,0,1.57,1.27,.35,slate);
 cyl(g,0,7.43,0,1.57,1.57,.14,cream);
 for(let i=0;i<18;i++){
  const a=i*TAU/18,x=Math.sin(a),z=Math.cos(a);
  cyl(g,1.47*x,7.78,1.47*z,.032,.032,.73,slate,7);
  if(!(i%2))cyl(g,x*.93,8.23,z*.93,.074,.074,1.6,slate,8);
 }
 ring(g,0,8.13,0,1.47,.055,slate);ring(g,0,7.82,0,1.47,.032,slate);
 cyl(g,0,8.23,0,.9,.9,1.55,'#ffbf33',18);
 cyl(g,0,8.3,0,.916,.916,.81,'#fff2a0',18);
 cyl(g,0,9.05,0,1.22,1.28,.18,slate);
 cyl(g,0,9.53,0,.11,1.36,.88,cherry);
 ball(g,0,10,0,.18,.18,.18,gold);cyl(g,0,10.48,0,.035,.035,1.05,slate);
 box(g,.49,10.72,0,.99,.52,.042,cherry);box(g,.49,10.75,.023,1,.1,.044,cream);
}
function berry(g,r){
 ball(g,0,0,0,r,r*1.09,r,'#f52e44');
 for(let i=0;i<3;i++)for(let j=0;j<8;j++){
  const a=(j+i*.5)*PI/4;const y=(i-1)*.52;
  ball(g,Math.cos(a)*r*(1-y*y*.45),y*r,Math.sin(a)*r*(1-y*y*.45),r*.04,r*.088,r*.04,'#ffdc6b');
 }
 for(let i=0;i<6;i++){
  const leaf=group(g);leaf.rotation.y=i*PI/3;
  ball(leaf,.37*r,.97*r,0,.51*r,.136*r,.24*r,'#6cc544').rotation.z=-.22;
 }
 cyl(g,0,1.2*r,0,.075*r,.1*r,.4*r,'#39733b',8).rotation.z=-.18;
}
function crab(g){
 // A little hermit crab with a spiral shell, antennae and two pincers.
 ball(g,-.12,.42,-.1,.56,.49,.44,'#ff892f');
 for(let k=0;k<27;k++){
  const a=k*.45,r=.31-k*.009;
  ball(g,-.22+r*Math.cos(a),.54+r*Math.sin(a),.235,.045,.05,.04,'#ffe8ad');
 }
 ball(g,.12,.24,.29,.46,.29,.31,'#ff5432');
 for(const i of [-1,1]){
  for(let j=0;j<3;j++)pipe(g,[i*.28,.21,j*.17],[i*(.68-j*.047),.03,.15+j*.18],.071,'#ea4434');
  ball(g,i*.67,.32,.59,.18,.15,.16,'#fb5234');
  ball(g,i*.73,.45,.62,.091,.13,.092,'#ef3b24').rotation.z=i*.61;
  ball(g,i*.59,.435,.64,.08,.096,.078,'#ff6734');
  cyl(g,i*.176+.12,.5,.48,.04,.052,.24,cherry);
  ball(g,i*.176+.12,.66,.48,.125,.147,.12,cream);
  ball(g,i*.176+.12,.66,.561,.079,.097,.066,'#17253b');
  ball(g,i*.176+.10,.697,.622,.023,.026,.022,'#ffffff');
 }
}
function environment(scene){
 const sky=new T.Mesh(new T.SphereGeometry(90,36,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},
  vertexShader:'varying vec3 p;void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p; uniform float dusk;
  void main(){vec3 dir=normalize(p);float y=dir.y;
    vec3 c=mix(vec3(.94,.94,.76),vec3(.096,.63,.96),smoothstep(-.045,.32,y));
    c=mix(c,vec3(.034,.31,.83),smoothstep(.30,.86,y));
    vec3 amber=mix(vec3(1.,.54,.24),vec3(.62,.24,.48),smoothstep(-.04,.23,y));
    c=mix(c,mix(amber,vec3(.10,.13,.45),smoothstep(.13,.65,y)),dusk);
    float halo=pow(max(0.,dot(dir,normalize(vec3(-.56,.43,-1.)))),14.);
    gl_FragColor=vec4(c+halo*vec3(.56,.37,.19),1.);
    #include <colorspace_fragment>
  }`}));
 scene.add(sky);
 const ocean=new T.Mesh(new T.PlaneGeometry(150,150),new T.ShaderMaterial({
  uniforms:{time:{value:0},dusk:{value:0}},
  vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p; uniform float time; uniform float dusk;
  void main(){
   vec2 uv=p.xz;float t=time;
   float wave=sin(uv.y*4.1+sin(uv.x*1.1+t*.61)+t*1.2)+.56*sin(uv.x*2.6-uv.y*5.+t);
   float ripple=smoothstep(8.,32.,length(uv));
   float edge=max(length(uv*vec2(.86,1.)+vec2(0.,6.6))-8.14,0.);
   float coast=1.-smoothstep(.2,2.2,edge);
   vec3 c=mix(vec3(.075,.4,.65),vec3(.018,.56,.62),1.-smoothstep(8.,38.,length(uv)));
   c=mix(c,vec3(.055,.22,.39)+vec3(.92,.37,.1)*smoothstep(.76,1.52,wave),dusk*.84);
   c+=vec3(.04,.10,.06)*coast+wave*.02*(1.-ripple);
   float rim=abs(edge-.21-.08*wave-.08*sin(t*2.));
   c=mix(c,vec3(.88,.995,.86),max(.8*(1.-smoothstep(.04,.15,rim)),.64*(1.-ripple)*smoothstep(1.43,1.545,wave)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}));
 ocean.rotation.x=-PI/2;ocean.position.y=-.45;scene.add(ocean);
 const world=group(scene);
 let seed=787;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<33;i++){
  const a=i*TAU/33,r=36+rnd()*14,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const h=2+rnd()*6;
  ball(world,x,-1.2,z,5,h,6,i%2?'#55a9ac':'#66b49f');
  ball(world,x,h*.63-1.6,z,3,h*.35,3,i%2?'#8dc475':'#a9d788');
  if(i%2)continue;
  const y=8+rnd()*13;
  for(let k=0;k<5;k++)ball(world,x+k*2-5,y+rnd()*.88,z,2.2+rnd(),.9+rnd()*1.6,2.8,'#fffefa');
 }
 bake(world);world.children[0].castShadow=false;
 const birds=group(scene);
 for(let j=0;j<7;j++){
  const b=group(birds,(j%3)*1.5-8+j*2,7+Math.sin(j)*1.35,-12-Math.cos(j)*3);
  for(let i of [-1,1]){pipe(b,[0,0,0],[i*.28,.16,0],.034,slate);pipe(b,[i*.28,.16,0],[i*.56,.11,0],.028,slate)}
 }
 bake(birds);
 return {sky,ocean,birds};
}

export function createHarbor(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.08,125);
 scene.fog=new T.FogExp2('#a3e7f4',.016);
 scene.add(new T.HemisphereLight('#fff8ed','#ffd5bc',1.84));
 const sun=new T.DirectionalLight('#fff4dd',2.05);sun.position.set(-10,22,11);sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:65});
 sun.shadow.normalBias=.022;sun.shadow.bias=-.00035;scene.add(sun);
 const root=group(scene),env=environment(root),port=group(root);
 const garden=group(root);
 let food=null,walkTo=null;
 const staticLand=group(port);
 for(const [y,t,b,h,color] of [
  [-.42,8.17,7.8,.42,'#a55b34'],[-.18,8.18,8.2,.16,cream],[-.08,8.17,8.17,.12,'#db5363'],
  [.12,8.16,8.17,.32,'#efaf5c'],[.32,8.1,8.16,.11,cream],[.45,7.98,8.1,.18,'#94cc54']]){
  cyl(staticLand,0,y,-6.65,t,b,h,color,60).scale.x=1.16;
 }
 for(let i=0;i<35;i++){
  const a=i*TAU/35;
  const x=Math.sin(a)*8.95,z=Math.cos(a)*7.59-6.65;
  if(Math.abs(x)>2)bush(staticLand,x,.58,z,.34+(i%3)*.15);
 }
 for(let i=0;i<10;i++){
  const a=i*2.39;
  ball(staticLand,Math.cos(a)*6,.535,-6.6+Math.sin(a)*5,1.45,.023,1.2,'#c5dc64');
 }
 for(let i=0;i<10;i++)box(staticLand,0,.54,-i*.47+.4,3,.1,.42,i%2?'#ffce8a':'#ffda9b');
 // Baked dock, face stripe, wood grain and recessed nails.
 box(staticLand,0,.05,9.5,6.2,.59,8.95,cedar);
 box(staticLand,0,.16,9.5,6.29,.18,9,cream);
 for(let i=0;i<18;i++){
  let z=5.25+i*.5;
  box(staticLand,0,.42,z,6.48,.25,.466,['#efad66','#edaa5f','#dfa061','#e8a054'][i%4]);
  for(let sign of [-1,1]){
   cyl(staticLand,sign*2.84,.554,z,.052,.052,.023,'#864b3c',8);
   box(staticLand,sign*(.45+(i%4)*.44),.547,z+.108,.5+(i%3)*.33,.009,.018,'#ba784c');
  }
 }
 for(const sign of [-1,1])for(let i=0;i<4;i++){
  const z=5.36+i*2.7,x=sign*3.06;
  cyl(staticLand,x,.35,z,.173,.205,2.16,cedar);
  cyl(staticLand,x,1.43,z,.205,.201,.115,wood);
  for(let k=0;k<3;k++)ring(staticLand,x,1.1+.084*k,z,.181,.045,'#ffdb90');
  if(i===3)continue;
  for(let j=0;j<8;j++){
   const cord=n=>[x,1.17-Math.sin(n*PI/8)*.28,z+2.7*n/8];
   pipe(staticLand,cord(j),cord(j+1),.043,'#f8d98e');
  }
 }
 ring(staticLand,3.025,1.03,6.97,.49,.135,cherry).rotation.set(0,PI/2,0);
 for(let i=0;i<4;i++){
  const a=i*PI/2;
  part(staticLand,new T.TorusGeometry(.49,.145,8,5,.43),cream,3.025,1.03,6.97).rotation.set(a,PI/2,0);
 }
 bake(staticLand);
 const bites=new Map(), props=new Map(), foodTargets=[], postTargets=[];
 function addCake(id,x,y,z,dims,shape,flavor,skin,step){
  const b=pastry({id,dims,shape,flavor,skin,step});b.mesh.position.set(x,y,z);
  b.mesh.castShadow=true;b.mesh.receiveShadow=true;b.mesh.userData.action='eat';
  b.mesh.userData.item=b;port.add(b.mesh);bites.set(id,b);foodTargets.push(b.mesh);return b;
 }
 const cap=addCake('cap',0,1.29,8.05,[1.6,1.5,1.6],'cap',0,['#f59d16','#ffd44a',slate],.056);
 const rose=addCake('rose',-1.97,1.07,7,[1.28,1.04,1.28],'cake',2,['#eb4d53',cream],.071);
 const mint=addCake('mint',1.94,1.08,6.74,[1.3,1.06,1.3],'cake',4,['#46b7a8','#c9ffcf'],.069);
 addCake('loaf',-2.1,.98,10.76,[1.34,.88,1.39],'box',5,['#9f4828','#ffc976'],.067);
 addCake('blue',2,.99,10.98,[1.48,.91,1.12],'box',1,['#756fcd','#ffb3c7'],.068);
 const icing=group(port);berry(icing,.25);icing.position.set(-1.97,1.78,7);bake(icing);
 const friend=group(port,-1.46,.56,8.85);crab(friend);bake(friend);
 const tower=group(port,0,.53,-3.63);beacon(tower);bake(tower);
 const towerCake=pastry({id:'tower',dims:[3.6,7.3,3.6],step:.116,shape:'tower',flavor:0,skin:[cream,cherry,slate]});
 towerCake.mesh.position.set(0,4.18,-3.63);towerCake.mesh.userData={item:towerCake,action:'tower',flavor:8};port.add(towerCake.mesh);
 const roof=group(port,0,.53,-3.63);
 cyl(roof,0,7.2,0,1.53,1.24,.24,slate);
 cyl(roof,0,8.19,0,.92,.92,1.76,gold);
 for(let i=0;i<8;i++)cyl(roof,Math.sin(i*PI/4),8.2,Math.cos(i*PI/4),.067,.067,1.8,slate,8);
 cyl(roof,0,9.45,0,.1,1.33,.89,cherry);ball(roof,0,9.96,0,.154,.154,.154,gold);bake(roof);
 function prop(id,x,z,flavor,build,y=.55){
  const g=group(port,x,y,z);build(g);bake(g);
  const m=g.children[0];m.name=id;m.userData={action:'whole',id,flavor};props.set(id,g);return g;
 }
 let h=0;
 for(let i of [-1,1]){
  for(const [x,z,w,c,r] of [[3.6,-2.4,2.23,cream,cherry],[6.3,-4.85,2.43,'#ffc439','#237594'],[3.7,-8.5,2.45,'#70d1d1',cherry]]){
   const hut=prop('cottage'+h,i*x,z,2+h%4,g=>house(g,w,c,r));hut.rotation.y=i*-.21;h++;
  }
  for(let k=0;k<4;k++){
   prop('palm'+i+'-'+k,i*[2.15,7.5,5.26,2.33][k],[-6.29,-7.36,-1.2,-10.58][k],7,g=>pine(g,0,0,0,2.5+.56*k));
  }
  prop('hedge'+i,i*3.14,-.44,4,g=>bush(g,0,.38,0,.87));
 }
 const boats=[prop('yacht',-8.47,3.8,6,g=>sail(g,1.52,cherry),-.27),prop('skiff',6.8,3.31,1,g=>sail(g,1.05,'#2674ad'),-.24)];
 // The far end stays fixed. The near end swings onto the pier after the second support.
 const bridge=group(port,0,2.45,.52);
 for(let i=0;i<11;i++){
  const z=.23+i*.43;
  box(bridge,0,0,z,3.64,.22,.398,i%2?'#e8903e':'#ffb454');
  for(let sign of [-1,1])cyl(bridge,sign*1.48,.12,z,.046,.046,.04,'#764636',8);
 }
 for(const sign of [-1,1]){
  box(bridge,sign*1.52,-.21,2.32,.32,.29,4.74,'#a55027');
  box(bridge,sign*1.52,-.23,2.32,.33,.081,4.77,'#ffecbb');
  for(let i=0;i<5;i++)box(bridge,sign*1.76,.33,.21+i*1.08,.11,.63,.11,cherry);
  box(bridge,sign*1.76,.68,2.34,.14,.13,4.62,cream);
  const post=group(port,sign*1.18,0,4.89);
  for(let j=0;j<8;j++)cyl(post,0,-.27+j*.3,0,.32,.32,.3,j%2?'#eb474b':cream,16);
  cyl(post,0,1.95,0,.43,.43,.19,slate);cyl(post,0,.55,0,.37,.37,.16,gold);
  ring(post,0,1.14,0,.34,.053,gold);
  bake(post);post.children[0].userData={action:'post',id:sign<0?1:2,flavor:2};postTargets.push(post.children[0]);
 }
 bake(bridge);
 const ramp=group(port);
 for(let i=0;i<5;i++)box(ramp,0,1.0+i*.277,.3-i*.36,3.38,1.26+i*.22,.4,i%2?'#efac56':'#ffc679');
 bake(ramp);
 const portal=group(port,0,1.7,-1.56);
 const latch=group(port,0,1.7,-1.95);
 const crown=group(port,0,1.7,-1.42);berry(crown,.53);bake(crown);crown.children[0].userData={action:'light',flavor:2};
 for(let i=0;i<16;i++){
  const a=i*PI/8;
  box(latch,Math.sin(a)*1.045,Math.cos(a)*1.045,0,.425,.23,.35,i%2?cream:slate).rotation.z=-a;
 }
 bake(latch);
 const starlet=group(port);
 const starShape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*PI/5+PI/2,r=i%2?.105:.216;
  starShape[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
 }
 starShape.closePath();
 const badge=cyl(starlet,0,0,.02,.26,.26,.08,'#643221',24);
 badge.rotation.x=PI/2;
 part(starlet,new T.ExtrudeGeometry(starShape,{depth:.05,bevelEnabled:false}),gold,0,0,.08);
 bake(starlet);
 const slices=[];
 for(let k=0;k<7;k++){
  const cake=group(portal,0,0,k*.122);
  cyl(cake,0,0,0,.96,.96,.127,['#d37535','#ec5963','#ffdf93','#6a3d31'][k%4],32).rotation.x=PI/2;
  ring(cake,0,0,.068,.76,.055,cream).rotation.x=0;
  for(let i=0;i<6;i++)ball(cake,Math.cos(i*PI/3)*.52,Math.sin(i*PI/3)*.52,.06,.052,.11,.045,gold).rotation.z=i*PI/3;
  bake(cake);cake.children[0].userData={action:'crust',flavor:3};slices.push(cake);
 }

 // Small harbor details also give a fixed point of reference as the camera grows.
 const decor=group(port);
 for(const sign of [-1,1]){
  const x=sign*4.9;
  cyl(decor,x,.44,-.3,.068,.08,5.36,cedar);
  for(let i=0;i<6;i++){
   const a=[x+sign*i*.64,3.12-i*.11-.46*Math.sin(i*.53),-.3-i*.61];
   const b=[x+sign*(i+1)*.64,3.01-i*.11-.46*Math.sin((i+1)*.53),-.91-i*.61];
   pipe(decor,a,b,.025,slate);
   cyl(decor,(a[0]+b[0])/2,(a[1]+b[1])/2-.26,(a[2]+b[2])/2,.3,.012,.52,[gold,cherry,cream,'#42caca'][i%4],3);
  }
 }
 bake(decor);
 const cosmos=group(scene),outer=group(cosmos);
 const stars=new T.BufferGeometry(),pts=[];
 for(let i=0;i<1600;i++){
  const a=i*2.399963,b=Math.acos(i/800-1);
  pts.push(42*Math.sin(b)*Math.cos(a),42*Math.cos(b),42*Math.sin(b)*Math.sin(a));
 }
 stars.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 cosmos.add(new T.Points(stars,new T.PointsMaterial({size:.115,color:'#fff9b3',fog:false})));
 const heart=group(outer);berry(heart,.77);bake(heart);
 heart.children[0].userData={action:'heart',flavor:2};
 const globe=pastry({id:'world',dims:[7.45,7.45,7.45],step:.151,shape:'globe',flavor:2,skin:['#208bd6','#50bd6a','#9bd635','#fff9f2']});
 globe.mesh.userData={action:'globe',item:globe,flavor:2};outer.add(globe.mesh);
 const halo=group(cosmos);
 for(let i=0;i<16;i++){
  const a=i*TAU/16;
  ball(halo,Math.cos(a)*5.86,Math.sin(a)*1.48+.26,Math.sin(a)*5.75-.6,.11,.1,.14,i%3===0?gold:cream);
 }
 bake(halo);
 const mist=scene.fog,night=new T.Color('#22204d');
 const tool=group(cam),grip=group(tool);
 // A striped shell scoop in the right claw. All parts are actual meshes.
 pipe(grip,[0,0,0],[0,.69,0],.068,'#3b8ba9');
 for(let j=0;j<3;j++)cyl(grip,0,.13+j*.18,0,.078,.078,.049,gold);
 ball(grip,0,.843,.018,.199,.284,.059,'#ffe59d');
 for(let j=-3;j<=3;j++){
  const ray=group(grip,0,.62,.055);ray.rotation.z=j*.173;
  ball(ray,0,.253,0,.036,.244,.031,j%2?'#fff2bd':'#ffc756');
 }
 ball(grip,.02,-.09,.09,.192,.255,.135,'#e74623');
 ball(grip,-.113,.05,.058,.098,.161,.116,'#ff713d').rotation.z=-.52;
 ball(grip,.14,.022,.08,.081,.145,.091,'#fa6230').rotation.z=.43;
 // Two tool heads share the same handle and follow the same swing.
 const blade=group(tool);
 pipe(blade,[0,0,0],[0,.69,0],.066,'#892c44');
 for(let j=0;j<3;j++)cyl(blade,0,.13+j*.18,0,.078,.078,.049,gold);
 for(let i of [-1,1])pipe(blade,[0,.60,0],[i*.29,1,0],.04,gold);
 box(blade,0,1.01,0,.64,.16,.055,'#6fe7ee');
 box(blade,0,1.105,.005,.66,.056,.048,cream);
 for(const i of [-1,1]){
  cyl(blade,.30*i,1.0,0,.052,.05,.27,'#de574c',8);
  ball(blade,.30*i,1.137,0,.054,.059,.052,gold);
 }
 for(const hand of grip.children.slice(-3))blade.add(hand.clone());
 for(const head of [grip,blade]){bake(head);head.children[0].castShadow=false}
 scene.add(cam);
 const meal=feeding(cam,tool,{group,ball,pipe,bake});
 const cameraPos=()=>[pan.x,pan.z,yaw,pitch];
 const freeze=()=>meal.busy();
 const collision=new T.Raycaster();
 let lastHeight=0;
 let aimAt=null;
 function resetRoam(saved){
  const [x,z,a,b]=saved||[0,10.08,0,.125+(appetite(state).scale-1)*.139];
  pan.set(x,0,z);yaw=a;pitch=b;walkTo=null;aimAt=null;
 }

 const shards=[];
 for(let i=0;i<22;i++){
  const c=new T.Mesh(unit,new T.MeshLambertMaterial({color:['#ffca77','#ffeba6','#e84a43',cream][i%4]}));
  scene.add(c);c.visible=false;shards.push(c);
 }
 let spray=null;
 const raycaster=new T.Raycaster(),look=new V(),desired=new V(),actual=new V(),aim=new V(),pan=new V();
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let state,cover=true,inSpace=false,prevPose='',yaw=0,pitch=0,fall=0,elapsed=0,zoom=1,dirty=true;
 let low=false,moveX=0,moveZ=0,debt=0;
 const move=(x,z)=>{moveX=x;moveZ=z;if(x||z){walkTo=null;aimAt=null}};
 const resetView=()=>{yaw=0;pitch=0;pan.setScalar(0);zoom=1;move(0,0);if(state?.phase==='island')resetRoam();dirty=true};
 function frame(){
  const wide=cam.aspect>=1,ratio=cam.aspect;
  const pose=(px,py,pz,tx,ty,tz,f)=>{
   desired.set(px,py,pz);look.set(tx,ty,tz);cam.fov=f;cam.updateProjectionMatrix();
  };
  if(cover){
   if(ratio<1)pose(7,7.9,22,-.45,3.2,0,48);
   else pose(10.1,8.2,19.8,-5.9,3.47,-.75,40);
  }else switch(state.phase){
   case 'island':{
    const growth=appetite(state).scale-1;
    const height=2.49+growth*1.47;
    pose(0,height,0,0,height,-1,wide?61:77);break;
   }
   case 'snack': pose(.35,2.73+.11*state.mass,11.48+.08*state.mass,0,1.59,8.05,wide?53:69);break;
   case 'posts': pose(.04,2.42,wide?8.55:9.67,0,1.59,4.86,wide?56:Math.max(76,Math.atan(.415/ratio)*360/PI));break;
   case 'tower':pose(3.2,6.75,wide?8.75:10,0,4.8,-3.63,wide?52:64);break;
   case 'fork': pose(3.92,4.4,8.2,0,1.56,2.5,wide?49:64);break;
   case 'gate':case 'beacon':{
    const high=state.route==='high';
    const y=high?4.46:1.93;
    pose(high?.46:-.65,y+.66,high?1.79:2.34,0,y,-1.6,wide?54:68);break;
   }
   case 'feast':{
    const done=state.eaten.length;
    pose(5,15+done*.68,(wide?13:25)+done*.32,0,1.32,-4.6,wide?54:72);break;
   }
   case 'space':case 'heart':pose(0,0,wide?11.95:Math.max(17,7.25/ratio),0,0,0,wide?53:66);break;
  }
  dirty=false;
 }
 function resize(){
  const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.65,Math.sqrt((low?680000:1900000)/(w*h))));
  renderer.setSize(w,h,false);cam.aspect=w/h;
  if(state){frame();actual.copy(desired);aim.copy(look);render(0)}
 }
 function sync(s,menu,reason=''){
  const pose=menu?'cover':s.phase;
  if(reason==='reset'||reason==='undo'||menu){meal.cancel();walkTo=null;aimAt=null}
  const immediate=!state||cover!==menu||reason==='reset'||(inSpace!==['space','heart'].includes(s.phase));
  state=s;cover=menu;inSpace=!cover&&['space','heart'].includes(state.phase);
  const dusk=!cover&&(s.mode==='rush'||(s.mode==='daily'&&s.day%2===0));
  env.sky.material.uniforms.dusk.value=env.ocean.material.uniforms.dusk.value=dusk?1:0;
  mist.color.set(dusk?'#f3b1a2':'#a3e7f4');
  sun.color.set(dusk&&!inSpace?'#ffcf99':'#fff4dd');
  scene.fog=inSpace?null:mist;scene.background=inSpace?night:null;cosmos.visible=inSpace;root.visible=!inSpace;
  const roaming=s.phase==='island'&&!menu;
  garden.visible=roaming;port.visible=!roaming;
  if(roaming){
   if(!food)food=buffet(garden);
   if(immediate||pose!==prevPose||reason==='undo')food.restore(s.hits);
  }
  if(s.phase==='tower'&&(prevPose!=='tower'||immediate||reason==='undo'))towerCake.sync(s.hits);
  if(pose!==prevPose||immediate){resetView();prevPose=pose}
  if(roaming){
   const height=appetite(s).scale;
   if(immediate||reason==='undo')resetRoam(s.position);
   else pitch=clamp(pitch+.139*(height-lastHeight),-.94,1.54);
   lastHeight=height;
  }
  tower.visible=s.phase!=='tower';towerCake.mesh.visible=roof.visible=s.phase==='tower';
  if(immediate||reason==='undo'){
   if(!roaming)for(const b of bites.values())b.sync(menu?[]:s.hits);
   if(inSpace)globe.sync(s.hits);
   fall=s.posts===3&&!menu?1:0;spray=null;
   for(const c of shards)c.visible=false;
   outer.rotation.set(0,0,0);
  }
  bridge.visible=menu||s.route!=='low';
  for(const o of [...postTargets,bridge.children[0],crown.children[0],heart.children[0],...slices.map(g=>g.children[0])])o.visible=true;
  for(const g of props.values())g.children[0].visible=true;
  ramp.visible=menu||s.route!=='low';
  for(const p of postTargets)p.parent.visible=menu||!(p.userData.id&s.posts);
  for(const [id,g] of props)g.visible=menu||!s.eaten.includes(id);
  icing.visible=rose.mesh.visible&&(cover||!s.hits.some(h=>h[0]==='rose'));
  cap.mesh.visible=cap.mesh.visible&&(menu||s.phase!=='posts');
  if(!menu&&s.phase!=='snack')cap.mesh.visible=false;
  const y=s.route==='high'?4.46:1.93;
  for(const g of [latch,portal,crown])g.position.y=y;
  starlet.visible=portal.visible=!menu&&s.phase==='gate';
  const a=star(s)*PI/3;
  starlet.position.set(Math.cos(a)*.52,y+Math.sin(a)*.52,-1.56+(s.left-1)*.122+.178);latch.visible=!menu&&['gate','beacon'].includes(s.phase);
  crown.visible=!menu&&s.phase==='beacon'&&!s.ended;
  slices.forEach((g,i)=>g.visible=i<s.left);
  if(inSpace&&s.phase==='space'&&!globe.mesh.geometry.getAttribute('position'))globe.sync(s.hits);
  globe.mesh.visible=inSpace&&s.phase==='space';heart.visible=s.phase==='heart'&&s.ended!=='won';
  blade.visible=canSlice(s)&&s.tool==='ribbon';
  grip.visible=!blade.visible;
  tool.visible=!cover&&s.phase!=='fork'&&!s.ended;
  frame();
  if(immediate||motion.matches){actual.copy(desired);aim.copy(look)}
  render(0);
 }
 function render(dt){
  if(!state)return;
  if(dirty)frame();
  const instant=motion.matches;
  elapsed+=dt;
  const t=instant?0:elapsed;
  if(state.posts===3&&!cover)fall=instant?1:Math.min(1,fall+dt*1.65);
  bridge.rotation.x=fall*fall*.398;
  bridge.rotation.z=state.posts===1?.072:state.posts===2?-.072:0;
  boats.forEach((g,i)=>{g.position.y=-.24+Math.sin(t*1.75+i)*.073;g.rotation.z=Math.sin(t+i)*.05;g.rotation.y=i?-.6:.26});
  friend.position.x=-1.54+Math.cos(t*.87)*.16;
  friend.rotation.y=.51+Math.sin(t*1.4)*.13;
  roof.rotation.z=state.tower*-.002;
  crown.rotation.y=t*.67;heart.rotation.y=t;
  env.birds.position.x=Math.sin(t*.27)*3.4;env.birds.position.y=Math.cos(t*.48)*.25;
  env.ocean.material.uniforms.time.value=t;
  halo.rotation.y=t*.22;
  const coef=instant?1:1-Math.exp(-dt*6.3);
  if(state.phase==='island'){
   food.float(dt,t,instant);
   const speed=Math.min(.47,dt*(3.85+appetite(state).scale*1.18));
   const factor=speed/Math.max(1,Math.hypot(moveX,moveZ));
   let dx=(moveX*Math.cos(yaw)-moveZ*Math.sin(yaw))*factor;
   let dz=(moveZ*Math.cos(yaw)+moveX*Math.sin(yaw))*factor;
   if(walkTo&&!freeze()){
    dx=walkTo.x-pan.x;dz=walkTo.z-pan.z;
    const l=Math.hypot(dx,dz);
    if(l<.04)walkTo=null;
    else{const f=Math.min(1,speed/l);dx*=f;dz*=f}
   }
   if(dx||dz){
    collision.far=Math.hypot(dx,dz)+.32;
    collision.set(new V(pan.x,actual.y,pan.z),new V(dx,0,dz).normalize());
    if(collision.intersectObjects(targets(),false).length){walkTo=null}
    else{pan.x=clamp(pan.x+dx,-12.15,12.15);pan.z=clamp(pan.z+dz,-12.15,12.15)}
   }
  }else if(moveX||moveZ){
   const max=state.phase==='feast'?7:inSpace?0:1.9,speed=dt*(max>2?6:2);
   pan.x=clamp(pan.x+(moveX*Math.cos(yaw)+moveZ*Math.sin(yaw))*speed,-max,max);
   pan.z=clamp(pan.z+(moveZ*Math.cos(yaw)-moveX*Math.sin(yaw))*speed,-max,max);
  }
  actual.lerp(desired,coef);aim.lerp(look,coef);
  const delta=actual.clone().sub(aim);
  if(['feast','fork','tower'].includes(state.phase)||cover){
   delta.applyAxisAngle(new V(0,1,0),yaw).multiplyScalar(zoom);
   delta.y=clamp(delta.y+pitch*5,2,34);
   cam.position.copy(aim).add(delta).add(pan);cam.lookAt(aim.clone().add(pan));
  }else{
   cam.position.copy(actual).add(pan);cam.lookAt(aim.clone().add(pan));
   if(!inSpace){
    if(state.phase==='island'&&aimAt){
     const d=aimAt.clone().sub(cam.position);
     yaw=Math.atan2(d.x,-d.z);pitch=clamp(Math.atan2(-d.y,Math.hypot(d.x,d.z)),-.94,1.54);
     if(!walkTo)aimAt=null;
    }
    cam.rotateY(-yaw);cam.rotateX(-pitch);
   }
  }
  cam.updateMatrixWorld();
  meal.update(dt,t,instant);
  if(spray){
   const a=(elapsed-spray.t);
   for(let i=0;i<shards.length;i++){
    const c=shards[i],v=i*2.4,r=spray.scale;
    c.visible=!instant&&a<.56;
    if(c.visible){
     c.position.copy(spray.p).addScaledVector(new V(Math.cos(v)*1.6,(2+i%4*.5)-7*a,Math.sin(v)*1.65),r*a);
     c.rotation.set(i+a*9,i*.7,a*6);c.scale.setScalar(r*(.045+i%4*.014)*(1-a/.56));
    }
   }
   if(a>.56)spray=null;
  }
  renderer.render(scene,cam);
 }

 function rotate(dx,dy){
  if(state.phase==='island'){
   yaw=(yaw-dx*3.5) % TAU;pitch=clamp(pitch-dy*2.05,-.94,1.54);
   walkTo=null;aimAt=null;
  }else if(inSpace){
   outer.rotation.y+=dx*5;outer.rotation.x=clamp(outer.rotation.x+dy*4,-1.24,1.24);
  }else{
   const arc=['feast','fork','tower'].includes(state.phase)||cover;
   yaw=clamp(yaw-dx*(arc?4.6:2.3),arc?-PI:-1.5,arc?PI:1.5);
   pitch=clamp(pitch-dy*(arc?1.6:1.35),-.64,.65);
  }
 }
 const usable=o=>o.visible&&o.parent.visible;
 function targets(){
  switch(state.phase){
   case 'island':return food.objects.filter(usable);
   case 'snack':return foodTargets.filter(usable);
   case 'posts':return postTargets.filter(usable);
   case 'gate':return [slices[state.left-1].children[0]];
   case 'beacon':return [crown.children[0]];
   case 'feast':return Array.from(props.values()).filter(g=>g.visible).map(g=>g.children[0]);
   case 'tower':return [towerCake.mesh];
   case 'space':return [globe.mesh];
   case 'heart':return [heart.children[0]];
   default:return [];
  }
 }
 function center(o){
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
  return o.localToWorld(o.geometry.boundingSphere.center.clone());
 }
 function pointer(o){
  const pt=center(o).project(cam);
  return {x:(pt.x+1)*.5,y:(1-pt.y)*.5,depth:pt.z};
 }
 function focus(){
  if(cover||meal.busy())return;
  if(state.phase==='island')return {x:.5,y:.5,depth:0};
  if(state.phase==='gate')return pointer(starlet.children[0]);
  const list=targets();
  if(!list.length)return;
  list.sort((a,b)=>{const score=o=>{const p=pointer(o);return Math.hypot(p.x-.5,p.y-.5)+(p.depth>1?10:0)};return score(a)-score(b)});
  return pointer(list[0]);
 }
 function select(x,y,auto=false,held=false){
  const list=targets();
  if(!list.length)return null;
  const ndc=new T.Vector2(x*2-1,1-y*2);
  raycaster.setFromCamera(ndc,cam);
  let pick=raycaster.intersectObjects(list,false)[0];
  if(state.phase==='gate'){
   const pt=pointer(starlet.children[0]);
   if(!auto&&Math.hypot((pt.x-x)*canvas.clientWidth,(pt.y-y)*canvas.clientHeight)<Math.max(25,.066*canvas.clientHeight)){
    return {object:list[0],point:center(starlet.children[0]),precise:true}
   }
  }
  if(state.phase==='island'){
   const {reach}=appetite(state);
   // A sustained scoop follows the rim of the current crater. It never
   // drags the player through a hole to a building behind the target.
   if((!pick||pick.distance>reach)&&(auto||held)){
    pick=null;
    for(let i=0;i<(auto?12:9);i++){
     const a=i*2.4,len=.067+.021*i;
     const aX=ndc.x+Math.cos(a)*len/Math.max(.72,cam.aspect),aY=ndc.y+Math.sin(a)*len;
     if(Math.abs(aX)>.97||Math.abs(aY)>.96)continue;
     raycaster.setFromCamera(new T.Vector2(aX,aY),cam);
     const near=raycaster.intersectObjects(list,false)[0];
     if(near&&near.distance<=reach){pick=near;break}
    }
   }
   if(!pick)return null;
   if(pick.distance>reach){
    const v=pick.point.clone().sub(cam.position);v.y=0;
    const length=v.length();v.normalize().multiplyScalar(Math.max(.3,length-reach*.55));
    walkTo=pan.clone().add(v).clampScalar(-12,12);
    aimAt=pick.point.clone();return {approach:true};
   }
  }
  if(!pick){
   let near=auto?Infinity:canvas.clientWidth<600?48:26;
   for(const obj of list){
    const pt=pointer(obj),dist=Math.hypot((pt.x-x)*canvas.clientWidth,(pt.y-y)*canvas.clientHeight);
    if((!auto&&pt.depth>1)||dist>=near)continue;
    const pos=obj.geometry.getAttribute('position');
    if(!pos.count)continue;
    // Find a remaining face even if an earlier bite removed the center of the mesh.
    let best=Infinity,point;
    for(let j=0;j<pos.count;j+=Math.max(1,Math.floor(pos.count/270))){
     const q=new V().fromBufferAttribute(pos,j).applyMatrix4(obj.matrixWorld);
     const cost=raycaster.ray.distanceToPoint(q)+.038*cam.position.distanceTo(q);
     if(cost<best){point=q;best=cost}
    }
    near=dist;pick={object:obj,point};
   }
  }
  return pick||null;
 }
 function cut(pick){
  const {object,point}=pick;
  const {action,id,flavor,item}=object.userData;
  let hit,piece,value;
  if(item){
   const p=object.worldToLocal(point.clone());
   const r=action==='graze'?appetite(state).radius:inSpace?1.54+state.earth*.014:action==='tower'?1.18+state.tower*.009:.37+.034*Math.min(state.mass,8);
   if(action==='graze'&&pick.face)p.addScaledVector(pick.face.normal,-.25*r);
   hit=[item.id,p.x,p.y,p.z,r];
   if(canSlice(state)&&state.tool==='ribbon')hit.push(1);
   piece=item.lift(hit);
   if(!piece)return null;
   object.userData.dirty=true;
   value=action==='graze'?piece.userData.volume:item.percent();
   if(item===rose)icing.visible=false;
  }else{
   // Keep the original geometry for Undo. Carry an instance of exactly what
   // left the scene, including the hull, windows and icing on whole props.
   piece=new T.Mesh(object.geometry,object.material);
   object.visible=false;
   if(action==='crust')starlet.visible=false;
  }
  if(!piece.geometry.boundingSphere)piece.geometry.computeBoundingSphere();
  const origin=object.localToWorld(piece.geometry.boundingSphere.center.clone());
  const rotation=object.getWorldQuaternion(new T.Quaternion());
  const spread=action==='graze'?Math.min(5,appetite(state).scale):inSpace?2.4:state.phase==='feast'?2.1:1;
  spray={p:point.clone(),scale:spread,t:elapsed};
  const args=[action,pick.precise?star(state):id,flavor??item?.flavor,hit,value];
  if(action==='graze')args.push(piece.userData.extra,!!object.userData.afloat,object.userData.kind==='block'?food.settle():0);
  return {piece,origin,rotation,owned:!!item,args};
 }
 function take(pick,complete,sound,fast=false){
  if(cover||meal.busy())return false;
  if(pick==='gulp'){
   const object=bridge.children[0];
   object.userData={action:'gulp',flavor:5};tool.visible=true;
   pick={object,point:center(object)};
  }
  const duration=fast?.69:1.04;
  const pace=state.phase==='island'?appetite(state).pace:1;
  return meal.start(pick,duration/pace,()=>cut(pick),complete,sound);
 }
 function quality(reduced){
  low=reduced;renderer.shadowMap.enabled=!low;mat.needsUpdate=true;
  for(const b of [...bites.values(),globe,towerCake])b.mesh.material.needsUpdate=true;
  if(food)for(const mesh of food.objects)mesh.material.needsUpdate=true;
  resize();
 }
 function steer(x,y){
  if(inSpace||!['snack','feast'].includes(state.phase))return;
  raycaster.setFromCamera(new T.Vector2(x*2-1,1-y*2),cam);
  const foot=raycaster.ray.intersectPlane(new T.Plane(new V(0,1,0),-.56),new V());
  if(!foot)return;
  const max=state.phase==='feast'?6:1.68;
  pan.x=clamp(foot.x-desired.x,-max,max);pan.z=clamp(foot.z-desired.z,-max,max);
 }
 function draw(dt){
  debt+=dt;
  if(debt<((low||cover)?.032:.015))return;
  render(Math.min(.1,debt));debt=0;meal.settle();
 }
 resize();
 return {canvas,draw,sync,focus,resetView,move,rotate,select,take,steer,resize,quality,render,busy:freeze,cameraPos,walking:()=>!!walkTo};
}
