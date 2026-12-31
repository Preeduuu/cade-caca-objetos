// Esta pasta mora dentro do site do Cadê?, que tem um modo offline próprio.
// Este arquivo assume a pasta e não guarda nada: o Não Pare de Gravar vem sempre da internet,
// e um jogo não mexe na cópia guardada do outro.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// O GitHub deixa o navegador reaproveitar arquivo por 10 minutos, e aí dá mistura de versão velha com nova.
// Aqui a página sempre pergunta se mudou (se não mudou, não baixa de novo).
self.addEventListener('fetch', (e) => {
  const mesmo = new URL(e.request.url).origin === location.origin;
  if (mesmo && e.request.method === 'GET') e.respondWith(fetch(e.request, { cache: 'no-cache' }));
});
