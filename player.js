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
 node.onclick=()=>run(b);node.onkeydown=e=>{if(e.target===node&&e.key==='Enter')run(b)}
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
 Object.assign(x.style,{left:b.x+'%',top:b.y+'cqw',width:b.w+'%',height:b.h+'cqw',fontSize:b.size+'cqw',color:b.color,opacity:String((b.opacity??100)/100),fontFamily:b.font||'',textAlign:b.align||'',rotate:(b.angle||0)+'deg'})
 if(b.when){x.dataset.when=b.when;x.hidden=!keys.includes(b.when)}
 if(b.after){x.style.visibility='hidden';later(()=>x.style.visibility='visible',number(b.after)*1000)}
 if(b.effect&&b.effect!=='Loop'){x.classList.add(b.effect);if(b.speed)x.style.animationDuration=number(b.speed)+'s'}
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
