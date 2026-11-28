{

// setup

const MAX=8,HINT_AT=4
const $=id=>document.getElementById(id)
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
const clean=s=>norm(s).replace(/[^a-z0-9]/g,'')
const words=s=>s.split(/\s+/).filter(p=>clean(p))
const cap=s=>s==='none'?'Classic':s[0].toUpperCase()+s.slice(1)
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}}

// daily answer from a fixed shuffle

function rng(s){return()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
const order=D.map((_,i)=>i),r=rng(8675309)
for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
const now=new Date(),dayKey=`${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}`
const dayNum=Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(2026,10,28))/864e5)+1
const dailyAns=order[((dayNum-1)%D.length+D.length)%D.length]

let mode='free',ans=0,guesses=[],done=false,won=false,gaveUp=false,hintUsed=false,sel=0,matches=[]

// score the name: whole words first, then letters like wordle

function scoreName(gName,aName){
const G=words(gName).map(clean),A=words(aName).map(clean)
const st=G.map(w=>Array(w.length).fill('x')),used=A.map(()=>false),whole=G.map(()=>'')

// same word in the same spot: first matches first, last matches last, middles by position

const spot=(i,n)=>{const r=[];if(i===0)r.push('f');if(i===n-1)r.push('l');if(i>0&&i<n-1)r.push('m'+i);return r}
const same=(i,k)=>{const gs=spot(i,G.length);return spot(k,A.length).some(t=>gs.includes(t))}
const twin=i=>{if(A.length===1||G.length===1)return i===0?0:-1
if(i===0)return 0
if(i===G.length-1)return A.length-1
return i<A.length-1?i:-1}
G.forEach((w,i)=>{const j=A.findIndex((x,k)=>x===w&&!used[k]&&same(i,k))
if(j>=0){used[j]=true;whole[i]='g';st[i].fill('g')}})

// same word in a different spot

G.forEach((w,i)=>{if(whole[i])return
const j=A.findIndex((x,k)=>x===w&&!used[k])
if(j>=0){used[j]=true;whole[i]='b';st[i].fill('b')}})

// leftover letters: right spot first, then wrong spot

const pool={}
A.forEach((w,k)=>{if(!used[k])for(const c of w)pool[c]=(pool[c]||0)+1})
G.forEach((w,i)=>{if(whole[i])return
const t=twin(i),al=t>=0&&!used[t]?A[t]:''
for(let j=0;j<w.length;j++)if(w[j]===al[j]&&pool[w[j]]>0){st[i][j]='g';pool[w[j]]--}})
G.forEach((w,i)=>{if(whole[i])return
for(let j=0;j<w.length;j++)if(st[i][j]==='x'&&pool[w[j]]>0){st[i][j]='y';pool[w[j]]--}})
return{st,whole}}

// label checks: green if it matches, gray if not

function labels(gi){const g=D[gi],a=D[ans],d=a.a-g.a
return[
{k:'Type',v:g.t,ok:g.t===a.t},
{k:'Brand',v:g.b,ok:g.b===a.b},
{k:'Flavor',v:cap(g.f),ok:g.f===a.f},
{k:'ABV',v:g.a+'%',ok:d===0,ar:d===0?'':d>0?'↑':'↓'}]}

// draw one guess

function nameHTML(name,st){let wi=0
return words(name).map(p=>{let ci=0
const tiles=[...p].map(ch=>{if(!clean(ch))return `<span class="p">${ch}</span>`
const s=st[wi][ci++];return `<span class="l ${s}">${ch.toUpperCase()}</span>`}).join('')
wi++;return `<span class="w">${tiles}</span>`}).join('')}

function rowHTML(gi,isNew){const{st}=scoreName(D[gi].n,D[ans].n)
return `<div class="row${isNew?' new':''}"><div class="name">${nameHTML(D[gi].n,st)}</div><div class="labels">${labels(gi).map(l=>`<div class="lab ${l.ok?'g':'x'}"><span>${l.k}</span><b>${l.v}${l.ar?` <i>${l.ar}</i>`:''}</b></div>`).join('')}</div></div>`}

