// Instalar o jogo como aplicativo, direto do navegador.
// No Android e no PC o navegador avisa que dá para instalar (beforeinstallprompt) e o botão abre o pedido dele. No iPhone não existe esse aviso: mostramos o caminho.
let pedido = null, avisa = () => {};
export const app = {
  aberto: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  iphone: () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  mudou(f) { avisa = f; },
  // devolve 'sim', 'nao' ou 'manual' (o navegador não oferece o pedido: a pessoa instala pelo menu)
  async instala() { if (!pedido) return 'manual'; const p = pedido; pedido = null; p.prompt(); const { outcome } = await p.userChoice; return outcome === 'accepted' ? 'sim' : 'nao'; },
  async guardaTudo() { // baixa os outros mapas e músicas para jogar sem internet
    const s = await navigator.serviceWorker?.ready; if (!s?.active) return; const M = ['vila', 'praia', 'fazenda', 'casarao', 'castelo', 'assombrado', 'marte'];
    s.active.postMessage({ guarda: [...['castelo', 'assombrado', 'marte'].map(m => `dados/${m}.json`), ...M.flatMap(m => [`audio/${m}2.mp3`, `audio/fundo_${m}.mp3`])] });
  },
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; avisa(); });
addEventListener('appinstalled', () => { pedido = null; app.guardaTudo(); avisa(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (app.aberto()) setTimeout(() => app.guardaTudo(), 8000);
