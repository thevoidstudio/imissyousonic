(()=>{
'use strict'
const script=document.currentScript,base=new URL('.',script.src),preview=script.hasAttribute('data-preview')
const root=document.body,el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
let pages=[],assets={},current='',timers=[],keys=[],visits={},trail=[],last=''
const key='signal:'+base.pathname+(preview?'preview':'public')
const save=()=>{try{localStorage.setItem(key,JSON.stringify({keys,visits}))}catch{}}
try{const state=JSON.parse(localStorage.getItem(key)||'{}');keys=state.keys||[];visits=state.visits||{}}catch{}
const path=s=>s==='/'?'':s
function pageFor(s){return pages.find(p=>p.slug===path(s))}
function later(fn,t){timers.push(setTimeout(fn,t))}
const number=(v,d=3)=>Math.max(.1,Math.min(86400,Number(v)||d))
function flash(msg){document.querySelector('.toast')?.remove();const toast=el('div','toast',msg);toast.role='status';root.append(toast);later(()=>toast.remove(),2800)}
function reset(){visits={};keys=[];save();show(current)}
function go(s){
 if(!s)return
 if(!pageFor(s))return flash('Page not found')
 if(preview){trail.push(current);show(path(s));return}
 const u=new URL('index.html',base);u.hash=path(s)?'/'+path(s):''
 history.pushState({},'',u);show(path(s))
}
function run(b){
 if(b.need&&!keys.includes(b.need)){if(b.alt)go(b.alt);else flash(b.locked||'Missing '+b.need);return}
 if(b.give&&!keys.includes(b.give)){keys.push(b.give);save();document.querySelectorAll('.Inventory').forEach(x=>x.textContent=keys.join(' · '));document.querySelectorAll('[data-when]').forEach(x=>{if(keys.includes(x.dataset.when))x.hidden=false});if(!b.link&&b.give!=='show-access')flash('Found '+b.give)}
 if(b.link)go(b.link)
}
function action(node,b){if(!b.link&&!b.give&&!b.need)return
 node.tabIndex=0;node.role='link';node.style.cursor='pointer'
 node.onclick=()=>run(b);node.onkeydown=e=>{if(e.target===node&&e.key==='Enter')node.click()}
}
const animations={
 Shake:['none','translateX(-9%)','translateX(7%)','translateX(-5%)','translateX(3%)','none'],
 Bounce:['none','translateY(-32%)','none','translateY(-14%)','none'],
 Spin:['rotate(0deg)','rotate(360deg)'],Pop:['scale(1)','scale(1.22)','scale(.96)','scale(1)'],
 Flip:['perspective(640px) rotateY(0deg)','perspective(640px) rotateY(360deg)'],
 Swing:['rotate(0deg)','rotate(-13deg)','rotate(10deg)','rotate(-6deg)','rotate(0deg)'],
 Squash:['none','scale(1.18,.72)','scale(.84,1.17)','none'],Tilt:['none','rotate(22deg)','none'],
 Jitter:['none','translate(-4%,3%)','translate(3%,-3%)','translate(-3%,1%)','translate(4%,2%)','none']
}
function wireMotion(x,b,main){
 const m=b.motion
 if(!m||(!m.move&&!m.animation))return
 let moved=false,busy=false,replaying=false
 x.style.cursor='pointer'
 if(!['Reveal'].includes(b.kind)&&!b.link&&!b.give&&!b.need){
 x.tabIndex=0;x.role='button'
 x.addEventListener('keydown',e=>{if(e.target===x&&(e.key==='Enter'||e.key===' ')){e.preventDefault();x.click()}})
 }
 x.addEventListener('click',async e=>{
 if(replaying)return
 e.preventDefault();e.stopImmediatePropagation()
 if(busy)return
 busy=true
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const opt={duration:reduced?0:Math.min(5000,Math.max(100,+m.ms||700)),easing:['linear','ease-in','ease-out','ease-in-out'].includes(m.ease)?m.ease:'ease-in-out'}
 const tasks=[]
 try{
 if(m.move){
 const r=main.getBoundingClientRect(),here=x.getBoundingClientRect()
 const dx=(m.x||0)/100*r.width+r.left-here.left,dy=(m.y||0)/70*r.height+r.top-here.top
 const from=getComputedStyle(x).translate==='none'?'0px 0px':getComputedStyle(x).translate
 const to=moved&&m.travel!=='stay'?'0px 0px':moved?from:dx+'px '+dy+'px'
 const positions=m.travel==='return'?[from,to,from]:[from,to]
 const anim=x.animate({translate:positions},opt)
 x.style.translate=positions.at(-1);moved=m.travel!=='return'&&(!moved||m.travel==='stay')
 tasks.push(anim.finished)
 }
 if(m.animation==='Clone Flood'&&!reduced)tasks.push(flood(x,m,opt.duration))
 else if(m.animation==='Fade')tasks.push(x.animate({opacity:[b.opacity/100||1,0,b.opacity/100||1]},opt).finished)
 else if(Array.isArray(animations[m.animation]))tasks.push(x.animate({transform:animations[m.animation]},opt).finished)
 await Promise.allSettled(tasks)
 }finally{busy=false}
 if(!x.isConnected)return
 replaying=true;try{e.target.click?e.target.click():x.click()}finally{replaying=false}
 },true)
}
let faces
async function codeFrame(x,b){
 if(b.mode==='source'){x.append(el('pre','source',b.source||''));return}
 const frame=el('iframe','custom')
 frame.title=b.text||'Custom code'
 frame.setAttribute('sandbox','allow-scripts')
 frame.referrerPolicy='no-referrer'
 const family=(b.font||'monospace').replace(/[^a-zA-Z0-9 -]/g,'')
 let css=''
 if(b.font){
 faces??=fetch(new URL('fonts.css',base)).then(r=>r.text()).catch(()=>'')
 css=(await faces).split('\n').filter(s=>s.startsWith('@font-face{font-family:"'+family+'"')||s.startsWith('@font-face{font-family:"Press Start 2P"')).join('\n')
 }
 const policy="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:"
 frame.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><style>'+css+'body{margin:0;font-family:"'+family+'","Press Start 2P",monospace}button,input{font:inherit}</style>'+(b.source||'')
 x.append(frame)
}

let cleanup=[]
function flood(x,m,ms){
 return new Promise(resolve=>{
 const box=x.getBoundingClientRect(),s=getComputedStyle(x),layer=el('div','flood')
 layer.setAttribute('aria-hidden','true');root.append(layer)
 const n=Math.max(1,Math.min(140,m.copies||65)),start=performance.now()
 let count=0
 function draw(now){
 const t=Math.min(1,(now-start)/ms)
 if(!x.isConnected||t>=1){layer.remove();resolve();return}
 while(count<Math.ceil(t*n)){
 const c=el('div','',x.innerText||x.querySelector('img')?.alt||'')
 if(x.querySelector('img'))c.replaceChildren(x.querySelector('img').cloneNode())
 const f=(m.spread||45)/100*(++count/n)
 Object.assign(c.style,{position:'absolute',whiteSpace:'pre-wrap',width:box.width+'px',height:box.height+'px',font:s.font,lineHeight:s.lineHeight,textAlign:s.textAlign,letterSpacing:s.letterSpacing,color:Math.random()<.4?m.ink||'#990000':s.color,left:box.left+(Math.random()-.5)*innerWidth*f+'px',top:box.top+(Math.random()-.5)*innerHeight*f+'px',rotate:(Math.random()-.5)*22+'deg'})
 layer.append(c)
 }
 requestAnimationFrame(draw)}
 requestAnimationFrame(draw)
 })
}
function sound(x,b,url){
 const o=b.opts||{},a=el('audio'),mode=o.sound||'manual',ac=new AbortController(),signal=ac.signal
 const gain=Math.max(0,Math.min(1,(o.volume??100)/100)),start=Math.max(0,o.start||0)
 let stop=o.end>start?o.end:Infinity,fade=0,resume=false,pending=false,completed=false,waiting=false
 a.controls=!o.hide||mode==='manual';a.preload=mode==='manual'?'none':'metadata';a.src=url
 a.defaultPlaybackRate=a.playbackRate=Math.max(.5,Math.min(2,o.tempo||1))
 a.volume=o.fade?0:gain;x.append(a)
 if(!a.controls){a.style.display='none';if(mode!=='tap')x.style.display='none'}
 cleanup.push(()=>{ac.abort();cancelAnimationFrame(fade);a.pause();a.removeAttribute('src');a.load()})
 function seek(){if(a.readyState&&start<a.duration)a.currentTime=start}
 a.onloadedmetadata=()=>{if(start)seek()}
 function retry(){if(!waiting||signal.aborted)return;waiting=false;play()}
 function arm(){waiting=true;for(const name of ['click','keydown'])document.addEventListener(name,retry,{signal,capture:true})}
 function play(){if(signal.aborted||pending||x.hidden||x.style.visibility==='hidden')return
 if(o.blurPause&&document.hidden){resume=true;return}
 pending=true;a.play().catch(e=>{if(e.name==='NotAllowedError')arm()}).finally(()=>pending=false)}
 a.onplaying=()=>{completed=false;waiting=false;cancelAnimationFrame(fade)
 if(o.fade){const t=performance.now();function ramp(){if(signal.aborted||a.paused)return;const p=Math.min(1,(performance.now()-t)/(1000*o.fade));a.volume=gain*p;if(p<1)fade=requestAnimationFrame(ramp)}ramp()}}
 function finish(){
 if(completed||signal.aborted)return;completed=true;a.pause();seek()
 if(b.repeat){completed=false;play()}else if(b.link)run(b)
 }
 a.ontimeupdate=()=>{if(!a.paused&&a.currentTime>=stop)finish()}
 a.onended=finish
 if(mode==='tap'&&a.controls){x.style.display='flex';const btn=el('button','',b.text||'Play');btn.onclick=e=>{e.stopPropagation();a.paused?play():a.pause()};x.prepend(btn)}
 if(mode==='tap'){x.tabIndex=0;x.role='button';x.ariaLabel=b.text||'Toggle audio';x.style.cursor='pointer'
 x.onclick=e=>{if(e.target!==a)a.paused?play():a.pause()};x.onkeydown=e=>{if(e.target===x&&[' ','Enter'].includes(e.key)){e.preventDefault();x.click()}}}
 if(o.blurPause)document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!a.paused){resume=true;a.pause()}}else if(resume){resume=false;play()}},{signal})
 function begin(){if(x.hidden||x.style.visibility==='hidden'){later(begin,250);return}if(mode==='auto')play();if(mode==='first')arm()}
 if(mode==='first'||mode==='auto'){const d=(+b.after||0)+(+o.delay||0);d?later(begin,d*1000):begin()}
}
function minigame(x,b){
 const k=b.kind,o=b.opts||{}
 x.classList.add('mini')
 const title=el('b','',b.text),stage=el('div','board'),status=el('output'),tools=el('div','gtools')
 status.setAttribute('aria-live','polite');x.append(title,stage,status,tools)
 let won=false
 function button(parent,label,fn){const a=el('button','',label);a.onclick=fn;parent.append(a);return a}
 function win(){
 if(won)return
 if(b.need&&!keys.includes(b.need)){status.textContent=b.locked||'Missing '+b.need;return}
 won=true;stage.replaceChildren();tools.replaceChildren();status.textContent=b.success||'Access granted'
 if(b.give)run({...b,link:''})
 if(b.link)button(tools,'Continue',()=>go(b.link))
 }
 if(b.hint)button(tools,'Hint',()=>status.textContent=b.hint)
 button(tools,'Restart',()=>{const fresh=x.cloneNode(false);x.replaceWith(fresh);minigame(fresh,b)})
 function shuffle(a){for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 if(k==='Memory'){
 const labels=[...new Set((o.labels||'A,B,C,D').split(',').map(v=>v.trim()).filter(Boolean))].slice(0,8)
 if(labels.length<2)labels.splice(0,labels.length,'A','B')
 let first=null,locked=false,n=0
 shuffle(labels.concat(labels)).forEach(v=>{const c=button(stage,'?',()=>{
 if(locked||c===first)return;c.textContent=v
 if(!first){first=c;return}
 if(first.textContent===v){first.disabled=c.disabled=true;first=null;if(++n===labels.length)win()}
 else{locked=true;later(()=>{first.textContent=c.textContent='?';first=null;locked=false},650)}
 })})
 }else if(k==='Sequence'){
 const seq=o.sequence||'1423';let n=0,showing=false
 const pads=Array.from('1234',v=>button(stage,v,()=>{if(showing)return
 if(seq[n]!==v){n=0;status.textContent='Try again';return}
 status.textContent=++n+' / '+seq.length;if(n===seq.length)win()}))
 button(tools,'Watch',()=>{if(showing)return;n=0;showing=true;status.textContent='Watch…'
 Array.from(seq).forEach((v,i)=>{later(()=>pads[v-1]?.classList.add('lit'),i*650);later(()=>pads[v-1]?.classList.remove('lit'),i*650+430)})
 later(()=>{showing=false;status.textContent='Your turn'},seq.length*650)})
 }else if(k==='Lights'){
 stage.style.gridTemplateColumns='repeat(3,1fr)'
 function flip(i){tiles.forEach((c,j)=>{if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)c.setAttribute('aria-pressed',String(c.classList.toggle('lit')))})}
 const tiles=Array.from({length:9},(_,i)=>button(stage,String(i+1),()=>{flip(i);if(!tiles.some(c=>c.classList.contains('lit')))win()}))
 shuffle([0,1,2,3,4,5,6,7,8]).slice(0,o.goal||4).forEach(flip)
 }else if(k==='Tune'){
 const r=el('input');r.type='range';r.min=1;r.max=100;r.value=1;r.ariaLabel='Frequency'
 const value=el('span');stage.append(r,value);r.oninput=()=>{const d=Math.abs(+r.value-(o.goal||73));value.textContent=r.value+' · '+(d===0?'Locked':d<4?'Strong':d<12?'Weak':'Static')};r.oninput()
 button(tools,'Tune',()=>+r.value===(o.goal||73)?win():status.textContent='No signal')
 }else if(k==='Scramble'){
 const word=(b.answer?.trim()||'SIGNAL').toUpperCase(),input=el('input');input.ariaLabel='Answer';input.placeholder='Answer'
 let mix=shuffle(Array.from(word)).join('');if(mix===word)mix=word.slice(1)+word[0]
 stage.append(el('span','',Array.from(mix).join(' ')),input)
 const solve=()=>input.value.trim().toUpperCase()===word?win():status.textContent='Try again'
 input.onkeydown=e=>{if(e.key==='Enter')solve()};button(tools,'Check',solve)
 }else{
 const pad=el('canvas');pad.width=360;pad.height=150;pad.tabIndex=0;pad.ariaLabel='Scratch here or press Space repeatedly'
 stage.append(pad);const c=pad.getContext('2d');c.fillStyle='#8291af';c.fillRect(0,0,360,150);c.globalCompositeOperation='destination-out'
 function erase(u,v){c.beginPath();c.arc(u,v,23,0,7);c.fill();const data=c.getImageData(0,0,360,150).data
 let clear=0;for(let i=3;i<data.length;i+=80)if(!data[i])clear++
 const amount=Math.round(100*clear/2700);status.textContent=amount+'%';if(amount>=(o.goal||55))win()}
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
 pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;const r=pad.getBoundingClientRect();erase((e.clientX-r.left)*360/r.width,(e.clientY-r.top)*150/r.height)}
 let cursor=0;pad.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();erase(cursor%12*30+15,Math.floor(cursor/12)*30+15);cursor=(cursor+1)%60}}
 }
}

