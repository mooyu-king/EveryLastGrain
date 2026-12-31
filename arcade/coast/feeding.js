import * as T from './three.module.min.js';
const V=T.Vector3,pi=Math.PI;
const smooth=(x,lo,hi)=>T.MathUtils.smoothstep(x,lo,hi);
const mix=T.MathUtils.lerp;

// Build a small companion around a working jaw. The two eyes follow the load
// until it reaches the mouth. The contents squash the cheeks on the way down.
function diner(parent,{group,ball,pipe,bake}){
 const g=group(parent),head=group(g),mouth=group(g),parts=group(g);
 const coral='#fb4e32',orange='#ff8241',ink='#251527',milk='#fffbeb';
 ball(head,0,.08,0,.54,.394,.32,coral);
 ball(head,0,-.059,.136,.41,.263,.215,'#ff9960');
 ball(head,0,.359,-.15,.304,.169,.131,orange);
 const eyes=[],pupils=[],claws=[];
 for(const sign of [-1,1]){
  ball(head,sign*.361,.05,.245,.085,.043,.024,'#e32b31');
  pipe(head,[sign*.2,.2,.068],[sign*.244,.51,.09],.053,coral);
  const eye=group(g,sign*.242,.506,.106);
  ball(eye,0,0,0,.15,.172,.13,milk);bake(eye);
  const pupil=group(eye);
  ball(pupil,0,0,.107,.085,.115,.067,ink);
  ball(pupil,-.027,.049,.169,.028,.039,.015,'white');
  bake(pupil);eyes.push(eye);pupils.push(pupil);
  const claw=group(g,sign*.48,-.03,.12);
  ball(claw,sign*.096,.073,0,.142,.151,.151,coral);
  ball(claw,sign*.151,.197,0,.074,.139,.081,orange).rotation.z=sign*-.34;
  ball(claw,sign*.032,.174,0,.053,.109,.067,coral).rotation.z=sign*.49;
  bake(claw);claws.push(claw);
  for(let i=0;i<3;i++)pipe(parts,[sign*.3,-.08,-.03],[sign*(.54+i*.09),-.19-i*.045,-.02],.046,coral);
 }
 ball(mouth,0,-.016,.345,.278,.237,.048,'#42142b');
 ball(mouth,0,-.135,.384,.165,.078,.019,'#ff5970');
 for(const sign of [-1,1])ball(mouth,sign*.062,.158,.383,.067,.054,.02,milk);
 for(const part of [head,mouth,parts])bake(part);
 g.traverse(o=>o.castShadow=false);
 return (u,aspect,p,where,open,chew,small)=>{
  const life=small?1:smooth(p,.09,.375)*(1-smooth(p,.88,1));
  g.visible=p>0&&life>.001;
  const k=u*Math.min(.47,aspect*.61)*(small?.85:1);
  const x=-u*aspect*(aspect>1?.30:.32),y=u*(-.389-(small?0:.89*(1-life)));
  g.position.set(x*1.13,y*1.13,-1.13);
  g.scale.set(k*1.13*(1+chew*.15),k*1.13*(1-chew*.17),k*.50);
  g.rotation.y=Math.atan(-x)*.82;
  g.rotation.x=Math.atan(y)*.8;
  mouth.position.y=-.025;mouth.scale.y=.15+open*.96;
  for(let j=0;j<2;j++){
   pupils[j].position.x=.04*Math.tanh((where.x-x)*4);
   eyes[j].scale.y=1-chew*.84;
   claws[j].rotation.z=(j?1:-1)*(open*.48-.21);
   claws[j].position.y=.025+open*.086;
  }
  return new V(x,y,-1);
 };
}

