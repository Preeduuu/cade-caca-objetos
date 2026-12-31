/* SW.JS — guarda o jogo no aparelho para abrir rápido e funcionar como app. Mudou o jogo? Troque a VERSAO. */
const VERSAO = 'rdl-8';
const BASE = ['./','index.html','css/estilo.css','app.webmanifest','icone192.png','logo.png','libs/three.min.js','fontes/lilita.woff2','fontes/rubik-500.woff2','fontes/rubik-700.woff2',...['dados','som','mundo','obj','gente','corpo','criador','estado','rede','lotes','minijogos','ui','main','itens','dados-vida','papo','interior','salas','trabalho','vida','casa','onibus'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('rdl-') && k !== VERSAO && k !== 'rdl-modelos5').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(gente|corpo|obj|tex|fontes|libs|som)\//.test(u.pathname)) return e.respondWith(caches.open('rdl-modelos5').then(c => c.match(e.request).then(r => r || fetch(e.request).then(q => { if (q.ok) c.put(e.request, q.clone()); return q; })))); /* modelos: do aparelho primeiro */
  e.respondWith(fetch(e.request).then(q => { if (q.ok) { const k = q.clone(); caches.open(VERSAO).then(c => c.put(e.request, k)); } return q; }).catch(() => caches.match(e.request, {ignoreSearch:true}))); }); /* código: sempre o mais novo */
