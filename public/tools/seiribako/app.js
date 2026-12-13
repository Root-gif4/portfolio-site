'use strict';
{
const KEY='atama-seiri-v2', OLD='atama-seiri-v1', GUIDE='atama-seiri-guided', FS='atama-seiri-size', VIEWK='atama-seiri-view';
const MAXN=50, MAX=200, LEN=120, MAXSTEP=10, TODAY_MAX=3;
const CATS=[
  {id:'todo',name:'やること',short:'やること',hint:'自分が動けば進むこと'},
  {id:'worry',name:'気になる・不安',short:'気になる',hint:'モヤモヤ、心配なこと'},
  {id:'idea',name:'アイデア・メモ',short:'アイデア',hint:'思いつき、覚えておきたいこと'},
  {id:'later',name:'今はおいておく',short:'おいておく',hint:'今日は考えなくていいこと'}
];
const CAT_IDS=CATS.map(c=>c.id);
const WHEN=[['today','今日'],['week','今週'],['someday','いつか']];
const PROMPTS=[
  ['いま、あたまに浮かんでいることは？','例：請求書を出す'],
  ['仕事や学校で気になっていることは？','例：来週の打ち合わせの準備'],
  ['「やらなきゃ」と思っていることは？','例：歯医者の予約'],
  ['人とのことで、モヤモヤしていることは？','例：返信していないLINE'],
  ['お金のことで気になることは？','例：カードの引き落とし日'],
  ['家や生活のことは？','例：洗剤が切れそう'],
  ['やってみたいこと・行きたい所は？','例：パン教室に行く'],
  ['忘れたくないことは？','例：母の誕生日 3/14']
];
const SAMPLE=['請求書を出す','来週の打ち合わせの資料','歯医者の予約','返信していないLINE','部屋が散らかっている','新しいレシピを試したい','老後のお金が不安','洗剤を買う','運動したほうがいい気がする'];

const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';if(fn)b.addEventListener('click',fn);return b};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const ymd=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const md=s=>{const p=String(s).split('-');return p.length===3?(+p[1])+'/'+(+p[2]):s};
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

// ---------- データ ----------
let D={cur:null,notes:[]};
let N=null;             // 今開いているノート
let hist=[], skipped=new Set(), promptIdx=0;
let view=ls.get(VIEWK)==='map'?'map':'board';
let timer=null;         // {end,total,iv}

function cleanItem(it){
  if(!it||typeof it.text!=='string')return null;
  const text=it.text.trim().slice(0,LEN);if(!text)return null;
  const steps=Array.isArray(it.steps)?it.steps.slice(0,MAXSTEP).map(s=>s&&typeof s.t==='string'&&s.t.trim()?{t:s.t.trim().slice(0,LEN),d:s.d===true}:null).filter(Boolean):[];
  return{
    id:typeof it.id==='string'&&/^[a-z0-9]{1,24}$/.test(it.id)?it.id:uid(),
    text,cat:CAT_IDS.includes(it.cat)?it.cat:null,star:it.star===true,
    size:['quick','long'].includes(it.size)?it.size:null,
    ctrl:['can','cannot'].includes(it.ctrl)?it.ctrl:null,
    when:['today','week','someday'].includes(it.when)?it.when:null,
    steps
  };
}
function cleanNote(n){
  if(!n||typeof n!=='object')return null;
  const items=Array.isArray(n.items)?n.items.slice(0,MAX).map(cleanItem).filter(Boolean):[];
  // 今日は3つまで・★は1つまで
  let t=0;items.forEach(i=>{if(i.cat!=='todo'){i.when=null;i.star=false;i.size=null}if(i.when==='today'&&++t>TODAY_MAX)i.when='week'});
  let s=false;items.forEach(i=>{if(i.star){if(s)i.star=false;s=true}});
  const created=typeof n.created==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.created)?n.created:ymd();
  return{
    id:typeof n.id==='string'&&/^[a-z0-9]{1,24}$/.test(n.id)?n.id:uid(),
    title:typeof n.title==='string'&&n.title.trim()?n.title.trim().slice(0,40):md(created)+' の整理',
    created,step:[1,2,3].includes(n.step)?n.step:1,items
  };
}
function cleanData(raw){
  const out={cur:null,notes:[]};
  if(raw&&Array.isArray(raw.notes))out.notes=raw.notes.slice(0,MAXN).map(cleanNote).filter(Boolean);
  if(raw&&typeof raw.cur==='string')out.cur=raw.cur;
  return out;
}
function newNote(){
  const n={id:uid(),title:md(ymd())+' の整理',created:ymd(),step:1,items:[]};
  D.notes.push(n);
  while(D.notes.length>MAXN)D.notes.shift();
  D.cur=n.id;return n;
}
function pickCur(){N=D.notes.find(n=>n.id===D.cur)||D.notes[D.notes.length-1]||newNote();D.cur=N.id}
function load(){
  try{D=cleanData(JSON.parse(ls.get(KEY)))}catch(e){D={cur:null,notes:[]}}
  if(!D.notes.length){ // 前の版（ノート1つ）から引き継ぐ
    try{const o=JSON.parse(ls.get(OLD));if(o&&Array.isArray(o.items)&&o.items.length){const n=cleanNote({items:o.items,step:o.step});if(n){D.notes.push(n);D.cur=n.id}}}catch(e){}
  }
  pickCur();
}
function save(){ls.set(KEY,JSON.stringify(D))}

