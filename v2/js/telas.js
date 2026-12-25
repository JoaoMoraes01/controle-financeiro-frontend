// Telas do aplicativo
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function render(){
  setTheme(data.theme);
  const first=data.setup===false;if(first)page='config';
  $('#app').classList.toggle('mini',!!data.mini);
  $('#company').textContent='Meu dinheiro';
  $('#userName').textContent=user.name;
  $('#avatar').innerHTML=avatar();
  $('#theme').textContent=data.theme==='dark'?'Modo claro':'Modo escuro';
  $('#nav').innerHTML=Object.entries(PAGES).map(([k,v])=>{const n=v;return `<button data-page="${k}" title="${n}" aria-label="${n}" ${k===page||(k==='mais'&&['registros','config'].includes(page)&&innerWidth<=760)?'aria-current="page"':''} ${first&&k!=='config'?'disabled':''}>${svg(k==='registros'?'metas':k)}<span class="lbl ${k==='config'?'full':''}">${n}</span>${k==='config'?'<span class="short" aria-hidden="true">Ajustes</span>':''}</button>`}).join('');
  $('#mini').innerHTML=svg('menu');$('#mini').setAttribute('aria-label',data.mini?'Expandir menu':'Recolher menu');
  $('#picker').hidden=['config','lancamentos','mais'].includes(page);
  drawPicker();
  $('#view').innerHTML=(['registros','config'].includes(page)&&!first?'<button type="button" class="back" data-page="mais">‹ Voltar</button>':'')+({painel,lancamentos,lancar,contas,registros,config,mais})[page]();
  if(page==='painel')paint();
  labelTables();
  notice='';
}

