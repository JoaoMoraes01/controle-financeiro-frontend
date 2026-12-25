// Cliques, formulários e início do app
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||!data||b.closest('dialog'))return;
  const d=b.dataset;
  if(d.page){page=d.page;editing=null;arranging=false;picker.open=false;render()}
  else if(d.month){month=d.month;picker.open=false;render()}
  else if(d.kind){kind=d.kind;render()}
  else if(d.edit){back=page;const t=data.tx.find(x=>x.id===d.edit);editing=t.id;kind=t.type;page='lancar';render()}
  else if(d.act==='arrange'){arranging=!arranging;render()}
  else if(d.act==='resetlayout'){data.layout=personalLayout();save();render()}
  else if(d.hide){data.layout.hidden.push(d.hide);save();render()}
  else if(d.show){data.layout.hidden=data.layout.hidden.filter(i=>i!==d.show);settle(d.show);save();render()}
  else if(d.order){const[id,n]=d.order.split(':'),v=ordered(),o=data.layout.order,other=v[v.indexOf(id)+ +n];if(other){const a=o.indexOf(id),b2=o.indexOf(other);[o[a],o[b2]]=[o[b2],o[a]];save();render();$(`[data-order="${d.order}"]`)?.focus()}}
  else if(d.shrink){const l=data.layout.small||[];data.layout.small=l.includes(d.shrink)?l.filter(x=>x!==d.shrink):[...l,d.shrink];save();render()}
  else if(d.act==='mini'){data.mini=!data.mini;save();render()}
  else if(d.act==='openmonths'){picker={open:!picker.open,year:0};drawPicker()}
  else if(d.year){picker.year=+d.year;drawPicker()}
  else if(d.shift){const[y,m]=month.split('-').map(Number),n=new Date(y,m-1+ +d.shift,15);month=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0');picker.open=false;render()}
  else if(d.act==='nophoto'){setPhoto(null)}
  else if(d.act==='addgoal'){
    const r=await ask({title:'Nova meta',ok:'Criar meta',body:'<div><label for="gName">Para o que você quer guardar?</label><input id="gName" name="name" required maxlength="40" placeholder="Ex.: Viagem"></div><div><label for="gVal">Quanto precisa (R$)</label><input id="gVal" name="target" inputmode="numeric" data-mask="money" required placeholder="0,00"></div><div><label for="gDue">Prazo (opcional)</label><input id="gDue" name="due" type="date"></div>'});
    if(!r)return;const target=parse(r.target);if(!r.name.trim()||!target)return tell('Meta incompleta','Informe o nome e um valor maior que zero.');
    (data.goals||=[]).push({id:Math.random().toString(36).slice(2,10),name:r.name.trim(),target,due:r.due,moves:[]});save();render();
  }
  else if(d.save||d.take){
    const g=data.goals.find(x=>x.id===(d.save||d.take)),take=!!d.take;
    const r=await ask({title:(take?'Retirar de ':'Guardar em ')+g.name,ok:take?'Retirar':'Guardar',body:'<div><label for="gAmt">Valor (R$)</label><input id="gAmt" name="value" inputmode="numeric" data-mask="money" required placeholder="0,00"></div>'});
    const v=r&&parse(r.value);if(!v)return;
    if(take&&v>saved(g))return tell('Valor maior que o guardado',`Essa meta tem ${money(saved(g))}.`);
    g.moves.push({date:today(),value:take?-v:v});save();render();
  }
  else if(d.rmgoal){if(await ask({title:'Excluir esta meta?',text:'O histórico do que foi guardado nela será apagado.',ok:'Excluir',danger:true})){data.goals=data.goals.filter(x=>x.id!==d.rmgoal);save();render()}}
  else if(d.act==='clearf'){filt={q:'',type:'',cat:'',month:''};render()}
  else if(d.act==='addbill'){await billForm()}
  else if(d.editbill){await billForm(data.bills.find(x=>x.id===d.editbill))}
  else if(d.pay){
    const c=data.bills.find(x=>x.id===d.pay);
    const r=await ask({title:`Pagar ${c.desc}`,ok:'Marcar como paga',body:`<div><label for="payVal">Valor pago (R$)</label><input id="payVal" name="value" inputmode="numeric" data-mask="money" required value="${num(c.value)}"></div>
      <div><label for="payDate">Data do pagamento</label><input id="payDate" name="date" type="date" required max="${today()}" value="${today()}"></div>`});
    if(!r)return;
    const value=parse(r.value);
    if(!value||!r.date||r.date>today())return tell('Confira o pagamento','Informe um valor maior que zero e uma data até hoje.');
    const id=Math.random().toString(36).slice(2,10);
    c.value=value;c.paid=id;
    data.tx.push({id,type:'gasto',date:r.date,time:new Date().toTimeString().slice(0,5),desc:c.desc,cat:c.cat,value});
    // a próxima conta mensal usa o último valor pago como previsão
    if(c.monthly&&!c.spawned){c.spawned=true;data.bills.push({id:Math.random().toString(36).slice(2,10),desc:c.desc,value,cat:c.cat,day:c.day,due:addMonths(c.due,1,c.day),monthly:true})}
    month=r.date.slice(0,7);save();render();toast('Conta paga',`${money(value)} em ${br(r.date)}.`);
  }
  else if(d.unpay){const c=data.bills.find(x=>x.id===d.unpay);if(await ask({title:'Desfazer pagamento?',text:'O gasto lançado por esta conta será apagado.',ok:'Desfazer',danger:true})){data.tx=data.tx.filter(x=>x.id!==c.paid);delete c.paid;save();render()}}
  else if(d.rmbill){if(await ask({title:'Excluir esta conta?',text:'Se ela já foi paga, o gasto continua nos lançamentos.',ok:'Excluir',danger:true})){data.bills=data.bills.filter(x=>x.id!==d.rmbill);save();render()}}
  else if(d.act==='theme'){$('#theme').click()}
  else if(d.act==='logout'){$('#logout2').click()}
  else if(d.act==='backup'){backup()}
  else if(d.act==='password'){await changePassword()}
  else if(['pushon','pushoff','pushtest'].includes(d.act)){
    b.disabled=true;
    try{
      if(d.act==='pushon')await enablePush();
      else if(d.act==='pushoff')await disablePush();
      else{await sync();const r=await api('/functions/v1/avisar-contas',{body:{},token:await token()});r.enviados?toast('Aviso enviado','Deve chegar em alguns segundos.'):await tell('O aviso não foi enviado','Desative as notificações, ative de novo e repita o teste.')}
    }catch(e){console.warn(e.message);await tell('Não deu certo','Confira a internet e tente de novo.')}
    b.disabled=false;const box=$('#pushBox');if(box)box.innerHTML=pushBox();
  }
  else if(d.del){if(await ask({title:'Excluir lançamento?',text:'Ele sai dos totais e não dá para desfazer.',ok:'Excluir',danger:true})){data.tx=data.tx.filter(x=>x.id!==d.del);save();render()}}
  else if(d.act==='install'){installEvt.prompt();await installEvt.userChoice;installEvt=null;render()}
  else if(d.act==='addcat'){
    const r=await ask({title:'Nova categoria de gasto',ok:'Criar categoria',body:'<div><label for="mName">Nome</label><input id="mName" name="name" required maxlength="40" placeholder="Ex.: Marketing"></div><div><label for="mBud">Orçamento mensal em R$ (opcional)</label><input id="mBud" name="budget" inputmode="numeric" data-mask="money" placeholder="0,00"></div>'});
    const name=r?.name.trim();if(!name)return;
    if(data.cats.some(c=>c.name.toLowerCase()===name.toLowerCase()))return tell('Essa categoria já existe','Escolha outro nome.');
    data.cats.push({name,budget:parse(r.budget)});save();render();
  }
  else if(d.rmcat){
    const i=+d.rmcat,old=data.cats[i].name,used=data.tx.filter(x=>x.cat===old);
    if(data.cats.length===1)return tell('Não dá para apagar','Mantenha pelo menos uma categoria.');
    const others=data.cats.filter((_,j)=>j!==i).map(c=>c.name);
    const r=await ask({title:`Apagar "${old}"?`,ok:'Apagar categoria',danger:true,text:used.length?`Ela tem ${used.length} gastos. Escolha para onde movê-los.`:'Nenhum gasto usa esta categoria.',
      body:used.length?`<div><label for="mTo">Mover gastos para</label><select id="mTo" name="to">${others.map(n=>`<option>${esc(n)}</option>`).join('')}</select></div>`:''});
    if(!r)return;
    used.forEach(x=>x.cat=r.to);(data.bills||[]).forEach(x=>{if(x.cat===old)x.cat=r?.to||data.cats.find((_,j)=>j!==i).name});data.cats.splice(i,1);save();render();
  }
});
document.addEventListener('input',e=>{const k=e.target.dataset?.f;if(!k)return;filt[k]=e.target.value;$('#lista').innerHTML=results();labelTables()});
document.addEventListener('submit',e=>{
  if(e.target.id==='txForm'){
    e.preventDefault();
    const t={type:kind,desc:$('#desc').value.trim(),value:parse($('#val').value),date:$('#date').value};
    if(!t.value)return tell('Informe o valor','O valor precisa ser maior que zero.');
    const old=data.tx.find(x=>x.id===editing);
    t.time=$('#time').value;if(kind==='gasto')t.cat=$('#cat').value;else{t.who=$('#who').value.trim();t.extra={...data.tx.find(x=>x.id===editing)?.extra};document.querySelectorAll('[data-extra]').forEach(i=>t.extra[i.dataset.extra]=i.value.trim())}
    if(old){Object.assign(old,t,{edited:user.name});editing=null}
    else data.tx.push({...t,id:Math.random().toString(36).slice(2,10)});
    save();month=t.date.slice(0,7);
    page=old?back:'painel';render();scrollTo(0,0);toast(old?'Alterações salvas':kind==='gasto'?'Gasto salvo':'Recebimento salvo',`${money(t.value)} em ${monthName(month,true)}`);
  }
  if(e.target.id==='cfgForm'){
    e.preventDefault();
    data.goal=parse($('#goal').value);const first=data.setup===false;data.setup=true;
    const names=data.cats.map((_,i)=>$('#n'+i).value.trim());
    if(names.some(n=>!n)||new Set(names.map(n=>n.toLowerCase())).size<names.length)return tell('Nomes repetidos ou vazios','Cada categoria precisa de um nome diferente.');
    const map=new Map(data.cats.map((c,i)=>[c.name,names[i]]));
    [...data.tx,...(data.bills||[])].forEach(x=>{if(map.has(x.cat))x.cat=map.get(x.cat)});
    data.cats=names.map((name,i)=>({name,budget:parse($('#b'+i).value)}));
    user.name=$('#uName').value.trim()||user.name;
    data.name=user.name;
    save();page='painel';render();scrollTo(0,0);toast(first?'Tudo pronto, '+user.name+'!':'Configurações salvas',first?'Seu painel já está liberado.':'As mudanças já aparecem no painel.');
  }
});
function setPhoto(url){
  if(url)data.photo=url;else data.photo=null;save();
  $('#avatar').innerHTML=$('#photoPrev').innerHTML=avatar();
}
function loadPhoto(file){
  if(!file)return;
  const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{const c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=192;c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,192,192);setPhoto(c.toDataURL('image/jpeg',.85));URL.revokeObjectURL(url)};
  img.onerror=()=>tell('Não foi possível abrir a imagem','Escolha um arquivo JPG ou PNG.');
  img.src=url;
}
document.addEventListener('dragover',e=>{const z=e.target.closest?.('#drop');if(z){e.preventDefault();z.classList.add('over')}});
document.addEventListener('dragleave',e=>e.target.closest?.('#drop')?.classList.remove('over'));
document.addEventListener('drop',e=>{const z=e.target.closest?.('#drop');if(z){e.preventDefault();z.classList.remove('over');loadPhoto(e.dataTransfer.files[0])}});
document.addEventListener('change',e=>{
  if(e.target.id!=='photo')return;
  loadPhoto(e.target.files[0]);
});
document.addEventListener('pointerdown',e=>{
  if(picker.open&&!e.target.closest('#picker')){picker.open=false;drawPicker()}
  if(!arranging||flow())return;
  const size=e.target.closest('.size'),grab=e.target.closest('.grab');
  if(!size&&(!grab||e.target.closest('button')))return;
  const el=e.target.closest('.cell'),id=el.dataset.w;e.preventDefault();
  drag={id,size:!!size,sx:e.clientX,sy:e.clientY+scrollY,from:{...data.layout.items[id]},base:JSON.stringify(data.layout.items),col:$('.canvas').clientWidth/COLS,cy:e.clientY,cx:e.clientX};
  el.classList.add('moving');
});
function dragTo(clientY){
  const{id,from,col}=drag,dx=Math.round((drag.cx-drag.sx)/col),dy=Math.round((clientY+scrollY-drag.sy)/ROW);
  data.layout.items=JSON.parse(drag.base);const it=data.layout.items[id];
  if(drag.size){it.w=Math.max(MINW,Math.min(COLS-from.x,from.w+dx));it.h=Math.max(MINH,from.h+dy)}
  else{it.x=Math.max(0,Math.min(COLS-from.w,from.x+dx));it.y=Math.max(0,from.y+dy)}
  settle(id);paint();
}
document.addEventListener('pointermove',e=>{
  if(!drag)return;drag.cx=e.clientX;dragTo(e.clientY);
  if(e.clientY>innerHeight-60)scrollBy(0,20);else if(e.clientY<60)scrollBy(0,-20);
});
const endDrag=()=>{if(drag){drag=null;document.querySelector('.moving')?.classList.remove('moving');save()}};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&picker.open){picker.open=false;drawPicker()}
  const h=e.target.closest?.('.size');const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  const g=e.target.matches?.('.grab[tabindex]')?e.target:null;
  if(g&&k){e.preventDefault();const id=g.closest('.cell').dataset.w,it=data.layout.items[id];it.x=Math.max(0,Math.min(COLS-it.w,it.x+k[0]));it.y=Math.max(0,it.y+k[1]);settle(id);paint();save();return}
  if(!h||!k)return;e.preventDefault();const id=h.closest('.cell').dataset.w,it=data.layout.items[id];
  it.w=Math.max(MINW,Math.min(COLS-it.x,it.w+k[0]));it.h=Math.max(MINH,it.h+k[1]);settle(id);paint();save();
});
document.addEventListener('input',e=>{
  const m=e.target.dataset?.mask;
  if(m==='money'){const d=e.target.value.replace(/\D/g,'').slice(0,13);e.target.value=d?num(d/100):''}
  if(m==='phone')e.target.value=phone(e.target.value);
});
(async function(){
  store.del('cfp:session');
  const session=store.get('cfp:auth');
  if(session)try{return await start(session)}catch(e){store.del('cfp:auth');user=data=null}
  $('#auth').hidden=false;
})();
