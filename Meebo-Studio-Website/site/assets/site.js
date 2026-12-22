/* Meebo Studio: shared script for every page */
(function(){
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var root=document.documentElement;
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var store={get:function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}};

/* light and dark: follows the device until the visitor picks one, then remembers it */
var dark=matchMedia('(prefers-color-scheme: dark)');
function current(){return root.dataset.theme||(dark.matches?'dark':'light')}
function paintTheme(){var t=current();$$('.theme').forEach(function(b){b.setAttribute('aria-checked',t==='dark');b.title=t==='dark'?'Switch to light mode':'Switch to dark mode'});var m=$$('meta[name="theme-color"]');m.forEach(function(x){x.setAttribute('content',t==='dark'?'#101010':'#FAFAFA')})}
/* the whole pill is one switch: any tap flips the theme once */
$$('.theme').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();var n=current()==='dark'?'light':'dark';root.dataset.theme=n;store.set('mb-theme',n);paintTheme()})});
if(dark.addEventListener)dark.addEventListener('change',paintTheme);
paintTheme();
window.mbTheme=function(t){if(t){root.dataset.theme=t;store.set('mb-theme',t)}else{delete root.dataset.theme;try{sessionStorage.removeItem('mb-theme')}catch(e){}}paintTheme()};

/* opening signature: plays once per visit, any tap or key skips it */
var intro=$('#intro');
if(intro&&root.classList.contains('mb-intro')){
 var end=function(){root.classList.add('intro-done')};
 intro.addEventListener('animationend',function(e){if(e.animationName==='introOut')end()});
 intro.addEventListener('click',end);addEventListener('keydown',end,{once:true});
 setTimeout(end,3400);
}

/* smooth scrolling */
var touchOS=/iPad|iPhone|iPod|Android/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(window.Lenis&&!reduce&&!touchOS){var l=new Lenis({lerp:.11,smoothWheel:true,wheelMultiplier:1,syncTouch:false});window.__lenis=l;var raf=function(t){l.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf)}

/* nav */
var nav=$('#nav'),tog=nav&&$('.mtoggle',nav);
if(tog){tog.addEventListener('click',function(){var o=nav.classList.toggle('open');tog.setAttribute('aria-expanded',o);tog.textContent=o?'Close':'Menu';if(window.__lenis){o?__lenis.stop():__lenis.start()}root.style.overflow=o?'hidden':''});
 addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open'))tog.click()})}
var scr=null,onScroll=function(){var s=scrollY>10;if(s!==scr&&nav){scr=s;nav.classList.toggle('scrolled',s)}};addEventListener('scroll',onScroll,{passive:true});onScroll();

/* in-page anchors glide with Lenis */
$$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){var id=a.getAttribute('href');if(id.length<2)return;var el=$(id);if(!el)return;e.preventDefault();if(window.__lenis){__lenis.scrollTo(el,{offset:-80})}else{scrollTo({top:el.getBoundingClientRect().top+scrollY-80,behavior:reduce?'auto':'smooth'})}history.replaceState(null,'',id)})});

/* the strip: native sideways scroll, buttons, keys and mouse drag */
var strip=$('#strip');
if(strip){var items=$$('.si',strip);
 var step=function(d){var x=strip.scrollLeft,w=strip.clientWidth,t=null;for(var i=0;i<items.length;i++){var o=items[i].offsetLeft-strip.offsetLeft-parseFloat(getComputedStyle(strip).paddingLeft);if(d>0&&o>x+8){t=o;break}if(d<0&&o<x-8)t=o}if(t===null)t=d>0?strip.scrollWidth:0;strip.scrollTo({left:t,behavior:reduce?'auto':'smooth'})};
 var pb=$('#stripPrev'),nb=$('#stripNext');if(pb)pb.addEventListener('click',function(){step(-1)});if(nb)nb.addEventListener('click',function(){step(1)});
 strip.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();step(1)}if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}});
 var down=false,sx=0,sl=0,moved=0;
 strip.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;down=true;moved=0;sx=e.clientX;sl=strip.scrollLeft});
 addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));if(moved>4)strip.classList.add('drag');strip.scrollLeft=sl-dx});
 addEventListener('pointerup',function(){if(!down)return;down=false;setTimeout(function(){strip.classList.remove('drag')},0)});
 strip.addEventListener('click',function(e){if(moved>4){e.preventDefault();moved=0}},true);
}