let entered=false,started=null
function cover(config,loading){
 if(config?.design){
 if(loading)started=performance.now()
 renderPage(current,config.design)
 return
 }
 const c=config||{},wrap=el('section','cover skin'+(c.style||(loading?'Bar':'Scanlines')))
 wrap.setAttribute('role',loading?'status':'region')
 const font=c.font||'VT323'
 Object.assign(wrap.style,{backgroundColor:c.bg||'#090e1b',color:c.fg||'#f2f5ff',fontFamily:font==='monospace'?font:JSON.stringify(font)+',monospace'})
 wrap.style.setProperty('--accent',c.accent||'#9fb6ff')
 if(/^data:image\/(jpeg|webp|png|gif);base64,/.test(c.art||'')){const img=el('img');img.src=c.art;img.alt='';wrap.append(img)}
 const title=el('h1','',c.title??(loading?'Loading…':'Work in progress'))
 title.style.fontSize='min('+(+c.size||48)+'px,12vw)'
 wrap.append(title,el('p','',c.body??(loading?'':'This page is still under construction.')))
 if(wrap.classList.contains('skinBar'))wrap.append(el('i'))
 if(c.style==='Dots')wrap.append(el('span','','● ● ●'))
 const to=c.to??'/'
 if(!loading&&to&&path(to)!==current&&pageFor(to)){
 const button=el('button','',c.button||'Return home');button.onclick=()=>go(to);wrap.append(button)
 }
 root.className='coverPage';root.style.backgroundColor=c.bg||'#090e1b';root.replaceChildren(wrap)
 if(loading)started=performance.now()
}
function show(slug){
 const intro=pages[0]?.loading
 current=slug
 if(intro?.enabled&&(!entered||intro.each)){
 if(started===null)cover(intro,true)
 const left=Math.max(0,Math.min(12000,intro.ms??1500)-(performance.now()-started))
 started=null;entered=true
 if(left>0){later(()=>renderPage(slug),left);return}
 }
 entered=true;renderPage(slug)
}
async function readStory(r){
 if(!r.ok)throw Error()
 if(!r.body)return r.json()
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let body='',check=true
 while(true){
 const {done,value}=await reader.read()
 if(done)break
 body+=decoder.decode(value,{stream:true})
 if(check&&body.length>10){
 if(!body.startsWith('{"intro":')||body.length>24000000)check=false
 else{
 const end=body.indexOf(',\n')
 if(end>0){check=false;const c=JSON.parse(body.slice(9,end));if(c?.enabled){assets=c.early||{};current=route();cover(c,true)}}
 }
 }
 }
 return JSON.parse(body+decoder.decode())
}
function renderPage(slug,design){

 cleanup.splice(0).forEach(fn=>fn())

 timers.forEach(clearTimeout);timers=[];document.onkeydown=null
 let p=design||pageFor(slug)
 if(!p){p=pages[0];slug=''}
 current=slug
 if(p.wip){document.title='Work in progress · IMISSYOUSONIC';cover(p.wipCustom||pages[0].placeholder,false);return}
 if(!design){visits[slug]=(visits[slug]||0)+1;save()}
 root.replaceChildren();root.style.backgroundColor=p.bg;root.className=(p.wide?'wide ':'')+(p.theme||'')+' '+(p.mobile==='stack'?'stack':'')
 document.title=p.name+' · IMISSYOUSONIC'
 if(preview)parent.postMessage({signalPage:slug},location.origin)
 const main=el('main',p.layout||'');root.append(main)
 if(p.note)main.append(document.createComment(' '+p.note.replaceAll('--','—')+' '))
 if(p.layout==='plushScene'){
  const video=el('video'),still=el('img'),play=el('button'),note=el('output')
  Object.assign(root.style,{backgroundColor:'#fcfcfc'})
  main.style.cssText='width:100vw;height:100dvh;aspect-ratio:auto;overflow:hidden;display:grid;place-items:center'
  const stage=el('div')
  stage.style.cssText='position:relative;width:min(100vw,177.77778dvh);aspect-ratio:16/9'
  still.src=new URL('plush.png',base).href
  still.alt=''
  video.playsInline=true
  video.preload='auto'
  video.src=new URL('plush.mp4',base).href
  video.disablePictureInPicture=true
  video.setAttribute('aria-hidden','true')
  for(const v of [still,video])v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none'
  video.style.opacity='0'
  play.type='button'
  play.setAttribute('aria-label','Play Tails plush animation')
  play.style.cssText='position:absolute;left:34%;width:31%;top:15%;height:71%;border:0;padding:0;background:transparent;touch-action:manipulation'
  note.style.cssText='position:absolute;bottom:3%;font:16px Arial;text-align:center'
  note.setAttribute('aria-live','polite')
  stage.append(video,still,play);main.append(stage,note)
  let busy=false
  function resetPlush(){
   busy=false;play.removeAttribute('aria-disabled')
   still.style.opacity='1';video.style.opacity='0';video.pause()
   if(video.readyState)video.currentTime=0
  }
  video.onplaying=()=>{if(busy){video.style.opacity='1';still.style.opacity='0'}}
  video.onended=resetPlush
  play.onclick=async()=>{
   if(busy)return
   busy=true;play.setAttribute('aria-disabled','true');note.textContent=''
   try{if(video.error)video.load();await video.play()}
   catch{resetPlush();note.textContent='Could not play. Tap Tails to retry.'}
  }
  cleanup.push(()=>{video.onplaying=video.onended=null;video.pause();video.removeAttribute('src');video.load()})
  return
 }
 const pageKeys=[]
 p.blocks.forEach((b,k)=>{
 const t=b.kind,v=b.text||'',x=el('div','item '+t)
 main.append(x)
 Object.assign(x.style,{left:b.x+'%',top:p.wide?b.y/70*100+'%':b.y+'cqw',width:b.w+'%',height:p.wide?b.h/70*100+'%':b.h+'cqw',fontSize:b.size+'cqw',color:b.color,opacity:String((b.opacity??100)/100),fontFamily:b.font==='Sonic 1 Title Card'?'"Sonic 1 Title Card","Press Start 2P",monospace':b.font==='Press Start 2P'?'"Press Start 2P",monospace':b.font||'',textAlign:b.align||'',rotate:(b.angle||0)+'deg'})
 const o=b.opts||{}
 if(o.fill)x.style.backgroundColor=o.fill
 if(o.outline)x.style.border=o.outline+'px solid '+(o.stroke||'#111')
 if(o.radius)x.style.borderRadius=o.radius+'px'
 if(o.shadow)x.style.boxShadow='0 8px 22px #0005'
 if(o.spacing)x.style.letterSpacing=o.spacing+'px'
 if(b.when){x.dataset.when=b.when;x.hidden=!keys.includes(b.when)}
 if(b.after){x.style.visibility='hidden';later(()=>x.style.visibility='visible',number(b.after)*1000)}
 if(b.effect&&b.effect!=='Loop'){x.classList.add(b.effect);if(b.speed)x.style.animationDuration=number(b.speed)+'s'}
 if(['Memory','Tune','Lights','Scratch','Scramble','Sequence'].includes(t)){minigame(x,b);return}
 if(t==='Code'){codeFrame(x,b);return}
 wireMotion(x,b,main)
 if(p.layout==='showGate'&&t==='Puzzle'){
  x.style.fontSize='clamp(17px,2cqw,24px)'
  x.style.fontFamily='Georgia, serif'
 }
 if(t==='Progress'){x.append(el('div','progressLine'));action(x,b);return}
 if(t==='Spinner'){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('class','spinRing')
 svg.setAttribute('aria-label',v||'Loading');svg.setAttribute('role','img')
 svg.style.animationDuration=(b.turn||1.1)+'s';svg.style.animationDirection=b.reverse?'reverse':'normal'
 const n=Math.max(3,Math.min(24,b.dots||10))
 for(let i=0;i<n;i++){
 const dot=document.createElementNS(svg.namespaceURI,'circle')
 for(const [a,val] of Object.entries({cx:50,cy:11,r:b.dotRadius||6,transform:'rotate('+i*360/n+' 50 50)',fill:'currentColor',opacity:.12+.88*i/(n-1)}))dot.setAttribute(a,String(val))
 svg.append(dot)
 }
 x.append(svg);action(x,b);return
 }
 if(t==='Image'||t==='Audio'){
 if(!b.src){x.textContent='';return}
 const src=assets[b.src]||b.src||''
 const url=src.startsWith('data:')||preview?src:new URL(src,base).href
 if(t==='Audio'){sound(x,b,url);return}
 if(b.effect==='Loop'){
 if(!b.x&&!b.y&&b.w===100&&b.h===70)x.classList.add('fullLoop')
 const loop=el('div','Loop');loop.style.backgroundImage='url("'+url+'")';if(b.speed)loop.style.animationDuration=number(b.speed)+'s';x.append(loop)
 }else{const img=el('img');img.src=url;img.alt=v;img.style.objectFit=o.fit||'contain';img.style.borderRadius='inherit';x.append(img)}
 action(x,b);return
 }
 if(t==='Text'){
 let off=0
 function append(end,r={}){
 const dest=r.link||b.link,part=el(dest?'a':'span','',v.slice(off,end));off=end
 if(r.bold)part.style.fontWeight='bold';if(r.italic)part.style.fontStyle='italic';if(r.underline)part.style.textDecoration='underline'
 if(dest){part.href=new URL('index.html#/'+path(dest),base).href;part.onclick=e=>{e.preventDefault();run({...b,link:dest})}}
 x.append(part)}
 for(const r of b.runs||[]){append(r.start);append(r.end,r)}append(v.length)
 if(!b.link&&!b.runs?.some(r=>r.link))action(x,b)
 return}
 if(t==='Puzzle'||t==='Terminal'){
 const f=el('form'),inp=el('input'),btn=el('button','',t==='Terminal'?'Run':'Enter'),out=el('output')
 inp.placeholder=v;inp.required=true;inp.autocomplete='off';inp.setAttribute('aria-label',v||'Answer')
 if(b.mask)inp.type='password'
 let tries=0
 const norm=s=>b.caseless?s.trim().toLowerCase():s.trim()
 f.onsubmit=e=>{e.preventDefault();const a=norm(inp.value);tries++
 if(!b.answer||(!b.link&&!b.give)){out.textContent='Puzzle not configured';return}
 if(b.answer.split('|').some(s=>norm(s)===a&&a)){out.textContent=b.success||'Unlocked';run(b)}
 else{out.textContent=(b.fail||'Try again')+(b.hint&&tries>=(b.attempts||3)?' · '+b.hint:'');inp.select()}}
 if(p.layout==='showGate'){
  f.style.gap='8px';out.style.fontSize='17px';out.setAttribute('aria-live','polite')
  inp.style.padding=btn.style.padding='10px';inp.style.minWidth='0'
  btn.style.background='#23518a';btn.style.color='white'
 }
 f.append(inp,btn,out);x.append(f);return}
 if(t==='Choice'){
 for(const [label,link] of [[v,b.link],[b.other||'Go back',b.alt]]){const c=el('button','',label);c.onclick=()=>run({...b,link,alt:''});x.append(c)}return}
 if(t==='Reveal'||t==='Counter'||t==='Hold'){
 const btn=el('button','',b.label||'[ ? ]');x.append(btn)
 let count=0,hold=0
 const reveal=()=>{btn.classList.remove('holding');btn.textContent=v;if(b.give)run({...b,link:''});btn.onclick=()=>run(b);btn.onpointerdown=null;btn.onkeydown=null}
 if(t==='Hold'){
 const start=()=>{if(hold)return;btn.classList.add('holding');hold=setTimeout(reveal,number(b.seconds,2)*1000);timers.push(hold)}
 const end=()=>{clearTimeout(hold);hold=0;btn.classList.remove('holding')}
 btn.onpointerdown=start;btn.onpointerleave=btn.onpointerup=btn.onpointercancel=btn.onblur=end
 btn.onkeydown=e=>{if(e.key===' '||e.key==='Enter')start()};btn.onkeyup=end
 }else btn.onclick=()=>{if(++count>=(t==='Counter'?(b.count||5):1))reveal()}
 return}
 if(t==='Keyphrase'){if(b.answer&&(!b.when||keys.includes(b.when)))pageKeys.push(b);x.remove();return}
 if(t==='Timer'){
 const deadline=b.date?Date.parse(b.date):Date.now()+1000*number(b.seconds,30)
 const tick=()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));x.textContent=v+' '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left)later(tick,500);else{x.textContent=b.success||'Unlocked';action(x,b);if(!b.date&&b.link&&path(b.link)!==current)run(b)}}
 tick();return}
 if(t==='Typewriter'){let pos=0;const chars=Array.from(v);function type(){x.textContent+=chars[pos++]||'';if(pos<chars.length)later(type,1000/(b.rate||15))}type()}
 else if(t==='Inventory')x.textContent=keys.join(' · ')||v
 else if(t==='Visit')x.textContent=visits[slug]>=(b.count||2)?(b.other||'Welcome back'):v
 else if(t==='Random'){const options=v.split('\n').filter(Boolean);x.textContent=options[Math.floor(Math.random()*options.length)]||''}
 else if(t==='Hotspot'){x.style.setProperty('--hot-w',b.w+'%');x.style.setProperty('--hot-h',b.h+'cqw');x.setAttribute('aria-label',v||'Inspect')}
 else if(t==='Reset'){const btn=el('button','',v);btn.onclick=()=>{if(confirm('Clear collected items and visits?'))reset()};x.append(btn);return}
 else x.textContent=v
 action(x,b)
 })
 if(pageKeys.length){let buffer='';document.onkeydown=e=>{if(e.target.closest('input,textarea')||e.key.length!==1||e.ctrlKey||e.metaKey||e.altKey)return
 buffer=(buffer+e.key).slice(-256);for(const b of pageKeys)if(buffer.endsWith(b.answer)){buffer='';run(b);break}}}
 if(!design&&slug==='dontkillyourself')root.append(el('aside','','Fictional ARG puzzle · No messages are sent'))
 window.scrollTo(0,0)
}
function route(){return location.hash.startsWith('#/')?location.hash.slice(2):location.pathname.slice(base.pathname.length).replace(/index\.html$/,'').replace(/\/$/,'')}
if(preview){
 addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return
 if(e.data.pages){pages=e.data.pages;if(e.data.screen)renderPage(e.data.slug,e.data.screen);else show(e.data.slug)}
 if(e.data.reset)reset()
 if(e.data.back)show(trail.pop()??'')
 })
}else{
 fetch(new URL('story.json',base),{cache:'no-store'}).then(readStory).then(data=>{
 if(!data.pages?.length)throw Error()
 pages=data.pages
 const tails=pageFor('/')?.blocks.find(b=>b.kind==='Image'&&b.src==='/art/84cfa.png')
 if(tails&&!tails.link){
  tails.link='tails-plush'
  tails.text ||= 'Tails'
 }
 if(!pageFor('tails-plush'))pages.push({name:'Tails',slug:'tails-plush',bg:'#fff',layout:'plushScene',blocks:[]})
 // Keep the show entrance across Signal Studio story-only publishes.
 const entrance=pageFor('/')?.blocks.find(b=>b.kind==='Image'&&b.src==='/art/d372d.png')
 if(entrance&&!entrance.link){
  entrance.link='the-show'
  entrance.text ||= 'the show!'
  if(!pageFor('the-show'))pages.push({slug:'the-show',name:'the show!',bg:'#ffffff',mobile:'stack',layout:'showGate',blocks:[
   {kind:'Image',text:'the show!',src:entrance.src,x:25,y:12,w:50,h:16,size:2},
   {kind:'Puzzle',text:'Enter password',mask:true,answer:'DESTROY HIM',link:'',give:'show-access',success:'Access granted',fail:'Try again',x:15,y:32,w:70,h:12,size:2,color:'#173a66'},
   {kind:'Text',text:'Return home',link:'/',align:'center',x:30,y:48,w:40,h:5,size:1.6,color:'#275886'}
  ]})
 }
 if(data.intro)pages[0].loading=data.intro;assets={...data.assets,...data.intro?.early};show(route());window.onpopstate=()=>show(route())
 }).catch(()=>{if(!root.querySelector('main')){root.style.backgroundColor='#fff';root.textContent='This page could not load. Please refresh.'}})
}
})()


