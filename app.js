/* BriefReady interface: paste, review, edit, copy. Uses window.BriefReadyEngine from engine.js. */
const $=s=>document.querySelector(s);
const {analyze,buildBrief,buildChk,buildQs,esc,cap,LB,SAMPLE}=window.BriefReadyEngine;
let items=[],drafts={},filter='all';
function highlight(t,items){
const r=items.filter(i=>i.s!=null).sort((a,b)=>a.s-b.s||b.e-a.e);let out='',p=0;
r.forEach(i=>{if(i.s<p)return;out+=esc(t.slice(p,i.s))+`<mark class="${i.l}" data-id="${i.id}" tabindex="0">${esc(t.slice(i.s,i.e))}</mark>`;p=i.e});
return out+esc(t.slice(p))}
function renderList(){
const cnt=l=>items.filter(i=>i.l===l).length;
$('#flt').innerHTML=[['all','All findings',items.length],['C','Confirmed',cnt('C')],['U','Unclear',cnt('U')],['M','Missing',cnt('M')]].map(([k,n,c])=>`<button class="tile ${k}" data-f="${k}" aria-pressed="${filter===k}"><b>${c}</b><span>${n}</span></button>`).join('');
$('#list').innerHTML=items.filter(i=>filter==='all'||i.l===filter).map(i=>`<li class="f ${i.l}" id="f-${i.id}"><span class="chip">${LB[i.l]}</span><div><p class="ft">${esc(i.t)}</p>${i.qt?`<blockquote>“${esc(i.qt)}”</blockquote>`:''}${i.ask?`<p class="ask">Ask: ${esc(i.ask)}</p>`:''}</div></li>`).join('')||'<li>Nothing in this group.</li>'}
function renderDoc(k){
const L=$('#'+k).value.split('\n');let h='',m;
L.forEach((l,i)=>{l=l.trimEnd();if(!l.trim())return;
if(k==='brief'&&i===0)h+=`<h3 class="dt">${esc(l)}</h3>`;
else if(m=/^☑ = (.+?)\s{2,}☐ = (.+)$/.exec(l))h+=`<div class="lgd"><span class="lgi"><i class="on"></i>${esc(m[1])}</span><span class="lgi"><i></i>${esc(m[2])}</span></div>`;
else if(m=/^☑ (.+)/.exec(l))h+=`<div class="ck on"><i></i><span>${esc(m[1])}</span></div>`;
else if(m=/^☐ (.+)/.exec(l))h+=`<div class="ck"><i></i><span>${esc(m[1])}</span></div>`;
else if(m=/^(\d+)\.\s+(.+)/.exec(l))h+=`<div class="qn"><b>${m[1]}</b><span>${esc(m[2])}</span></div>`;
else if(m=/^Original request:\s*(.+)/.exec(l))h+=`<h4>Original request</h4><div class="oq">${esc(m[1])}</div>`;
else if(k==='brief'&&(m=/^([A-Za-z][A-Za-z \/]{1,30}):\s+(.+)/.exec(l)))h+=`<div class="kv"><span>${esc(m[1])}</span><span class="v">${m[2]==='To be confirmed'?'<span class="tbc">To be confirmed</span>':esc(m[2])}</span></div>`;
else if(/^[^.!?]{2,60}:$/.test(l))h+=`<h4>${esc(l.slice(0,-1))}</h4>`;
else h+=`<p class="${k==='brief'&&i<3?'nt':''}">${esc(l)}</p>`});
$('#d-'+k).innerHTML=h}
function run(){
const t=$('#inp').value;
if(t.trim().length<10){$('#msg').textContent='Paste a project request first (at least a sentence).';return}
$('#msg').textContent='';
items=analyze(t);filter='all';
drafts={brief:buildBrief(t,items),chk:buildChk(items),qs:buildQs(items)};
$('#orig').innerHTML=highlight(t,items);
renderList();
Object.keys(drafts).forEach(k=>$('#'+k).value=drafts[k]);['brief','chk','qs'].forEach(renderDoc);
$('#res').hidden=false;$('#res').scrollIntoView({behavior:'smooth',block:'start'})}
$('#go').onclick=run;
$('#ex').onclick=()=>{$('#inp').value=SAMPLE;run()};
$('#clr').onclick=()=>{$('#inp').value='';$('#res').hidden=true;$('#msg').textContent='';$('#inp').focus()};
$('#inp').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')run()});
$('#flt').onclick=e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.f;renderList()};
function jump(e){const m=e.target.closest('mark');if(!m)return;if(e.type==='keydown'&&e.key!=='Enter')return;
filter='all';renderList();const c=$('#f-'+m.dataset.id);c&&c.scrollIntoView({behavior:'smooth',block:'center'});
m.classList.add('flash');setTimeout(()=>m.classList.remove('flash'),1200)}
$('#orig').addEventListener('click',jump);$('#orig').addEventListener('keydown',jump);
document.addEventListener('click',async e=>{
const c=e.target.closest('[data-cp]'),r=e.target.closest('[data-rs]');
if(r){$('#'+r.dataset.rs).value=drafts[r.dataset.rs];renderDoc(r.dataset.rs);r.dataset.l=r.dataset.l||r.textContent;r.textContent='Reset done';clearTimeout(r._t);r._t=setTimeout(()=>r.textContent=r.dataset.l,1400)}
if(c){const ta=$('#'+c.dataset.cp);c.dataset.l=c.dataset.l||c.textContent;
try{await navigator.clipboard.writeText(ta.value)}catch(_){const x=document.createElement('textarea');x.value=ta.value;document.body.appendChild(x);x.select();try{document.execCommand('copy')}catch(__){}x.remove()}
c.textContent='Copied';clearTimeout(c._t);c._t=setTimeout(()=>c.textContent=c.dataset.l,1400)}});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));document.querySelectorAll('.panel').forEach(p=>{p.hidden=p.id!=='p-'+b.dataset.tab})}));