function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)}

// ---------- 画面の切り替え ----------
function go(step){N.step=step;save();render();window.scrollTo({top:0,behavior:'smooth'})}
function render(){
  $('noteTitle').textContent=N.title;
  document.querySelectorAll('nav.steps button').forEach(b=>{if(+b.dataset.step===N.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  $('p1').hidden=N.step!==1;$('p2').hidden=N.step!==2;$('p3').hidden=N.step!==3;
  if(N.step===1)render1();if(N.step===2)render2();if(N.step===3)render3();
}

// ---------- 1 ぜんぶ出す ----------
function renderChips(){
  const box=$('chips');box.replaceChildren();
  PROMPTS.forEach((p,i)=>{
    if(!i)return;
    const b=btn(p[0].replace(/は？$/,'').replace(/？$/,''),null,()=>{promptIdx=promptIdx===i?0:i;setPrompt();renderChips();$('newText').focus()});
    b.setAttribute('aria-pressed',String(i===promptIdx));box.append(b);
  });
}
function setPrompt(){$('askLabel').textContent=PROMPTS[promptIdx][0];$('newText').placeholder=PROMPTS[promptIdx][1]}
function addTexts(list){
  let n=0;
  for(const raw of list){
    const text=String(raw).trim().slice(0,LEN);if(!text)continue;
    if(N.items.length>=MAX){toast('1つのノートは'+MAX+'個までです。いったん分けてみましょう');break}
    N.items.push({id:uid(),text,cat:null,star:false,size:null,ctrl:null,when:null,steps:[]});n++;
  }
  if(n){save();render1()}
}
function render1(){
  const pile=$('pile');pile.replaceChildren();
  if(!N.items.length){
    const e=el('div','empty');e.append(el('p',null,'ここに付箋がたまっていきます。'),btn('見本で試してみる',null,()=>addTexts(SAMPLE)));pile.append(e);
  }
  for(const it of N.items){
    const n=el('div','note');n.append(el('span',null,it.text));
    const x=btn('×',null,()=>{N.items=N.items.filter(v=>v.id!==it.id);save();render1()});x.setAttribute('aria-label','「'+it.text+'」を消す');
    n.append(x);pile.append(n);
  }
  $('count1').textContent=N.items.length?N.items.length+'個 出せました':'';
  $('toStep2').disabled=!N.items.length;
}
$('addForm').addEventListener('submit',e=>{e.preventDefault();const i=$('newText');addTexts([i.value]);i.value='';i.focus()});
$('newText').addEventListener('paste',e=>{
  const t=e.clipboardData?e.clipboardData.getData('text'):'';
  if(t&&/\n/.test(t)){e.preventDefault();addTexts(t.split(/\r?\n/).map(s=>s.replace(/^[\s・\-*●○□■]+/,'')))}
});
$('toStep2').addEventListener('click',()=>{skipped=new Set();hist=[];go(2)});

// ---------- 2 ひとつずつ分ける ----------
const queue=()=>N.items.filter(i=>!i.cat&&!skipped.has(i.id));
function render2(){
  const box=$('sorter');box.replaceChildren();
  const total=N.items.length,left=queue(),doneN=N.items.filter(i=>i.cat).length;
  if(!total){const d=el('div','done');d.append(el('p',null,'まだ何も出していません'),btn('1 ぜんぶ出す へ','pri',()=>go(1)));box.append(d);return}
  const bar=el('div','progress');const fill=el('i');fill.style.width=Math.round(doneN/total*100)+'%';bar.append(fill);
  box.append(bar,el('p','count',doneN+' / '+total+' 個 分けました'));
  const undoB=btn('ひとつ戻す',null,undo);undoB.disabled=!hist.length;
  if(!left.length){
    const d=el('div','done');
    d.append(el('p',null,skipped.size?'ひとまず、ここまでで十分です':'ぜんぶ分けられました'));
    if(skipped.size)d.append(el('span','count','とばしたもの '+skipped.size+' 個は「まだ決めていない」に置いてあります'));
    const g=btn('3 見わたす へ →','pri',()=>go(3));const m=el('div','minor');m.append(undoB,g);d.append(m);box.append(d);g.focus();return;
  }
  const it=left[0];
  box.append(el('p','q','これは、どこに置きますか？'),el('div','big',it.text));
  const ch=el('div','choices');
  CATS.forEach((c,i)=>{const b=btn('','c-'+c.id,()=>sortTo(it,c.id));b.append(el('strong',null,c.name),el('small',null,c.hint),el('kbd',null,'キー '+(i+1)));ch.append(b)});
  box.append(ch);
  const m=el('div','minor');
  m.append(undoB,btn('今は決めない（とばす）',null,()=>{skipped.add(it.id);hist.push({id:it.id,skip:true});render2()}),btn('途中で見わたす →',null,()=>go(3)));
  box.append(m);
}
function sortTo(it,cat){hist.push({id:it.id,prev:it.cat});it.cat=cat;save();render2()}
function undo(){
  const h=hist.pop();if(!h)return;
  if(h.skip)skipped.delete(h.id);else{const it=N.items.find(i=>i.id===h.id);if(it)it.cat=h.prev}
  save();render2();
}
document.addEventListener('keydown',e=>{
  if(N.step!==2||!$('back').hidden||e.target.closest('input,textarea'))return;
  const it=queue()[0];
  if(it&&/^[1-4]$/.test(e.key)){e.preventDefault();sortTo(it,CAT_IDS[+e.key-1])}
  else if(e.key==='Backspace'||e.key==='z'){e.preventDefault();undo()}
});

// ---------- 3 見わたす ----------
function setCat(it,cat){it.cat=cat;if(cat!=='todo'){it.star=false;it.when=null;it.size=null}if(cat!=='worry')it.ctrl=null}
const todayCount=()=>N.items.filter(i=>i.cat==='todo'&&i.when==='today').length;
function tagList(it){
  const t=[];
  if(it.cat==='todo'){
    if(it.size)t.push(it.size==='quick'?'すぐできる':'時間がかかる');
    if(it.steps.length)t.push('一歩 '+it.steps.filter(s=>s.d).length+'/'+it.steps.length);
  }
  if(it.cat==='worry'&&it.ctrl)t.push(it.ctrl==='can'?'自分で変えられる':'自分では変えられない');
  return t;
}
function render3(){
  $('p3sub').textContent=view==='board'?'カードは左の ⠿ をつかんで別の場所へ動かせます。押すと、書き直す・移す・小さく分けるなどができます。':'真ん中の「あたま」から、4つの場所に枝分かれしています。カードを押すと書き直したり移したりできます。';
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  renderFocus();renderSummary();
  $('board').hidden=view!=='board';$('mapwrap').hidden=view!=='map';
  if(view==='board')renderBoard();else renderMap();
}
document.querySelectorAll('.seg button').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;ls.set(VIEWK,view);render3()}));

