import {fresh,act,star,crewLeg,helm,canSlice,switchTool,toolBonus,parseVoyage,logScore,dayUTC,dateLabel,chart,par,toll,size,checkSave,validBook,shareCode,invite,challengeVerb,medal,FLAVORS,MAX_BITES} from './rules.js';
import {ORBIT,readyPerks,validFeast,learn,boost,orderFor,updateOrder} from './roam.js';
const $=id=>document.getElementById(id), game=$('play'),screen=$('ocean'),shade=game.querySelector('.shade');
const symbol=n=>$('icons').querySelector('.i-'+n).cloneNode(true);
const narrow=matchMedia('(max-width: 720px), (max-height: 520px) and (orientation: landscape)');
const scope=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('qa')?'.qa':'';
const saveKey='crumbCoast.harbor.v2'+scope,recordKey='crumbCoast.book.v2'+scope;
let persistent=true;
function read(key,valid,fallback){
 try{
  let raw=localStorage.getItem(key);if(!raw)return fallback;
  const value=JSON.parse(raw);return valid(value)?value:fallback;
 }catch{persistent=false;return fallback}
}
function store(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}
 catch{persistent=false;return false}
}
function loadVoyage(){
 const a=read(saveKey,s=>s===false||checkSave(s),null);
 return a===null?read(saveKey+'.bak',checkSave,null):a;
}
let save=loadVoyage();
const feastKey='crumbCoast.feast.v1'+scope;
let feast=read(feastKey,validFeast,null);
const log=read(recordKey,validBook,{daily:{},discoveries:[],rush:0});
let audioOn=log.sound!==false,audio;
function unlock(){
 if(!audioOn)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function sfx(kind){
 if(!audioOn||!audio)return;
 const now=audio.currentTime;
 if(kind==='crack'||kind==='chomp'){
  // Short filtered crumbs, then a rounded lip pop and a soft lower gulp.
  const noise=(offset,seconds,frequency,volume)=>{
   const size=Math.ceil(seconds*audio.sampleRate),buf=audio.createBuffer(1,size,audio.sampleRate),data=buf.getChannelData(0);
   for(let j=0;j<size;j++)data[j]=(Math.random()*2-1)*Math.pow(1-j/size,2.35)*volume;
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter();
   src.buffer=buf;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.75;
   src.connect(filter).connect(audio.destination);src.start(now+offset);
  };
  const pop=(at,from,to,duration,vol)=>{
   const o=audio.createOscillator(),g=audio.createGain(),start=now+at;
   o.frequency.setValueAtTime(from,start);o.frequency.exponentialRampToValueAtTime(to,start+duration);
   g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(vol,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+duration);
   o.connect(g).connect(audio.destination);o.start(start);o.stop(start+duration);
  };
  if(kind==='crack'){
   for(let n=0;n<5;n++)noise(n*.018,.064,1700+Math.random()*3900,.16);
   pop(0,280,72,.14,.135);
  }else{
   noise(0,.107,1200,.24);noise(.041,.087,3100,.17);noise(.102,.094,800,.19);
   pop(.012,448,136,.12,.16);pop(.123,128,304,.125,.117);pop(.196,212,66,.152,.14);
  }
  return;
 }
 const snap=kind==='post'||kind==='gulp'||kind==='whole';
 const win=kind==='heart'||kind==='light';
 const osc=audio.createOscillator(),gain=audio.createGain();
 osc.type='sine';osc.frequency.setValueAtTime(snap?240:win?420:540,now);osc.frequency.exponentialRampToValueAtTime(snap?44:win?1090:135,now+(win?.21:.09));
 gain.gain.setValueAtTime(.15,now);gain.gain.exponentialRampToValueAtTime(.001,now+(win?.33:.16));
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+.35);
 const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.13),audio.sampleRate);
 const ch=buf.getChannelData(0);
 for(let i=0;i<ch.length;i++)ch[i]=(Math.random()-.5)*.25*Math.pow(1-i/ch.length,4);
 const src=audio.createBufferSource();src.buffer=buf;src.connect(audio.destination);src.start();
}
let s=fresh(),active=false,view=null,panel='',recent=[],pointer,holdTimer,lastFrame=0,flash,noticeTimer,lastAction=0;
let queued=null,stickPointer=null,arrive=false,changeTool=false;
let opening,buttonHold=false,previousFocus,claim=invite(new URL(location.href).searchParams.get('challenge')||'');
let pressed=new Set();
function notice(t,ms=1800){
 clearTimeout(noticeTimer);$('notice').textContent=t;
 if(ms)noticeTimer=setTimeout(()=>$('notice').textContent='',ms);
}
function label(id,title,n){
 const b=$(id);b.setAttribute('aria-label',title);b.title=title;
 if(n)b.replaceChildren(symbol(n));
}
function clearHold(){
 clearTimeout(holdTimer);buttonHold=false;pointer=null;queued=null;
}
function release(){
 if(changeTool)$('utensil').querySelector('span').textContent=s.tool==='ribbon'?'Scoop':'Slice';
 clearHold();pressed.clear();arrive=false;changeTool=false;stickPointer=null;$('stick').firstElementChild.style.transform='';view?.move(0,0);
}
function overlay(){
 const expanded=!!document.fullscreenElement||game.classList.contains('expanded');
 const mobile=narrow.matches&&(active||panel);
 game.classList.toggle('mobileplay',!!mobile);
 document.body.classList.toggle('locked',!!(mobile||expanded));
 label('full',expanded?'Leave full screen':'Full screen',expanded?'shrink':'expand');
 view?.resize();
}
async function full(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(game.classList.contains('expanded'))game.classList.remove('expanded');
  else await game.requestFullscreen();
 }catch{game.classList.toggle('expanded')}
 overlay();
}
$('full').onclick=full;document.addEventListener('fullscreenchange',overlay);
narrow.addEventListener('change',overlay);
new ResizeObserver(()=>view?.resize()).observe(game);
function sound(){
 label('sound',audioOn?'Mute sound':'Turn sound on',audioOn?'sound':'mute');
 $('sound').setAttribute('aria-pressed',String(audioOn));
}
$('sound').onclick=()=>{audioOn=!audioOn;log.sound=audioOn;store(recordKey,log);sound();unlock();sfx('eat')};
sound();
let souvenir;
const legNames=['Carve the pier','Open the lighthouse','Eat the harbor','Finish the planet'];
function relayMenu(){
 const options=[2,3,4].map(n=>[n+' players','crew',()=>launch('relay',dayUTC(),false,n),n===2?'wide primary':'']);
 dialog('relay','Pass and play','Harbor Relay','Use one device. Player 1 starts on the pier. Pass at the bridge, the harbor feast and the planet. Everyone contributes to one score. Your solo save stays safe.',options);
}
function nextPlayer(){
 recent=[];
 dialog('pass','Relay · Leg '+(crewLeg(s.phase)+1)+' of 4','Pass to Player '+(helm(s)+1),
  legNames[crewLeg(s.phase)]+'<br>'+s.points.toLocaleString('en-US')+' team points',[
  ['Ready','play',closeDialog,'primary wide']
 ]);
}
$('relay').onclick=()=>{unlock();relayMenu()};
$('utensil').onclick=()=>{
 if(!active||panel||!canSlice(s))return;
 if(view.busy()){
  changeTool=!changeTool;
  $('utensil').querySelector('span').textContent=changeTool?'…':(s.tool==='ribbon'?'Scoop':'Slice');
  return;
 }
 if(!switchTool(s))return;
 view.sync(s,false);syncHud();persist();screen.focus({preventScroll:true});
 notice(s.tool==='ribbon'?'Ribbon blade · Wide, flat cuts':'Shell scoop · Deep, round cuts',1250);
};
$('voyage').onclick=()=>{unlock();launch('voyage',dayUTC(),!!save)};
function menu(){
 souvenir=null;
 active=false;panel='';s=fresh();recent=[];release();notice('');
 shade.hidden=true;$('hud').hidden=true;$('deck').hidden=false;$('pause').hidden=true;
 if(claim&&claim.day<dayUTC()-6)claim=null;
 $('voyage').querySelector('span').textContent=save?'Resume voyage':'Voyage';
 const voyage=claim?$('daily'):$('start'),puzzle=claim?$('start'):$('daily');
 voyage.querySelector('svg').replaceWith(symbol('play'));
 voyage.querySelector('span').textContent=feast?'Continue':'Play';
 voyage.onclick=()=>{unlock();launch('roam',dayUTC(),!!feast)};
 puzzle.querySelector('svg').replaceWith(symbol('calendar'));
 puzzle.querySelector('span').textContent=claim?'Challenge':'Daily Bite';
 puzzle.onclick=()=>{unlock();dailyMenu()};
 $('invite-note').hidden=!claim;
 if(claim)$('invite-note').textContent=claim.score?challengeVerb(claim.day,claim.score)+' '+claim.score+' bites':dateLabel(claim.day);
 $('book').hidden=false;game.classList.remove('playing');overlay();view?.sync(s,true,'reset');
}
function syncHud(){
 const daily=s.mode==='daily',rush=s.mode==='rush',phase=s.phase;
 const count=Number(!!(s.posts&1))+Number(!!(s.posts&2));
 const island=phase==='island';
 $('island-hud').hidden=!island;
 $('orbit').hidden=!island||s.harvest<ORBIT;
 $('marker').classList.toggle('aim',island);
 if(island){
  updateOrder(s,dayUTC());
  const available=readyPerks(s);
  $('upgrade').hidden=!available;
  $('upgrade').querySelector('span').textContent='Upgrade +'+available;
  const order=orderFor(s.orderDay);
  $('tasting').innerHTML=order.map(i=>'<i style="background:'+FLAVORS[i][1]+'">'+(s.orderFound.includes(i)?'✓':'')+'</i>').join('')+'<span>'+(s.orderFound.length===3?'Served':'Order '+s.orderFound.length+'/3')+'</span>';
 }
 const goals={
  island:[s.harvest>=ORBIT?'Ready for Earth':s.mass===0?'Hold the boat to take a bite':s.mass<3?'Try the berries or the dock':s.burst?'Jumbo bites · '+s.burst+' left':(s.weight/1000).toFixed(1)+' kg · Earth at 8,500 pts',s.harvest,ORBIT],
  snack:['Bite the golden cap',s.mass,8],
  posts:['Eat both striped supports',count,2],
  fork:['Walk the ramp or eat it?',2,2],
  gate:[daily?'Tap the star · center costs 2':'Aim for the star',toll(s,s.route)-s.left,toll(s,s.route)],
  beacon:['Take the glowing berry',0,1],
  feast:['Gulp 10 · Mix all 3 for +500',s.eaten.length,10],
  tower:['Eat 55% of the tower',Math.min(55,s.tower),55],space:['Eat 70% of the planet',Math.min(70,s.earth),70],
  heart:['Eat the last berry',0,1]
 };
 const [goal,now,max]=goals[phase];
 $('game-mode').textContent=daily?(s.assist?'Practice':'Daily'):s.mode==='relay'?'P'+(helm(s)+1)+' / '+s.crew:rush?Math.ceil(s.remaining/1000)+'s':size(s).toLocaleString('en-US')+'×';
 $('points').textContent=daily?(MAX_BITES-s.bites)+' left':s.points.toLocaleString('en-US')+' pts';
 const bar=game.querySelector('progress');bar.max=max;bar.value=now;
 $('goal').textContent=(phase==='snack'&&s.mass?'Eat the pier treats':goal)+(['space','tower'].includes(phase)?' · '+now+'%':max>1&&phase!=='fork'&&phase!=='island'?' · '+now+'/'+max:'');
 $('undo').disabled=!recent.length;$('undo').hidden=rush;
 $('utensil').hidden=!canSlice(s);
 $('utensil').querySelector('span').textContent=s.tool==='ribbon'?'Scoop':'Slice';
 label('utensil',s.tool==='ribbon'?'Switch to shell scoop (Q)':'Switch to ribbon blade (Q)');
 $('pick').hidden=phase!=='fork';$('bite').hidden=phase==='fork';
 $('toll').textContent=daily?chart(s.day)[0]+' · High seal '+toll(s,'high')+' layers · Low seal '+toll(s,'low')+' layers':'Climb to the high window or grow and break in below.';
 $('bite').querySelector('span').textContent=phase==='feast'?'Gulp':phase==='heart'?'Finish':'Bite';
 $('marker').hidden=true;
 $('flight').hidden=phase!=='feast';
 if(phase==='feast'){
  for(const el of $('flight').children)el.classList.toggle('got',s.flight.includes(el.textContent));
 }
 $('bite').querySelector('span').textContent=phase==='gate'&&daily?'Bite ×2':$('bite').querySelector('span').textContent;
}
function persist(){
 if(s.mode==='roam'&&!s.ended){
  if(s.phase==='island')s.position=view.cameraPos();
  feast=structuredClone(s);store(feastKey,feast);
 }
 if(s.mode==='voyage'&&!s.ended){
  if(save)store(saveKey+'.bak',save);
  save=structuredClone(s);store(saveKey,save);
 }
 log.discoveries=[...new Set([...log.discoveries,...s.flavors])];
 store(recordKey,log);
}
function launch(mode,day=dayUTC(),resume=false,crew=2){
 if(!view){notice('Preparing the harbor…',0);ready().then(ok=>{if(ok)launch(mode,day,resume,crew)});return}
 unlock();release();closeDialog();notice('');souvenir=null;
 const saved=mode==='roam'?feast:save;
 s=resume&&saved?structuredClone(saved):fresh(mode,day,crew);
 active=true;recent=[];lastFrame=performance.now();lastAction=lastFrame;
 $('bonus').textContent='';
 $('deck').hidden=true;$('hud').hidden=false;$('pause').hidden=false;$('book').hidden=true;
 game.classList.add('playing');overlay();
 view.sync(s,false,'reset');syncHud();screen.focus({preventScroll:true});
 if(mode==='roam'&&!resume)notice(narrow.matches?'Drag to look · Left pad to move':'WASD to move · Drag to look · Hold to eat',3000);
 if(mode==='daily')notice(chart(day)[0]+' · '+dateLabel(day)+' · Par '+par(day),2000);
 if(mode==='relay')notice('Player 1 · Carve the pier');
 if(mode==='rush')notice('90 seconds · Reach the core!');
 if(!persistent)notice('Storage is unavailable. This session only.',3200);
}
$('rush').onclick=()=>{unlock();launch('rush')};
$('pause').onclick=()=>pause();
$('center').onclick=()=>view?.resetView();
$('book').onclick=()=>book(false);
$('undo').onclick=()=>{
 if(!recent.length||s.mode==='rush'||view.busy())return;
 s=recent.pop();
 if(s.mode==='daily'){s.assist=true;notice('Undo used · Practice round')}
 release();view.sync(s,false,'undo');syncHud();persist();
};
function apply(args){
 const old=structuredClone(s);
 if(!act(s,...args))return;
 recent.push(old);if(recent.length>30)recent.shift();
 if(s.phase!==old.phase){
  const consumed=buttonHold;
  clearHold();buttonHold=consumed;
  if(old.phase==='fork')screen.focus({preventScroll:true});
 }
 if(['light','heart','orbit','cross'].includes(args[0]))sfx(args[0]);
 const gained=s.points-old.points;
 lastAction=performance.now();
 const result=$('bonus');
 const weight=args[0]==='graze'?s.weight-old.weight:0;
 result.textContent=weight?(args[6]?'Afloat! 1.5×  +'+gained:s.sets>old.sets?'Flavor trio!':(weight>999?(weight/1000).toFixed(1)+' kg':weight+' g')+'  +'+gained):toolBonus(old,args[3])?'Both tools! +'+gained:s.sets>old.sets?'Full set! +700':s.perfect>old.perfect?'Perfect! +155':s.flavors.length>old.flavors.length?FLAVORS[s.flavors.at(-1)][0]+'!':gained?'+'+gained:'';
 if(flash)flash.cancel();
 flash=result.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -38px'}],{duration:680,fill:'forwards'});
 // Capture the visible planet before the final chunk disappears.
 if(s.phase==='heart'&&old.phase==='space')captureScene();
 view.sync(s,false);syncHud();
 if(s.ended){finish();return}
 persist();
 if(s.phase==='island'){
  const breakaway=args[5]>.05&&args[5]>.19*args[4];
  if(s.daysServed.length>old.daysServed.length)notice('Order served! One bonus upgrade.',2200);
  else if(old.harvest<ORBIT&&s.harvest>=ORBIT)notice('Orbit unlocked! Keep eating or visit Earth.',3000);
  else if(args[7])notice('Splash! Floating treats score 50% more.',2400);
  else if(breakaway)notice('Base cut! Extra '+(args[5]*1000<1000?Math.round(args[5]*1000)+' g':args[5].toFixed(1)+' kg')+' broke loose.',1600);
  else if(s.sets>old.sets)notice('Three flavors! Four jumbo bites.',1900);
  else if(readyPerks(s)>readyPerks(old))notice('Choose an upgrade · U',1800);
  else if(s.mass===3&&old.mass===2)notice('Ribbon blade unlocked · Slice or Q',2200);
  else if(s.flavors.length>old.flavors.length)notice(FLAVORS[s.flavors.at(-1)][0]+'! Mix three flavors.',1500);
  return;
 }
 if(s.mode==='relay'&&crewLeg(old.phase)!==crewLeg(s.phase)){nextPlayer();return}
 if(s.mass===3&&old.mass===2)notice('Ribbon blade unlocked! Tap Slice or press Q.',2400);
 if(s.phase===old.phase)return;
 if(s.phase==='fork')return;
 if(s.phase==='feast')notice('Giant size! Tap trees, boats and houses.');
 else if(s.phase==='posts')notice('You grew! The bridge is within reach.');
 else if(s.phase==='tower')notice('Carve with both tools for +250!',2700);
 else if(s.phase==='space')notice('Drag to spin. Use both tools for +250!',2700);
 else if(s.phase==='gate')notice(s.route==='high'?'Up the ramp · High window':'Bridge eaten · Sea entrance');
}
function orderMenu(){
 if(!active||panel||s.phase!=='island')return;
 updateOrder(s,dayUTC());
 const clues=['Lemon cottage beyond the tug','Blue berry on the right','Red tugboat hull','Striped wafer dock','Mint cupcake on the left','Tall chocolate cake on the right','Peach cupcakes by the dock','Green fir trees','Tall striped cake behind town'];
 const dishes=orderFor(s.orderDay).map(i=>'<div class="order-row"><i style="background:'+FLAVORS[i][1]+'"></i><span><b>'+FLAVORS[i][0]+'</b><br>'+clues[i]+'</span>'+(s.orderFound.includes(i)?'<b>✓</b>':'')+'</div>').join('');
 dialog('order','Free Feast · '+dateLabel(s.orderDay)+' UTC','Today’s order',dishes+
  '<p>Find all three for an extra upgrade. A new order arrives at midnight UTC.</p>Any three different flavors give four jumbo bites. Current mix · '+s.tastes.length+'/3',[
  ['Back to the bay','play',closeDialog,'wide primary']
 ]);
}
$('tasting').onclick=orderMenu;
function upgrades(){
 if(!active||panel||s.phase!=='island'||!readyPerks(s))return;
 const choice=(name,id,icon)=>[name+' · Lv '+boost(s,id),icon,()=>{
  if(learn(s,id)){
   recent=[];
   persist();syncHud();closeDialog();notice(name+'!',1100);
  }
 },'wide'+(id==='power'?' primary':'')];
 dialog('upgrades','Free Feast · '+readyPerks(s)+' available','Pick a perk',
  'Stack perks for this run. Mix three flavors for jumbo bites.<br>'+s.harvest.toLocaleString('en-US')+' pts · '+(s.weight/1000).toFixed(1)+' kg',[
   choice('Bigger bites +14%','power','eat'),choice('Faster bites +18%','swift','bolt'),choice('Longer reach +27%','reach','aim')
 ]);
}
$('upgrade').onclick=upgrades;
$('orbit').onclick=()=>{if(!view.busy()&&!panel)apply(['orbit']);else queued='orbit'};
function bite(x=.5,y=.5,assist=false,held=false){
 if(!active||panel||s.ended||s.phase==='fork')return;
 if(view.busy()){
  if(!held&&s.mode!=='daily')queued={x,y,assist};
  return;
 }
 if(view.walking()&&held)return;
 const pick=view.select(x,y,assist,held);
 if(pick?.approach){
  arrive=true;notice('Moving closer…',670);
  return;
 }
 if(pick){
  if(s.phase==='heart'&&!souvenir)captureScene();
  if(s.phase==='island'){s.position=view.cameraPos();updateOrder(s,dayUTC())}
  view.take(pick,apply,sfx,held||s.mode==='rush');
 }else if(held&&s.phase==='island'){
  if(performance.now()-lastAction>1200){
   notice('Nothing left here. Drag to aim at a fresh edge.',1500);
   lastAction=performance.now();
  }
 }else if(!held){
  view.steer(x,y);
  if(s.phase==='island')notice('Look down or move closer to a treat.',1200);
  else if(!assist&&performance.now()-lastAction>1900)notice('Aim at the ring or press Bite.',1200);
 }
}
$('cross').onclick=()=>{if(!view.busy())apply(['cross'])};
$('gulp').onclick=()=>{if(!view.busy())view.take('gulp',apply,sfx)};
function startHold(repeat){
 if(s.mode==='daily')return;
 holdTimer=setTimeout(function go(){
  if(panel||!active||!repeat())return;
  holdTimer=setTimeout(go,80);
 },240);
}
$('bite').onpointerdown=e=>{
 if(e.button!==0)return;
 buttonHold=false;
 $('bite').setPointerCapture(e.pointerId);
 startHold(()=>{if(!active||panel||s.phase==='fork')return false;bite(.5,.5,true,true);buttonHold=true;return true});
};
$('bite').onpointerup=()=>{
 clearTimeout(holdTimer);
 if(buttonHold)setTimeout(()=>{buttonHold=false},120);
};
$('bite').onpointercancel=clearHold;
$('bite').onclick=()=>{if(!buttonHold)bite(.5,.5,true);buttonHold=false};
screen.onpointerdown=e=>{
 if(!active||panel||e.button!==0||pointer)return;
 screen.setPointerCapture(e.pointerId);
 const r=screen.getBoundingClientRect();
 pointer={id:e.pointerId,ox:e.clientX,oy:e.clientY,px:e.clientX,py:e.clientY,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
 startHold(()=>{
  if(!pointer||pointer.drag)return false;
  pointer.repeated=true;bite(pointer.x,pointer.y,false,true);return !!pointer;
 });
};
screen.onpointermove=e=>{
 const p=pointer;if(!p||e.pointerId!==p.id)return;
 if(p.repeated){
  const rect=screen.getBoundingClientRect();
  p.x=(e.clientX-rect.left)/rect.width;p.y=(e.clientY-rect.top)/rect.height;
 }else{
  if(Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>8){p.drag=true;clearTimeout(holdTimer)}
  if(p.drag){arrive=false;view.rotate((e.clientX-p.px)/screen.clientWidth,(e.clientY-p.py)/screen.clientHeight)}
 }
 p.px=e.clientX;p.py=e.clientY;
};
screen.onpointerup=e=>{
 if(pointer?.id!==e.pointerId)return;
 const p=pointer;clearHold();if(!p.drag&&!p.repeated)bite(p.x,p.y);
};
screen.onpointercancel=clearHold;
const stick=$('stick');
function drive(e){
 if(e.pointerId!==stickPointer)return;
 const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2;
 const amount=Math.max(r.width*.32,Math.hypot(dx,dz));
 stick.firstElementChild.style.transform='translate('+dx/amount*r.width*.28+'px,'+dz/amount*r.height*.28+'px)';
 view.move(dx/amount,dz/amount);
}
stick.onpointerdown=e=>{
 if(!active||panel||s.phase!=='island')return;
 arrive=false;stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);drive(e);
};
stick.onpointermove=drive;
stick.onpointerup=stick.onlostpointercapture=stick.onpointercancel=e=>{
 if(e.pointerId===stickPointer){stickPointer=null;stick.firstElementChild.style.transform='';view.move(0,0)}
};
function walking(){
 const has=(a,b)=>Number(pressed.has(a)||pressed.has(b));
 view?.move(has('d','arrowright')-has('a','arrowleft'),has('s','arrowdown')-has('w','arrowup'));
}
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.key==='Escape'){
  if(panel){e.preventDefault();dismiss()}
  else if(game.classList.contains('expanded')){game.classList.remove('expanded');overlay()}
  else if(active)pause();
  return;
 }
 if(panel&&e.key==='Tab'){
  const btns=[...$('panel').querySelectorAll('button:not([hidden]):not([disabled])')];
  if(e.shiftKey&&document.activeElement===btns[0]){e.preventDefault();btns.at(-1)?.focus()}
  else if(!e.shiftKey&&document.activeElement===btns.at(-1)){e.preventDefault();btns[0]?.focus()}
 }
 if(!active||panel||(!game.contains(e.target)&&e.target!==document.body))return;
 const key=e.key.toLowerCase();
 if(key===' '&&e.target.tagName==='BUTTON')return;
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){
  e.preventDefault();arrive=false;pressed.add(key);walking();
 }else if(key===' '){
  e.preventDefault();if(!e.repeat||s.mode!=='daily')bite(.5,.5,true,e.repeat);
 }else if(!e.repeat){
  if(s.phase==='gate'&&key==='x'){
   const pt=view.focus();if(pt)bite(pt.x,pt.y,false);
  }
  if(key==='u')upgrades();
  if(key==='o')orderMenu();
  if(key==='q'&&canSlice(s))$('utensil').click();
  if(key==='z'){$('undo').click();screen.focus({preventScroll:true})}
  if(key==='r')view.resetView();
  if(key==='p')pause();
 }
});
document.addEventListener('keyup',e=>{pressed.delete(e.key.toLowerCase());walking()});
window.addEventListener('blur',()=>{release();if(active&&!panel)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!panel)pause()});