/* more work carousel: slides by itself, and the featured project follows its first card */
var rl=$('#rail'),feat=$('#feat');
if(rl){var cards=$$('.pc',rl),gap=function(){return parseFloat(getComputedStyle(rl).columnGap)||16},cw=function(){return cards[0].getBoundingClientRect().width+gap()};
 var go=function(d){var max=rl.scrollWidth-rl.clientWidth-4;if(d>0&&rl.scrollLeft>=max){rl.scrollTo({left:0})}else rl.scrollBy({left:d*cw()})};
 $$('[data-rail]').forEach(function(b){b.addEventListener('click',function(){go(+b.dataset.rail);hold()})});
 rl.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(1);hold()}if(e.key==='ArrowLeft'){e.preventDefault();go(-1);hold()}});
 var cur=-1,setFeat=function(i){if(!feat||i===cur||!cards[i])return;var first=cur<0;cur=i;cards.forEach(function(c,k){c.setAttribute('aria-current',k===i)});if(first)return;var c=cards[i].dataset,w=$('.wk',feat);
  feat.classList.add('swap');setTimeout(function(){var m=$('.wk-media',w);m.href=cards[i].href;m.style.setProperty('--b',c.b);m.classList.toggle('logo-f',!c.m);$('.d',m).src=c.d;var ph=$('.ph',m);if(ph){ph.hidden=!c.m;if(c.m)ph.src=c.m}
   var h=$('h3 a',w);h.textContent=c.name;h.href=cards[i].href;$('.idea',w).textContent=c.idea;$('.f-meta',w).textContent=c.meta;$('.f-kind',w).textContent=c.kind;$('.wk-t > .lnk',w).href=cards[i].href;feat.classList.remove('swap')},reduce?0:300)};
 var first=function(){var x=rl.getBoundingClientRect().left+parseFloat(getComputedStyle(rl).paddingLeft),best=0,bd=1e9;cards.forEach(function(c,k){var d=Math.abs(c.getBoundingClientRect().left-x);if(d<bd){bd=d;best=k}});return best};
 var st;rl.addEventListener('scroll',function(){clearTimeout(st);st=setTimeout(function(){setFeat(first())},140)},{passive:true});
 setFeat(0);
 /* auto-advance every 4.5s while on screen, paused while the visitor is using it */
 var paused=false,timer=null,seen=false,holdT;
 var hold=function(){paused=true;clearTimeout(holdT);holdT=setTimeout(function(){paused=false},9000)};
 ['pointerdown','touchstart','wheel','focusin'].forEach(function(ev){rl.addEventListener(ev,hold,{passive:true})});
 if(feat)['pointerenter','focusin'].forEach(function(ev){feat.addEventListener(ev,hold)});
 if(!reduce&&'IntersectionObserver' in window){new IntersectionObserver(function(es){seen=es[0].isIntersecting},{threshold:0}).observe(rl.closest('section')||rl);
  timer=setInterval(function(){if(seen&&!paused&&!document.hidden)go(1)},4500)}
}

/* identity lens: pick a project, then a way of looking at it */
var lens=$('#lens');
if(lens){var D=JSON.parse($('#lensData').textContent),k=Object.keys(D)[0],lf='idea';
 $$('img',lens).forEach(function(i){i.loading='eager';i.decoding='sync'});
 var setSrc=function(img,src){if(img.getAttribute('src')!==src){img.removeAttribute('loading');img.src=src}};
 var esc=function(t){var d=document.createElement('div');d.textContent=t;return d.innerHTML};
 var ink=function(h){var n=parseInt(h.slice(1),16);return (.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255>.6?'#121212':'#FAFAFA'};
 var draw=function(){var p=D[k];lens.style.setProperty('--b',p.b);
  var L={};$$('.ln-l',lens).forEach(function(l){L[l.dataset.l]=l;l.classList.toggle('on',l.dataset.l===lf)});
  setSrc($('img',L.idea),p.d);setSrc($('img',L.type),p.d2);setSrc($('img',L.phone),p.m);
  $('.ln-bands',lens).innerHTML=p.sw.map(function(c){return '<div style="background:'+c[1]+';color:'+ink(c[1])+'"><b>'+esc(c[0])+'</b><small>'+c[1]+'</small></div>'}).join('');
  var t=$('.ln-text',lens);
  if(lf==='idea')t.innerHTML='<p class="ln-big">'+esc(p.idea)+'</p>';
  else if(lf==='colour')t.innerHTML='<div class="ln-rows">'+p.sw.map(function(c){return '<div><i style="background:'+c[1]+'"></i><span>'+esc(c[0])+'</span><small>'+c[1]+'</small></div>'}).join('')+'</div>';
  else if(lf==='type')t.innerHTML='<div class="ln-ty">'+p.ty.map(function(r){return '<div><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>'}).join('')+'</div>'+(p.note?'<p class="ln-note">'+esc(p.note)+'</p>':'');
  else t.innerHTML='<p class="ln-big">'+esc(p.phone||'Built for the phone first, because that is where most people meet it.')+'</p>';
  $('.ln-name',lens).textContent=p.name;$('.ln-where',lens).textContent=p.where;$('.ln-link',lens).href=p.href};
 var group=function(sel,attr,set){var g=$(sel,lens);g.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$$('button',g).forEach(function(x){x.setAttribute('aria-pressed',x===b)});set(b.dataset[attr]);draw()});
  g.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;var bs=$$('button',g),i=bs.indexOf(document.activeElement);if(i<0)return;e.preventDefault();var n=bs[(i+(e.key==='ArrowRight'?1:bs.length-1))%bs.length];n.focus();n.click()})};
 group('.ln-brands','k',function(v){k=v});group('.ln-facets','f',function(v){lf=v});
 Object.keys(D).forEach(function(x){['d','d2','m'].forEach(function(t){var i=new Image();i.src=D[x][t]})});
 draw()}