// Camera-space choreography keeps the same apparent contact point at any
// scale, from the nearest frosting to the far side of the globe.
export function feeding(cam,tool,helpers){
 const fx=helpers.group(cam);
 fx.scale.setScalar(.32);
 fx.add(tool);
 const chew=diner(fx,helpers);
 const carrier=helpers.group(fx);
 let run=null,done=null;
 const point=new V();
 function cleanup(){
  if(run?.piece){
   carrier.remove(run.piece);
   if(run.owned)run.piece.geometry.dispose();
  }
  run=null;
 }
 function start(pick,duration,cut,complete,sound){
  if(run||done)return false;
  run={pick,age:0,duration,cut,complete,sound,contact:false};
  return true;
 }
 function cancel(){cleanup();done=null;carrier.visible=false;chew(1,1,0,point,0,0,false)}
 function update(dt,t,quiet){
  const u=Math.tan(cam.fov*pi/360),a=cam.aspect,sz=u*Math.min(1,a*1.26);
  const rest=new V(u*a*.47,u*(-.346+.018*Math.sin(t*2.3)),-1);
  let p=0,open=0,crunch=0,force=0;
  point.copy(rest);
  carrier.visible=false;
  if(run){
   run.age+=Math.min(.085,dt);
   p=Math.min(1,run.age/run.duration);
   force=Math.sin(pi*smooth(p,0,.35));
   if(!run.contact&&p>=.19){
    run.contact=true;
    const cut=run.cut();
    if(!cut){cleanup();return}
    const {piece,origin,rotation,owned,args}=cut;
    run.piece=piece;run.owned=owned;run.args=args;
    run.origin=origin;run.rotation=rotation;
    run.radius=Math.max(.012,piece.geometry.boundingSphere.radius);
    piece.position.copy(piece.geometry.boundingSphere.center).multiplyScalar(-1);
    piece.scale.setScalar(1);piece.quaternion.identity();piece.castShadow=false;
    carrier.add(piece);run.sound('crack',args[4]);
   }
   if(p>=.74&&!run.soundPlayed){
    run.soundPlayed=true;run.sound('chomp',run.args?.[4]);
   }
   open=smooth(p,.28,.60)*(1-smooth(p,.745,.835));
   crunch=Math.sin(pi*smooth(p,.744,.877))+.58*Math.sin(pi*smooth(p,.883,1));
   const start=cam.worldToLocal((run.origin||run.pick.point).clone());
   const dist=Math.max(.24,-start.z);
   start.multiplyScalar(1/dist);start.z=-1;
   start.x=T.MathUtils.clamp(start.x,-u*a*1.07,u*a*1.07);
   start.y=T.MathUtils.clamp(start.y,-u*1.1,u*1.1);
   const lift=smooth(p,.19,.518),drop=smooth(p,.52,.808);
   const offer=new V(sz*.18,u*(quiet?.022:.08),-1);
   point.lerp(start,smooth(p,0,.195)).lerp(offer,lift);
   point.y+=Math.sin(lift*pi)*sz*(quiet?.04:.17);
   const lip=chew(u,a,p,point,open,crunch,quiet);
   point.lerp(lip,drop);
   if(run.piece){
    carrier.visible=p<.812;
    carrier.position.copy(point).multiplyScalar(.71);
    const goal=sz*(quiet?.24:.29);
    const target=mix(Math.min(sz*1.2,run.radius/dist),goal,lift);
    const swallow=1-smooth(p,.646,.813);
    const k=Math.max(.00001,target/run.radius*.71*swallow);
    carrier.scale.set(k,k*(1-.45*drop),k);
    carrier.quaternion.copy(cam.getWorldQuaternion(new T.Quaternion()).invert()).multiply(run.rotation);
    carrier.rotateX(lift*.48);carrier.rotateY(lift*(quiet?.16:1.26));carrier.rotateZ(-.18*drop);
    point.y-=target*.68*swallow;
    point.x+=drop*sz*.21;
   }
   point.lerp(rest,smooth(p,.63,.924));
   if(p>=1){done=run;cleanup()}
  }else chew(u,a,0,point,0,0,false);
  const len=sz*mix(.88,1.24,force),depth=.89;
  tool.scale.setScalar(len*depth);
  tool.rotation.set(-.33-force*.29,.11,.67+.44*force+.26*open);
  const tip=new V(0,1,.016).applyQuaternion(tool.quaternion).multiplyScalar(len);
  tool.position.copy(point).sub(tip).multiplyScalar(depth);
 }
 function settle(){
  if(!done)return;
  const entry=done;done=null;
  entry.complete(entry.args);
 }
 return {start,cancel,update,settle,busy:()=>!!(run||done)};
}
