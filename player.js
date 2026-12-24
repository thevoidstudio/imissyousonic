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
 if(b.give&&!keys.includes(b.give)){keys.push(b.give);save();document.querySelectorAll('.Inventory').forEach(x=>x.textContent=keys.join(' · '));document.querySelectorAll('[data-when]').forEach(x=>{if(keys.includes(x.dataset.when))x.hidden=false});if(!b.link)flash('Found '+b.give)}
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
 const dx=(m.x||0)/100*r.width+r.left-here.left,dy=(m.y||0)/100*r.width+r.top-here.top
 const from=getComputedStyle(x).translate==='none'?'0px 0px':getComputedStyle(x).translate
 const to=moved&&m.travel!=='stay'?'0px 0px':moved?from:dx+'px '+dy+'px'
 const positions=m.travel==='return'?[from,to,from]:[from,to]
 const anim=x.animate({translate:positions},opt)
 x.style.translate=positions.at(-1);moved=m.travel!=='return'&&(!moved||m.travel==='stay')
 tasks.push(anim.finished)
 }
 if(m.animation==='Fade')tasks.push(x.animate({opacity:[b.opacity/100||1,0,b.opacity/100||1]},opt).finished)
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

function show(slug){
 timers.forEach(clearTimeout);timers=[];document.onkeydown=null
 let p=pageFor(slug)
 if(!p){p=pages[0];slug=''}
 current=slug;visits[slug]=(visits[slug]||0)+1;save()
 root.replaceChildren();root.style.backgroundColor=p.bg;root.className=(p.theme||'')+' '+(p.mobile==='stack'?'stack':'')
 document.title=p.name+' · IMISSYOUSONIC'
 if(preview)parent.postMessage({signalPage:slug},location.origin)
 const main=el('main',p.layout||'');root.append(main)
 if(p.note)main.append(document.createComment(' '+p.note.replaceAll('--','—')+' '))
 const pageKeys=[]
 p.blocks.forEach((b,k)=>{
 const t=b.kind,v=b.text||'',x=el('div','item '+t)
 main.append(x)
 Object.assign(x.style,{left:b.x+'%',top:b.y+'cqw',width:b.w+'%',height:b.h+'cqw',fontSize:b.size+'cqw',color:b.color,opacity:String((b.opacity??100)/100),fontFamily:b.font==='Sonic 1 Title Card'?'"Sonic 1 Title Card","Press Start 2P",monospace':b.font==='Press Start 2P'?'"Press Start 2P",monospace':b.font||'',textAlign:b.align||'',rotate:(b.angle||0)+'deg'})
 if(b.when){x.dataset.when=b.when;x.hidden=!keys.includes(b.when)}
 if(b.after){x.style.visibility='hidden';later(()=>x.style.visibility='visible',number(b.after)*1000)}
 if(b.effect&&b.effect!=='Loop'){x.classList.add(b.effect);if(b.speed)x.style.animationDuration=number(b.speed)+'s'}
 if(t==='Code'){codeFrame(x,b);return}
 wireMotion(x,b,main)
 if(t==='Image'||t==='Audio'){
 if(!b.src){x.textContent='';return}
 const src=assets[b.src]||b.src||''
 const url=src.startsWith('data:')||preview?src:new URL(src,base).href
 if(t==='Audio'){const a=el('audio');a.src=url;a.controls=true;a.loop=!!b.repeat;a.preload='none';x.append(a);return}
 if(b.effect==='Loop'){
 if(!b.x&&!b.y&&b.w===100&&b.h===70)x.classList.add('fullLoop')
 const loop=el('div','Loop');loop.style.backgroundImage='url("'+url+'")';if(b.speed)loop.style.animationDuration=number(b.speed)+'s';x.append(loop)
 }else{const img=el('img');img.src=url;img.alt=v;x.append(img)}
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
 if(slug==='dontkillyourself')root.append(el('aside','','Fictional ARG puzzle · No messages are sent'))
 window.scrollTo(0,0)
}
function route(){return location.hash.startsWith('#/')?location.hash.slice(2):location.pathname.slice(base.pathname.length).replace(/index\.html$/,'').replace(/\/$/,'')}
if(preview){
 addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return
 if(e.data.pages){pages=e.data.pages;show(e.data.slug)}
 if(e.data.reset)reset()
 if(e.data.back)show(trail.pop()??'')
 })
}else{
 fetch(new URL('story.json',base),{cache:'no-store'}).then(r=>r.json()).then(data=>{
 if(!data.pages?.length)throw Error()
 pages=data.pages;assets=data.assets||{};show(route());window.onpopstate=()=>show(route())
 }).catch(()=>{if(!root.querySelector('main'))root.textContent='This page could not load. Please refresh.'})
}
})()