// keyboard colors from every guess so far

function keyStates(){const ks={},rank={x:1,y:2,g:3}
guesses.forEach(gi=>{const{st}=scoreName(D[gi].n,D[ans].n),ws=words(D[gi].n).map(clean)
ws.forEach((w,i)=>[...w].forEach((c,j)=>{const s=st[i][j]==='b'?'y':st[i][j];if(!ks[c]||rank[s]>rank[ks[c]])ks[c]=s}))})
return ks}

function render(isNew){
$('board').innerHTML=guesses.length?guesses.map((g,i)=>rowHTML(g,isNew&&i===guesses.length-1)).join(''):'<div class="empty">Start typing any drink. Its name, type, brand, flavor and ABV will light up to show how close you are.</div>'
const left=MAX-guesses.length
$('left').textContent=done?(won?`Solved in ${guesses.length}`:gaveUp?'You gave up':'Out of guesses'):`${left} guess${left===1?'':'es'} left`
$('modeLbl').textContent=mode==='daily'?`Daily #${dayNum}`:'Practice'
$('dots').innerHTML=Array.from({length:MAX},(_,i)=>`<i class="${i<guesses.length?'u':''}"></i>`).join('')
$('q').disabled=done
const canHint=!done&&guesses.length>=HINT_AT
$('hintBtn').hidden=!canHint||hintUsed
$('hintBox').hidden=!hintUsed
$('hintBox').innerHTML=hintUsed?`<b>Hint</b> Commonly used for: ${D[ans].h}`:''
$('hintLock').hidden=done||hintUsed||guesses.length>=HINT_AT
$('hintLock').textContent=`Hint unlocks after ${HINT_AT} guesses`
$('giveBtn').hidden=done
$('endBtns').innerHTML=done?`<button class="btn p" id="bRes">See results</button><button class="btn" id="bNew">${mode==='free'?'New drink':'Play practice'}</button>`:''
const ks=keyStates();document.querySelectorAll('.key[data-k]').forEach(k=>{k.className='key'+(k.dataset.wide?' wide':'')+(ks[k.dataset.k]?' '+ks[k.dataset.k]:'')})}

// guess flow

function save(){if(mode==='daily')store.set('pd-day',{k:dayKey,g:guesses,h:hintUsed,q:gaveUp})}
function guess(gi){if(done||gi==null||guesses.includes(gi))return
guesses.push(gi)
if(gi===ans)done=won=true;else if(guesses.length>=MAX)done=true
$('q').value='';closeList();render(true);save()
if(done){if(mode==='daily')record();setTimeout(showEnd,1000)}}
function giveUp(){if(done)return;done=true;won=false;gaveUp=true;render(false);save();if(mode==='daily')record();showEnd()}

