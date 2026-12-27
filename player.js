'use strict';
const $=q=>document.querySelector(q);
const v=$('#film'),home=$('#home'),screenBox=$('#screen'),details=$('#details'),seek=$('#seek'),menu=$('#speeds');
const src='https://raw.githubusercontent.com/123456789babygaminng/polar_express/main/film.m3u8';
const key='blackframe.polar.position';
let duration=6007.2,position=0,hls,engine,hideTimer,messageTimer,saveAt=0,waitingTimer;
let drag=false,seekBeforeLoad=null,session=0,lastVol=1,recovered=false;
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
const cc=$('#cc'),languages=$('#languages'),subtitle=$('#subtitles'),caption=subtitle.querySelector('span');
const tracks={de:$('#sub-de'),en:$('#sub-en')};
const ccPreference='blackframe.polar.cc';
let language='de',activeTrack=null;
try{
 const previous=localStorage.getItem('blackframe.polar.cc.autoOptIn');
 language=localStorage.getItem(ccPreference)||previous||'de'
}catch{}
const speaker=$('#speaker'),nameToggle=$('#names');
let showNames=true;
try{showNames=localStorage.getItem('blackframe.speakers')!=='off'}catch{}
function paintCaption(){
 const cue=activeTrack?.activeCues?.[0];
 subtitle.hidden=!cue||v.seeking||screenBox.hidden||document.pictureInPictureElement===v;
 if(subtitle.hidden)return;
 const fragment=cue.getCueAsHTML(),voice=fragment.querySelector('[title]')?.title;
 speaker.hidden=!showNames||!voice;
 speaker.textContent=voice||'';
 subtitle.dataset.role=cue.id.split('-')[0];
 // Preserve speaker changes and sound cues without inventing names for unlabeled dialogue.
 if(!showNames)fragment.querySelectorAll('.ccname').forEach(el=>el.remove());
 let text=fragment.textContent.trim();
 if(subtitle.dataset.role==='pair'&&!showNames)text=text.replace(/^\([^)]+\)\s*/gm,'– ');
 const dialogue=subtitle.dataset.role==='pair'||/\n[-–] /.test(text);
 caption.style.whiteSpace=dialogue?'pre-line':'normal';
 if(!dialogue)text=text.replace(/\s+/g,' ');
 subtitle.classList.toggle('long',text.length>67);
 caption.textContent=text;
}
nameToggle.setAttribute('aria-pressed',showNames);
nameToggle.onclick=()=>{
 showNames=!showNames;
 try{localStorage.setItem('blackframe.speakers',showNames?'on':'off')}catch{}
 nameToggle.setAttribute('aria-pressed',showNames);paintCaption()
};
function selectLanguage(value){
 language=['de','en','off'].includes(value)?value:'off';
 nameToggle.disabled=language==='off';
 activeTrack=tracks[language]?.track||null;
 for(const el of Object.values(tracks)){
   el.track.mode=el.track!==activeTrack?'disabled':document.pictureInPictureElement===v?'showing':'hidden'
 }
 for(const button of languages.querySelectorAll('[data-lang]'))button.setAttribute('aria-pressed',button.dataset.lang===language);
 cc.classList.toggle('on',!!activeTrack);paintCaption()
}
function hideCC(){languages.hidden=true;cc.setAttribute('aria-expanded','false')}
function chooseCC(value){
 selectLanguage(value);hideCC();show();
 try{localStorage.setItem(ccPreference,language)}catch{}
}
for(const el of Object.values(tracks)){
 el.track.oncuechange=paintCaption;
 el.onload=paintCaption;
 el.onerror=()=>{if(el.track===activeTrack)toast('Untertitel konnten nicht geladen werden')}
}
for(const btn of languages.querySelectorAll('[data-lang]'))btn.onclick=()=>chooseCC(btn.dataset.lang);
cc.onclick=()=>{closeSpeed();languages.hidden=!languages.hidden;cc.setAttribute('aria-expanded',!languages.hidden);show()};
v.addEventListener('loadedmetadata',()=>selectLanguage(language));
v.addEventListener('seeking',()=>{subtitle.hidden=true});
v.addEventListener('seeked',paintCaption);
v.addEventListener('enterpictureinpicture',()=>selectLanguage(language));
v.addEventListener('leavepictureinpicture',()=>selectLanguage(language));
screenBox.addEventListener('pointerdown',e=>{if(!e.target.closest('.captions')&&!languages.hidden){hideCC();show()}});
if('preservesPitch' in v)v.preservesPitch=true;
const touchDevice=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
const flakes=matchMedia('(prefers-reduced-motion:reduce)').matches?0:touchDevice?22:58;
for(let i=0;i<flakes;i++){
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
 if(screenBox.classList.contains('idle')&&!drag)update(v.currentTime);
 screenBox.classList.remove('idle');clearTimeout(hideTimer);
 if(!v.paused&&!drag&&menu.hidden&&languages.hidden&&$('#error').hidden)hideTimer=setTimeout(()=>{
   if(!v.paused&&!drag&&menu.hidden&&languages.hidden&&$('#error').hidden&&(touchDevice||(!$('#track').matches(':hover')&&!$('#vol').matches(':hover'))))screenBox.classList.add('idle')
 },2700)
}
function busy(on){
 clearTimeout(waitingTimer);$('.spinner').hidden=true;
 if(on)waitingTimer=setTimeout(()=>{if(!screenBox.hidden&&$('#error').hidden){$('.spinner').hidden=false;$('#center').hidden=true}},280)
}
// Use the range containing the playhead. A later, disjoint range cannot feed audio.
function bufferedAhead(t){
 // The opening video frame starts 100 ms after the first decode timestamp.
 const b=v.buffered,limit=t===0 ? .15 : t+.05;
 for(let i=0;i<b.length;i++){
   if(b.start(i)<=limit&&b.end(i)>t)return b.end(i)-t
 }
 return 0
}
let priming=false,primeTimer;
function cancelPrime(){
 priming=false;clearTimeout(primeTimer);primeTimer=null
}
function checkPrime(){
 if(!priming||seekBeforeLoad!==null||v.seeking||v.readyState<2)return;
 const t=v.currentTime,ahead=bufferedAhead(t);
 if(ahead>=6*v.playbackRate||t+ahead>=duration-.15)play();
 // Some devices cap preload while paused. Never leave a playable frame waiting indefinitely.
 else if(!primeTimer)primeTimer=setTimeout(play,8000)
}
function prime(){
 cancelPrime();priming=true;
 if(!v.paused)v.pause();
 icon($('#toggle'),'pause','Pause');$('#center').hidden=true;busy(true);
 checkPrime()
}
function pausedUI(){
 busy(false);remember();icon($('#toggle'),'play','Abspielen');$('#center').hidden=!$('#error').hidden;show()
}
function fail(){
 cancelPrime();
 if(screenBox.hidden)return;
 busy(false);v.pause();$('#error').hidden=false;$('#center').hidden=true;show();
}
function loadEngine(){
 if(!engine)engine=new Promise(resolve=>{
   let js=document.createElement('script');js.src='hls.light.min.js?v=3';js.onload=()=>resolve(window.Hls);js.onerror=()=>{engine=null;resolve(null)};document.head.append(js)
 });
 return engine
}
const native=v.canPlayType('application/vnd.apple.mpegurl')&&/Apple/.test(navigator.vendor);
if(!native)loadEngine();
async function openPlayer(at=0){
 const id=++session;cancelPrime();v.preload="auto";
 if(details.open)details.close();
 if(hls){hls.destroy();hls=null}
 recovered=false;seekBeforeLoad=at;screenBox.hidden=false;home.hidden=true;$('#error').hidden=$('#center').hidden=true;
 $('#toggle').focus({preventScroll:true});$('#toggle').blur();show();busy(true);update(at);
 if(!native){
   const H=await loadEngine();if(id!==session)return;
   if(H&&H.isSupported()){
     hls=new H({
       startPosition:at, progressive:true, enableWorker:true, lowLatencyMode:false,
       maxBufferLength:65, maxMaxBufferLength:90, maxBufferSize:32*1024*1024,
       backBufferLength:30
     });
     // Keep the worker fed in small batches even when the network is fast.
     // A full segment can otherwise send 24 seconds of video to the decoder at once.
     if(hls.config.progressive){
       hls.config.fLoader=class extends hls.config.loader{
         load(context,config,callbacks){
           return super.load(context,{...config,highWaterMark:512*1024},callbacks)
         }
       }
     }
     hls.on(H.Events.BUFFER_APPENDED,checkPrime);
     hls.on(H.Events.ERROR,(_,data)=>{
       if(id!==session||!data.fatal)return;
       if(data.type===H.ErrorTypes.MEDIA_ERROR&&!recovered){recovered=true;hls.recoverMediaError()}else fail()
     });
     hls.loadSource(src);hls.attachMedia(v);prime();return
   }else if(v.canPlayType('application/vnd.apple.mpegurl'))v.src=src;else return fail()
 }else v.src=src;
 play()
}
function play(){
 cancelPrime();
 const id=session;
 v.play().catch(e=>{if(id!==session||e.name==='AbortError')return;busy(false);if(e.name==='NotAllowedError')$('#center').hidden=false;else fail()})
}
function toggle(){
 if(!$('#error').hidden)return;
 if(priming){cancelPrime();pausedUI();return}
 if(!v.paused)v.pause();
 else if(hls&&bufferedAhead(v.currentTime)<1)prime();
 else play();
 show()
}
function leave(){
 if(touchDevice&&isFull())exitFull();
 cancelPrime();remember();session++;clearTimeout(skipTimer);queuedTime=null;hideCC();subtitle.hidden=true;menu.hidden=true;$('#rate').setAttribute('aria-expanded','false');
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
 seekBeforeLoad=null;checkPrime()
};
v.ondurationchange=()=>{if(isFinite(v.duration)&&v.duration>0){duration=v.duration;seek.max=duration;$('#total').textContent=clock(duration)}};
v.onplay=()=>{cancelPrime();icon($('#toggle'),'pause','Pause');$('#center').hidden=true;show()};
v.onplaying=()=>{busy(false);$('#center').hidden=true;show()};
v.onpause=()=>{if(!priming&&v.paused)pausedUI()};
v.onwaiting=()=>busy(true);
v.oncanplay=()=>priming?checkPrime():busy(false);
v.onseeked=()=>{if(priming)checkPrime();else busy(false);remember()};
v.onended=()=>{try{localStorage.removeItem(key)}catch{}leave()};
v.onerror=()=>{if(!hls&&v.getAttribute('src'))fail()};
const currentLabel=$('#current'),bufferBar=$('#buffer'),playedBar=$('#elapsed');
function update(t){
 const stamp=clock(t);
 if(!drag)seek.value=t;playedBar.style.width=100*t/duration+'%';
 if(currentLabel.textContent!==stamp){
   currentLabel.textContent=stamp;
   seek.setAttribute('aria-valuetext',stamp+' von '+clock(duration));
 }
 const end=t+bufferedAhead(t);
 bufferBar.style.transform='scaleX('+Math.min(1,end/duration)+')';
}
v.ontimeupdate=()=>{if(!drag&&queuedTime===null&&seekBeforeLoad===null&&!screenBox.classList.contains('idle'))update(v.currentTime);if(Date.now()-saveAt>3500){remember();saveAt=Date.now()}};
v.onprogress=()=>{if(!drag&&queuedTime===null&&seekBeforeLoad===null&&!screenBox.classList.contains('idle'))update(v.currentTime)};
window.addEventListener('pagehide',remember);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
// Coalesce repeated skips into one decoder seek so old audio requests cannot pile up.
let skipTimer,queuedTime=null;
function skip(delta){
 queuedTime=clamp((queuedTime??v.currentTime)+delta,0,duration);
 clearTimeout(skipTimer);show();update(queuedTime);
 skipTimer=setTimeout(()=>jump(queuedTime),115)
}
function jump(t){
 clearTimeout(skipTimer);queuedTime=null;
 t=clamp(t,0,duration);
 if(!v.readyState&&seekBeforeLoad!==null)seekBeforeLoad=t;
 else if(Math.abs(v.currentTime-t)>.03){
   const refill=hls&&(priming||(!v.paused&&bufferedAhead(t)<1));
   v.currentTime=t;
   if(refill)prime()
 }
 update(t);show()
}
$('#reverse').onclick=()=>skip(-10);
$('#forward').onclick=()=>skip(10);
seek.onpointerdown=()=>{clearTimeout(skipTimer);queuedTime=null;drag=true;show()};
seek.oninput=()=>{update(+seek.value);if(!drag)jump(+seek.value)};
seek.onchange=()=>{if(drag)jump(+seek.value);drag=false;$('#bubble').hidden=true};
seek.onpointerup=()=>{if(drag){drag=false;jump(+seek.value)}$('#bubble').hidden=true};
seek.onpointercancel=()=>{drag=false;show()};
seek.onpointermove=e=>{
 const b=$('#bubble'),r=seek.getBoundingClientRect(),rotated=r.height>r.width;
 const w=rotated?r.height:r.width,x=clamp(rotated?e.clientY-r.top:e.clientX-r.left,0,w);
 b.hidden=false;b.textContent=clock(x/w*duration);b.style.left=clamp(x,35,w-35)+'px'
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
$('#rate').onclick=()=>{hideCC();menu.hidden=!menu.hidden;$('#rate').setAttribute('aria-expanded',!menu.hidden);show()};
for(const r of [.5,.75,1,1.25,1.5,1.75,2]){
 const btn=document.createElement('button');btn.textContent=r===1?'Normal':r.toLocaleString('de-DE')+'×';btn.setAttribute('aria-pressed',r===1);
 btn.onclick=()=>{v.defaultPlaybackRate=v.playbackRate=r;$('#rate').textContent=r.toLocaleString('de-DE')+'×';for(const el of menu.children)el.setAttribute('aria-pressed',el===btn);closeSpeed()};menu.append(btn)
}
screenBox.addEventListener('pointerdown',e=>{if(!e.target.closest('.speed')&&!menu.hidden)closeSpeed()});
// Prefer native fullscreen. Keep the whole player usable if the browser refuses orientation lock.
const root=document.documentElement;
const nativeFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
const requestFull=root.requestFullscreen||root.webkitRequestFullscreen;
const closeFull=document.exitFullscreen||document.webkitExitFullscreen;
let inlineFull=false,landscape=false,changing=false;
const isFull=()=>!!nativeFull()||inlineFull;
function syncFull(){
 const active=isFull(),mobile=touchDevice&&active;
 root.classList.toggle('cinema-wide',mobile);
 document.querySelectorAll('.full').forEach(el=>icon(el,active?'shrink':'expand',active?'Vollbild verlassen':'Vollbild'));
 if(mobile!==landscape){
   landscape=mobile;
   if(mobile&&nativeFull()){
     try{screen.orientation?.lock?.('landscape')?.catch(()=>{});}catch{}
   }else if(!mobile){
     try{screen.orientation?.unlock?.()}catch{}
   }
 }
 if(!screenBox.hidden)show()
}
async function exitFull(){
 inlineFull=false;
 try{if(nativeFull())await closeFull.call(document)}catch{}
 syncFull()
}
async function full(){
 if(changing)return;
 changing=true;
 try{
   if(isFull()){await exitFull();return}
   if(requestFull){
     try{await requestFull.call(root,{navigationUI:'hide'})}catch{}
   }
   if(!nativeFull()){
     if(touchDevice)inlineFull=true;
     else toast('Vollbild ist hier nicht verfügbar')
   }
   syncFull()
 }finally{changing=false}
}
document.querySelectorAll('.full').forEach(el=>{
 el.onclick=full;
 el.hidden=!touchDevice&&!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
});
document.addEventListener('fullscreenchange',syncFull);
document.addEventListener('webkitfullscreenchange',syncFull);
window.addEventListener('pagehide',()=>{if(landscape)exitFull()});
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
 toggle()
};
v.ondblclick=e=>{if(!matchMedia('(pointer:coarse)').matches&&e.pointerType!=='touch')toggle();full()};
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||details.open)return;
 if(screenBox.hidden){if(e.key==='Escape'&&inlineFull)exitFull();if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('#start').click()}return}
 show();
 if(e.key==='Escape'){if(!languages.hidden)hideCC();else if(!menu.hidden)closeSpeed();else if(isFull())exitFull();else leave();return}
 if(e.target.matches('input')&&e.key.startsWith('Arrow'))return;
 if(e.code==='Space'&&e.target.matches('button:focus-visible')&&e.target!==$('#toggle')&&e.target!==$('#center'))return;
 const fn={KeyC:()=>chooseCC(language==='off'?'de':'off'),Space:toggle,KeyK:toggle,KeyJ:()=>skip(-10),KeyL:()=>skip(10),ArrowLeft:()=>skip(-10),ArrowRight:()=>skip(10),ArrowUp:()=>adjust(v.volume+.05),ArrowDown:()=>adjust(v.volume-.05),KeyM:()=>$('#mute').click(),KeyF:full,Home:()=>jump(0),End:()=>jump(duration-10)}[e.code];
 if(fn){e.preventDefault();fn()}
});