function txTable(list){
  if(!list.length)return '<p class="soft">Nada lançado neste mês. Use "Cadastrar" para adicionar o primeiro.</p>';
  return `<div class="scroll"><table><tr><th>Data</th><th>Hora</th><th>Descrição</th><th>Categoria ou origem</th><th class="num">Valor</th><th class="num">Ações</th></tr>${list.map(x=>`<tr><td>${br(x.date)}</td><td>${esc(x.time||'–')}</td><td>${esc(x.desc)}${x.edited?`<br><small class="soft">editado por ${esc(x.edited)}</small>`:''}</td><td>${esc(x.cat||x.who)}</td><td class="num ${x.type==='gasto'?'neg':'pos'}">${x.type==='gasto'?'− ':'+ '}${money(x.value)}</td><td class="num">${act('edit',`data-edit="${x.id}"`,'Editar')}${act('del',`data-del="${x.id}"`,'Excluir')}</td></tr>`).join('')}</table></div>`;
}
function painel(){
  const inc=sum(month,'entrada'),out=sum(month,'gasto'),profit=inc-out,L=data.layout;
  const list=data.tx.filter(x=>x.date.startsWith(month));
  const rows=data.cats.map((c,i)=>({...c,col:color(i),v:list.filter(x=>x.type==='gasto'&&x.cat===c.name).reduce((a,x)=>a+x.value,0)})).filter(r=>r.v).sort((a,b)=>b.v-a.v);
  if(rows.length>7)rows.forEach((r,i)=>{if(i>5)r.col='var(--soft)'});
  let off=0;
  const ring=rows.map(r=>{const p=r.v/out*100,c=`<circle r="70" cx="90" cy="90" fill="none" stroke="${r.col}" stroke-width="26" pathLength="100" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"><title>${esc(r.name)}: ${money(r.v)}</title></circle>`;off+=p;return c}).join('');
  const short=out<1e5?money(out).replace(/,\d\d$/,''):'R$ '+out.toLocaleString('pt-BR',{notation:'compact',maximumFractionDigits:1});
  const ms=months().slice(0,12),profits=ms.map(m=>sum(m,'entrada')-sum(m,'gasto')),max=Math.max(1,...profits.map(Math.abs)),best=Math.max(...profits);
  const stat=(label,value,cls,sub)=>`<div class="stat"><div class="soft">${label}</div><div class="big ${cls}">${value}</div>${sub?`<div class="soft">${sub}</div>`:''}</div>`;
  const W={
    lucro:stat(profit<0?'Faltou no mês':'Sobrou no mês',money(profit),profit<0?'neg':'pos',''),
    entradas:stat('Recebido',money(inc),'pos',money(savedIn(month))+' guardado'),
    gastos:stat('Gastos',money(out),'neg',list.filter(x=>x.type==='gasto').length+' lançamentos'),
    chart:`<h2>Para onde foi o dinheiro</h2>${out?`<div class="donut-wrap"><svg class="donut" viewBox="0 0 180 180" role="img" aria-label="Gastos por categoria">${ring}<text x="90" y="96" text-anchor="middle" font-size="16">${short}</text></svg>
      <div class="legend scroll"><table class="keep"><tr><th>Categoria</th><th class="num">Gasto</th><th class="num">Orçamento</th></tr>${rows.map(r=>`<tr><td><span class="dot" style="background:${r.col}"></span>${esc(r.name)}</td><td class="num neg">${money(r.v)}${r.budget&&r.v>r.budget?' ▲':''}</td><td class="num soft">${r.budget?money(r.budget):'–'}</td></tr>`).join('')}</table><p class="soft">▲ acima do orçamento</p></div></div>`:'<p class="soft">Nenhum gasto neste mês.</p>'}`,
    recent:`<h2>Últimos lançamentos</h2>${txTable(list.slice().sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||''))).slice(0,8))}`,
    metas:`<h2>Metas</h2>${goalList()}`,
    months:`<h2>Sobra por mês</h2>${ms.map((m,i)=>`<button class="month" data-month="${m}" aria-pressed="${m===month}"><span>${monthName(m)}${profits[i]===best&&best>0?' ★':''}</span><b class="${profits[i]<0?'neg':'pos'}">${money(profits[i])}</b><i class="${profits[i]<0?'n':''}" style="width:${Math.abs(profits[i])/max*100}%"></i></button>`).join('')}<p class="soft">★ melhor mês</p>`
  };
  const K={lucro:profit<0?'var(--danger)':'var(--primary)',entradas:'var(--success)',gastos:'var(--danger)'};
  const small=L.small||[];
  const bar=id=>flow()?`<div class="grab"><span>${NAMES[id]}</span><span class="acts">${act('plain',`data-order="${id}:-1" aria-label="Subir ${NAMES[id]}"`,'↑')}${act('plain',`data-order="${id}:1" aria-label="Descer ${NAMES[id]}"`,'↓')}${act('plain',`data-shrink="${id}"`,small.includes(id)?'Ampliar':'Reduzir')}${act('plain',`data-hide="${id}"`,'Ocultar')}</span></div>`
    :`<div class="grab" tabindex="0" aria-label="Mover ${NAMES[id]} (use as setas)"><span>✥ ${NAMES[id]}</span>${act('plain',`data-hide="${id}" aria-label="Ocultar ${NAMES[id]}"`,'✕')}</div>`;
  const cells=ordered().map(id=>`<div class="cell ${K[id]?'k':''} ${small.includes(id)?'small':''}" data-w="${id}" style="--k:${K[id]||'transparent'}">${arranging?bar(id):''}<div class="body">${W[id]}</div>${arranging&&!flow()?`<button class="size" aria-label="Redimensionar ${NAMES[id]} (use as setas)"></button>`:''}</div>`).join('');
  const hidden=L.hidden;
  const tools=arranging?`<div class="toolbar"><span class="soft">${flow()?'Use os botões para ordenar, reduzir ou ocultar cada caixa.':'Arraste pela barra azul para mover. Puxe o canto para mudar o tamanho.'}</span>${act('plain','data-act="resetlayout"','Restaurar padrão')}<button class="btn" data-act="arrange">Concluir</button></div>
    ${hidden.length?`<div class="toolbar">Caixas ocultas: ${hidden.map(id=>act('plain',`data-show="${id}"`,'+ '+NAMES[id])).join('')}</div>`:''}`:`<div class="toolbar"><button class="btn custom" data-act="arrange">${svg('grid')}Personalizar painel</button></div>`;
  return `${billAlert()}${tools}<div class="canvas ${flow()?'flow':''} ${arranging?'arr':''}">${cells}</div>`;
}
function lancar(){
  const t=data.tx.find(x=>x.id===editing),g=kind==='gasto',v=k=>esc(t?.[k]??''),P=profile();
  const now=new Date().toTimeString().slice(0,5);
  const mark=req=>req?' <span class="req">*</span>':' <small>(opcional)</small>';
  const extra=([label,type,req],i)=>{const cur=t?.extra?.[label]??'',r=req?'required':'';return `<div><label for="x${i}">${esc(label)}${mark(req)}</label>${Array.isArray(type)?`<select id="x${i}" data-extra="${esc(label)}" ${r}><option value="">Escolha</option>${type.map(o=>`<option ${o===cur?'selected':''}>${o}</option>`).join('')}</select>`:type==='tel'?`<input id="x${i}" data-extra="${esc(label)}" type="tel" inputmode="numeric" data-mask="phone" placeholder="(00) 00000-0000" pattern="\\(\\d{2}\\) \\d{4,5}-\\d{4}" title="Informe DDD e número" value="${esc(cur)}" ${r}>`:`<input id="x${i}" data-extra="${esc(label)}" type="${type||'text'}" ${type==='number'?'min="1" step="1"':''} value="${esc(cur)}" ${r}>`}</div>`};
  return `<h1>${t?'Editar lançamento':'Cadastrar'}</h1><p class="soft">${g?'Registre uma despesa.':'Registre um dinheiro que você recebeu.'}</p>
  <section class="box set">${t?'':`<div class="tabs">${[['gasto','Gasto'],['entrada','Recebimento']].map(([k,n])=>`<button class="btn ${k===kind?'':'ghost'}" data-kind="${k}" aria-pressed="${k===kind}">${n}</button>`).join('')}</div>`}
  <p class="soft">Campos com <span class="req">*</span> são obrigatórios.</p><form id="txForm" class="fields">
    ${g?`<div><label for="desc">Descrição <span class="req">*</span></label><input id="desc" value="${v('desc')}" required></div><div><label for="cat">Categoria <span class="req">*</span></label><select id="cat">${data.cats.map(c=>`<option ${c.name===t?.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>`
    :`<div><label for="who">${esc(P.who)} <span class="req">*</span></label><input id="who" value="${v('who')}" required></div><div><label for="desc">${esc(P.what)} <span class="req">*</span></label><input id="desc" value="${v('desc')}" required></div>${P.extra.map(extra).join('')}`}
    <div><label for="val">Valor (R$) <span class="req">*</span></label><input id="val" inputmode="numeric" data-mask="money" placeholder="0,00" value="${t?num(t.value):''}" required></div>
    <div><label for="date">Data <span class="req">*</span></label><input id="date" type="date" value="${t?t.date:today()}" required></div>
    <div><label for="time">Hora <span class="req">*</span></label><input id="time" type="time" value="${t?v('time'):now}" required></div>
    <button class="btn">${t?'Salvar alterações':g?'Salvar gasto':'Salvar recebimento'}</button>
    ${t?'<button type="button" class="btn ghost" data-page="${back}">Cancelar</button>':''}
  </form><p class="msg pos" role="status">${notice}</p></section>`;
}
const saved=g=>g.moves.reduce((a,m)=>a+m.value,0);
const savedIn=m=>(data.goals||[]).reduce((a,g)=>a+g.moves.filter(x=>x.date.startsWith(m)).reduce((b,x)=>b+x.value,0),0);
function goalList(){
  const list=data.goals||[];
  if(!list.length)return '<p class="soft">Nenhuma meta ainda. Crie uma para começar a guardar.</p>';
  return list.map(g=>{const have=saved(g),left=Math.max(0,g.target-have),pct=Math.min(100,have/g.target*100);
    let plan=left?`Faltam ${money(left)}`:'Meta alcançada';
    if(left&&g.due){const now=new Date(),d=new Date(g.due+'T12:00'),n=(d.getFullYear()-now.getFullYear())*12+d.getMonth()-now.getMonth();plan+=d<now?'. O prazo já passou.':`. Guarde ${money(left/Math.max(1,n))} por mês até ${br(g.due)}.`}
    return `<div class="goal"><header><strong>${esc(g.name)}</strong><span>${money(have)} de ${money(g.target)}</span></header><div class="meter" role="img" aria-label="${Math.round(pct)}% da meta"><i style="width:${pct}%"></i></div><p class="soft" style="margin:0 0 8px">${plan}</p><div class="acts">${act('plain',`data-save="${g.id}"`,'Guardar')}${act('plain',`data-take="${g.id}"`,'Retirar')}${act('del',`data-rmgoal="${g.id}"`,'Excluir')}</div></div>`}).join('');
}
function filtered(){
  const q=filt.q.trim().toLowerCase();
  return data.tx.filter(x=>(!filt.type||x.type===filt.type)&&(!filt.cat||x.cat===filt.cat)&&(!filt.month||x.date.startsWith(filt.month))&&(!q||[x.desc,x.cat,x.who,details(x),money(x.value),br(x.date)].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
}
function results(){
  const l=filtered(),t=k=>l.filter(x=>x.type===k).reduce((a,x)=>a+x.value,0);
  return `<p class="soft" role="status">${l.length} ${l.length===1?'lançamento':'lançamentos'}. Recebido <strong class="pos">${money(t('entrada'))}</strong>, gasto <strong class="neg">${money(t('gasto'))}</strong>.</p>${l.length?txTable(l):'<p>Nenhum lançamento com esses filtros.</p>'}`;
}
function lancamentos(){
  const o=(v,n,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(n)}</option>`;
  const ms=[...new Set(data.tx.map(x=>x.date.slice(0,7)))].sort().reverse();
  return `<h1>Lançamentos</h1><p class="soft">Busque, filtre, edite ou apague o que já foi registrado.</p>
  <section class="box"><div class="fields">
    <div><label for="fq">Pesquisar</label><input id="fq" data-f="q" type="search" placeholder="Descrição, valor ou data" value="${esc(filt.q)}"></div>
    <div><label for="ft">Tipo</label><select id="ft" data-f="type">${o('','Todos',filt.type)}${o('gasto','Gastos',filt.type)}${o('entrada','Recebimentos',filt.type)}</select></div>
    <div><label for="fc">Categoria de gasto</label><select id="fc" data-f="cat">${o('','Todas',filt.cat)}${data.cats.map(c=>o(c.name,c.name,filt.cat)).join('')}</select></div>
    <div><label for="fm">Mês</label><select id="fm" data-f="month">${o('','Todos os meses',filt.month)}${ms.map(m=>o(m,monthName(m,true),filt.month)).join('')}</select></div>
  </div><p style="margin:var(--s3) 0 0">${act('plain','data-act="clearf"','Limpar filtros')}</p></section>
  <section class="box" id="lista">${results()}</section>`;
}
const isPaid=b=>data.tx.some(x=>x.id===b.paid);
const days=d=>Math.round((new Date(d+'T12:00')-new Date(today()+'T12:00'))/864e5);
const status=b=>isPaid(b)?['paga','Paga']:days(b.due)<0?['late','Atrasada']:days(b.due)<=3?['soon',days(b.due)===0?'Vence hoje':`Vence em ${days(b.due)} ${days(b.due)===1?'dia':'dias'}`]:['open','A vencer'];
function addMonths(date,n,day){
  const[y,m]=date.split('-').map(Number),last=new Date(y,m+n,0).getDate(),d=new Date(y,m-1+n,Math.min(day,last),12);
  return d.toISOString().slice(0,10);
}
function billList(list){
  return `<div class="scroll"><table><tr><th>Vencimento</th><th>Conta</th><th>Categoria</th><th>Situação</th><th class="num">Valor</th><th class="num">Ações</th></tr>${list.map(b=>{const[k,n]=status(b);return `<tr><td>${br(b.due)}</td><td><span>${esc(b.desc)}${b.monthly?'<small class="soft" style="display:block">todo mês</small>':''}</span></td><td>${esc(b.cat)}</td><td><span class="tag ${k}">${n}</span></td><td class="num">${money(b.value)}</td><td class="num">${isPaid(b)?act('plain',`data-unpay="${b.id}"`,'Desfazer'):act('plain',`data-pay="${b.id}"`,'Marcar como paga')+act('edit',`data-editbill="${b.id}"`,'Editar')}${act('del',`data-rmbill="${b.id}"`,'Excluir')}</td></tr>`}).join('')}</table></div>`;
}
function contas(){
  const all=(data.bills||[]).slice().sort((a,b)=>a.due.localeCompare(b.due));
  const open=all.filter(b=>!isPaid(b)),paid=all.filter(b=>isPaid(b)&&data.tx.find(x=>x.id===b.paid).date.startsWith(month));
  return `<h1>Contas a pagar</h1><p class="soft">${open.length?`${money(open.reduce((a,b)=>a+b.value,0))} em aberto.`:'Nada em aberto.'} A conta só entra nos gastos quando for paga.</p>
  <p><button class="btn save" data-act="addbill">Nova conta</button></p>
  <section class="box"><h2>Em aberto</h2>${open.length?billList(open):'<p class="soft">Cadastre uma conta para receber o aviso antes do vencimento.</p>'}</section>
  <section class="box"><h2>Pagas em ${monthName(month,true)}</h2>${paid.length?billList(paid):'<p class="soft">Nenhuma conta paga neste mês.</p>'}</section>`;
}
function billAlert(){
  const l=(data.bills||[]).filter(b=>['late','soon'].includes(status(b)[0]));
  if(!l.length)return '';
  const late=l.filter(b=>status(b)[0]==='late').length,soon=l.length-late;
  return `<div class="alert ${late?'late':''}"><span><strong>${[late?`${late} ${late===1?'conta atrasada':'contas atrasadas'}`:'',soon?`${soon} ${soon===1?'vence':'vencem'} em até 3 dias`:''].filter(Boolean).join(' e ')}</strong>, total de ${money(l.reduce((a,b)=>a+b.value,0))}.</span>${act('plain','data-page="contas"','Ver contas')}</div>`;
}
async function billForm(b){
  const r=await ask({title:b?'Editar conta':'Nova conta a pagar',ok:b?'Salvar':'Cadastrar conta',body:`<div><label for="cDesc">Conta</label><input id="cDesc" name="desc" required maxlength="60" placeholder="Ex.: Internet" value="${esc(b?.desc||'')}"></div>
    <div><label for="cVal">${b?'Valor (R$)':'Valor de cada pagamento (R$)'}</label><input id="cVal" name="value" inputmode="numeric" data-mask="money" required placeholder="0,00" value="${b?num(b.value):''}"></div>
    <div><label for="cDue">Vencimento</label><input id="cDue" name="due" type="date" required value="${b?.due||today()}"></div>
    <div><label for="cCat">Categoria</label><select id="cCat" name="cat">${data.cats.map(c=>`<option ${c.name===b?.cat?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
    ${b?'':'<div><label for="cRep">Repetição</label><select id="cRep" name="rep"><option value="one">Só uma vez</option><option value="month">Todo mês</option><option value="parts">Parcelada</option></select></div><div><label for="cN">Número de parcelas (se parcelada)</label><input id="cN" name="n" type="number" min="2" max="60" value="2"></div>'}`});
  if(!r)return;
  const value=parse(r.value),desc=r.desc.trim();
  if(!desc||!value||!r.due)return tell('Conta incompleta','Informe a conta, o valor e o vencimento.');
  const day=+r.due.slice(8);data.bills||=[];
  if(b)Object.assign(b,{desc,value,due:r.due,cat:r.cat,day});
  else{const n=r.rep==='parts'?Math.min(60,Math.max(2,Math.round(+r.n)||2)):1;
    for(let i=0;i<n;i++)data.bills.push({id:Math.random().toString(36).slice(2,10),desc:n>1?`${desc} (${i+1}/${n})`:desc,value,cat:r.cat,day,due:addMonths(r.due,i,day),monthly:r.rep==='month'});}
  save();render();toast(b?'Conta atualizada':'Conta cadastrada',desc);
}
function mais(){
  return `<h1>Mais</h1><div class="menu">${['registros','config'].map(k=>`<button type="button" class="btn ghost" data-page="${k}">${svg(k==='registros'?'metas':k)}${PAGES[k]}</button>`).join('')}
  <button type="button" class="btn ghost" data-act="theme">${data.theme==='dark'?'Usar modo claro':'Usar modo escuro'}</button>
  <button type="button" class="btn red" data-act="logout">Sair da conta</button></div>`;
}
function labelTables(){
  document.querySelectorAll('#view table:not(.keep)').forEach(t=>{const h=[...t.querySelectorAll('th')].map(x=>x.textContent);t.querySelectorAll('tr').forEach(r=>[...r.querySelectorAll('td')].forEach((c,i)=>c.dataset.label=h[i]))});
}
function registros(){
  return `<h1>Metas</h1><p class="soft">${money(savedIn(month))} guardado em ${monthName(month,true)}${data.goal?` de ${money(data.goal)} planejados`:''}.</p>
  <section class="box set"><p><button class="btn save" data-act="addgoal">Criar meta</button></p>${goalList()}</section>`;
}
