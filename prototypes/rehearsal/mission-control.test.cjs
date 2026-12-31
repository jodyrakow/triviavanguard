const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=require('path');
const template=fs.readFileSync(path.join(__dirname,'mission-control.template.html'),'utf8');
const settings={"Show name":"Synthetic rehearsal","Timer default":35,"Total # of games":2};
const categories=[["Visual",10],...Array.from({length:5},()=>["Spoken",3]),["Audio",5],["Tiebreaker",1]].map(([type,count],i)=>({id:"c"+i,type,name:"Category "+i,description:"Identify the example",images:[],audio:[],questions:Array.from({length:count},(_,j)=>({id:"q"+i+"-"+j,label:type==="Visual"?"ABCDEFGHIJ"[j]:type==="Tiebreaker"?"TB":String(j+1),text:"Synthetic prompt",answer:"Synthetic answer",images:type==="Visual"?[{url:"https://example.invalid/image.png"}]:[],audio:[],showImage:type==="Visual"}))}));
const snapshot=JSON.stringify({showId:"synthetic",settings,categories});
const html=template.replace('__PRIVATE_SNAPSHOT_JSON__',snapshot);
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
class Elem {
  constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.className='';this.textContent='';this.value='';this.style={};this.open=false;this.disabled=false;this.classList={toggle:(c,v)=>{let a=new Set(this.className.split(' '));if(v===undefined?!a.has(c):v)a.add(c);else a.delete(c);this.className=[...a].join(' ')},add:c=>this.classList.toggle(c,true),remove:c=>this.classList.toggle(c,false)}}
  appendChild(e){this.children.push(e);return e}replaceChildren(){this.children=[];this.textContent=''}querySelector(q){return this.all().find(x=>x.className.split(' ').includes(q.slice(1)))||null}all(){return this.children.flatMap(x=>[x,...x.all()])}show(){this.open=true}close(){this.open=false}
}
function doc(){const d={els:{},listeners:{},getElementById(id){return this.els[id]??=new Elem('div',this)},createElement(tag){return new Elem(tag,this)},addEventListener(k,f){this.listeners[k]=f},querySelector(q){return q==='style'?{textContent:html.match(/<style>([\s\S]*?)<\/style>/)[1]}:this.getElementById('audience-stage').querySelector(q)},open(){},write(){},close(){}};return d}
const document=doc();document.getElementById('snapshot').textContent=snapshot;
const callbacks=new Map(),intervals=new Map();let id=0;const set=(map,f,ms)=>{map.set(++id,{f,ms});return id};
const pop={closed:false,document:doc(),close(){this.closed=true}};
const context=vm.createContext({console,document,window:{open:()=>pop,addEventListener(){}},setTimeout:(f,ms)=>set(callbacks,f,ms),clearTimeout:i=>callbacks.delete(i),setInterval:(f,ms)=>set(intervals,f,ms),clearInterval:i=>intervals.delete(i),confirm:()=>true});
vm.runInContext(script,context);const run=s=>vm.runInContext(s,context);
const el=id=>document.getElementById(id);
const tick=()=>{const handle=run('state.autoHandle'),c=callbacks.get(handle);assert(c);callbacks.delete(handle);c.f()};
const go=()=>el('go').onclick();
assert.equal(run('all.length'),77);assert.equal(run('all.filter(s=>s.kind==="question").length'),31);assert.equal(run('all.filter(s=>s.kind==="answer").length'),31);
assert.equal(run('state.program'),-1);assert.equal(el('go').textContent,'START SHOW ▶');assert(el('timer-toggle').disabled);assert(el('live-stage').querySelector('.standby-logo'));run('toggleTimer()');assert.equal(run('state.running'),false);
go();assert.equal(run('state.program'),0);assert.equal(el('go').textContent,'GO →');assert(el('hud').all().some(e=>e.tag==='textarea'));
run('openDisplay()');assert(pop.document.getElementById('audience-stage').querySelector('.standby-logo'));
const start=run('ranges[0].start'),end=run('ranges[0].end');assert.equal(end-start,10);assert.equal(run('ranges.length'),1);
run('startAt(ranges[0].start)');assert.equal(el('go').textContent,'NEXT →');assert.equal(callbacks.get(run('state.autoHandle')).ms,8000);assert(el('live-stage').querySelector('.category-name'));
for(let i=start+1;i<=end;i++){tick();assert.equal(run('state.program'),i);assert.equal(el('production').textContent,run('program().title'));assert.equal(el('onair').textContent,run('program().title'));assert.equal(el('rows').all().filter(e=>e.className.split(' ').includes('live')).length,1);assert.equal(el('rows').all().find(e=>e.className.split(' ').includes('live')).textContent,run('program().label'));assert.equal(el('live-stage').querySelector('.question-number').textContent,run('program().q.label'));assert.equal(pop.document.getElementById('audience-stage').querySelector('.question-number').textContent,run('program().q.label'));assert.equal(el('hud').all().find(e=>e.tag==='h2').textContent,run('program().title'));assert(!el('live-stage').querySelector('.answer'));}
tick();assert.equal(run('state.program'),start);assert(el('live-stage').querySelector('.category-name'));
tick();const stale=callbacks.get(run('state.autoHandle')).f;go();assert.equal(run('state.program'),end+1);assert.equal(el('go').textContent,'GO →');assert.equal(run('state.autoHandle'),null);stale();assert.equal(run('state.program'),end+1);
run('startAt(ranges[0].start+2)');assert.equal(run('state.program'),start+2);document.listeners.keydown({target:{matches:()=>false,isContentEditable:false},key:'ArrowRight',preventDefault(){}});assert.equal(run('state.program'),end+1);
run('startAt(ranges[0].start+2)');el('repeats').onclick();assert.equal(run('state.autoHandle'),null);assert.equal(run('state.program'),start+2);el('repeats').onclick();assert(callbacks.get(run('state.autoHandle')));tick();assert.equal(run('state.program'),start+3);
run('startAt(ranges[0].end+1)');run('go(1)');assert.equal(run('state.program'),end+2);run('toggleTimer()');assert(run('state.running'));assert.equal(run('state.autoHandle'),null);run('toggleTimer()');assert(!run('state.running'));
run('startAt(all.find(s=>s.kind==="answer").index)');assert(el('live-stage').querySelector('.answer'));assert.equal(run('state.autoHandle'),null);
assert(html.includes("@import url('https://fonts.googleapis.com/css2?family=Antonio"));assert(html.includes("family=Sanchez"));assert(html.includes('data:image/svg+xml;base64,'));
console.log('PASS: 77 steps; 31 prompts and answers; standby/START SHOW; 11-step timed loop, highlight/HUD/popup alignment, NEXT and arrow exit, stale callback cancellation, repeats and manual timer independence, answer gating, brand source inclusion.');