/* work filters */
var fl=$('#filters');
if(fl){var rows=$$('.wk'),idb=$('.wk-id');fl.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var g=b.dataset.g;$$('button',fl).forEach(function(x){x.setAttribute('aria-pressed',x===b)});rows.forEach(function(c){c.hidden=!(g==='all'||(' '+c.dataset.tags+' ').indexOf(' '+g+' ')>-1)});if(idb)idb.hidden=!(g==='all'||g==='identity');if(window.__lenis)__lenis.resize()})}

/* videos play only while on screen */
var vids=$$('video[data-lazy]');
$$('.protected-reel').forEach(function(el){el.addEventListener('contextmenu',function(e){e.preventDefault()});el.addEventListener('dragstart',function(e){e.preventDefault()})});
if(vids.length&&'IntersectionObserver' in window){
 var visibleVideos=new Set(),videoReady=false;
 function syncVideo(v){if(!videoReady||!visibleVideos.has(v)||document.hidden||reduce){v.pause();return}if(v.preload==='none'){v.preload='auto';v.load()}var p=v.play();if(p&&p.catch)p.catch(function(){})}
 var vo=new IntersectionObserver(function(es){es.forEach(function(en){var v=en.target;if(en.isIntersecting)visibleVideos.add(v);else visibleVideos.delete(v);syncVideo(v)})},{threshold:.3});
 vids.forEach(function(v){vo.observe(v);if(reduce)v.controls=true});
 function enableVideo(){if(videoReady)return;videoReady=true;visibleVideos.forEach(syncVideo)}
 function afterInitialLoad(){if(root.classList.contains('mb-intro')&&!root.classList.contains('intro-done')){var observer=new MutationObserver(function(){if(root.classList.contains('intro-done')){observer.disconnect();setTimeout(enableVideo,750)}});observer.observe(root,{attributes:true,attributeFilter:['class']});setTimeout(function(){observer.disconnect();enableVideo()},4500)}else setTimeout(enableVideo,750)}
 if(document.readyState==='complete')afterInitialLoad();else addEventListener('load',afterInitialLoad,{once:true});
 document.addEventListener('visibilitychange',function(){vids.forEach(syncVideo)})
}

/* copy email */
$$('[data-copy]').forEach(function(b){b.addEventListener('click',function(){if(!navigator.clipboard)return;navigator.clipboard.writeText(b.dataset.copy).then(function(){var t=b.textContent;b.textContent='Copied';setTimeout(function(){b.textContent=t},1800)}).catch(function(){})})});

/* sign-off pops once when you reach the very end */
var so=$('.signoff');
if(so&&!reduce&&'IntersectionObserver' in window){var so_o=new IntersectionObserver(function(es){if(es[0].isIntersecting){so.classList.add('pop');so_o.disconnect()}},{threshold:1});so_o.observe(so)}

/* contact form.
   Sends with Web3Forms when the form carries data-w3f (an access key), otherwise with FormSubmit's AJAX endpoint.
   FormSubmit only delivers after the one-time activation email sent to hello@meebostudio.com has been confirmed.
   Never hangs: after 12 seconds it stops and offers email and WhatsApp instead. */