function renderFocus(){
  const f=$('focus');f.replaceChildren();
  const star=N.items.find(i=>i.star&&i.cat==='todo');
  if(!star){
    f.append(el('small',null,'まず これだけ'));
    const todos=N.items.filter(i=>i.cat==='todo');
    const cand=todos.find(i=>i.when==='today'&&i.size==='quick')||todos.find(i=>i.size==='quick')||todos.find(i=>i.when==='today');
    let msg;
    if(cand)msg='「'+cand.text+'」から始めてみては？';
    else if(todos.length)msg='「やること」のカードを押して ★ をつけると、最初の1つがここに出ます';
    else msg='「やること」がまだありません。気になることの中に、ひとつだけ動けそうなことはありますか？';
    f.append(el('p','ft',msg));
    if(cand){const a=el('div','acts');a.append(btn('これを最初の1つにする',null,()=>{N.items.forEach(i=>i.star=false);cand.star=true;save();render3()}));f.append(a)}
    stopTimer(true);return;
  }
  f.append(el('small',null,'まず これだけ やればOK'),el('p','ft',star.text));
  const next=star.steps.find(s=>!s.d);
  if(next){
    const s=el('div','step1');
    s.append(el('span',null,'最初の一歩：'+next.t),btn('一歩できた',null,()=>{next.d=true;save();render3();toast(star.steps.every(x=>x.d)?'ぜんぶの一歩ができました':'一歩すすみました')}));
    f.append(s);
  }else if(!star.steps.length){
    const s=el('div','step1');s.append(el('span',null,'大きく感じるなら、小さな一歩に分けてみましょう'),btn('小さく分ける','ghostbtn',()=>openSheet(star.id,'steps')));f.append(s);
  }
  // タイマー
  const tw=el('div','timer');tw.id='timer';f.append(tw);
  const a=el('div','acts');
  a.append(btn('できた！',null,()=>{stopTimer(true);N.items=N.items.filter(i=>i.id!==star.id);save();render3();toast('おつかれさまでした。ひとつ片づきました')}));
  f.append(a);
  drawTimer();
}
function drawTimer(){
  const tw=$('timer');if(!tw)return;tw.replaceChildren();
  if(!timer){
    const r=el('div','acts');r.append(el('span',null,'まず'));
    [5,15,25].forEach(m=>r.append(btn(m+'分','ghostbtn',()=>startTimer(m))));
    r.append(el('span',null,'だけやってみる'));tw.append(r);return;
  }
  const left=Math.max(0,timer.end-Date.now());
  const mm=Math.floor(left/60000),ss=Math.floor(left%60000/1000);
  const row=el('div','acts');row.append(el('span','tm',mm+':'+String(ss).padStart(2,'0')),btn('やめる','ghostbtn',()=>{stopTimer(true);drawTimer()}));
  const bar=el('div','bar');const i=el('i');i.style.width=(left/timer.total*100)+'%';bar.append(i);
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','残り時間');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(Math.round(left/timer.total*100)));
  tw.append(row,bar);
}
let audio=null;
function startTimer(min){
  stopTimer(true);
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){audio=null}
  timer={end:Date.now()+min*60000,total:min*60000,min};
  timer.iv=setInterval(()=>{
    if(!timer)return;
    if(Date.now()>=timer.end){const m=timer.min;stopTimer(true);chime();toast(m+'分たちました。続けても、ここでやめてもOKです');drawTimer();return}
    if(!$('timer'))return;
    const tm=$('timer').querySelector('.tm'),bar=$('timer').querySelector('.bar'),i=bar&&bar.querySelector('i');
    const left=Math.max(0,timer.end-Date.now());
    if(tm)tm.textContent=Math.floor(left/60000)+':'+String(Math.floor(left%60000/1000)).padStart(2,'0');
    if(i){i.style.width=(left/timer.total*100)+'%';bar.setAttribute('aria-valuenow',String(Math.round(left/timer.total*100)))}
  },1000);
  drawTimer();
}
function stopTimer(){if(timer){clearInterval(timer.iv);timer=null}}
function chime(){
  if(!audio)return;
  try{[0,.35].forEach((d,k)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=k?880:660;const t=audio.currentTime+d;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.18,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.65)})}catch(e){}
}

