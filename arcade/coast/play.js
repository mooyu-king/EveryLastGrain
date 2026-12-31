import {fresh,act,star,crewLeg,helm,canSlice,switchTool,toolBonus,parseVoyage,logScore,dayUTC,dateLabel,chart,par,toll,size,checkSave,validBook,shareCode,invite,challengeVerb,medal,FLAVORS,MAX_BITES} from './rules.js';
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
const log=read(recordKey,validBook,{daily:{},discoveries:[],rush:0});
let audioOn=log.sound!==false,audio;
function unlock(){
 if(!audioOn)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function sfx(kind){
 if(!audioOn||!audio)return;
 const now=audio.currentTime;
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
 clearTimeout(holdTimer);buttonHold=false;pointer=null;
}
function release(){
 clearHold();pressed.clear();view?.move(0,0);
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
 if(!active||panel||!switchTool(s))return;
 release();view.sync(s,false);syncHud();persist();screen.focus({preventScroll:true});
 notice(s.tool==='ribbon'?'Ribbon blade · Wide, flat cuts':'Shell scoop · Deep, round cuts',1250);
};
function menu(){
 souvenir=null;
 active=false;panel='';s=fresh();recent=[];release();notice('');
 shade.hidden=true;$('hud').hidden=true;$('deck').hidden=false;$('pause').hidden=true;
 if(claim&&claim.day<dayUTC()-6)claim=null;
 const voyage=claim?$('daily'):$('start'),puzzle=claim?$('start'):$('daily');
 voyage.querySelector('svg').replaceWith(symbol('play'));
 voyage.querySelector('span').textContent=save?'Continue':'Play';
 voyage.onclick=()=>{unlock();launch('voyage',dayUTC(),!!save)};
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
 const goals={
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
 $('goal').textContent=(phase==='snack'&&s.mass?'Eat the pier treats':goal)+(['space','tower'].includes(phase)?' · '+now+'%':max>1&&phase!=='fork'?' · '+now+'/'+max:'');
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
 s=resume&&save?structuredClone(save):fresh(mode,day,crew);
 active=true;recent=[];lastFrame=performance.now();lastAction=lastFrame;
 $('bonus').textContent='';
 $('deck').hidden=true;$('hud').hidden=false;$('pause').hidden=false;$('book').hidden=true;
 game.classList.add('playing');overlay();
 view.sync(s,false,'reset');syncHud();screen.focus({preventScroll:true});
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
 if(!recent.length||s.mode==='rush')return;
 s=recent.pop();
 if(s.mode==='daily'){s.assist=true;notice('Undo used · Practice round')}
 release();view.sync(s,false,'undo');syncHud();persist();
};
function apply(args){
 const old=structuredClone(s);
 if(!act(s,...args))return;
 recent.push(old);if(recent.length>30)recent.shift();
 if(s.phase!==old.phase){
  clearHold();
  if(old.phase==='fork')screen.focus({preventScroll:true});
 }
 sfx(args[0]);
 const gained=s.points-old.points;
 lastAction=performance.now();
 const result=$('bonus');result.textContent=toolBonus(old,args[3])?'Both tools! +'+gained:s.sets>old.sets?'Full set! +700':s.perfect>old.perfect?'Perfect! +155':s.flavors.length>old.flavors.length?FLAVORS[s.flavors.at(-1)][0]+'!':gained?'+'+gained:'';
 if(flash)flash.cancel();
 flash=result.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -38px'}],{duration:680,fill:'forwards'});
 // Capture the visible planet before the final chunk disappears.
 if(s.phase==='heart'&&old.phase==='space')captureScene();
 view.sync(s,false);syncHud();
 if(s.ended){finish();return}
 persist();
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
function bite(x=.5,y=.5,assist=false){
 if(!active||panel||s.ended||s.phase==='fork')return;
 const pick=view.select(x,y,assist);
 if(pick){
  if(s.phase==='heart'&&!souvenir)captureScene();
  const args=view.cut(pick);if(args)apply(args);
 }else if(!assist&&!pointer?.repeated){
  view.steer(x,y);
  if(performance.now()-lastAction>1900)notice('Aim at the ring or press Bite.',1200);
 }
}
$('cross').onclick=()=>apply(['cross']);
$('gulp').onclick=()=>apply(['gulp',null,5]);
function startHold(repeat){
 if(s.mode==='daily')return;
 holdTimer=setTimeout(function go(){
  if(panel||!active||!repeat())return;
  holdTimer=setTimeout(go,268);
 },360);
}
$('bite').onpointerdown=e=>{
 if(e.button!==0)return;
 buttonHold=false;
 $('bite').setPointerCapture(e.pointerId);
 startHold(()=>{if(!active||panel)return false;const before=s.phase;bite(.5,.5,true);buttonHold=true;return active&&before===s.phase&&!panel});
};
$('bite').onpointerup=()=>clearTimeout(holdTimer);
$('bite').onpointercancel=clearHold;
$('bite').onclick=()=>{if(!buttonHold)bite(.5,.5,true);buttonHold=false};
screen.onpointerdown=e=>{
 if(!active||panel||e.button!==0||!e.isPrimary)return;
 screen.setPointerCapture(e.pointerId);
 const r=screen.getBoundingClientRect();
 pointer={id:e.pointerId,ox:e.clientX,oy:e.clientY,px:e.clientX,py:e.clientY,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
 startHold(()=>{
  if(!pointer||pointer.drag)return false;
  pointer.repeated=true;bite(pointer.x,pointer.y);return !!pointer;
 });
};
screen.onpointermove=e=>{
 const p=pointer;if(!p||e.pointerId!==p.id)return;
 if(Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>8){p.drag=true;clearTimeout(holdTimer)}
 if(p.drag)view.rotate((e.clientX-p.px)/screen.clientWidth,(e.clientY-p.py)/screen.clientHeight);
 p.px=e.clientX;p.py=e.clientY;
};
screen.onpointerup=e=>{
 if(pointer?.id!==e.pointerId)return;
 const p=pointer;clearHold();if(!p.drag&&!p.repeated)bite(p.x,p.y);
};
screen.onpointercancel=clearHold;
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
  e.preventDefault();pressed.add(key);walking();
 }else if(key===' '){
  e.preventDefault();if(!e.repeat||s.mode!=='daily')bite(.5,.5,true);
 }else if(!e.repeat){
  if(s.phase==='gate'&&key==='x'){
   const pt=view.focus();if(pt)bite(pt.x,pt.y,false);
  }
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
 const top=s.mode==='relay'?'Harbor Relay':s.mode==='rush'?'90s Rush':s.mode==='daily'?chart(s.day)[0]:'Voyage';
 const summary=s.bites+' bites · '+s.points+' points<br>'+(s.mode==='daily'?(s.assist?'Practice':'Daily')+' · '+(12-s.bites)+' bites left':s.mode==='relay'?'Local relay · Player '+(helm(s)+1):s.mode==='voyage'?(persistent?'Progress saved on this device':'Progress for this session only'):'The clock is paused.');
 dialog('pause',top,'Take a breather',summary,[
  ['Resume','play',closeDialog,'primary wide'],['Flavors','book',()=>book(true)],
  [log.low?'Quality':'Lite mode','aim',()=>{log.low=!log.low;store(recordKey,log);view.quality(log.low);pause()}],
  ['Restart','undo',()=>dialog('confirm',top,'Start over?','Your progress in this run will be replaced.',[
   ['Go back','left',pause],['Restart','undo',()=>{if(s.mode==='voyage'){save=false;store(saveKey,false);store(saveKey+'.bak',false)}launch(s.mode,s.day,false,s.crew)},'primary']
  ])],['Main menu','left',menu]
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
 release();logScore(log,s);store(recordKey,log);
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
  (s.mode==='relay'?s.turns.map((n,i)=>'P'+(i+1)+' · '+n).join(' / '):s.mode==='rush'?'Rush best · '+log.rush+' points':log.voyages+' complete voyage'+(log.voyages===1?'':'s'));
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
