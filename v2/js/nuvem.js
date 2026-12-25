// Supabase: login, sincronização e sessão
function setTheme(t){document.documentElement.dataset.theme=t}
$('#eye').onclick=()=>{const i=$('#aPass'),show=i.type==='password';i.type=show?'text':'password';$('#eye').textContent=show?'Ocultar':'Mostrar'};
// ---------- Supabase: login e sincronização ----------
const SB='https://qspusothaaedgarrcycu.supabase.co',KEY='sb_publishable_EYFWIz2dJM2CLRG73NriQA_GwCrRghF';
async function api(path,{body,method=body?'POST':'GET',headers={},token}={}){
  const r=await fetch(SB+path,{method,signal:AbortSignal.timeout(20000),headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},body:body&&JSON.stringify(body)});
  if(!r.ok)throw Object.assign(new Error('supabase '+r.status),{status:r.status});
  const t=await r.text();return t?JSON.parse(t):null;
}
function keepSession(t){const x={id:t.user.id,mail:t.user.email,access:t.access_token,refresh:t.refresh_token,until:Date.now()+(t.expires_in-60)*1000};store.set('cfp:auth',x);return x}
async function token(){
  let x=store.get('cfp:auth');if(!x)throw new Error('sem sessão');
  if(Date.now()>x.until)x=keepSession(await api('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:x.refresh}}));
  return x.access;
}
const TABLES={
  lancamentos:{key:'tx',
    to:x=>({id:x.id,tipo:x.type,data:x.date,hora:x.time||null,descricao:x.desc||'',categoria:x.cat??null,valor:+x.value,origem:x.who??null,extra:x.extra??null,editado_por:x.edited??null}),
    from:r=>clean({id:r.id,type:r.tipo,date:r.data,time:r.hora,desc:r.descricao,cat:r.categoria,value:+r.valor,who:r.origem,extra:r.extra,edited:r.editado_por})},
  contas:{key:'bills',
    to:b=>({id:b.id,descricao:b.desc,valor:+b.value,vencimento:b.due,categoria:b.cat??null,dia:b.day??null,mensal:!!b.monthly,pago_id:b.paid??null,gerou_proxima:!!b.spawned}),
    from:r=>clean({id:r.id,desc:r.descricao,value:+r.valor,due:r.vencimento,cat:r.categoria,day:r.dia,monthly:r.mensal,paid:r.pago_id,spawned:r.gerou_proxima||null})},
  metas:{key:'goals',
    to:g=>({id:g.id,nome:g.name,alvo:+g.target,prazo:g.due||null,movimentos:g.moves||[]}),
    from:r=>({id:r.id,name:r.nome,target:+r.alvo,due:r.prazo||'',moves:r.movimentos})}};
const clean=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null));
const norm=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const PREFS=['name','photo','cats','goal','theme','mini','layout','setup'];
const prefs=d=>Object.fromEntries(PREFS.filter(k=>d[k]!==undefined).map(k=>[k,d[k]]));
const blank=name=>migrate({tx:[],bills:[],goals:[],goal:0,theme:'light',setup:false,name,cats:PCATS.map(n=>({name:n,budget:0}))});
async function pull(table,tk){
  const all=[];
  for(let i=0;;i+=1000){const part=await api(`/rest/v1/${table}?select=*&order=${table==='preferencias'?'user_id':'id'}&limit=1000&offset=${i}`,{token:tk});all.push(...part);if(part.length<1000)return all}
}
const upsert=(table,rows,tk,keys)=>api(`/rest/v1/${table}?on_conflict=${keys}`,{body:rows,token:tk,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});

// O aparelho guarda uma cópia do que já foi enviado. O que estiver diferente dela é o que falta enviar.
let syncing=null,syncTimer,syncState='',fails=0,wait=0;
function showSync(s,ms){syncState=s;const el=$('#sync');el.textContent=s;clearTimeout(el.t);if(ms)el.t=setTimeout(()=>el.textContent='',ms)}
function schedule(ms=800){clearTimeout(syncTimer);syncTimer=setTimeout(sync,ms)}
const busy=()=>$('#modal').open||drag||arranging||picker.open||['lancar','config'].includes(page);
function sync(){
  if(syncing)return syncing;
  if(!user||!data)return Promise.resolve(false);
  return syncing=(async()=>{
    const uid=user.id,sk='cfp:sync:'+uid,shadow=store.get(sk)||{lancamentos:{},contas:{},metas:{},prefs:null};
    try{
      let sent=false;
      const tk=await token(),before=norm(data);
      // 1. envia o que mudou ou foi apagado neste aparelho
      for(const[table,t]of Object.entries(TABLES)){
        const list=data[t.key]||[],ids=new Set(list.map(x=>x.id));
        const changed=list.map(t.to).filter(r=>norm(r)!==shadow[table][r.id]);
        const gone=Object.keys(shadow[table]).filter(id=>!ids.has(id)).map(id=>({...JSON.parse(shadow[table][id]),excluido_em:new Date().toISOString()}));
        const out=[...changed.map(r=>({...r,excluido_em:null})),...gone];
        if(out.length){sent=true;await upsert(table,out.map(r=>({user_id:uid,...r})),tk,'user_id,id');changed.forEach(r=>shadow[table][r.id]=norm(r));gone.forEach(r=>delete shadow[table][r.id]);store.set(sk,shadow)}
      }
      if(shadow.prefs&&norm(prefs(data))!==shadow.prefs){sent=true;await upsert('preferencias',[{user_id:uid,dados:prefs(data)}],tk,'user_id');shadow.prefs=norm(prefs(data));store.set(sk,shadow)}
      if(sent)showSync('Salvo na nuvem',2500);else if(syncState!=='Salvo na nuvem')showSync('');
      // 2. traz o que está no banco
      const next={...data},fresh={lancamentos:{},contas:{},metas:{},prefs:null};
      for(const[table,t]of Object.entries(TABLES)){
        const rows=(await pull(table,tk)).filter(r=>!r.excluido_em),map=new Map(rows.map(r=>[r.id,t.from(r)]));
        const kept=(data[t.key]||[]).filter(x=>map.has(x.id)).map(x=>map.get(x.id)),have=new Set(kept.map(x=>x.id));
        next[t.key]=[...kept,...[...map.values()].filter(x=>!have.has(x.id))];
        next[t.key].forEach(x=>fresh[table][x.id]=norm(t.to(x)));
      }
      const[p]=await pull('preferencias',tk);
      if(p){Object.assign(next,p.dados);fresh.prefs=norm(prefs(next))}
      else{await upsert('preferencias',[{user_id:uid,dados:prefs(data)}],tk,'user_id');fresh.prefs=norm(prefs(data))}
      if(!user||user.id!==uid)return false;
      // se algo mudou durante a busca, ou há um formulário aberto, tenta de novo depois
      if(norm(data)!==before){schedule(1500);return false}
      if(norm(next)!==before){
        if(busy()&&!$('#app').hidden){schedule(5000);return false}
        data=migrate(next);user.name=data.name||user.name;store.set('cfp:data:'+uid,data);if(!$('#app').hidden)render();
      }
      store.set(sk,fresh);return true;
    }catch(err){
      console.warn(err.message);
      const out=err.status===400||err.status===401;
      showSync(navigator.onLine===false||!err.status?'Sem internet: salvo no aparelho':out?'Saia e entre de novo para sincronizar':'Erro ao sincronizar');
      return false;
    }finally{syncing=null}
  })();
}
addEventListener('online',()=>sync());
addEventListener('offline',()=>showSync('Sem internet: salvo no aparelho'));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});