function countsOf(note){const c={};CATS.forEach(x=>c[x.id]=note.items.filter(i=>i.cat===x.id).length);return c}
function renderSummary(){
  const sm=$('summary');sm.replaceChildren();
  const c=countsOf(N);
  CATS.forEach(x=>{const s=el('span');s.append(el('b',null,String(c[x.id])),document.createTextNode(' '+x.name));sm.append(s)});
  const idx=D.notes.indexOf(N),prev=idx>0?D.notes[idx-1]:null;
  if(prev&&prev.items.length){
    const p=countsOf(prev);
    $('prev').textContent='前回（'+prev.title+'）：'+CATS.map(x=>x.short+' '+p[x.id]).join('・');
  }else $('prev').textContent='';
}

function renderBoard(){
  const bd=$('board');bd.replaceChildren();
  const zones=[...CATS];
  if(N.items.some(i=>!i.cat))zones.push({id:'none',name:'まだ決めていない',hint:'押すか、つかんで動かせます'});
  for(const c of zones){
    const z=el('div','zone z-'+c.id);z.dataset.cat=c.id;
    const list=N.items.filter(i=>(i.cat||'none')===c.id);
    const h=el('h3',null,c.name);h.append(el('span',null,list.length+'個'));z.append(h,el('p',null,c.hint));
    if(c.id==='todo'){
      const groups=[...WHEN,[null,'いつやるか未定']];
      for(const [w,name] of groups){
        const g=list.filter(i=>i.when===w);
        if(!g.length&&w!=='today')continue;
        const h4=el('h4',null,name);if(w==='today')h4.append(el('span',null,g.length+' / '+TODAY_MAX));
        z.append(h4);g.forEach(it=>z.append(card(it)));
      }
    }else list.forEach(it=>z.append(card(it)));
    if(!list.length)z.append(el('div','hint','ここに動かせます'));
    bd.append(z);
  }
}
function card(it){
  const c=el('div','card');c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label',it.text+'（押すと開きます）');
  const g=el('span','grip','⠿');g.setAttribute('aria-hidden','true');
  const body=el('div','txt');body.append(el('span',null,it.text));
  const t=tagList(it);if(t.length){const tg=el('div','tags');t.forEach(x=>tg.append(el('em',null,x)));body.append(tg)}
  c.append(g,body);
  if(it.star&&it.cat==='todo'){const s=el('span','st','★');s.setAttribute('aria-label','まずこれ');c.append(s)}
  c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSheet(it.id)}});
  c.addEventListener('pointerdown',e=>startDrag(e,it,c));
  return c;
}

// ドラッグ（マウスはカードのどこでも、指は ⠿ から）
let drag=null;
function startDrag(e,it,c){
  if(e.button>0)return;
  const canDrag=e.pointerType==='mouse'||e.target.classList.contains('grip');
  drag={it,c,x:e.clientX,y:e.clientY,on:false,canDrag,ghost:null,over:null};
  if(canDrag){try{c.setPointerCapture(e.pointerId)}catch(_){}}
  c.addEventListener('pointermove',moveDrag);c.addEventListener('pointerup',endDrag);c.addEventListener('pointercancel',cancelDrag);
}
function moveDrag(e){
  if(!drag||!drag.canDrag)return;
  if(!drag.on){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    drag.on=true;drag.ghost=drag.c.cloneNode(true);drag.ghost.classList.add('ghost');document.body.append(drag.ghost);drag.c.classList.add('dragging');
  }
  e.preventDefault();
  drag.ghost.style.left=(e.clientX-30)+'px';drag.ghost.style.top=(e.clientY-20)+'px';
  const under=document.elementFromPoint(e.clientX,e.clientY),z=under&&under.closest('.zone');
  if(drag.over&&drag.over!==z)drag.over.classList.remove('over');
  if(z){z.classList.add('over');drag.over=z}else drag.over=null;
}
function endDrag(){
  if(!drag)return;const d=drag;cleanupDrag();
  if(!d.on){openSheet(d.it.id);return}
  if(d.over){const cat=d.over.dataset.cat==='none'?null:d.over.dataset.cat;if(d.it.cat!==cat){setCat(d.it,cat);save()}}
  render3();
}
function cancelDrag(){cleanupDrag();render3()}
function cleanupDrag(){
  if(!drag)return;const c=drag.c;
  c.removeEventListener('pointermove',moveDrag);c.removeEventListener('pointerup',endDrag);c.removeEventListener('pointercancel',cancelDrag);
  if(drag.ghost)drag.ghost.remove();if(drag.over)drag.over.classList.remove('over');c.classList.remove('dragging');drag=null;
}

