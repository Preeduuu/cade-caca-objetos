// Deixa o jogo abrir como aplicativo e funcionar sem internet.
// Página, estilo e código: tenta a internet primeiro (assim a atualização chega sozinha) e usa a cópia guardada se não houver.
// Músicas, mapas, imagens e letras: usa a cópia guardada e só baixa o que faltar.
// Trocou uma música, um mapa ou uma imagem? Aumente o número abaixo para os aparelhos baixarem de novo.
const GUARDA = 'cade-1';
const BASE = ['./', 'estilo.css', 'manifest.webmanifest', 'arte/logo.svg', 'arte/icone.svg', 'arte/icone192.png', 'fontes/baloo600.woff2', 'fontes/baloo800.woff2', 'dados/base.json', 'audio/efeitos.mp3', 'audio/vila2.mp3', 'audio/fundo_vila.mp3',
  ...['config', 'construtor', 'falas', 'fflate', 'galera', 'itens', 'jogo', 'mapas', 'mapas2', 'modelos', 'motor', 'nuvem', 'pecas', 'progresso', 'rede', 'som', 'three.module.min', 'tinta', 'util', 'vida'].map(n => 'js/' + n + '.js')];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(GUARDA).then(c => c.addAll(BASE))); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('cade-') && k !== GUARDA) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { // o jogo pede para guardar o resto (outros mapas e músicas)
  if (e.data?.guarda) e.waitUntil(caches.open(GUARDA).then(async c => { for (const u of e.data.guarda) if (!await c.match(u)) await c.add(u).catch(() => {}); e.source?.postMessage({ guardado: true }); }));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return; // Firebase passa direto
  const pesado = /\/(audio|dados|arte|fontes)\//.test(u.pathname), chave = r.mode === 'navigate' ? './' : r;
  const daRede = async () => { const x = await fetch(r); if (x.status === 200) (await caches.open(GUARDA)).put(chave, x.clone()); return x; };
  e.respondWith((async () => { const c = await caches.open(GUARDA); if (pesado) return (await c.match(chave)) || daRede(); try { return await daRede(); } catch (erro) { const x = await c.match(chave, { ignoreSearch: true }); if (x) return x; throw erro; } })());
});
