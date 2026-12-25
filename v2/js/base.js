// Utilidades, modelo de dados e desenho do painel
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mem={};
const store={get(k){try{const v=localStorage.getItem(k);if(v)return JSON.parse(v)}catch(e){}return mem[k]??null},
 set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 del(k){delete mem[k];try{localStorage.removeItem(k)}catch(e){}}};
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const monthName=(m,long)=>{const s=new Date(m+'-15T12:00').toLocaleDateString('pt-BR',{month:long?'long':'short',year:'numeric'});return s[0].toUpperCase()+s.slice(1)};
const color=i=>`var(--c${i%7+1})`;
const br=d=>d.split('-').reverse().join('/');
let editing=null,back='painel',filt={q:'',type:'',cat:'',month:''};
const ICON={edit:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'};
const act=(type,attr,label)=>`<button type="button" class="act ${type}" ${attr}>${ICON[type]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">${ICON[type]}</svg>`:''}${label}</button>`;
function ask({title,text='',body='',ok='Confirmar',danger=false,cancel='Cancelar'}){
  const m=$('#modal');m.className=danger?'danger':'';
  m.innerHTML=`<form method="dialog"><h2>${esc(title)}</h2>${text?`<p>${esc(text)}</p>`:''}${body}<div class="dbtns">${cancel?`<button class="btn ghost" value="" formnovalidate>${cancel}</button>`:''}<button class="btn ${danger?'red':''}" value="ok">${ok}</button></div></form>`;
  const f=m.querySelector('form');
  m.returnValue='';m.showModal();
  return new Promise(res=>m.addEventListener('close',()=>res(m.returnValue==='ok'?Object.fromEntries(new FormData(f)):null),{once:true}));
}
const tell=(title,text)=>ask({title,text,ok:'Entendi',cancel:''});
const PATHS={lancamentos:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',contas:'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 15l2.5 2.5L16 13',mais:'M5 12h.01M12 12h.01M19 12h.01',metas:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01',camera:'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6',grid:'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',painel:'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',lancar:'M12 5v14M5 12h14',registros:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7M18 15c2.5.6 4 2.6 4 6',relatorios:'M6 3h9l4 4v14H6zM9 13h7M9 17h7',config:'M4 7h10M18 7h2M4 17h4M12 17h8M16 4v6M10 14v6',menu:'M4 6h16M4 12h16M4 18h16'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`;
function avatar(){const ph=data.photo;return ph?`<img src="${esc(ph)}" alt="Sua foto">`:esc(user.name.trim()[0].toUpperCase())}
const num=v=>Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const parse=v=>Number(String(v).replace(/\D/g,''))/100;
const phone=v=>{const d=v.replace(/\D/g,'').slice(0,11);if(d.length<3)return d?'('+d:'';const r=d.slice(2),cut=d.length>10?5:4;return `(${d.slice(0,2)}) `+(r.length>cut?r.slice(0,cut)+'-'+r.slice(cut):r)};
let picker={open:false,year:0};
function drawPicker(){
  const y=picker.year||+month.slice(0,4),has=new Set(data.tx.map(x=>x.date.slice(0,7)));
  $('#picker').innerHTML=`<button data-shift="-1" aria-label="Mês anterior">‹</button><button class="cur" data-act="openmonths" aria-expanded="${picker.open}">${monthName(month,true)} ▾</button><button data-shift="1" aria-label="Próximo mês">›</button>
  ${picker.open?`<div class="pop"><div class="yr"><button data-year="${y-1}" aria-label="Ano anterior">‹</button>${y}<button data-year="${y+1}" aria-label="Próximo ano">›</button></div><div class="grid">${Array.from({length:12},(_,i)=>{const m=y+'-'+String(i+1).padStart(2,'0');return `<button data-month="${m}" class="${has.has(m)?'has':''}" aria-pressed="${m===month}">${new Date(y,i,15).toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</button>`}).join('')}</div></div>`:''}`;
}
const profile=()=>({who:'De onde veio',what:'Descrição',extra:[['Tipo de renda',['Salário','Trabalho extra','Benefício','Rendimento','Outro'],true]]});
const details=x=>Object.entries(x.extra||{}).filter(([,v])=>v).map(([k,v])=>`${k}: ${k==='Mês de referência'?v.split('-').reverse().join('/'):v}`).join(', ');
const NAMES={metas:'Metas',lucro:'Sobrou no mês',entradas:'Recebido',gastos:'Gastos',chart:'Gastos por categoria',recent:'Últimos lançamentos',months:'Sobra por mês'};
const ROW=40,COLS=12,MINW=2,MINH=3;
let arranging=false,drag=null;
const personalLayout=()=>({items:{lucro:{x:0,y:0,w:3,h:3},entradas:{x:3,y:0,w:3,h:3},gastos:{x:6,y:0,w:3,h:3},months:{x:9,y:0,w:3,h:23},chart:{x:0,y:3,w:9,h:12},metas:{x:0,y:15,w:9,h:8},recent:{x:0,y:23,w:12,h:13}},hidden:[]});
const hits=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function settle(first){
  const L=data.layout,done=[first];
  Object.keys(L.items).filter(k=>k!==first&&!L.hidden.includes(k)).sort((a,b)=>L.items[a].y-L.items[b].y).forEach(k=>{
    const it=L.items[k];let c;while((c=done.find(o=>hits(it,L.items[o]))))it.y=L.items[c].y+L.items[c].h;done.push(k);
  });
}
const place=(el,it)=>{el.style.left=it.x/COLS*100+'%';el.style.top=it.y*ROW+'px';el.style.width=it.w/COLS*100+'%';el.style.height=it.h*ROW+'px'};
const visible=()=>Object.keys(data.layout.items).filter(id=>!data.layout.hidden.includes(id));
function ordered(){
  const L=data.layout,ids=visible();
  if(!flow())return ids;
  const base=Object.keys(L.items).sort((a,b)=>L.items[a].y-L.items[b].y||L.items[a].x-L.items[b].x);
  L.order=[...new Set([...(L.order||[]),...base])].filter(id=>L.items[id]);
  return L.order.filter(id=>ids.includes(id));
}
function paint(){
  if(flow())return;
  const L=data.layout;let max=0;
  document.querySelectorAll('.cell').forEach(el=>{const it=L.items[el.dataset.w];place(el,it);max=Math.max(max,it.y+it.h)});
  $('.canvas').style.height=(max+(arranging?6:0))*ROW+'px';
}
function migrate(d){
  if(!d.layout?.items)d.layout=personalLayout();
  d.tx.forEach(x=>x.id??=Math.random().toString(36).slice(2,10));return d;
}
const PAGES={painel:'Painel',lancamentos:'Lançamentos',lancar:'Cadastrar',contas:'Contas',registros:'Metas',config:'Configurações',mais:'Mais'};
let user=null,data=null,page='painel',month=today().slice(0,7),kind='gasto',notice='';

const PCATS=['Moradia','Alimentação','Transporte','Saúde','Lazer','Estudos','Outros'];
const save=()=>{store.set('cfp:data:'+user.id,data);schedule()};
const sum=(m,t)=>data.tx.filter(x=>x.type===t&&x.date.startsWith(m)).reduce((a,x)=>a+x.value,0);
const months=()=>[...new Set([today().slice(0,7),...data.tx.map(x=>x.date.slice(0,7))])].sort().reverse();