// マップ
let mapFocus=null; // 大きく見ている場所
const narrow=()=>window.matchMedia('(max-width:699px)').matches;
function renderMap(){
  const map=$('map');map.replaceChildren();
  map.classList.toggle('focused',!!mapFocus);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');map.append(svg);
  const pos=['top','top','bottom','bottom'];
  const hub=el('div','hub','あたま');
  const shown=mapFocus?CATS.filter(c=>c.id===mapFocus):CATS;
  if(mapFocus)map.append(hub);
  shown.forEach(c=>{
    const k=CATS.indexOf(c);
    if(!mapFocus&&k===2)map.append(hub);
    const list=N.items.filter(i=>i.cat===c.id);
    const is=el('section','isle c-'+c.id+' '+(mapFocus?'bottom':pos[k]));is.dataset.cat=c.id;
    const h=btn('','ih',()=>{mapFocus=mapFocus?null:c.id;renderMap();if(mapFocus)$('map').scrollIntoView({block:'start',behavior:'smooth'})});
    h.append(el('span',null,c.name+'（'+list.length+'）'),el('small',null,mapFocus?'全体にもどる':'大きく見る'));
    h.setAttribute('aria-expanded',String(!!mapFocus));
    is.append(h);
    const box=el('div','list');
    list.forEach(it=>box.append(chip(it)));
    if(!list.length)box.append(el('p','none','まだありません'));
    is.append(box);
    if(mapFocus)is.append(btn('← 全体にもどる','more',()=>{mapFocus=null;renderMap()}));
    map.append(is);
  });
  if(mapFocus){
    const o=el('div','others');o.append(el('span',null,'ほかの場所：'));
    CATS.filter(c=>c.id!==mapFocus).forEach(c=>o.append(btn(c.short+'（'+N.items.filter(i=>i.cat===c.id).length+'）','c-'+c.id,()=>{mapFocus=c.id;renderMap()})));
    map.append(o);
  }
  const loose=$('loose');loose.replaceChildren();
  const none=N.items.filter(i=>!i.cat);
  if(none.length&&!mapFocus){loose.append(el('b',null,'まだ決めていない：'));none.forEach(it=>loose.append(chip(it)))}
  requestAnimationFrame(drawLines);
}
function chip(it){
  const b=btn('','chip',()=>openSheet(it.id));b.append(el('span',null,it.text));
  if(it.star&&it.cat==='todo'){const s=el('span','st','★');s.setAttribute('aria-label','まずこれ');b.append(s)}
  return b;
}
function drawLines(){
  const map=$('map'),svg=map.querySelector('svg'),hub=map.querySelector('.hub');
  if(!svg||!hub||$('mapwrap').hidden)return;
  const R=map.getBoundingClientRect(),h=hub.getBoundingClientRect();
  const Hx=h.left+h.width/2-R.left,Hy=h.top+h.height/2-R.top,Hb=h.bottom-R.top;
  const cs=getComputedStyle(document.documentElement);
  svg.setAttribute('viewBox','0 0 '+R.width+' '+R.height);svg.replaceChildren();
  const isles=[...map.querySelectorAll('.isle')];
  const line=(d,cat)=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('stroke',cs.getPropertyValue('--'+cat+'L').trim()||'#999');svg.append(p)};
  if(narrow()){
    // 上の「あたま」から下へ1本の幹、そこから各場所の見出しへ
    isles.forEach(is=>{
      const r=is.getBoundingClientRect(),hd=is.querySelector('.ih').getBoundingClientRect();
      const By=hd.top+hd.height/2-R.top,Bx=r.left-R.left;
      line('M'+Hx+','+Hb+' V'+(By-14)+' Q'+Hx+','+By+' '+(Hx+14)+','+By+' H'+Bx,is.dataset.cat);
    });
    return;
  }
  isles.forEach(is=>{
    const r=is.getBoundingClientRect();
    const L=r.left-R.left,T=r.top-R.top,Rr=r.right-R.left,B=r.bottom-R.top;
    const Px=Math.min(Math.max(Hx,L+28),Rr-28),Py=Hy<T?T:Hy>B?B:T;
    const my=(Hy+Py)/2;
    line('M'+Hx+','+Hy+' C'+Hx+','+my+' '+Px+','+my+' '+Px+','+Py,is.dataset.cat);
  });
}
const mapRO=new ResizeObserver(()=>drawLines());mapRO.observe($('map'));
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(view==='map')drawLines()});

