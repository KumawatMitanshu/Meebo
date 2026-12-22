(()=>{'use strict';
const hit=document.querySelector('#branding .kafka-mascot');
if(!hit)return;
const frame=hit.querySelector('.kafka-frame'),character=hit.querySelector('.kafka-character');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const scenes=[
 {name:'Caffeinated',label:'A slow morning',steps:[[0,1100],[1,180],[0,420],[2,1450],[0,700]]},
 {name:'Reading',label:'A few pages',steps:[[3,1100],[4,290],[3,1050],[4,280],[3,850]]},
 {name:'Working',label:'Occasionally productive',steps:[[5,680],[6,210],[5,470],[6,210],[5,420],[6,210],[5,560],[6,210],[5,650]]},
 {name:'Unimpressed',label:'An existential pause',steps:[[7,1700]]},
 {name:'Sleeping',label:'Coffee ran out',steps:[[8,1450],[9,1450],[8,800]]},
 {name:'Celebrating',label:'One more espresso',steps:[[10,2200],[0,650]]}
];
let total=0;
const timeline=scenes.map(s=>{const start=total;const steps=s.steps.map(([pose,duration])=>{const from=total;total+=duration;return {pose,from,to:total}});return {start,end:total,steps}});
let visible=false,elapsed=0,lastTime=null,raf=null,shown=-1;
function render(){
 const time=elapsed%total,current=timeline.find(s=>time<s.end),step=current.steps.find(s=>time<s.to);
 if(step.pose!==shown){frame.style.backgroundPosition=(step.pose%4*100/3)+'% '+(Math.floor(step.pose/4)*50)+'%';shown=step.pose}
 const edge=Math.min(time-current.start,current.end-time),u=Math.min(1,edge/130),ease=u*u*(3-2*u);
 frame.style.opacity=String(elapsed<130||reduce.matches?1:0.83+0.17*ease);
 const breath=reduce.matches?0:Math.sin(elapsed/3300*Math.PI*2)*0.004;
 character.style.transform='scale('+(1+breath*0.45).toFixed(4)+','+(1+breath).toFixed(4)+')';
}
function tick(now){
 raf=null;
 if(reduce.matches||!visible||document.hidden)return;
 if(lastTime!==null)elapsed+=Math.min(now-lastTime,100);
 lastTime=now;render();raf=requestAnimationFrame(tick);
}
function stop(){if(raf!==null)cancelAnimationFrame(raf);raf=null;lastTime=null}
function start(){if(!reduce.matches&&visible&&!document.hidden&&raf===null){lastTime=null;raf=requestAnimationFrame(tick)}}
if('IntersectionObserver'in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){hit.classList.add('k-loaded');start()}else stop()},{threshold:0.12}).observe(hit)}
else{visible=true;hit.classList.add('k-loaded');start()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start()});
function onReduce(){if(reduce.matches){stop();elapsed=0;render()}else start()}
if(reduce.addEventListener)reduce.addEventListener('change',onReduce);else if(reduce.addListener)reduce.addListener(onReduce);
render();
})();
