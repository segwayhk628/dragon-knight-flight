// ---------- player: gets everything ready, keeps picture and sound in step, controls ----------
// With ?headless=1 it stays out of the way: tools/shoot.cjs and tools/render_film.mjs call loadAssets, boot and drawScene themselves.
const HEADLESS=/[?&]headless=1/.test(location.search);
const POSTER=1112;            // film frame behind the title
const WARM={L:[2200,2300,2420]};   // film frames that must be drawn once because their scene builds more things on the way (rooms of the forest)
const ICON={play:'M8 5v14l11-7z',pause:'M7 5h4v14H7zM13 5h4v14h-4z',again:'M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',sound:'M4 9v6h4l5 4V5L8 9zm12.5 3a3.500 3.500 0 0 0-2-3.200v6.400a3.500 3.500 0 0 0 2-3.200zm-2-7.400v2.100a5.500 5.500 0 0 1 0 10.600v2.100a7.500 7.500 0 0 0 0-14.800z',
 mute:'M4 9v6h4l5 4V5L8 9zm15.600 3 1.900-1.900-1.200-1.200-1.900 1.900-1.900-1.900-1.200 1.200 1.900 1.900-1.900 1.900 1.200 1.200 1.900-1.900 1.900 1.900 1.200-1.200z',full:'M5 5h5v2H7v3H5zM14 5h5v5h-2V7h-3zM5 14h2v3h3v2H5zM17 14h2v5h-5v-2h3z',small:'M8 5h2v5H5V8h3zM14 5h2v3h3v2h-5zM5 14h5v5H8v-3H5zM14 14h5v2h-3v3h-2z'};
const clockText=s=>floor(s/60)+':'+String(floor(s%60)).padStart(2,'0');

