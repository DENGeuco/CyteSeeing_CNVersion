// Run with node tests/localization.js. No browser or external packages required.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.resolve(__dirname,'..'), drawn=[], elements=new Map();
const context2d=new Proxy({font:'8px monospace',measureText(s){const size=Number(this.font.match(/(\d+)px/)?.[1]||8);return {width:Array.from(String(s)).reduce((n,c)=>n+(c.codePointAt(0)>255?size:size/2),0)};},fillText(s,x,y){drawn.push({s:String(s),x,y})}}, {get(o,k){return k in o?o[k]:(()=>{});}});
function element(id){if(!elements.has(id))elements.set(id,{id,style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},getAttribute(){return ''},setAttribute(){},querySelectorAll(){return []},querySelector(){return null},getContext(){return context2d},getBoundingClientRect(){return {left:0,top:0,width:320,height:180}},setPointerCapture(){},focus(){}});return elements.get(id)}
const sandbox={console,Intl,Math,JSON,String,Number,Array,Object,Map,Set,Float32Array,Float64Array,Uint8Array,Infinity,NaN,isNaN,isFinite,parseInt,
  document:{getElementById:element,querySelector:s=>element(s),querySelectorAll:()=>[],fonts:{addEventListener(){}},addEventListener(){}},
  localStorage:{getItem(){return null},setItem(){},removeItem(){}},addEventListener(){},matchMedia(){return {matches:false,addEventListener(){}}},requestAnimationFrame(){},setTimeout(){},clearTimeout(){}};
sandbox.window=sandbox;const cx=vm.createContext(sandbox),run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),cx,{filename:p});
run('js/engine/core.js');run('js/scenarios.js');run('js/engine/book.js');
const G=sandbox.G;
assert.equal(G.REPO,'https://github.com/DENGeuco/CyteSeeing_CNVersion');
assert.equal(G.STAGES.make.mentor,'MIKA');assert.equal(G.speakerId('米卡'),'MIKA');assert.equal(G.speakerLabel('MIKA'),'米卡');
assert.equal(G.fmtText('{1}：{0} / {1}',[4,8]),'8：4 / 8');
run('js/world/start.js');
G.scenes.start.enter();
assert.deepEqual(Array.from(G.scenes.start.dbg.keys().slice(-2)),['DEL','OK']);
G.scenes.start.dbg.set('AB');G.scenes.start.dbg.press('DEL');assert.equal(G.scenes.start.dbg.name(),'A');
G.scenes.start.dbg.press('OK');assert.equal(G.profile.name,'A');
G.scenes.start.leave();
const samples=['这是一段完全没有空格的中文长句，用于检查环境游离 RNA、双细胞、条形码与质控。'.repeat(8),'Scanpy Seurat scDblFinder UMI 与中文混排。'.repeat(6),'一个特别长的ASCII_identifier_without_any_spaces_123456789012345678901234567890','第一行\n\n第三行：中文标点（不会丢失），还包含 🧬。'];
for(const text of samples){
  for(const size of [48,96,240]){
    const lines=G.wrap(text,size,'md');assert(lines.length>0);
    for(const line of lines)assert(context2d.measureText(line).width<=size,`overflow: ${line}`);
    assert.equal(lines.join('').replace(/\s/g,''),text.replace(/\s/g,''),'wrapped text lost characters');
  }
}
const long='米卡：'+samples[0], pages=G.pages(long);
assert(pages.length>1);assert(pages.every(p=>G.wrap(p.replace(/^MIKA: /,''),270,'md').length<=3));
assert.equal(pages.map(p=>p.replace(/^MIKA: /,'')).join('').replace(/\s/g,''),samples[0].replace(/\s/g,''));
G.caption('米卡：你好，单细胞。',99);assert(drawn.some(r=>r.s==='米卡'));assert.match(G.said,/米卡/);
G.loadSave();G.state.rooms.review={done:true,stars:2};G.state.rooms.club={done:true,stars:2};G.state.rooms.chief={done:true,stars:2};
assert.match(G.book.line('review'),/<b>4<\/b>/);assert.match(G.book.line('club'),/<b>6<\/b>/);assert.match(G.book.line('chief'),/<b>4<\/b>/);
for(const sys of ['immune','brain']){run('js/systems/'+sys+'.js');for(const name of fs.readdirSync(path.join(root,'js/systems')).filter(f=>f.startsWith(sys+'.')&&f!==sys+'.js'))run('js/systems/'+name);}
G.setScenario('response');
assert.equal(G.sys.id,'immune');assert.equal(G.systems.immune.gallery.questions[0].who,'TOMO');assert.equal(G.systems.immune.gallery.questions[1].room,'umap');
run('js/stages/gallery/hall.js');
G.kits.gallery.open();
for(const room of ['review','club','chief']){
  const frame=G.kits.gallery.ITEMS.find(it=>it.kind==='frame'&&it.room===room);
  assert(frame,`missing gallery frame: ${room}`);
  assert.doesNotThrow(()=>G.kits.gallery.draw(frame,frame.x,{since(){return 99}}),`gallery portrait failed: ${room}`);
}
const scripts=[];function collect(dir){for(const ent of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=dir+'/'+ent.name;if(ent.isDirectory())collect(p);else if(p.endsWith('.js'))scripts.push(p)}}collect('js');
for(const p of scripts)new vm.Script(fs.readFileSync(path.join(root,p),'utf8'),{filename:p});
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.match(html,/<html lang="zh-CN">/);assert.match(html,/fonts-zh\.js/);assert.match(html,/CyteSeeing Han/);
assert.match(fs.readFileSync(path.join(root,'js/engine/fonts-zh.js'),'utf8'),/data:font\/woff;base64,/);
console.log(`LOCALIZATION OK: ${scripts.length} scripts; Chinese wrapping/pagination, speaker IDs, dynamic arithmetic, embedded fonts`);
