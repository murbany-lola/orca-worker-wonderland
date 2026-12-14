import { buildTreeModel } from './tree-model.js';
const $ = (id) => document.getElementById(id);
const host = globalThis.orca;
let demo = !host;
let showDone = false;
let agents = [];
let workspace = null;
let sequence = 0;
let refreshTimer;
let demoNumber = 8;
let selected = null;
let variant = 'tree';
const positions = new Map();
let demoAgents = ['Catalog elves','Hotel snow patrol','Agent sleigh crew','Review workshop','Flight reindeer','Profile presents','Migration mittens','Cookie quality control'].map((title, i) => ({terminalId:`demo-${title.toLowerCase().replaceAll(" ","-")}`,title,agent:'demo elf',state:['working','working','waiting','done'][i%4],stateStartedAt:i}));
const lines = [];
const slots = [];
for (const [start, end] of [[0,7],[4,11],[8,16]]) {
  for (let width=start;width<=end;width++) {
    const row=lines.length;
    const cells=Array(35).fill(' ');
    const left=17-width, right=17+width;
    cells[left]='/';cells[right]='\\';
    for(let x=left+1;x<right;x++) {
      cells[x] = row%5===3 ? '~' : (x+row)%7===0 ? ':' : '.';
      if(x%2===row%2 && row%2===0)slots.push([row,x]);
    }
    lines.push(cells);
  }
}
lines.push([...(' '.repeat(15)+'| |'+' '.repeat(17))]);
lines.push([...(' '.repeat(15)+'|_|'+' '.repeat(17))]);
function element(tag, className, text) {
  const el=document.createElement(tag);if(className)el.className=className;
  if(text!==undefined)el.textContent=text;return el;
}
function hash(text){let n=0;for(const c of text)n=(n*31+c.charCodeAt(0))>>>0;return n;}
function treeLayout(workerCount) {
  if(workerCount<=slots.length)return {lines,slots};
  const rows=lines.slice(0,-2);
  const expandedSlots=[...slots];
  while(expandedSlots.length<workerCount){
    const row=rows.length;
    const cells=Array(35).fill('.');
    cells[0]=' ';cells[1]='/';cells[33]='\\';cells[34]=' ';
    for(let x=2;x<33;x+=2)expandedSlots.push([row,x]);
    rows.push(cells);
  }
  return {lines:[...rows,...lines.slice(-2)],slots:expandedSlots};
}
function menorahLayout(workerCount) {
  const extra=Math.max(0,Math.ceil(workerCount/9)-1);
  const rows=Array.from({length:15+extra},()=>Array(39).fill(' '));
  const candles=[3,7,11,15,19,23,27,31,35];
  const candleSlots=[];
  candles.forEach((x,i)=>{
    const top=extra+(i===4?0:2);
    rows[top][x]='.';
    for(let y=top+1;y<=5+extra;y++)rows[y][x]='|';
    for(let tier=0;tier<=extra;tier++)candleSlots.push([top-tier,x]);
    if(i===4)return;
    const depth=6+extra+Math.abs(i-4);
    for(let y=6+extra;y<depth;y++)rows[y][x]='|';
    const left=Math.min(x,19),right=Math.max(x,19);
    for(let c=left;c<=right;c++)rows[depth][c]='~';
    rows[depth][x]=i<4?'\\':'/';rows[depth][19]='+';
  });
  for(let y=1+extra;y<13+extra;y++)rows[y][19]='|';
  rows[0+extra][19]='.';
  for(let x=14;x<=24;x++)rows[13+extra][x]='=';
  for(let x=12;x<=26;x++)rows[14+extra][x]='=';
  return {lines:rows,slots:candleSlots};
}
function ornamentPositions(workers, layoutSlots) {
  const ids=new Set(workers.map(w=>w.id));
  for(const id of positions.keys())if(!ids.has(id))positions.delete(id);
  const occupied=new Set(positions.values());
  for(const worker of workers){
    if(positions.has(worker.id))continue;
    if(occupied.size>=layoutSlots.length)break;
    let n=hash(worker.id)%layoutSlots.length;
    while(occupied.has(n))n=(n+1)%layoutSlots.length;
    positions.set(worker.id,n);occupied.add(n);
  }
  return new Map(workers.filter(w=>positions.has(w.id)).map(w=>[layoutSlots[positions.get(w.id)].join(':'),w]));
}
function render() {
  const model=buildTreeModel(demo?demoAgents:agents);
  const visible=model.workers.filter(w=>showDone||w.state!=='done');
  document.body.classList.toggle('demo',demo);
  $('mode-label').textContent=demo?'DEMO LIGHTS':'LIVE WORKERS';
  $('demo-toggle').textContent=demo&&host?'Back to live':demo?'Demo lights':'Try demo';
  $('demo-toggle').disabled=demo&&!host;
  $('demo-controls').hidden=!demo;
  $('workspace').textContent=demo?'Santa’s staging environment · sample workers':workspace?.displayName||'No workspace selected';
  $('counts').replaceChildren(...[['working','Working'],['waiting','Needs you'],['done','Finished']].map(([key,label])=>{
    const item=element('div','count');item.append(element('b',key,String(model.counts[key])),element('span','',label));return item;
  }));
  const layout=variant==='menorah'?menorahLayout(visible.length):treeLayout(visible.length);
  const signature=`${variant}:${layout.slots.length}`;
  if(render.layoutSignature!==signature){positions.clear();render.layoutSignature=signature;}
  document.querySelector('.tree-stage').classList.toggle('menorah-stage',variant==='menorah');
  $('tree-star').hidden=variant!=='tree';$('gifts').hidden=variant!=='tree';
  $('variant-tree').setAttribute('aria-pressed',String(variant==='tree'));
  $('variant-menorah').setAttribute('aria-pressed',String(variant==='menorah'));
  document.querySelector('.tagline').textContent=variant==='tree'?"'O worker tree, 'O worker tree.":'A little light for every worker.';
  $('footer-copy').textContent=variant==='tree'?'Silent night. Busy branches.':'Many workers. One bright idea.';
  const lights=ornamentPositions(visible,layout.slots);
  const fragment=document.createDocumentFragment();
  layout.lines.forEach((row,y)=>{row.forEach((char,x)=>{
    const worker=lights.get(`${y}:${x}`);
    if(worker){
      const bulb=element('button',`light ${worker.state}`,'o');
      bulb.title=`${worker.title} · ${worker.label}`;bulb.setAttribute('aria-label',bulb.title);
      bulb.style.animationDelay=`-${hash(worker.id)%2500}ms`;
      bulb.onclick=()=>{
        if(demo){const item=demoAgents.find(a=>`terminal:${a.terminalId}`===worker.id);if(item){const states=['working','waiting','done'];item.state=states[(states.indexOf(item.state)+1)%3];render();}}
        else {selected=worker.id;render();document.querySelector('[data-selected="true"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
      };
      fragment.append(bulb);
    } else fragment.append(element('span',char==='~'||(variant==='menorah'&&char!==' ')?'garland':char===':'?'streamer':y>=layout.lines.length-2?'trunk':'',char));
  });fragment.append(document.createTextNode('\n'));});
  $('tree').replaceChildren(fragment);
  const illuminated=lights.size;
  $('tree-caption').textContent=visible.length?`${illuminated} ${illuminated===1?'light':'lights'} on the ${variant}${visible.length>illuminated?` · ${visible.length-illuminated} more below`:''}`:'New workers will add lights.';
  const rows=visible.map(worker=>{
    const li=element('li',worker.id===selected?'selected':'');li.dataset.selected=String(worker.id===selected);
    const name=element('div','name');name.append(element('strong','',worker.title),element('small','',worker.agent));
    li.append(element('span',`bulb ${worker.state}`,'o'),name,element('span',`status ${worker.state}`,worker.label));return li;
  });
  if(!rows.length)rows.push(element('li','empty',model.counts.done?'Finished workers are tucked away.':'No active workers in this workspace.'));
  $('workers').replaceChildren(...rows);
}
async function refresh(){
  const generation=++sequence;
  try {
    if(!host.host.has('agents.list'))throw new Error('This Orca version cannot list agents.');
    const ctx=await host.host.call('workspace.readContext',{});
    const result=ctx?await host.host.call('agents.list',host.api.minor>=10&&ctx.workspaceId?{workspaceId:ctx.workspaceId}:{}):{agents:[]};
    if(generation!==sequence)return;
    workspace=ctx;agents=result.agents;$('error').hidden=true;render();
  }catch(error){if(generation!==sequence)return;agents=[];$('error').textContent=`Cannot read worker state: ${error.message||error.code||'unknown error'}`;$('error').hidden=false;render();}
}
function scheduleRefresh(){clearTimeout(refreshTimer);sequence++;refreshTimer=setTimeout(()=>void refresh(),80);}
$('demo-toggle').onclick=()=>{demo=!demo;positions.clear();selected=null;render();if(!demo)void refresh();};
$('show-done').onchange=(event)=>{showDone=event.target.checked;render();};
$('add-light').onclick=()=>{const n=demoNumber++;demoAgents.push({terminalId:`demo-${n}`,title:`Workshop elf ${n+1}`,agent:'demo elf',state:'working',stateStartedAt:n});render();};
$('remove-light').onclick=()=>{demoAgents.pop();render();};
$('variant-tree').onclick=()=>{variant='tree';render();};
$('variant-menorah').onclick=()=>{variant='menorah';render();};
render();
if(host){
  const subscriptions=[host.on('workspace.changed',scheduleRefresh),host.on('agent.status.changed',scheduleRefresh)];
  window.addEventListener('pagehide',()=>{sequence++;clearTimeout(refreshTimer);subscriptions.forEach(s=>s.dispose());},{once:true});
  void refresh();
}