// ---------- シート（下から出る画面） ----------
let lastFocus=null,sheetOnClose=null;
function sheetOpen(title){
  if($('back').hidden)lastFocus=document.activeElement;
  const sh=$('sheet');sh.replaceChildren();
  const t=el('h3',null,title);t.id='sheetTitle';sh.append(t);
  $('back').hidden=false;return sh;
}
function closeSheet(){
  const f=sheetOnClose;sheetOnClose=null;if(f)f();
  $('back').hidden=true;$('sheet').replaceChildren();
  if(N.step===3)render3();else render();
  if(lastFocus&&document.contains(lastFocus))lastFocus.focus();
}
$('back').addEventListener('click',e=>{if(e.target===$('back'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('back').hidden)closeSheet()});

function openSheet(id,focusPart){
  const it=N.items.find(i=>i.id===id);if(!it)return;
  const sh=sheetOpen('このカード');
  const ta=el('textarea');ta.maxLength=LEN;ta.value=it.text;ta.setAttribute('aria-label','カードの文');sh.append(ta);
  const commit=()=>{const v=ta.value.trim().slice(0,LEN);if(v&&v!==it.text){it.text=v;save()}};
  sheetOnClose=commit;
  const again=part=>{commit();save();openSheet(id,part);if(N.step===3){renderFocus();renderSummary();if(view==='board')renderBoard();else renderMap()}};
  const pick=(label,opts,cur,set,toggle,cls)=>{
    sh.append(el('p','lbl',label));
    const g=el('div','grid'+(cls?' '+cls:''));
    opts.forEach(([v,name,bc,dis])=>{
      const b=btn(name,bc||null,()=>{set(toggle&&cur===v?null:v);again()});
      b.setAttribute('aria-pressed',String(cur===v));if(dis)b.disabled=true;g.append(b);
    });
    sh.append(g);
  };
  pick('置き場所',[...CATS.map(c=>[c.id,c.name,'c-'+c.id]),[null,'まだ決めていない']],it.cat,v=>setCat(it,v),false);
  if(it.cat==='todo'){
    const full=todayCount()>=TODAY_MAX&&it.when!=='today';
    pick('いつやる？',WHEN.map(([v,n])=>[v,v==='today'&&full?'今日（3つで満杯）':n,null,v==='today'&&full]),it.when,v=>it.when=v,true,'grid3');
    if(full)sh.append(el('p',null,'今日やることは3つまでにしています。ほかを「今週」に移すと入れられます。'));
    pick('重さ',[['quick','すぐできる（15分以内）'],['long','時間がかかる']],it.size,v=>it.size=v,true);
    pick('印',[[true,'★ まずこれをやる']],it.star||null,v=>{N.items.forEach(i=>i.star=false);it.star=v===true},true);
    // 最初の一歩
    sh.append(el('p','lbl','小さな一歩に分ける'));
    sh.append(el('p',null,'「これならすぐできる」くらい小さくするのがコツです。'));
    const ul=el('div','steplist');
    it.steps.forEach((s,k)=>{
      const lab=el('label',s.d?'is-done':null);
      const cb=el('input');cb.type='checkbox';cb.checked=s.d;cb.addEventListener('change',()=>{s.d=cb.checked;again('steps')});
      const x=btn('×',null,e=>{e.preventDefault();it.steps.splice(k,1);again('steps')});x.setAttribute('aria-label','この一歩を消す');
      lab.append(cb,el('span',null,s.t),x);ul.append(lab);
    });
    sh.append(ul);
    if(it.steps.length<MAXSTEP){
      const f=el('form','row');
      const inp=el('input');inp.type='text';inp.maxLength=LEN;inp.placeholder=it.steps.length?'次の一歩':'例：机の上のコップを1つ台所へ';inp.setAttribute('aria-label','一歩を足す');
      f.append(inp,el('button','pri','足す'));f.querySelector('button').type='submit';
      f.addEventListener('submit',e=>{e.preventDefault();const v=inp.value.trim().slice(0,LEN);if(!v)return;it.steps.push({t:v,d:false});again('steps')});
      sh.append(f);
      if(focusPart==='steps')setTimeout(()=>inp.focus(),0);
    }
  }
  if(it.cat==='worry'){
    pick('この心配は…',[['can','自分で変えられる'],['cannot','自分では変えられない']],it.ctrl,v=>it.ctrl=v,true);
    if(it.ctrl==='can')sh.append(btn('動けることを「やること」に足す',null,()=>{commit();const n={id:uid(),text:it.text+' のためにできること',cat:'todo',star:false,size:null,ctrl:null,when:null,steps:[]};N.items.push(n);save();openSheet(n.id);toast('「やること」に足しました。文を書き直せます')}));
    if(it.ctrl==='cannot')sh.append(el('p',null,'変えられないことは、気づけただけで十分です。「今はおいておく」に移してもかまいません。'));
  }
  const end=el('div','end');
  const del=btn('消す','warn',()=>{
    if(del.dataset.arm){sheetOnClose=null;N.items=N.items.filter(i=>i.id!==id);save();closeSheet();return}
    del.dataset.arm='1';del.textContent='もう一度押すと消えます';
  });
  end.append(del,btn('閉じる','pri',closeSheet));sh.append(end);
  if(focusPart!=='steps')ta.focus();
}

// ---------- ノート（日付ごと） ----------
function openNotes(){
  const sh=sheetOpen('整理ノート');
  sh.append(el('p',null,'整理するたびに新しいノートを作ると、前回と見比べられます。'));
  sh.append(btn('＋ 新しく整理をはじめる','pri',()=>{
    if(D.notes.length>=MAXN){toast('ノートは'+MAXN+'冊までです。古いものを消してください');return}
    newNote();pickCur();skipped=new Set();hist=[];save();closeSheet();go(1);
  }));
  const list=el('div','notes');
  [...D.notes].reverse().forEach(n=>{
    const box=el('div','noteitem'+(n===N?' cur':''));
    const h=el('div','nh');h.append(el('b',null,n.title),el('small',null,md(n.created)+(n===N?' ・ 開いています':'')));
    const c=countsOf(n),un=n.items.filter(i=>!i.cat).length;
    box.append(h,el('small',null,'全部 '+n.items.length+'個（'+CATS.map(x=>x.short+' '+c[x.id]).join('・')+(un?'・未定 '+un:'')+'）'));
    const a=el('div','acts');
    if(n!==N)a.append(btn('開く',null,()=>{D.cur=n.id;pickCur();skipped=new Set();hist=[];save();closeSheet()}));
    else{
      const inp=el('input');inp.type='text';inp.maxLength=40;inp.value=n.title;inp.setAttribute('aria-label','ノートの名前');
      inp.addEventListener('change',()=>{const v=inp.value.trim().slice(0,40);if(v){n.title=v;save();$('noteTitle').textContent=v}});
      a.append(inp);
    }
    const del=btn('消す','warn',()=>{
      if(!del.dataset.arm){del.dataset.arm='1';del.textContent='もう一度押すと消えます';return}
      D.notes=D.notes.filter(x=>x!==n);if(n===N){D.cur=null}pickCur();save();openNotes();
    });
    a.append(del);box.append(a);list.append(box);
  });
  sh.append(list,btn('閉じる',null,closeSheet));
}
$('noteBtn').addEventListener('click',openNotes);

// ---------- 使い方 ----------
function openGuide(){
  const sh=sheetOpen('あたまの整理ばこの使い方');
  const ol=el('ol');
  [['ぜんぶ出す','あたまに浮かんだことを、1つずつ付箋のように書き出します。単語だけでも大丈夫。'],
   ['ひとつずつ分ける','1枚ずつ「やること・気になる・アイデア・今はおいておく」から選びます。迷ったらとばしてOK。'],
   ['見わたす','全体を見て、やることの中から ★「まずこれ」を1つだけ選びます。大きいことは小さな一歩に分け、5分タイマーで始めてみましょう。']
  ].forEach(([t,d])=>{const li=el('li');li.append(el('b',null,t),el('br'),document.createTextNode(d));ol.append(li)});
  sh.append(ol,el('p',null,'「今日やる」は3つまでにしています。書いた内容はこの端末の中だけに保存され、どこにも送られません。'));
  sh.append(btn('はじめる','pri',()=>{ls.set(GUIDE,'1');closeSheet()}));
  sheetOnClose=()=>ls.set(GUIDE,'1');
}
$('helpBtn').addEventListener('click',openGuide);

// ---------- このツールについて ----------
function openAbout(){
  const sh=sheetOpen('このツールについて');
  [['入力した内容のあつかい','書いた内容は、この端末のブラウザの中（ローカルストレージ）だけに保存されます。作った人を含め、だれにも送られません。ブラウザのデータを消したり、別の端末で開いたりすると見えなくなるので、大事なものは「その他 → バックアップ」で控えてください。'],
   ['外から読み込むもの','文字の形（フォント）を Google Fonts から読み込みます。このとき、ふつうのWebページと同じように、ブラウザから Google に接続します。書いた内容は送りません。'],
   ['医療・診断の代わりではありません','このツールは、考えごとを整理する手助けのためのものです。病気の診断や治療をするものではありません。つらさが続くときや、日常生活に困りごとがあるときは、医療機関や専門の相談窓口に相談してください。'],
   ['費用','無料で使えます。広告やログインはありません。']
  ].forEach(([h,t])=>sh.append(el('p','lbl',h),el('p',null,t)));
  sh.append(btn('閉じる','pri',closeSheet));
}
$('aboutBtn').addEventListener('click',openAbout);

// ---------- その他 ----------
function openMore(){
  const sh=sheetOpen('その他');
  sh.append(el('p','lbl','文字の大きさ'));
  const g=el('div','grid grid3');const curFs=ls.get(FS)||'m';
  [['m','ふつう'],['l','大きく'],['xl','もっと大きく']].forEach(([v,n])=>{const b=btn(n,null,()=>{ls.set(FS,v);applyFs();openMore()});b.setAttribute('aria-pressed',String(curFs===v));g.append(b)});
  sh.append(g);
  sh.append(el('p','lbl','このノート'));
  const g2=el('div','grid');
  g2.append(btn('文字でコピー',null,copyText));
  const r=btn('このノートを空にする','warn',()=>{
    if(!r.dataset.arm){r.dataset.arm='1';r.textContent='もう一度押すと空になります';return}
    N.items=[];N.step=1;hist=[];skipped=new Set();stopTimer();save();closeSheet();toast('まっさらにしました');
  });
  g2.append(r);sh.append(g2);
  sh.append(el('p','lbl','バックアップ（ぜんぶのノート）'));
  sh.append(el('p',null,'別の端末に移したいときや、控えをとっておきたいときに使います。'));
  const g3=el('div','grid');g3.append(btn('書き出す',null,openExport),btn('読み込む',null,openImport));sh.append(g3);
  sh.append(btn('このツールについて',null,openAbout),btn('閉じる','pri',closeSheet));
}
$('moreBtn').addEventListener('click',openMore);
function applyFs(){const v=ls.get(FS);document.documentElement.classList.remove('fs-l','fs-xl');if(v==='l'||v==='xl')document.documentElement.classList.add('fs-'+v);if(view==='map')requestAnimationFrame(drawLines)}

function asText(note){
  const lines=['【'+note.title+'】',''];
  const star=note.items.find(i=>i.star&&i.cat==='todo');
  if(star)lines.push('■ まず これだけ',' ・'+star.text,'');
  for(const c of [...CATS,{id:null,name:'まだ決めていない'}]){
    const list=note.items.filter(i=>(i.cat||null)===c.id);if(!list.length)continue;
    lines.push('■ '+c.name);
    for(const i of list){
      const t=[];if(i.when)t.push(WHEN.find(w=>w[0]===i.when)[1]);t.push(...tagList(i));
      lines.push(' ・'+i.text+(t.length?'（'+t.join('・')+'）':''));
      i.steps.forEach(s=>lines.push('    '+(s.d?'☑ ':'☐ ')+s.t));
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}
function showText(title,text,note){
  const sh=sheetOpen(title);if(note)sh.append(el('p',null,note));
  const ta=el('textarea');ta.value=text;ta.readOnly=true;ta.style.minHeight='14rem';sh.append(ta);
  sh.append(btn('閉じる','pri',closeSheet));ta.select();
}
async function copyText(){
  if(!N.items.length){toast('まだ何もありません');return}
  const text=asText(N);
  try{await navigator.clipboard.writeText(text);toast('コピーしました。メモ帳などに貼れます')}
  catch(_){showText('下の文を選んでコピーしてください',text)}
}
function exportJson(){return JSON.stringify({app:'atama-seiri',version:2,exported:new Date().toISOString(),notes:D.notes})}
function openExport(){
  const sh=sheetOpen('バックアップを書き出す');
  sh.append(el('p',null,'ファイルに保存するか、文字をコピーしてメモなどに貼っておいてください。中には書いた内容がそのまま入っているので、人に渡さないよう気をつけてください。'));
  const json=exportJson();
  const g=el('div','grid');
  g.append(btn('ファイルに保存',null,()=>{
    try{const a=el('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download='atama-seiri-'+ymd()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('保存しました（保存されない場合は「文字をコピー」を使ってください）')}
    catch(e){toast('この画面ではファイルに保存できません。「文字をコピー」を使ってください')}
  }));
  g.append(btn('文字をコピー',null,async()=>{try{await navigator.clipboard.writeText(json);toast('コピーしました')}catch(e){showText('下の文を選んでコピーしてください',json)}}));
  sh.append(g,btn('もどる',null,openMore));
}
function openImport(){
  const sh=sheetOpen('バックアップを読み込む');
  sh.append(el('p',null,'書き出したファイルを選ぶか、コピーした文字を貼り付けてください。同じノートは読み込んだ内容で置きかわり、ほかのノートはそのまま残ります。'));
  const file=el('input');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','バックアップのファイル');
  const ta=el('textarea');ta.placeholder='ここに貼り付け';ta.setAttribute('aria-label','バックアップの文字');
  file.addEventListener('change',()=>{
    const f=file.files&&file.files[0];if(!f)return;
    if(f.size>2*1024*1024){toast('ファイルが大きすぎます（2MBまで）');file.value='';return}
    f.text().then(t=>{ta.value=t}).catch(()=>toast('ファイルを読めませんでした'));
  });
  sh.append(file,ta,btn('読み込む','pri',()=>{
    let raw;try{if(ta.value.length>2*1024*1024)throw 0;raw=JSON.parse(ta.value)}catch(e){toast('読み込めませんでした。書き出した内容をそのまま貼ってください');return}
    if(!raw||raw.app!=='atama-seiri'){toast('このツールのバックアップではないようです');return}
    const got=cleanData(raw).notes;if(!got.length){toast('ノートが入っていませんでした');return}
    let add=0,rep=0;
    for(const n of got){const k=D.notes.findIndex(x=>x.id===n.id);if(k>=0){D.notes[k]=n;rep++}else if(D.notes.length<MAXN){D.notes.push(n);add++}}
    D.notes.sort((a,b)=>a.created<b.created?-1:a.created>b.created?1:0);
    pickCur();save();closeSheet();toast('読み込みました（新しく '+add+'冊・置きかえ '+rep+'冊）');
  }),btn('もどる',null,openMore));
}

// ---------- 上のボタン ----------
document.querySelectorAll('nav.steps button').forEach(b=>b.addEventListener('click',()=>{if(+b.dataset.step===2){skipped=new Set();hist=[]}go(+b.dataset.step)}));

// ホーム画面に追加して使うとき、電波がなくても開けるようにする（使えない環境では何もしない）
if('serviceWorker' in navigator&&location.protocol==='https:'){
  try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
}

load();applyFs();renderChips();setPrompt();render();save();
if(!ls.get(GUIDE))openGuide();
}