function stats(){return store.get('pd-stats',{played:0,wins:0,streak:0,best:0,dist:[0,0,0,0,0,0,0,0],last:'',prevWin:''})}
function prevDay(){const d=new Date(now);d.setDate(d.getDate()-1);return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`}
function record(){const s=stats();if(s.last===dayKey)return
s.played++;s.last=dayKey
if(won){s.wins++;s.dist[guesses.length-1]++;s.streak=s.prevWin===prevDay()?s.streak+1:1;s.best=Math.max(s.best,s.streak);s.prevWin=dayKey}else s.streak=0
store.set('pd-stats',s)}

// autocomplete

function openList(){const v=clean($('q').value)
matches=v?D.map((d,i)=>i).filter(i=>!guesses.includes(i)&&(clean(D[i].n).includes(v)||clean(D[i].b).includes(v))).slice(0,7):[]
sel=0;drawList()}
function drawList(){$('list').innerHTML=matches.map((i,k)=>`<li role="option" data-i="${i}" class="${k===sel?'on':''}">${D[i].n}<small>${D[i].t}</small></li>`).join('')
$('q').setAttribute('aria-expanded',matches.length?'true':'false')}
function closeList(){matches=[];drawList()}
function pick(){if(matches.length)guess(matches[sel]);else if($('q').value.trim())toast('Pick a drink from the list')}
$('q').addEventListener('input',openList)
$('q').addEventListener('keydown',e=>{
if(e.key==='ArrowDown'&&matches.length){sel=(sel+1)%matches.length;drawList();e.preventDefault()}
else if(e.key==='ArrowUp'&&matches.length){sel=(sel-1+matches.length)%matches.length;drawList();e.preventDefault()}
else if(e.key==='Enter'){e.preventDefault();pick()}
else if(e.key==='Escape')closeList()})
$('list').addEventListener('click',e=>{const li=e.target.closest('li');if(li)guess(+li.dataset.i)})
document.addEventListener('click',e=>{if(!e.target.closest('.ask')&&!e.target.closest('.kb'))closeList()})

// on-screen keyboard

const ROWS=['qwertyuiop','asdfghjkl','zxcvbnm']
$('kb').innerHTML=ROWS.map((row,i)=>`<div class="kr">${i===2?'<button class="key wide" data-act="enter" data-wide="1">Enter</button>':''}${[...row].map(c=>`<button class="key" data-k="${c}">${c.toUpperCase()}</button>`).join('')}${i===2?'<button class="key wide" data-act="back" data-wide="1" aria-label="Backspace">⌫</button>':''}</div>`).join('')
$('kb').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||done)return
const q=$('q')
if(b.dataset.k)q.value+=b.dataset.k
else if(b.dataset.act==='back')q.value=q.value.slice(0,-1)
else if(b.dataset.act==='enter'){pick();return}
openList()})
if(matchMedia('(pointer:coarse)').matches)$('q').setAttribute('inputmode','none')

// end screen and share

const ICONS={
bottle:'<path d="M26 6h12v14c0 5 10 9 10 20v38a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V40c0-11 10-15 10-20z" fill="#0f6b6b"/><rect x="16" y="46" width="32" height="20" fill="#ebd39b"/><rect x="24" y="2" width="16" height="6" rx="2" fill="#ebd39b"/>',
mug:'<rect x="12" y="22" width="32" height="56" rx="5" fill="#e6b84a"/><path d="M44 34h8a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6h-8" fill="none" stroke="#ebd39b" stroke-width="5"/><path d="M10 24c0-10 8-14 14-10 4-6 14-6 18 0 6-2 10 4 6 10z" fill="#f6efe1"/>',
can:'<rect x="16" y="12" width="32" height="68" rx="6" fill="#ebd39b"/><rect x="16" y="32" width="32" height="26" fill="#0f6b6b"/><rect x="20" y="8" width="24" height="6" rx="2" fill="#2fb7b3"/>',
wine:'<path d="M18 8h28c0 22-6 32-14 32S18 30 18 8z" fill="#0f6b6b"/><rect x="30" y="40" width="4" height="30" fill="#ebd39b"/><rect x="20" y="70" width="24" height="5" rx="2" fill="#ebd39b"/>',
flute:'<path d="M24 6h16l-2 34c0 4-3 6-6 6s-6-2-6-6z" fill="#e6b84a"/><rect x="30" y="46" width="4" height="24" fill="#ebd39b"/><rect x="21" y="70" width="22" height="5" rx="2" fill="#ebd39b"/>'}
const icon=t=>`<svg viewBox="0 0 64 84" class="ico" aria-hidden="true">${ICONS[ICON[t]||'bottle']}</svg>`

function shareGrid(){return guesses.map(gi=>{const{st,whole}=scoreName(D[gi].n,D[ans].n)
const nm=whole.map((w,i)=>w==='g'?'🟩':w==='b'?'🟦':st[i].some(s=>s!=='x')?'🟨':'⬜').join('')
return nm+' '+labels(gi).map(l=>l.ok?'🟩':'⬜').join('')}).join('\n')}

function statsHTML(s,mark){const mx=Math.max(1,...s.dist)
return `<div class="stats"><div><b>${s.played}</b><span>Played</span></div><div><b>${s.played?Math.round(100*s.wins/s.played):0}</b><span>Win %</span></div><div><b>${s.streak}</b><span>Streak</span></div><div><b>${s.best}</b><span>Best</span></div></div>
<div class="dist">${s.dist.map((n,i)=>`<div><span class="n">${i+1}</span><i class="${mark===i?'me':''}" style="width:${Math.max(8,100*n/mx)}%">${n}</i></div>`).join('')}</div>`}

function showEnd(){const a=D[ans]
$('endBody').innerHTML=`<div class="res ${won?'win':'lose'}"><h2>${won?'You got it!':gaveUp?'Last call':'Out of tries!'}</h2>
<p>${won?`Solved in ${guesses.length} of ${MAX}.`:'The drink was:'}</p></div>
<div class="info">${icon(a.t)}<div><b>${a.n}</b><p>${a.t} · ${cap(a.f)} · ${a.a}% ABV · made in ${C[a.c]}</p><p class="use">Commonly used for: ${a.h}</p></div></div>
${mode==='daily'?statsHTML(stats(),won?guesses.length-1:-1)+'<p id="cd"></p>':''}
<div class="end"><button class="btn p" id="bShare">Copy result</button><button class="btn" id="bNew">${mode==='free'?'New drink':'Play practice'}</button></div>`
open('ovEnd');tick()}
function showStats(){$('endBody').innerHTML=`<h2>Your tab</h2>${statsHTML(stats(),-1)}<p class="small">Daily games only. Stats stay in this browser.</p>`;open('ovEnd')}
function tick(){const el=$('cd');if(!el)return
const t=new Date(),m=new Date(t);m.setHours(24,0,0,0);const d=Math.max(0,m-t)
el.textContent=`Next daily pour in ${Math.floor(d/36e5)}h ${Math.floor(d/6e4)%60}m ${Math.floor(d/1e3)%60}s`}
setInterval(tick,1000)

function toast(t){const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),1600)}
async function share(){const txt=`Pourdle ${mode==='daily'?'#'+dayNum:'practice'} ${won?guesses.length:'X'}/${MAX}${hintUsed?' (hint)':''}\n${shareGrid()}`
try{await navigator.clipboard.writeText(txt);toast('Copied to clipboard')}
catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();toast(ok?'Copied to clipboard':'Copy not allowed here')}}

// modes: only daily is saved

function setMode(m){mode=m
$('mDaily').setAttribute('aria-pressed',m==='daily');$('mFree').setAttribute('aria-pressed',m==='free')
if(m==='daily'){ans=dailyAns;const sv=store.get('pd-day',null),ok=sv&&sv.k===dayKey
guesses=ok?sv.g:[];hintUsed=ok?!!sv.h:false;gaveUp=ok?!!sv.q:false}
else{let n;do{n=Math.floor(Math.random()*D.length)}while(n===dailyAns&&D.length>1);ans=n;guesses=[];hintUsed=false;gaveUp=false}
won=guesses.includes(ans);done=won||gaveUp||guesses.length>=MAX
$('q').value='';closeList();render(false)}

// buttons and dialogs

function open(id){$(id).classList.add('open')}
document.querySelectorAll('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-close]'))o.classList.remove('open')}))
document.addEventListener('click',e=>{const id=e.target.id
if(id==='bRes')showEnd()
else if(id==='bShare')share()
else if(id==='bNew'){$('ovEnd').classList.remove('open');setMode('free')}})
$('hintBtn').addEventListener('click',()=>{hintUsed=true;render(false);save()})
$('giveBtn').addEventListener('click',giveUp)
$('mDaily').addEventListener('click',()=>setMode('daily'))
$('mFree').addEventListener('click',()=>setMode('free'))
$('statsBtn').addEventListener('click',showStats)
$('help').addEventListener('click',()=>open('ovHelp'))

// clear saves from older versions

try{['pourdle-day','pourdle-stats','pourdle-seen','pourdle-seen2'].forEach(k=>localStorage.removeItem(k))}catch(e){}

// every open starts a fresh practice drink

setMode('free')
if(!store.get('pd-seen',false)){open('ovHelp');store.set('pd-seen',true)}

}
