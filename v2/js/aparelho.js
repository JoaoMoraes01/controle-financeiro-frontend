// Instalação, notificações, backup, senha e configurações
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js');
const VAPID='BDGaKfkIDpYqAeuZnIgouEYLKmvwjefVa3EsWDwUGTZionU6xC0RguiSZkK6GuC9P0QxYCGOi5yrecZQzun-rc0';
let pushOn=false;
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
async function subscription(){if(!pushOk())return null;const reg=await navigator.serviceWorker.getRegistration();return reg?reg.pushManager.getSubscription():null}
async function saveSubscription(sub){
  const j=sub.toJSON();
  await api('/rest/v1/assinaturas?on_conflict=endpoint',{token:await token(),body:[{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,user_id:user.id}],headers:{Prefer:'resolution=merge-duplicates,return=minimal'}});
}
async function refreshPush(){
  try{const sub=await subscription();pushOn=!!sub&&Notification.permission==='granted';if(pushOn)await saveSubscription(sub)}catch(e){console.warn(e.message)}
  if(page==='config'&&user)$('#pushBox')&&($('#pushBox').innerHTML=pushBox());
}
async function enablePush(){
  if(await Notification.requestPermission()!=='granted')return tell('Notificações bloqueadas','Libere as notificações deste site nas configurações do navegador e tente de novo.');
  const key=Uint8Array.from(atob(VAPID.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  await saveSubscription(sub);pushOn=true;toast('Notificações ativadas','Neste aparelho.');
}
async function disablePush(){
  const sub=await subscription();if(!sub)return;
  try{await api('/rest/v1/assinaturas?endpoint=eq.'+encodeURIComponent(sub.endpoint),{method:'DELETE',token:await token()})}catch(e){console.warn(e.message)}
  await sub.unsubscribe();pushOn=false;
}
function pushBox(){
  if(!pushOk())return '<p class="soft">Este navegador não permite notificações. No iPhone, instale o app na Tela de Início e abra por lá.</p>';
  return `<p class="soft">Um aviso por dia, às 9h, quando houver conta atrasada ou vencendo em até 3 dias. ${pushOn?'<strong>Ativadas neste aparelho.</strong>':'Desativadas neste aparelho.'}</p><div class="tools">${pushOn?'<button type="button" class="btn ghost" data-act="pushtest">Enviar aviso de teste</button><button type="button" class="btn ghost" data-act="pushoff">Desativar</button>':'<button type="button" class="btn" data-act="pushon">Ativar notificações</button>'}</div>`;
}
function backup(){
  download(new Blob([JSON.stringify({app:'meu-dinheiro',versao:1,criado_em:new Date().toISOString(),dados:data},null,1)],{type:'application/json'}),`meu-dinheiro-backup-${today()}.json`);
  toast('Backup baixado','Procure na pasta de downloads.');
}
async function changePassword(){
  const r=await ask({title:'Trocar senha',ok:'Trocar senha',body:`<div><label for="pOld">Senha atual</label><input id="pOld" name="old" type="password" required autocomplete="current-password"></div>
    <div><label for="pNew">Nova senha (mínimo 8 caracteres)</label><input id="pNew" name="pw" type="password" required minlength="8" autocomplete="new-password"></div>
    <div><label for="pNew2">Repita a nova senha</label><input id="pNew2" name="pw2" type="password" required minlength="8" autocomplete="new-password"></div>`});
  if(!r)return;
  if(r.pw!==r.pw2)return tell('Senhas diferentes','A nova senha e a repetição precisam ser iguais.');
  let session;
  try{session=keepSession(await api('/auth/v1/token?grant_type=password',{body:{email:store.get('cfp:auth').mail,password:r.old}}))}
  catch(e){return tell('Não foi possível trocar',e.status===400?'A senha atual está incorreta.':'Confira a internet e tente de novo.')}
  try{await api('/auth/v1/user',{method:'PUT',token:session.access,body:{password:r.pw}});toast('Senha trocada','Use a nova no próximo login.')}
  catch(e){tell('Não foi possível trocar',e.status===422?'Essa senha não foi aceita. Escolha outra, diferente da atual.':'Confira a internet e tente de novo.')}
}
function config(){
  const first=data.setup===false;
  return `<h1>${first?'Vamos configurar seu sistema':'Configurações'}</h1>${first?'<p class="soft">Confira seus dados e salve para liberar o sistema.</p>':''}
  <form id="cfgForm" class="set">
  <section class="box"><h2>Perfil</h2>
  <div class="photo" id="drop"><input class="sr" id="photo" type="file" accept="image/*">
    <label class="pick" for="photo" title="Trocar foto"><div class="avatar" id="photoPrev">${avatar()}</div><span class="cam">${svg('camera')}</span></label>
    <div><strong>Sua foto</strong><p class="soft" style="margin:0 0 8px">Arraste uma imagem para cá ou escolha do aparelho.</p><label class="btn" for="photo">Enviar foto</label>${act('plain','data-act="nophoto"','Remover')}</div></div>
  <div class="fields">
    <div><label for="uName">Seu nome</label><input id="uName" value="${esc(user.name)}" required></div>
    <div><label for="goal">Quanto quer guardar por mês (R$) <small>(opcional)</small></label><input id="goal" inputmode="numeric" data-mask="money" placeholder="0,00" value="${data.goal?num(data.goal):''}"></div>
  </div></section>
  <section class="box"><h2>Categorias de gasto e orçamento mensal</h2>
  ${data.cats.map((c,i)=>`<div class="cat"><input id="n${i}" aria-label="Nome da categoria" value="${esc(c.name)}" required><input id="b${i}" inputmode="numeric" data-mask="money" placeholder="0,00" aria-label="Orçamento em reais" value="${c.budget?num(c.budget):''}">${act('del',`data-rmcat="${i}"`,'Apagar')}</div>`).join('')}
  <button type="button" class="btn ghost" data-act="addcat">Adicionar categoria</button></section>
  <p><button class="btn save">Salvar configurações</button> <span class="pos" role="status">${notice}</span></p></form>
  <section class="box set"><h2>Aplicativo no celular</h2><p class="soft">Instalado, ele abre pela tela inicial e funciona sem internet. Os dados são enviados para a nuvem quando houver conexão.</p>${installEvt?act('plain','data-act="install"','Instalar aplicativo'):'<p class="soft">Android: no Chrome, abra o menu ⋮ e toque em "Instalar app". iPhone: no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".</p>'}</section>
  <section class="box set"><h2>Notificações de contas</h2><div id="pushBox">${pushBox()}</div></section>
  <section class="box set"><h2>Senha</h2><div class="tools"><button type="button" class="btn ghost" data-act="password">Trocar senha</button></div></section>
  <section class="box set"><h2>Seus dados</h2><p class="soft">O backup é um arquivo com os lançamentos, contas, metas e configurações. Guarde em lugar seguro.</p><div class="tools"><button type="button" class="btn" data-act="backup">Baixar backup</button></div></section>${first?'<p><button type="button" class="btn ghost" data-act="logout">Sair da conta</button></p>':''}`;
}