// Dados criados na versão sem banco, guardados só neste aparelho.
const oldKeys=()=>Object.keys(store.get('cfp:users')||{});
async function adoptOld(){
  const mail=oldKeys().find(m=>{const d=store.get('cfp:data:'+m);return d&&(d.tx.length||d.bills?.length||d.goals?.length)});
  if(!mail)return;
  const r=await ask({title:'Enviar os dados deste aparelho?',text:'Há lançamentos salvos aqui antes da conta na nuvem. Se forem só exemplos, escolha "Não enviar".',ok:'Enviar',cancel:'Não enviar'});
  if(r){const d=store.get('cfp:data:'+mail),u=store.get('cfp:users')[mail];data=migrate({...d,bills:d.bills||[],goals:d.goals||[],name:u.name,photo:u.photo});user.name=u.name;store.set('cfp:data:'+user.id,data);store.del('cfp:data:'+mail)}
  store.del('cfp:users');
}
async function start(session){
  const saved=store.get('cfp:data:'+session.id),name=session.mail.split('@')[0];
  user={id:session.id,mail:session.mail,name:saved?.name||name};
  if(saved){data=migrate(saved);enter();return true}
  // aparelho novo: busca tudo antes de mostrar o app
  store.del('cfp:sync:'+session.id);data=blank(name);
  const tk=await token(),has=(await pull('preferencias',tk)).length;
  if(!has)await adoptOld();
  if(!await sync())throw new Error('sync');
  enter();return true;
}
$('#authForm').onsubmit=async e=>{
  e.preventDefault();
  const msg=$('#authMsg'),btn=$('#authBtn'),left=Math.ceil((wait-Date.now())/1000);
  if(left>0){msg.textContent=`Muitas tentativas. Aguarde ${left} segundos.`;return}
  msg.textContent='';btn.disabled=true;btn.textContent='Entrando…';
  try{
    const s=keepSession(await api('/auth/v1/token?grant_type=password',{body:{email:$('#aMail').value.trim().toLowerCase(),password:$('#aPass').value}}));
    fails=0;await start(s);$('#authForm').reset();
  }catch(err){
    store.del('cfp:auth');user=data=null;
    if(err.status===400&&++fails>=3)wait=Date.now()+Math.min(300,30*2**(fails-3))*1000;
    msg.textContent=err.status===429?'Muitas tentativas. Aguarde alguns minutos.':err.status===400?'E-mail ou senha incorretos.':'Não foi possível entrar. Confira a internet e tente de novo.';
  }
  btn.disabled=false;btn.textContent='Entrar';
};
function enter(){
  editing=null;
  $('#auth').hidden=true;$('#app').hidden=false;page='painel';month=today().slice(0,7);render();sync();refreshPush();
}
async function leave(){
  if(user){
    const uid=user.id;try{await disablePush()}catch(e){}
    const sent=await Promise.race([sync(),new Promise(r=>setTimeout(r,8000,false))]);
    try{await api('/auth/v1/logout?scope=local',{method:'POST',token:await token()})}catch(e){}
    if(sent){store.del('cfp:data:'+uid);store.del('cfp:sync:'+uid)}
  }
  store.del('cfp:auth');clearTimeout(syncTimer);user=data=null;showSync('');$('#app').hidden=true;$('#auth').hidden=false;
}
$('#logout').onclick=leave;
$('#logout2').onclick=async()=>{if(await ask({title:'Sair da conta?',ok:'Sair',danger:true}))leave()};
let toastTimer;
function toast(title,text=''){const t=$('#toast');t.querySelector('strong').textContent=title;t.querySelector('span').textContent=text;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),4000)}
const flow=()=>matchMedia('(max-width:1000px)').matches;
matchMedia('(max-width:1000px)').addEventListener('change',()=>{drag=null;if(data)render()});
$('#theme').onclick=()=>{data.theme=data.theme==='dark'?'light':'dark';save();render()};
