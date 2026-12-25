// Guarda o aplicativo no aparelho para abrir sem internet.
const CACHE='cfp-v3';
const FILES=[
 "./",
 "css/style.css",
 "js/base.js",
 "js/nuvem.js",
 "js/telas.js",
 "js/aparelho.js",
 "js/eventos.js",
 "manifest.webmanifest",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(FILES.map(f=>c.add(f)))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('cfp-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
const keep=(req,res)=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  const own=u.href.startsWith(registration.scope);
  if(!own&&!/^(fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname))return;
  // Arquivos do app: internet primeiro, para receber atualizações. Bibliotecas e fontes: cópia salva primeiro.
  e.respondWith(own
    ?fetch(r,{cache:'no-cache'}).then(res=>keep(r,res)).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||caches.match('./')))
    :caches.match(r).then(x=>x||fetch(r).then(res=>keep(r,res))));
});

self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(registration.showNotification(d.title||'Meu dinheiro',{body:d.body||'',icon:'icons/icon-192.png',tag:'contas'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{const w=list.find(c=>c.url.startsWith(registration.scope));return w?w.focus():clients.openWindow('./')}));
});