var f=$('#cform');
if(f){var msg=$('#f-msg'),send=$('#f-send'),KEY=f.dataset.w3f||'',MAIL='hello@meebostudio.com';
 var val=function(n){var el=f.elements[n];return (el&&el.value||'').trim()};
 var needs=function(){return $$('input[name="needs"]:checked',f).map(function(x){return x.value}).join(', ')};
 var rules={name:[function(x){return x.length>1},'Please add your name.'],email:[function(x){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)},'Please add an email address we can reply to.'],message:[function(x){return x.length>9},'A sentence or two about the business is enough.']};
 var check=function(n){var el=f.elements[n],ok=rules[n][0](val(n)),t=$('#e-'+n);el.setAttribute('aria-invalid',!ok);t.textContent=ok?'':rules[n][1];return ok};
 Object.keys(rules).forEach(function(n){f.elements[n].addEventListener('blur',function(){if(val(n))check(n)});f.elements[n].addEventListener('input',function(){if(f.elements[n].getAttribute('aria-invalid')==='true')check(n)})});
 var say=function(html,bad){msg.innerHTML=html;msg.classList.toggle('bad',!!bad)};
 var native=false;
 var fallback=function(){var sub=encodeURIComponent('Enquiry from '+val('name')),body=encodeURIComponent(val('message')+'\n\n'+val('name')+'\n'+val('email')+(val('phone')?'\n'+val('phone'):'')+(val('link')?'\n'+val('link'):'')+(needs()?'\nNeeds: '+needs():''));
  send.disabled=false;send.textContent='Send enquiry';
  say('Your message couldn\u2019t be sent, but nothing is lost: it\u2019s still in the form. Please email it to <b>'+MAIL+'</b> (<a class="lnk" href="mailto:'+MAIL+'?subject='+sub+'&body='+body+'">open it in your email app</a>) or <a class="lnk" href="https://wa.me/919303011969?text='+encodeURIComponent('Hi Meebo Studio! The form on your website didn\u2019t go through, so here is my message: '+val('message')+' ('+val('name')+')')+'" target="_blank" rel="noopener">send it on WhatsApp</a>.',true)};
 f.addEventListener('submit',function(e){e.preventDefault();
  var bad=Object.keys(rules).filter(function(n){return !check(n)});
  if(bad.length){f.elements[bad[0]].focus();say('Please check the highlighted '+(bad.length>1?'fields':'field')+'.',true);return}
  if(val('_honey'))return;
  send.disabled=true;send.textContent='Sending';say('');
  var data={name:val('name'),email:val('email'),phone:val('phone')||'Not given',link:val('link')||'Not given',needs:needs()||'Not said',message:val('message'),page:location.pathname};
  var url;if(KEY){url='https://api.web3forms.com/submit';data.access_key=KEY;data.subject='New enquiry from meebostudio.com';data.from_name='meebostudio.com';data.botcheck=''}
  else{url='https://formsubmit.co/ajax/'+MAIL;data._subject='New enquiry from meebostudio.com';data._template='table';data._replyto=data.email}
  var settled=false,ctl=('AbortController' in window)?new AbortController():null,timer=setTimeout(function(){if(settled)return;settled=true;if(ctl)ctl.abort();fallback()},12000);
  fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data),signal:ctl?ctl.signal:undefined})
  .then(function(r){return r.json().then(function(j){if(!r.ok||String(j.success)==='false')throw new Error(j.message||'refused');return j})})
  .then(function(){if(settled)return;settled=true;clearTimeout(timer);var d=document.createElement('div');d.className='f-done';d.setAttribute('tabindex','-1');var h=document.createElement('h3');h.textContent='Thank you, '+val('name').split(' ')[0]+'. Your message has arrived.';var p=document.createElement('p');p.textContent='We\u2019ll reply from '+MAIL+' within 24 hours.';d.appendChild(h);d.appendChild(p);f.replaceChildren(d);d.focus()})
  .catch(function(err){if(settled)return;settled=true;clearTimeout(timer);
   if(!KEY&&!native&&err&&err.name==='TypeError'&&location.protocol.indexOf('http')===0){native=true;say('Sending\u2026');try{HTMLFormElement.prototype.submit.call(f)}catch(x){}setTimeout(fallback,5000);return}
   fallback()})})
 if(location.hash==='#sent'){var d=document.createElement('div');d.className='f-done';var h=document.createElement('h3');h.textContent='Thank you. Your message has arrived.';var p=document.createElement('p');p.textContent='We\u2019ll reply from '+MAIL+' within 24 hours.';d.appendChild(h);d.appendChild(p);f.replaceChildren(d)}
}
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