function closeDialog(){
 shade.hidden=true;panel='';
 lastFrame=performance.now();overlay();
 if(active)screen.focus({preventScroll:true});
 else if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
}
function dismiss(){
 if(panel==='results'){menu();return}
 if(panel==='pass'){closeDialog();return}
 if(panel==='book'&&active){pause();return}
 if(panel==='confirm'){pause();return}
 closeDialog();
}
$('dismiss').onclick=dismiss;
function dialog(type,small,title,summary,buttons){
 if(!panel)previousFocus=document.activeElement;
 panel=type;shade.hidden=false;release();notice('');overlay();
 $('eyebrow').textContent=small;$('dialog-title').textContent=title;$('summary').innerHTML=summary;
 $('options').replaceChildren();
 for(const [name,n,fn,kind=''] of buttons){
  const b=document.createElement('button');
  b.className='action '+kind;const label=document.createElement('span');label.textContent=name;b.append(symbol(n),label);
  b.onclick=fn;$('options').append(b);
 }
 if(type==='results'&&souvenir&&game.clientHeight>=630){
  souvenir.className='slice-memory';
  souvenir.setAttribute('aria-label','Your final cut through the planet');
  $('summary').prepend(souvenir);
 }
 $('panel').scrollTop=0;$('options').firstElementChild?.focus({preventScroll:true});
}
function pause(){
 const top=s.mode==='roam'?'Free Feast':s.mode==='relay'?'Harbor Relay':s.mode==='rush'?'90s Rush':s.mode==='daily'?chart(s.day)[0]:'Voyage';
 const summary=s.bites+' bites · '+s.points+' points<br>'+(s.mode==='daily'?(s.assist?'Practice':'Daily')+' · '+(12-s.bites)+' bites left':s.mode==='relay'?'Local relay · Player '+(helm(s)+1):['roam','voyage'].includes(s.mode)?(persistent?'Progress saved on this device':'Progress for this session only'):'The clock is paused.');
 dialog('pause',top,'Take a breather',summary,[
  ['Resume','play',closeDialog,'primary wide'],['Flavors','book',()=>book(true)],
  [log.low?'Quality':'Lite mode','aim',()=>{log.low=!log.low;store(recordKey,log);view.quality(log.low);pause()}],
  ['Restart','undo',()=>dialog('confirm',top,'Start over?','Your progress in this run will be replaced.',[
   ['Go back','left',pause],['Restart','undo',()=>{if(s.mode==='roam'){feast=null;store(feastKey,false)}if(s.mode==='voyage'){save=false;store(saveKey,false);store(saveKey+'.bak',false)}launch(s.mode,s.day,false,s.crew)},'primary']
  ])],['Main menu','left',menu],['Save view','file',saveView]
 ]);
}
function book(inGame){
 const shelf=FLAVORS.map(([title,c],i)=>log.discoveries.includes(i)?'<b><i style="--fl:'+c+'"></i>'+title+'</b>':'<b class="unknown"><i style="--fl:#b7b6ae"></i>???</b>').join('');
 dialog('book','Your collection','Flavor book','Found '+log.discoveries.length+' / '+FLAVORS.length+' · Rush best '+(log.rush||0)+' pts<div class="shelf">'+shelf+'</div>Find new flavors in treats, trees and boats.',inGame?[
  ['Resume','play',closeDialog,'wide primary']
 ]:[['Save files','file',fileMenu],['Back','left',closeDialog]]);
}
function fileMenu(){
 dialog('files','Solo progress','Voyage backup',
  (save?'Saved after '+save.bites+' bites.':'Start a voyage and take one bite to create a save.')+
  '<br>Move your voyage to another browser with a JSON file. Daily scores and the flavor book stay on this device.',[
    ['Export','file',exportVoyage],['Import','left',()=>$('load-voyage').click()],
    ['Back','book',()=>book(false),'wide']
  ]);
 $('options').firstElementChild.disabled=!save;
 if(!save)$('options').children[1].focus({preventScroll:true});
}
function exportVoyage(){
 if(!save)return;
 const data=JSON.stringify({format:'crumb-coast-1',voyage:save});
 const link=document.createElement('a');
 const path=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 link.href=path;link.download='crumb-coast-voyage.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(path),30000);
}
$('load-voyage').onchange=async event=>{
 const input=event.target,file=input.files?.[0];input.value='';
 if(!file||panel!=='files')return;
 let restored=null;
 try{if(file.size<=96000)restored=parseVoyage(await file.text())}catch{}
 if(panel!=='files')return;
 if(!restored){notice('Invalid voyage file. Your progress is untouched.',3000);return}
 dialog('restore','Voyage backup','Load this voyage?',restored.bites+' bites · '+restored.points+
  ' points<br>This replaces your solo progress on this device.',[
   ['Cancel','left',fileMenu],
   ['Load','file',()=>{
    if(save)store(saveKey+'.bak',save);
    save=restored;const saved=store(saveKey,save);
    menu();notice(saved?'Voyage loaded. Choose Continue.':'Loaded for this session only.',2500);
   },'primary']
  ]);
};
function historyMenu(selected){
 const today=dayUTC(),dates=Array.from({length:7},(_,i)=>today-i);
 const rows=dates.map(d=>{
  const record=log.daily[d],best=record?.best;
  return [dateLabel(d)+' · '+chart(d)[0]+' · '+(best?'Best '+best:record?'Retry':'Play'),'calendar',()=>dailyMenu(d),d===selected?'primary wide':'wide'];
 });
 dialog('history','Personal records','Last seven days','Choose a day to replay. Fewer bites wins.'+shellProgress(today),rows);
}
function shellProgress(today){
 const n=medal(log,today);
 const icons=[0,1,2].map(i=>'<svg viewBox="0 0 28 24" aria-hidden="true" class="'+(i<n?'full-shell':'')+'"><path d="m11 21-9-10q-1-4 4-5 1-4 5-3 3-3 6 0 4-1 5 3 5 1 4 5l-9 10zM6 6l6 14M11 3l3 17M17 3l-2 17M22 6l-6 14"/></svg>').join('');
 return '<div class="shell-row">'+icons+'<b>'+(n>=3?'Weekly shell earned!':n+' of 3 days this week')+'</b></div>';
}
function dailyMenu(start){
 const today=dayUTC();
 if(claim&&claim.day<today-6)claim=null;
 let day=start??claim?.day??today;
 const page=()=>{
  const d=log.daily[day],first=d?d.first||'out of bites':'—';
  dialog('daily',dateLabel(day)+' UTC · '+(day===today?'Today':'Replay'),chart(day)[0],
   (claim?.day===day&&claim.score?'Friend’s target · '+claim.score+' bites<br>':'')+
   'Take the berry in 12 bites. Stars cost one, other hits two. Undo switches to practice.<br>Par '+par(day)+' · First '+first+' · Best '+(d?.best||'—')+
   shellProgress(today),[
    ['Play this bay','play',()=>launch('daily',day),'wide primary'],
    ['7-day log','board',()=>historyMenu(day)],
    [day===today?'Invite':'Today',day===today?'share':'calendar',()=>{if(day===today)share(day,0);else{day=today;page()}}]
   ]);
 };page();
}
function finish(){
 release();if(s.mode==='roam'){feast=null;store(feastKey,false)}logScore(log,s);store(recordKey,log);
 const daily=s.mode==='daily',won=s.ended==='won';
 if(s.mode==='voyage'){store(saveKey,false);store(saveKey+'.bak',false);save=false}
 const stats=daily?s.bites+' bites · Par '+par(s.day)+(s.assist?' · Practice':' · Best '+(log.daily[s.day]?.best??'—')):
  s.points+' points · '+s.bites+' bites · '+s.flavors.length+' flavors';
 const compare=daily&&won&&claim?.day===s.day&&claim.score?'Friend’s target '+claim.score+' · '+(claim.score===s.bites?'A tie':s.bites<claim.score?'You beat it!':'Try another route')+'<br>':'';
 const optimal=3+toll(s,'high')<4+toll(s,'low')?'high':'low';
 const route=s.route==='high'?'Walked up':'Ate the bridge';
 const tip=s.route!==optimal?(optimal==='high'?'Walking up saves bites.':'The sea entrance saves bites.'):
  s.bites===par(s.day)&&won?'Perfect route!':'Aim for each star to save a bite.';
 const reason=daily?route+' · '+s.perfect+(s.perfect===1?' star hit':' stars hit')+'<br>'+tip+(s.assist?'':shellProgress(dayUTC())):
  (s.route?route+' · '+s.sets+' full set'+(s.sets===1?'':'s')+'<br>':'')+
  (s.mode==='roam'?(s.weight/1000).toFixed(1)+' kg · '+s.sets+' flavor trios':s.mode==='relay'?s.turns.map((n,i)=>'P'+(i+1)+' · '+n).join(' / '):s.mode==='rush'?'Rush best · '+log.rush+' points':log.voyages+' complete voyage'+(log.voyages===1?'':'s'));
 const replay=()=>launch(s.mode,s.day,false,s.crew);
 const opts=[['Play again','undo',replay,'primary wide'],['Main menu','left',menu],
  daily?['Challenge','share',()=>share(s.day,won&&!s.assist?s.bites:0)]:['Save card','share',postcard]];
 if(!daily)opts.push(['Daily Bite','calendar',()=>{menu();dailyMenu()}],['Invite','share',()=>share(dayUTC(),0)]);
 else opts.push(['7-day log','board',()=>{const day=s.day;menu();historyMenu(day)},'wide']);
 dialog('results',daily?dateLabel(s.day)+' · '+chart(s.day)[0]:'Crumb Coast',won?(daily?'Beacon lit!':'Planet devoured!'):daily?'Out of bites':'Time’s up',stats+'<br>'+compare+reason,opts);
}
async function share(day,score){
 const link=new URL('/eat-the-earth/',location.origin);
 if(Number.isInteger(day))link.searchParams.set('challenge',shareCode(day,score));
 const text=score?'I cleared '+chart(day)[0]+' in '+score+' bites. Can you '+challengeVerb(day,score).toLowerCase()+' it?':day!=null?'Try '+chart(day)[0]+' in Crumb Coast. Can you reach the berry in '+par(day)+' bites?':'Can you eat the Earth in Crumb Coast? Play the free 3D cake game.';
 try{
  if(navigator.share&&matchMedia('(pointer: coarse)').matches){await navigator.share({title:'Crumb Coast',text,url:link.href});return}
  await navigator.clipboard.writeText(link.href);notice('Link copied');
 }catch(e){if(e.name!=='AbortError')window.prompt('Copy this link',link.href)}
}
$('link').onclick=()=>share();
// Read the live 3D canvas in the same frame, before WebGL clears the buffer.
function saveView(){
 const shot=document.createElement('canvas');
 shot.width=screen.width;shot.height=screen.height;
 const ctx=shot.getContext('2d');
 view.render(0);ctx.drawImage(screen,0,0);
 const font=Math.max(10,Math.round(Math.min(shot.width,shot.height)*.031));
 ctx.font='bold '+font+'px system-ui';
 const tag='Crumb Coast  ·  everylastgraingame.online';
 ctx.fillStyle='#16324ade';ctx.fillRect(0,shot.height-font*2.1,ctx.measureText(tag).width+font*2,font*2.1);
 ctx.fillStyle='#fff5da';ctx.fillText(tag,font,shot.height-.7*font,shot.width-font*2);
 const link=document.createElement('a');link.download='crumb-coast-view.png';link.href=shot.toDataURL('image/png');link.click();
 notice('Picture ready',1100);
}
function captureScene(){
 const c=document.createElement('canvas');c.width=1200;c.height=539;
 const ctx=c.getContext('2d');
 view.render(0);
 // Preserve the full cut on a narrow screen. Extend the night sky at the sides.
 const space=['space','heart'].includes(s.phase);
 let scale=Math.max(c.width/screen.width,c.height/screen.height);
 if(space){
  scale=Math.min(scale,screen.width>=screen.height?720/screen.height:610/screen.width);
  ctx.fillStyle='#22204d';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#ffffed';
  for(let i=0;i<150;i++)ctx.fillRect(i*233%c.width,(i*i*167+107)%c.height,1+i%2,1+i%2);
 }
 const w=screen.width*scale,h=screen.height*scale;
 ctx.drawImage(screen,(1200-w)/2,(539-h)/2,w,h);
 souvenir=c;
}
function postcard(){
 const card=document.createElement('canvas');card.width=1200;card.height=760;
 const ctx=card.getContext('2d');
 if(!souvenir)captureScene();
 ctx.drawImage(souvenir,0,0);
 ctx.fillStyle='#123649';ctx.fillRect(0,539,1200,221);
 ctx.fillStyle='#ffda53';ctx.font='900 66px system-ui';ctx.fillText('Crumb Coast',46,614);
 ctx.font='bold 23px system-ui';ctx.fillText('everylastgraingame.online/eat-the-earth/',48,737);
 ctx.fillStyle='#fff6e4';ctx.font='bold 33px system-ui';ctx.fillText(s.points+' points    /    '+s.bites+' bites    /    '+s.flavors.length+' flavors',48,682);
 s.flavors.forEach((f,i)=>{ctx.fillStyle=FLAVORS[f][1];ctx.beginPath();ctx.arc(1090+(i%3-1)*53,600+Math.floor(i/3)*53,22,0,Math.PI*2);ctx.fill()});
 const a=document.createElement('a');a.download='crumb-coast.png';a.href=card.toDataURL('image/png');a.click();
}
let inFrame=true;
new IntersectionObserver(([e])=>inFrame=e.isIntersecting).observe(game);
function frame(now){
 requestAnimationFrame(frame);
 if(!view||document.hidden)return;
 const dt=Math.max(0,now-lastFrame);lastFrame=now;
 if(panel)return;
 if(!inFrame){if(active)pause();return}
 if(active&&s.mode==='rush'){
  s.remaining=Math.max(0,s.remaining-dt);$('game-mode').textContent=Math.ceil(s.remaining/1000)+'s';
  if(!s.remaining){s.ended='timeout';finish();return}
 }
 view.draw(dt/1000);
 if(!active||panel)return;
 if(changeTool&&!view.busy()){
  changeTool=false;
  if(canSlice(s))$('utensil').click();
 }
 if(arrive&&!view.walking()&&!view.busy()){arrive=false;bite(.5,.5,false,true)}
 if(!view.busy()&&queued){
  const q=queued;queued=null;
  if(q==='orbit')$('orbit').click();else bite(q.x,q.y,q.assist);
 }
 if(active&&s.phase!=='fork'){
  const marker=$('marker'),pt=view.focus();
  marker.classList.toggle('precise',s.phase==='gate');
  marker.hidden=!pt||pt.depth>=1||pt.x<0||pt.x>1||pt.y<0||pt.y>1;
  if(!marker.hidden){marker.style.left=pt.x*100+'%';marker.style.top=pt.y*100+'%'}
 }
}
async function ready(){
 if(opening)return opening;
 opening=(async()=>{
  try{
   const {createHarbor}=await import('./harbor.js');
   view=createHarbor(screen);view.quality(!!log.low);
   view.sync(s,true,'reset');game.dataset.ready='true';
   game.querySelector('.poster')?.remove();
   notice('');lastFrame=performance.now();requestAnimationFrame(frame);
   return true;
  }catch(error){
   console.error(error);view=null;opening=null;
   notice('The harbor needs WebGL 2. Check graphics acceleration and reload.',0);return false;
  }
 })();
 return opening;
}
screen.addEventListener('webglcontextlost',e=>{e.preventDefault();if(active&&!panel)pause();notice('Graphics paused. Reload if the scene stays blank.',0)});
screen.addEventListener('webglcontextrestored',()=>{view?.sync(s,!active,'reset');notice('Graphics restored')});
menu();ready();