function startPlayer(){
 const $=id=>document.getElementById(id),box=$('film'),cv=$('c'),cover=$('cover'),startB=$('start'),statusP=$('status'),note=$('note'),segs=$('segs'),strip=$('strip'),seekI=$('seek'),tip=$('tip'),head=$('head'),veil=$('veil').firstElementChild,playB=$('play'),timeB=$('time').firstElementChild,sceneS=$('scene'),muteB=$('mute'),volI=$('vol'),sizeS=$('size'),fullB=$('full');
 const END=FRAMES+HOLD,LEN=END/FPS,B=1000/FPS;
 const sound=new Sound(LEN),clock=new FilmClock(),cad=new Cadence(FPS),pace=new Pace();
 // phase: load, ready (never started), run (started at least once), fail. n: film frame, a fraction while the film runs
 const st={phase:'load',wanted:false,playing:false,hold:false,starting:false,n:0,from:0,size:720,fg:1,shown:null,drawn:0,left:0};
 const dead={};                                   // scenes this computer cannot draw: key -> error
 const costKey=n=>{const f=filmToSource(n);return sceneOf(f)+shotAt(f)[0];};
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),breathe=()=>Promise.race([new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0))),wait(80)]);   // lets the page paint, also in a hidden tab

 // ---- pictures -------------------------------------------------------------------------------------------------
 const flight=[];let lastDone=0,poll=0,want=null;  // pictures given to the graphics card and not finished; a still that waits for its turn
 // picture height and fg (2: the layer with the rider twice as large as the picture). Above 720 lines two samples instead of four keep that layer under half a gigabyte; where it does not fit into the memory it stays at picture size
 let few=false;function fitTo(h,fg){if(h!==H||fg<FGK){POST.fg.ms=4;resizeAll(h*16/9,h,1);}if(fg<=FGK)return;
  try{POST.fg.ms=few&&h>720?2:4;resizeAll(W,H,fg);for(let e;(e=gl.getError());)if(e===gl.OUT_OF_MEMORY)throw new Error('not enough graphics memory');}
  catch(e){console.warn('The rider is drawn at picture size: '+(e&&e.message||e));POST.fg.ms=4;POST.fg.alloc(W,H);FGK=pace.fg=st.fg=1;pace.twin={};pace.big=false;}}
 function paint(n,h,fg=1){const f=filmToSource(min(n,FRAMES-1)),k=costKey(n),t0=performance.now();
  if(h!==H||fg!==FGK)fitTo(h,fg);
  try{if(dead[k])throw dead[k];drawScene(f);}
  catch(e){if(!dead[k]){dead[k]=e;console.error('Scene '+k+' cannot be drawn: '+(e&&e.message||e));}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.clearColor(.06,.08,.09,1);gl.clear(gl.COLOR_BUFFER_BIT);}
  st.shown={n,k,h,fg:FGK};return t0;}
 // hands a picture over and watches when it is done; that time is what the choice of size works with
 function show(n,h,fg){const t0=paint(n,h,fg),k=st.shown.k;flight.push({s:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),k,h,fg:FGK,t0});gl.flush();watch();}
 function watch(){if(poll||!flight.length)return;poll=setTimeout(()=>{poll=0;
  while(flight.length){const g=flight[0];if(!gl.isContextLost()&&gl.clientWaitSync(g.s,0,0)===gl.TIMEOUT_EXPIRED)break;gl.deleteSync(g.s);flight.shift();const now=performance.now(),ms=now-max(g.t0,lastDone);lastDone=now;if(dead[g.k])continue;
   if(st.playing&&!st.hold){st.drawn++;pace.note(g.k,g.h,ms,g.fg);if(g.k===pace.key&&(pace.now!==st.size||pace.fg!==st.fg)){st.size=pace.now;st.fg=pace.fg;sizeText();}}else pace.learn(g.k,g.h,ms,g.fg);}
  if(want!=null&&!flight.length){const n=want;want=null;still(n);}watch();},2);}
 // a picture while the film stands or the hand is on the strip: always the newest one; at rest it is drawn once more at full size
 let rest=0;function still(n){clearTimeout(rest);if(st.phase==='load'||st.phase==='fail')return;if(flight.length){want=n;return;}
  const h=pace.pick(costKey(n));if(!st.shown||st.shown.n!==n||st.shown.h<h||st.shown.fg<pace.fg)show(n,h,pace.fg);
  if(!st.playing)rest=setTimeout(()=>{const q=pace.fix||pace.fit;if(st.playing||st.n!==n||want!=null)return;if(flight.length)return still(n);const k=costKey(n),g=pace.guess(k,q,2),fg=g>0&&g<700?2:1;if((q>st.shown.h||fg>st.shown.fg)&&pace.guess(k,q,fg)<700)show(n,q,fg);sizeText();},260);}

 // ---- time -----------------------------------------------------------------------------------------------------
 // film seconds at p (ms of the steady clock): the sound leads; where there is no sound the steady clock goes on by itself. Just after a start this is a little less than st.from, because the sound needs a moment
 let own={t:0,p:0,free:true},run=0,raf=0,lastTs=0,sceneNow='';
 function filmTime(p){const h=sound.heard(),alone=own.t+(p-own.p)/1000;let t=alone;
  if(h==null)clock.reset();else if(own.free&&own.t>st.from&&abs(h-alone)>.12)sound.play(alone);   // the sound comes late: it joins where the picture is
  else t=clock.read(h,p/1000);
  own={t:max(t,st.from),p,free:h==null};return h==null?own.t:t;}
 function tick(ts){if(!st.playing){raf=0;return;}raf=requestAnimationFrame(tick);cad.refresh(ts-lastTs);lastTs=ts;if(st.hold)return;
  const p=performance.now(),t=filmTime(p)-clamp(p-ts,0,25)/1000;st.n=clamp(max(t,st.from)*FPS,0,END-1);if(t>=LEN)return finish();
  if(own.free&&!st.told&&p-st.begun>2500){st.told=true;say('No sound on this device. The film runs without it.',5000);}
  const cost=pace.guess(costKey(st.n),st.size,st.fg);if(flight.length<(cost<1.35*B?2:1)){
   const f=cad.due(max(t+(cost+cad.ms)/1000,st.from));   // a picture is drawn for the moment at which it will be seen: it has to be finished and to wait for the screen
   if(f>=0&&f<END){const k=costKey(f);if(k!==sceneNow){sceneNow=k;st.size=pace.pick(k);st.fg=pace.fg;sizeText();if(dead[k])say('This scene cannot be drawn on this device.',4000);}if(st.shown&&f>st.shown.n+1&&f<st.shown.n+30)st.left+=f-floor(st.shown.n)-1;show(f,st.size,st.fg);}}
  meter();}
 function begin(){const p=performance.now();st.begun=p;st.from=st.n/FPS;own={t:st.from,p,free:true};clock.reset();cad.jump();sceneNow='';sound.play(st.from);}
 // the title stays until picture and sound begin
 function lift(){if(!box.classList.contains('idle')||st.phase!=='run')return;const had=cover.contains(document.activeElement)||document.activeElement===document.body;box.classList.remove('idle');cover.style.opacity=$('poster').style.opacity=0;setTimeout(()=>{if(st.phase==='run')cover.hidden=$('poster').hidden=true;},400);if(had)playB.focus({preventScroll:true});layout();}
 async function play(){if(st.phase==='load'){st.wanted=true;return;}if(st.phase==='fail'||st.playing)return;const me=++run,ok=sound.wake();
  if(st.n>=END-1)st.n=0;st.n=floor(st.n);if(st.phase==='ready'){st.phase='run';seekI.disabled=false;startB.setAttribute('aria-busy','true');startB.lastElementChild.textContent='Starting';}
  st.playing=st.hold=st.starting=true;face();wakeUi();still(st.n);if(ok){await Promise.race([sound.load(),wait(8000)]);await sound.up();}if(me!==run)return;   // stopped again meanwhile
  lift();
  st.hold=st.starting=false;begin();lastTs=performance.now();if(!raf)raf=requestAnimationFrame(tick);stayAwake(true);}
 function pause(at){run++;if(!st.playing)return;lift();if(!st.hold)st.n=at??(st.shown?st.shown.n:floor(st.n));st.playing=st.hold=st.starting=false;sound.stop();cancelAnimationFrame(raf);raf=0;clearTimeout(settle);still(st.n);face();meter();wakeUi();stayAwake(false);}
 const finish=()=>pause(END-1);
 const toggle=()=>{st.playing?pause():play();};
 // jump: the sound is silent while keys repeat or the strip is dragged and starts again when the place is found
 let settle=0;function hold(n){n=clamp(Math.round(n),0,END-1);clearTimeout(settle);if(st.playing&&!st.hold){st.hold=true;sound.stop();}st.n=n;still(n);meter(true);wakeUi();}
 function release(ms=0){clearTimeout(settle);settle=setTimeout(()=>{if(st.playing&&st.hold&&!st.starting){st.hold=false;begin();}},ms);}
 function seek(n){if(st.phase!=='run')return;hold(n);release(140);}
 const chapterStep=d=>{const i=CHAPTERS.indexOf(chapterAt(st.n)),back=d<0&&st.n-CHAPTERS[i].from>45?i:i+d;return CHAPTERS[clamp(back,0,CHAPTERS.length-1)].from;};
 let lock=null;async function stayAwake(on){const may=document.featurePolicy||document.permissionsPolicy;try{if(on&&!lock&&navigator.wakeLock&&!(may&&!may.allowsFeature('screen-wake-lock')))lock=await navigator.wakeLock.request('screen');else if(!on&&lock){const l=lock;lock=null;await l.release();}}catch(e){lock=null;}}

 // ---- controls -------------------------------------------------------------------------------------------------
 const icon=(b,k)=>b.querySelector('path').setAttribute('d',ICON[k]),name=(b,t,key)=>{b.setAttribute('aria-label',t);b.title=t+(key?' ('+key+')':'');};
 function face(){const end=!st.playing&&st.n>=END-1&&st.phase==='run';icon(playB,st.playing?'pause':end?'again':'play');name(playB,st.playing?'Pause':end?'Play again':'Play','space');}
 function faceSound(){const off=sound.mute||!sound.vol;icon(muteB,off?'mute':'sound');name(muteB,off?'Sound on':'Sound off','M');volI.value=sound.mute?0:Math.round(sound.vol*100);volI.style.setProperty('--v',volI.value+'%');}
 function volume(v,m){if(!m&&!v)m=true,v=sound.vol||1;sound.set(v,m);faceSound();}
 function sizeText(){const o=sizeS.options[0],t='Auto'+(st.phase==='run'&&!pace.fix?' ('+(st.playing?st.size:H)+'p)':'');if(o.text!==t)o.text=t;}
 let noteT=0;function say(t,ms){note.textContent=t;clearTimeout(noteT);noteT=setTimeout(()=>note.textContent='',ms);}
 // places on the strip: every chapter has its own piece, wide as its length, with a gap between
 let geo=[],wide=1;function measureStrip(){const r=strip.getBoundingClientRect();wide=r.width||1;geo=[...segs.children].map(e=>{const q=e.getBoundingClientRect();return[q.left-r.left,q.width];});}
 const xOf=n=>{const i=CHAPTERS.indexOf(chapterAt(min(n,FRAMES-1))),c=CHAPTERS[i],g=geo[i];return g?g[0]+g[1]*clamp((n-c.from)/(c.to-c.from)):0;};
 const nOf=x=>{for(let i=0;i<geo.length;i++){const[a,w]=geo[i],c=CHAPTERS[i];if(x<a+w+1.5||i===geo.length-1)return clamp(c.from+(c.to-c.from)*(x-a)/w,c.from,c.to-1);}return 0;};
 let sec=-1,chap=null;function meter(byHand){const n=min(st.n,END-1),x=xOf(n),s=floor(n/FPS+1e-6),c=chapterAt(n);head.style.transform=`translateX(${x}px)`;veil.style.transform=`translateX(${x}px)`;
  if(s!==sec||byHand){sec=s;timeB.textContent=clockText(s);if(byHand||document.activeElement!==seekI){seekI.value=floor(n);seekI.setAttribute('aria-valuetext',`${floor(s/60)} min ${s%60} s, ${c.name}`);}}
  if(c!==chap){chap=c;sceneS.value=c.key;cv.setAttribute('aria-label','Film picture: '+c.name);}}
 // while the film runs the controls leave after a moment without movement
 let calm=0,over=false,choosing=0;function wakeUi(){box.classList.remove('calm');clearTimeout(calm);if(st.playing)calm=setTimeout(()=>{if(st.playing&&!over&&!drag&&performance.now()>choosing)box.classList.add('calm');else wakeUi();},$('ui').querySelector(':focus-visible')?6000:2600);}
 for(const s of[sceneS,sizeS])for(const e of['pointerdown','keydown'])s.addEventListener(e,()=>choosing=performance.now()+9000);
 function layout(){const full=!!(document.fullscreenElement||document.webkitFullscreenElement)||box.classList.contains('fill');box.classList.toggle('over',full||innerHeight<520);icon(fullB,full?'small':'full');name(fullB,full?'Leave full screen':'Full screen','F');
  measureStrip();const r=$('stage').getBoundingClientRect(),tile=strip.clientHeight*1.5;for(const e of segs.children){const c=[...e.children],m=max(1,Math.round(e.clientWidth/tile));c.forEach((q,i)=>q.hidden=i>=m);}
  const was=pace.fit;pace.screen(r.height*(window.devicePixelRatio||1));if(st.phase==='run'){if(was!==pace.fit){if(st.playing)sceneNow='';else still(st.n);}meter(true);sizeText();}}
 let layT=0;addEventListener('resize',()=>{clearTimeout(layT);layT=setTimeout(layout,120);});new ResizeObserver(()=>{clearTimeout(layT);layT=setTimeout(layout,60);}).observe($('stage'));
 // the whole player goes full screen; where a frame around the page forbids that, it fills the window
 async function fullscreen(){const d=document,on=d.fullscreenElement||d.webkitFullscreenElement;if(on)return(d.exitFullscreen||d.webkitExitFullscreen).call(d);if(box.classList.contains('fill')){box.classList.remove('fill');return layout();}
  const ask=box.requestFullscreen||box.webkitRequestFullscreen;try{if(!ask||d.fullscreenEnabled===false)throw 0;await ask.call(box,{navigationUI:'hide'});try{await screen.orientation.lock('landscape');}catch(e){}}catch(e){box.classList.add('fill');layout();}}
 for(const e of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{layout();wakeUi();});

 startB.addEventListener('click',()=>{if(st.phase==='fail')return location.reload();sound.wake();if(st.phase==='load'){st.wanted=true;startB.setAttribute('aria-busy','true');startB.lastElementChild.textContent='Starts by itself';tell('Getting ready. The film starts by itself.');return;}play();});
 playB.addEventListener('click',toggle);muteB.addEventListener('click',()=>volume(sound.vol||1,!sound.mute));volI.addEventListener('input',()=>volume(volI.value/100,false));fullB.addEventListener('click',fullscreen);
 sceneS.addEventListener('change',()=>{seek(CHAPTERS.find(c=>c.key===sceneS.value).from);choosing=0;sceneS.blur();});sizeS.addEventListener('change',()=>{pace.mode(+sizeS.value);sceneNow='';if(!st.playing&&st.shown){st.shown.h=0;still(st.n);}sizeText();choosing=0;sizeS.blur();});
 seekI.addEventListener('input',()=>seek(+seekI.value));
 // picture: a click stops and starts; the first tap on a touch screen only brings the controls back
 let shy=false;$('stage').addEventListener('pointerdown',e=>{shy=e.pointerType!=='mouse'&&box.classList.contains('calm');wakeUi();});
 cv.addEventListener('click',e=>{if(st.phase!=='run'||shy)return;if(e.detail===2)fullscreen();toggle();});
 for(const e of['pointermove','pointerdown','focusin'])box.addEventListener(e,wakeUi);$('ui').addEventListener('pointerenter',e=>over=e.pointerType==='mouse');$('ui').addEventListener('pointerleave',()=>over=false);
 // strip
 let drag=false;const place=e=>nOf(e.clientX-strip.getBoundingClientRect().left);
 function hint(e){const n=place(e),x=clamp(e.clientX-strip.getBoundingClientRect().left,0,wide);tip.textContent=clockText(n/FPS)+'  '+chapterAt(n).name;tip.classList.add('on');const w=tip.offsetWidth;tip.style.transform=`translateX(${clamp(x-w/2,0,max(0,wide-w))}px)`;}
 strip.addEventListener('pointerdown',e=>{if(e.button||st.phase!=='run'&&st.phase!=='ready')return;if(st.phase==='ready'){st.n=floor(place(e));play();return;}drag=true;strip.setPointerCapture(e.pointerId);hint(e);hold(place(e));seekI.focus({preventScroll:true,focusVisible:false});e.preventDefault();});
 strip.addEventListener('pointermove',e=>{if(drag||e.pointerType==='mouse')hint(e);if(drag)hold(place(e));});
 const drop=()=>{if(!drag)return;drag=false;release();tip.classList.remove('on');};strip.addEventListener('pointerup',drop);strip.addEventListener('pointercancel',drop);strip.addEventListener('pointerleave',()=>{if(!drag)tip.classList.remove('on');});
 // keys
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return;const k=e.key.length===1?e.key.toLowerCase():e.key,onButton=e.target.tagName==='BUTTON',onVol=e.target===volI;let used=true;
  if(k===' '||k==='k'){if(onButton&&k===' ')return wakeUi();if(st.phase==='load'||st.phase==='ready')startB.click();else if(!e.repeat)toggle();}
  else if(k==='f'||k==='Escape'&&box.classList.contains('fill')){if(!e.repeat)fullscreen();}else if(k==='m'){if(!e.repeat)muteB.click();}
  else if(st.phase!=='run'||onVol&&/Arrow|Home|End|Page/.test(k))used=false;
  else if(k==='ArrowLeft'||k==='ArrowRight'){const d=k==='ArrowLeft'?-1:1;seek(e.shiftKey?chapterStep(d):st.n+d*5*FPS);}
  else if(k==='ArrowUp'||k==='ArrowDown')volume(clamp((sound.mute?0:sound.vol)+(k==='ArrowUp'?.1:-.1)),false);
  else if(k==='PageUp'||k==='PageDown')seek(chapterStep(k==='PageUp'?-1:1));else if(k==='Home')seek(0);else if(k==='End')seek(END-1);
  else if((k===','||k==='.')&&!st.playing)seek(st.n+(k===','?-1:1));else used=false;
  if(used)e.preventDefault();wakeUi();});
 sound.onstop=()=>{if(st.playing&&!st.hold)pause();};   // a call or another program took the sound away
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('The graphics card has dropped this page. Please load it again.');});

 // ---- getting ready ---------------------------------------------------------------------------------------------
 function fail(text){st.phase='fail';pause();box.classList.add('idle','fail');box.classList.remove('calm');cover.hidden=false;cover.style.opacity='';statusP.textContent=text;tell(text);$('about').hidden=true;startB.removeAttribute('aria-busy');startB.lastElementChild.textContent='Load again';startB.firstElementChild.style.display='none';for(const s of segs.children)s.classList.remove('now');}
 const step=t=>{if(statusP.textContent!==t)statusP.textContent=t;},tell=t=>$('told').textContent=t;
 // one picture, drawn and waited for: milliseconds
 function timed(n,h,fg){const t=performance.now();paint(n,h,fg);const u=new Uint8Array(4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,u);return performance.now()-t;}
 function snap(into,w,h){into.width=w;into.height=h;const c=into.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cv,0,0,w,h);}
 async function ready(){
  gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)return fail('This film needs WebGL 2 to draw its pictures, and this browser does not offer it. Please try another or newer browser and check that hardware acceleration is switched on.');
  if(!gl.getExtension('EXT_color_buffer_float'))return fail('The graphics card or browser cannot draw into floating point pictures, which this film needs. Please try another browser or device.');
  // shader programs: the graphics driver translates them side by side while the pictures are unpacked
  const par=gl.getExtension('KHR_parallel_shader_compile'),jobs=[];
  const translate=async()=>{if(!par||typeof programList!=='function')return;let i=0;for(const[fs,vs]of programList()){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs||VS_FSQ],[gl.FRAGMENT_SHADER,FS_HEAD+fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);}gl.linkProgram(p);jobs.push(p);const key=(vs||VS_FSQ)+fs;Prog.ready.has(key)||Prog.ready.set(key,[]);Prog.ready.get(key).push(p);if(++i%6===0)await wait(0);}};
  let _resAssets;window.ASSETS_READY=new Promise(r=>_resAssets=r);
  step('Unpacking shapes and pictures');tell('Getting ready');await breathe();const tr=translate();await loadAssets();$('data')?.remove();await tr;
  for(let n=-1,since=performance.now();par;){const d=jobs.filter(p=>gl.getProgramParameter(p,par.COMPLETION_STATUS_KHR)).length;if(d===jobs.length)break;if(d!==n){n=d;since=performance.now();step(`Preparing the graphics card: ${d} of ${jobs.length}`);}else if(performance.now()-since>25000)break;await wait(40);}
  step('Dressing the Dragon Knight');await breathe();layout();cv.width=1280;cv.height=720;boot(cv,{q:1,keep:false});few=[gl.RGBA16F,gl.DEPTH_COMPONENT24].every(f=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,f,gl.SAMPLES)||[]).includes(2));
  _resAssets();
  const gameOn=()=>typeof FLIGHT_GAME!=='undefined'&&FLIGHT_GAME.st.active;
  // scenes, one after the other. Each is drawn once or twice: the driver finishes its work, the strip gets its pictures, the speed gets known
  let slow=null,h1=720;const T=CHAPTERS.length;
  for(const[i,c]of CHAPTERS.entries()){if(gameOn())return;const e=segs.children[i];e.classList.add('now');step(`Preparing scene ${i+1} of ${T}: ${c.name}`);await breathe();if(gl.isContextLost()||gameOn())return;
   try{const S=SCENES[sceneOf(filmToSource(c.from))];if(!S)throw new Error('not there');if(!S.ready){S.init(QUAL);S.ready=true;}}catch(x){dead[costKey(c.from)]=x;console.error('Scene '+c.key+' cannot be prepared: '+(x&&x.message||x));}
   await breathe();if(gameOn())return;const k=costKey(c.from);
   if(!dead[k]){if(slow==null){const n=i?c.from:POSTER,p=$('poster'),h=pace.fit;let ms=timed(n,720);if(ms>200)ms=timed(n,720);   // the first drawing holds work that the driver does only once
     slow=ms>1500;h1=ms>200?360:720;if(slow)for(const s of segs.children)while(s.children.length>1)s.lastChild.remove();   // one picture then fills the whole piece of the strip
     if(!i){if(h>720&&ms*(h/720)**2<900)timed(n,h);snap(p,cv.width,cv.height);p.hidden=false;}}
    const mid=c.from+(c.to-c.from)*.5/e.children.length;if(!slow)timed(c.from,h1);timed(mid,h1);snap(e.firstChild,240,135);if(!slow)pace.learn(k,h1,timed(mid+1,h1));}
   e.classList.remove('now');}
  if(gameOn())return;step('Measuring how fast this device draws');await breathe();
  for(const[i,c]of CHAPTERS.entries()){if(gameOn())return;const k=costKey(c.from),tiles=[...segs.children[i].children];if(dead[k])continue;
   for(const n of slow?[]:[...WARM[c.key]||[],c.to-1])timed(n,360);
   for(let j=1;j<tiles.length;j++){timed(c.from+(c.to-c.from)*(j+.5)/tiles.length,360);snap(tiles[j],240,135);}
   const n=(c.from+c.to)/2;for(let j=0;j<(slow?1:2);j++)pace.learn(k,360,timed(n+j,360));const kk=costKey(c.to-1);if(kk!==k&&!dead[kk])pace.learn(kk,360,timed(c.to-20,360));await breathe();if(gl.isContextLost()||gameOn())return;}
  // time to spare: the rider twice as large and averaged down. Every scene that seems light enough tries it twice, the second time counts
  pace.big=!slow&&gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)>=SIZES[0]*32/9;
  for(const c of CHAPTERS){if(gameOn())return;const h=pace.fit,k=costKey(c.from),n=(c.from+c.to)>>1;if(!pace.big||dead[k]||pace.guess(k,h)>.5*B)continue;timed(n,h,2);const ms=timed(n+1,h,2);if(pace.big)pace.learn(k,h,ms,2);await breathe();if(gl.isContextLost()||gameOn())return;}
  if(st.phase==='fail'||gameOn())return;if(CHAPTERS.every(c=>dead[costKey(c.from)]))return fail('This computer cannot draw the scenes of this film. Please try another browser or device.');
  st.phase='ready';strip.style.cursor='pointer';for(const l of Prog.ready.values())for(const p of l)gl.deleteProgram(p);Prog.ready.clear();const r=CHAPTERS.map(c=>pace.rate(costKey(c.from),360)),fps=r.reduce((a,b)=>a+b)/r.length;st.fps=fps;
  step(fps<20?`Ready. This device is slow for it: expect about ${max(1,Math.round(fps))} pictures per second. The sound stays in time.`:'Ready');tell(statusP.textContent);
  startB.removeAttribute('aria-busy');startB.lastElementChild.textContent='原作電影模式';if(st.wanted)return play();rehearse(slow);
 }
 // while the title is still up: draw pictures from all over the film once, so that nothing is built for the first time while it runs
 async function rehearse(slow){const end=performance.now()+12000;if(slow)return;for(let n=7;n<FRAMES&&st.phase==='ready'&&performance.now()<end;n+=16){if(typeof FLIGHT_GAME!=='undefined'&&FLIGHT_GAME.st.active)return;if(!dead[costKey(n)])timed(n,360);await wait(25);}}

 // ---- page ------------------------------------------------------------------------------------------------------
 for(const c of CHAPTERS){const d=document.createElement('div');d.style.flex=`${c.to-c.from} 1 0`;for(let j=0;j<max(1,Math.round((c.to-c.from)/130));j++)d.append(document.createElement('canvas'));segs.append(d);const o=new Option(c.name,c.key);sceneS.add(o);}
 $('time').lastElementChild.textContent='/ '+clockText(LEN);seekI.max=END-1;layout();face();faceSound();
 ready().catch(e=>{console.error(e);fail('Something went wrong while the film was being prepared: '+String(e&&e.message||e).slice(0,160));});
 return{st,pace,cad,clock,sound,dead,play,pause,seek,flight,time:()=>own,costKey};
}
const film=HEADLESS?null:startPlayer();
