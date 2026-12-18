/* Meebo Studio: shared script for every page */
(function(){
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

/* smooth scrolling */
if(window.Lenis&&!reduce){var l=new Lenis({lerp:.1,smoothWheel:true});window.__lenis=l;var raf=function(t){l.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf)}

/* nav */
var nav=$('#nav'),tog=nav&&$('.mtoggle',nav);
if(tog){tog.addEventListener('click',function(){var o=nav.classList.toggle('open');tog.setAttribute('aria-expanded',o);tog.textContent=o?'Close':'Menu';if(window.__lenis){o?__lenis.stop():__lenis.start()}document.documentElement.style.overflow=o?'hidden':''})}
addEventListener('scroll',function(){nav&&nav.classList.toggle('scrolled',scrollY>10)},{passive:true});
var sig=$('#heroSig');
if(sig&&nav&&'IntersectionObserver' in window){new IntersectionObserver(function(e){nav.classList.toggle('show-logo',!e[0].isIntersecting)},{rootMargin:'-74px 0px 0px 0px'}).observe(sig)}else if(nav){nav.classList.add('show-logo')}

/* in-page anchors glide with Lenis */
$$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){var id=a.getAttribute('href');if(id.length<2)return;var el=$(id);if(!el)return;e.preventDefault();if(window.__lenis){__lenis.scrollTo(el,{offset:-80})}else{scrollTo({top:el.getBoundingClientRect().top+scrollY-80,behavior:reduce?'auto':'smooth'})}history.replaceState(null,'',id)})});

/* palette fan (home) */
var deck=$('#deck');
if(deck){var fcs=$$('.fc',deck),N=fcs.length,cap=$('#deckCap'),capDef=cap.innerHTML,tick=false;
 var say=function(b){cap.innerHTML=b?'<b>'+b.dataset.name+'</b>, '+b.dataset.city:capDef};
 fcs.forEach(function(b){b.addEventListener('mouseenter',function(){say(b)});b.addEventListener('focus',function(){say(b)});b.addEventListener('mouseleave',function(){say(null)});b.addEventListener('blur',function(){say(null)})});
 var fan=function(){tick=false;var r=deck.getBoundingClientRect(),vh=innerHeight,p=reduce?1:Math.min(1,Math.max(0,(vh-r.top)/(vh*.75)));p=1-Math.pow(1-p,3);var s=innerWidth<600?6.2:7.4;fcs.forEach(function(b,i){b.style.rotate=((i-(N-1)/2)*s*p).toFixed(2)+'deg'})};
 addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(fan)}},{passive:true});addEventListener('resize',fan);fan()}

/* work filters */
var fl=$('#filters');
if(fl){var cards=$$('#wall .card');fl.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var g=b.dataset.g;$$('button',fl).forEach(function(x){x.setAttribute('aria-pressed',x===b)});cards.forEach(function(c){c.hidden=!(g==='all'||(' '+c.dataset.tags+' ').indexOf(' '+g+' ')>-1)})})}

