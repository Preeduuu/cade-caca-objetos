// Esta pasta mora dentro do site do Cadê?, que tem um modo offline próprio.
// Este arquivo assume a pasta e não guarda nada: o Lavou Tá Novo vem sempre da internet,
// e um jogo não mexe na cópia guardada do outro.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