function routePlanner(){
 const d=$('chart-id'),miss=$('misses'),a=$('take-high'),b=$('take-low');
 let route='high';
 const today=dayUTC();
 for(let i=0;i<7;i++)d.add(new Option(chart(today-i)[0],today-i));
 function refresh(){
  const day=Number(d.value);
  const layers=toll({mode:'daily',day},route);
  const errors=Math.min(Number(miss.value),layers);
  if(miss.length!==layers+1){
   miss.replaceChildren();
   for(let i=0;i<=layers;i++)miss.add(new Option(String(i),i));
   miss.value=String(errors);
  }
  const cost=3+Number(route==='low')+layers+errors;
  a.setAttribute('aria-pressed',String(route==='high'));b.setAttribute('aria-pressed',String(route==='low'));
  const result=cost>MAX_BITES?(cost-MAX_BITES)+' over the limit':cost===par(day)?'Perfect route':(cost-par(day))+' over par';
  $('estimate').textContent=cost+' bites · '+result+' · '+layers+' seal layer'+(layers===1?'':'s')+' · Par '+par(day);
 }
 a.onclick=()=>{route='high';refresh()};
 b.onclick=()=>{route='low';refresh()};
 d.onchange=miss.onchange=refresh;
 refresh();$('calculator').hidden=false;
}
routePlanner();
