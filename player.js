'use strict';
const $=q=>document.querySelector(q);
const v=$('#film'),home=$('#home'),screenBox=$('#screen'),details=$('#details'),seek=$('#seek'),menu=$('#speeds');
const src='https://raw.githubusercontent.com/123456789babygaminng/polar_express/main/film.m3u8';
const key='blackframe.polar.position';
let duration=6007.2,position=0,hls,engine,hideTimer,messageTimer,saveAt=0,waitingTimer;
let drag=false,seekBeforeLoad=null,session=0,lastVol=1,recovered=false,clickTimer;
const clock=s=>{s=Math.max(0,Math.floor(s||0));return(s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(s>=3600?2:1,'0')+':'+String(s%60).padStart(2,'0')};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function icon(el,name,label){el.querySelector('use').setAttribute('href','#'+name);el.title=label;el.setAttribute('aria-label',label)}
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('#toast').hidden=true,1750)}
function remember(){
 if(screenBox.hidden||!v.readyState||v.seeking||v.currentTime<1||seekBeforeLoad!==null)return;
 try{if(v.currentTime>duration-20)localStorage.removeItem(key);else localStorage.setItem(key,String(Math.floor(v.currentTime)))}catch{}
}
function readProgress(){
 try{position=Number(localStorage.getItem(key))||0}catch{}
 if(position<8||position>=duration-20)position=0;
 $('#resume').hidden=$('#restart').hidden=!position;
 $('#resume span').style.width=100*position/duration+'%';
 $('#resume small').textContent=clock(position)+' / '+clock(duration);
 for(const el of [$('#start span'),$('#watch span')])el.textContent=position?'Fortsetzen':'Abspielen';
}
readProgress();
for(let i=0;i<58;i++){
 const dot=document.createElement('i'),r=Math.random()*2.9+.9;
 dot.style.cssText='left:'+Math.random()*110+'%;width:'+r+'px;height:'+r+'px;opacity:'+(.1+Math.random()*.48)+';animation-duration:'+(13+Math.random()*24)+'s;animation-delay:-'+Math.random()*40+'s';
 $('.flakes').append(dot)
}
$('#more').onclick=()=>details.showModal();
$('#dismiss').onclick=()=>details.close();
details.onclick=e=>{const b=details.getBoundingClientRect();if(e.target===details&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))details.close()};
$('#shareBtn').onclick=async()=>{
 const data={title:'The Polar Express',url:location.origin+location.pathname};
 try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);toast('Link kopiert')}}catch(e){if(e.name!=='AbortError')window.prompt('Link kopieren',data.url)}
};
function show(){
 screenBox.classList.remove('idle');clearTimeout(hideTimer);
 if(!v.paused&&!drag&&menu.hidden&&$('#error').hidden)hideTimer=setTimeout(()=>{
   if(!v.paused&&!drag&&menu.hidden&&$('#error').hidden&&!$('#track').matches(':hover')&&!$('#vol').matches(':hover'))screenBox.classList.add('idle')
 },2700)
}
function busy(on){
 clearTimeout(waitingTimer);$('.spinner').hidden=true;
 if(on)waitingTimer=setTimeout(()=>{if(!screenBox.hidden&&$('#error').hidden){$('.spinner').hidden=false;$('#center').hidden=true}},280)
}
function fail(){
 if(screenBox.hidden)return;
 busy(false);v.pause();$('#error').hidden=false;$('#center').hidden=true;show();
}
function loadEngine(){
 if(!engine)engine=new Promise(resolve=>{
   let js=document.createElement('script');js.src='hls.light.min.js';js.onload=()=>resolve(window.Hls);js.onerror=()=>{engine=null;resolve(null)};document.head.append(js)
 });
 return engine
}
const native=v.canPlayType('application/vnd.apple.mpegurl')&&/Apple/.test(navigator.vendor);
if(!native)loadEngine();
async function openPlayer(at=0){
 const id=++session;
 if(details.open)details.close();
 if(hls){hls.destroy();hls=null}
 recovered=false;seekBeforeLoad=at;screenBox.hidden=false;home.hidden=true;$('#error').hidden=$('#center').hidden=true;
 $('#toggle').focus({preventScroll:true});$('#toggle').blur();show();busy(true);update(at);
 if(!native){
   const H=await loadEngine();if(id!==session)return;
   if(H&&H.isSupported()){
     hls=new H({startPosition:at,maxBufferLength:40,backBufferLength:50,fragLoadingTimeOut:35000});
     hls.on(H.Events.ERROR,(_,data)=>{
       if(id!==session||!data.fatal)return;
       if(data.type===H.ErrorTypes.MEDIA_ERROR&&!recovered){recovered=true;hls.recoverMediaError()}else fail()
     });
     hls.loadSource(src);hls.attachMedia(v)
   }else if(v.canPlayType('application/vnd.apple.mpegurl'))v.src=src;else return fail()
 }else v.src=src;
 play()
}
function play(){
 const id=session;
 v.play().catch(e=>{if(id!==session||e.name==='AbortError')return;busy(false);if(e.name==='NotAllowedError')$('#center').hidden=false;else fail()})
}
function toggle(){if(!$('#error').hidden)return;v.paused?play():v.pause();show()}
function leave(){
 remember();session++;clearTimeout(clickTimer);menu.hidden=true;$('#rate').setAttribute('aria-expanded','false');
 v.pause();busy(false);screenBox.hidden=true;home.hidden=false;
 if(hls){hls.destroy();hls=null}
 v.removeAttribute('src');v.load();drag=false;seekBeforeLoad=null;readProgress();window.scrollTo(0,0);
}
$('#start').onclick=$('#watch').onclick=()=>openPlayer(position);
$('#restart').onclick=()=>{try{localStorage.removeItem(key)}catch{}openPlayer()};
$('#leave').onclick=leave;
$('#retry').onclick=()=>openPlayer(seekBeforeLoad??v.currentTime);
$('#toggle').onclick=$('#center').onclick=toggle;
v.onloadedmetadata=()=>{
 if(isFinite(v.duration)&&v.duration>0)duration=v.duration;
 seek.max=duration;$('#total').textContent=clock(duration);
 if(seekBeforeLoad!==null&&seekBeforeLoad>0)v.currentTime=clamp(seekBeforeLoad,0,duration);
 seekBeforeLoad=null
};
v.ondurationchange=()=>{if(isFinite(v.duration)&&v.duration>0){duration=v.duration;seek.max=duration;$('#total').textContent=clock(duration)}};
v.onplay=()=>{icon($('#toggle'),'pause','Pause');$('#center').hidden=true;show()};
v.onplaying=()=>{busy(false);$('#center').hidden=true;show()};
v.onpause=()=>{busy(false);remember();icon($('#toggle'),'play','Abspielen');$('#center').hidden=!$('#error').hidden;show()};
v.onwaiting=()=>busy(true);v.oncanplay=()=>busy(false);v.onseeked=()=>{busy(false);remember()};
v.onended=()=>{try{localStorage.removeItem(key)}catch{}leave()};
v.onerror=()=>{if(!hls&&v.getAttribute('src'))fail()};
function update(t){
 seek.value=t;$('#elapsed').style.width=100*t/duration+'%';$('#current').textContent=clock(t);
 seek.setAttribute('aria-valuetext',clock(t)+' von '+clock(duration));
 let end=t;
 for(let i=0;i<v.buffered.length;i++)if(v.buffered.start(i)<=t+.5&&v.buffered.end(i)>=t)end=v.buffered.end(i);
 $('#buffer').style.width=Math.min(100,100*end/duration)+'%';
}
v.ontimeupdate=()=>{if(!drag&&seekBeforeLoad===null)update(v.currentTime);if(Date.now()-saveAt>3500){remember();saveAt=Date.now()}};
v.onprogress=()=>{if(!drag&&seekBeforeLoad===null)update(v.currentTime)};
window.addEventListener('pagehide',remember);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
function jump(t){
 t=clamp(t,0,duration);
 if(!v.readyState&&seekBeforeLoad!==null)seekBeforeLoad=t;else v.currentTime=t;
 update(t);show()
}
$('#reverse').onclick=()=>jump(v.currentTime-10);
$('#forward').onclick=()=>jump(v.currentTime+10);
seek.onpointerdown=()=>{drag=true;show()};
seek.oninput=()=>{update(+seek.value);if(!drag)jump(+seek.value)};
seek.onchange=()=>{drag=false;jump(+seek.value);$('#bubble').hidden=true};
seek.onpointerup=()=>{if(drag){drag=false;jump(+seek.value)}$('#bubble').hidden=true};
seek.onpointercancel=()=>{drag=false;show()};
seek.onpointermove=e=>{
 const b=$('#bubble'),r=seek.getBoundingClientRect(),x=clamp(e.clientX-r.left,0,r.width);
 b.hidden=false;b.textContent=clock(x/r.width*duration);b.style.left=clamp(x,35,r.width-35)+'px'
};
seek.onpointerleave=()=>{$('#bubble').hidden=true;show()};
function adjust(x){v.volume=clamp(x,0,1);v.muted=v.volume===0}
$('#vol').oninput=e=>adjust(+e.target.value);
$('#mute').onclick=()=>{if(!v.volume)adjust(lastVol);else v.muted=!v.muted};
v.onvolumechange=()=>{
 if(v.volume>0)lastVol=v.volume;
 const off=v.muted||!v.volume;icon($('#mute'),off?'quiet':'sound',off?'Ton einschalten':'Stummschalten');
 $('#vol').value=off?0:v.volume;$('#vol').style.setProperty('--amount',$('#vol').value*100+'%')
};
function closeSpeed(){menu.hidden=true;$('#rate').setAttribute('aria-expanded','false');show()}
$('#rate').onclick=()=>{menu.hidden=!menu.hidden;$('#rate').setAttribute('aria-expanded',!menu.hidden);show()};
for(const r of [.5,.75,1,1.25,1.5,1.75,2]){
 const btn=document.createElement('button');btn.textContent=r===1?'Normal':r.toLocaleString('de-DE')+'×';btn.setAttribute('aria-pressed',r===1);
 btn.onclick=()=>{v.defaultPlaybackRate=v.playbackRate=r;$('#rate').textContent=r.toLocaleString('de-DE')+'×';for(const el of menu.children)el.setAttribute('aria-pressed',el===btn);closeSpeed()};menu.append(btn)
}
screenBox.addEventListener('pointerdown',e=>{if(!e.target.closest('.speed')&&!menu.hidden)closeSpeed()});
async function full(){
 try{
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
 else if(v.webkitEnterFullscreen&&!screenBox.hidden)v.webkitEnterFullscreen();
 else toast('Vollbild ist hier nicht verfügbar')
 }catch{toast('Vollbild ist hier nicht verfügbar')}
}
document.querySelectorAll('.full').forEach(el=>{el.onclick=full;if(!document.fullscreenEnabled&&(home.contains(el)||!v.webkitEnterFullscreen))el.hidden=true});
document.onfullscreenchange=()=>document.querySelectorAll('.full').forEach(el=>icon(el,document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Vollbild verlassen':'Vollbild'));
$('#picture').hidden=!document.pictureInPictureEnabled;
$('#picture').onclick=async()=>{try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else await v.requestPictureInPicture()}catch{toast('Bild im Bild ist hier nicht verfügbar')}};
screenBox.onpointermove=e=>{if(e.pointerType==='mouse')show()};
screenBox.onfocusin=show;
v.onclick=e=>{
 if(e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches){
   if(screenBox.classList.contains('idle')||v.paused)show();else screenBox.classList.add('idle');
   return
 }
 if(e.detail>1)return;
 clearTimeout(clickTimer);clickTimer=setTimeout(toggle,190)
};
v.ondblclick=()=>{clearTimeout(clickTimer);full()};
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||details.open)return;
 if(screenBox.hidden){if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('#start').click()}return}
 show();
 if(e.key==='Escape'){if(!menu.hidden)closeSpeed();else if(!document.fullscreenElement)leave();return}
 if(e.target.matches('input')&&e.key.startsWith('Arrow'))return;
 if(e.code==='Space'&&e.target.matches('button:focus-visible')&&e.target!==$('#toggle')&&e.target!==$('#center'))return;
 const fn={Space:toggle,KeyK:toggle,KeyJ:()=>jump(v.currentTime-10),KeyL:()=>jump(v.currentTime+10),ArrowLeft:()=>jump(v.currentTime-10),ArrowRight:()=>jump(v.currentTime+10),ArrowUp:()=>adjust(v.volume+.05),ArrowDown:()=>adjust(v.volume-.05),KeyM:()=>$('#mute').click(),KeyF:full,Home:()=>jump(0),End:()=>jump(duration-10)}[e.code];
 if(fn){e.preventDefault();fn()}
});