/* reels play only while on screen */
var vids=$$('video[data-lazy]');
if(vids.length&&'IntersectionObserver' in window){var vo=new IntersectionObserver(function(es){es.forEach(function(en){var v=en.target;if(en.isIntersecting&&!reduce){if(v.preload==='none'){v.preload='auto';v.load()}var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()})},{threshold:.35});vids.forEach(function(v){vo.observe(v);if(reduce)v.controls=true})}

/* copy email */
$$('[data-copy]').forEach(function(b){b.addEventListener('click',function(){if(!navigator.clipboard)return;navigator.clipboard.writeText(b.dataset.copy).then(function(){var t=b.textContent;b.textContent='Copied';setTimeout(function(){b.textContent=t},1800)}).catch(function(){})})});

/* contact form: sends to hello@meebostudio.com through FormSubmit */
var f=$('#cform');
if(f){var note=$('#f-note'),send=$('#f-send'),note0=note.textContent;
 var v=function(n){return (f.elements[n]&&f.elements[n].value||'').trim()};
 f.addEventListener('input',function(e){var lb=e.target.closest('label');if(lb)lb.classList.remove('bad')});
 f.addEventListener('submit',function(e){e.preventDefault();
  var ok=true,checks=[['name',function(x){return x.length>1}],['email',function(x){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)}],['message',function(x){return x.length>4}]];
  checks.forEach(function(c){var good=c[1](v(c[0]));f.elements[c[0]].closest('label').classList.toggle('bad',!good);if(!good)ok=false});
  if(!ok){note.textContent='Please add your name, a working email and a few lines about your business.';note.classList.add('err');return}
  if(v('_honey'))return;
  send.disabled=true;send.textContent='Sending';note.classList.remove('err');note.textContent=note0;
  fetch('https://formsubmit.co/ajax/hello@meebostudio.com',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({name:v('name'),email:v('email'),phone:v('phone')||'Not given',message:v('message'),page:location.pathname,_subject:'New enquiry from meebostudio.com',_template:'table',_replyto:v('email')})})
  .then(function(r){return r.json().then(function(j){if(!r.ok||String(j.success)==='false')throw 0;return j})})
  .then(function(){var d=document.createElement('div');d.className='f-done';var h=document.createElement('h3');h.textContent='Thank you, '+v('name').split(' ')[0]+'. Your message is with us.';var p=document.createElement('p');p.textContent='We\u2019ll reply from hello@meebostudio.com, usually the same day.';d.appendChild(h);d.appendChild(p);f.replaceChildren(d)})
  .catch(function(){send.disabled=false;send.textContent='Send';note.classList.add('err');note.innerHTML='That didn\u2019t go through. Please write to <a class="lnk" href="mailto:hello@meebostudio.com">hello@meebostudio.com</a> or WhatsApp us.'})})}
})();
/* Shelf test: make your pack stand out among plain ones */
(function(){const g=document.getElementById('shelfGame');if(!g)return;
const body=g.querySelector('#packBody'),top=g.querySelector('#packTop'),label=g.querySelector('#packLabel'),pk=g.querySelector('#myPack'),svg=g.querySelector('svg');
const pctEl=g.querySelector('#shelfPct'),bar=g.querySelector('#shelfBar'),ver=g.querySelector('#shelfVerdict');
const S={c:'#C9C9CE',p:'none',s:'pouch'};
const shapes={pouch:['M214 256V86l16-24h100l16 24v170z','M230 62h100l-8 -14h-84z'],box:['M206 256V70h148v186z','M206 70h148v-12H206z'],tin:['M218 256V84q0-14 14-14h96q14 0 14 14v172z','M222 70h116q0-14-14-16h-88q-14 2-14 16z']};
const lum=h=>{const n=parseInt(h.slice(1),16),r=(n>>16&255)/255,g2=(n>>8&255)/255,b2=(n&255)/255;return {l:.299*r+.587*g2+.114*b2,sat:Math.max(r,g2,b2)-Math.min(r,g2,b2)}};
function score(){const k=lum(S.c),base=.79;let v=Math.min(1,Math.abs(k.l-base)*1.25)*45+k.sat*40+(S.p!=='none'?12:0)+(S.s!=='pouch'?3:0);return Math.max(4,Math.min(100,Math.round(v)))}
function render(bump){svg.style.setProperty('--pk',S.c);body.setAttribute('d',shapes[S.s][0]);top.setAttribute('d',shapes[S.s][1]);
 body.setAttribute('fill',S.p==='none'?S.c:'url(#'+S.p+')');top.setAttribute('fill',lum(S.c).l<.3?'#FF6A3D':'#1D1D1F');
 const v=score();pctEl.textContent=v+'%';bar.style.width=v+'%';ver.textContent=v<35?'Blends in':v<70?'Gets noticed':'Stops people mid-aisle';
 g.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===S.c));g.querySelectorAll('[data-p]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===S.p));g.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===S.s));
 if(bump){pk.classList.remove('bump');void pk.getBBox();pk.classList.add('bump')}}
g.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.c)S.c=t.dataset.c;if(t.dataset.p)S.p=t.dataset.p;if(t.dataset.s)S.s=t.dataset.s;render(true)});
render(false);})();