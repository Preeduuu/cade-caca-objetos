// Cliente MQTT mínimo por WebSocket: entra, ouve um tópico, publica. Só o que o jogo usa (QoS 0).
// MQTT é o protocolo de recados curtos muito usado em sensores e placas como o ESP32.
const cod = new TextEncoder(), dec = new TextDecoder();
const texto = (t) => { const b = cod.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
function pacote(tipo, corpo) {
  const tam = []; let n = corpo.length;
  do { let b = n % 128; n = Math.floor(n / 128); tam.push(n ? b | 128 : b); } while (n);
  return new Uint8Array([tipo, ...tam, ...corpo]);
}

export class Mqtt {
  constructor(url, id, ouvirTopico, aoChegar) { Object.assign(this, { url, id, ouvirTopico, aoChegar }); this.pronto = this.fechado = false; this.#abrir(); }
  #abrir() {
    let s; try { s = this.s = new WebSocket(this.url, 'mqtt'); } catch { return; }
    s.binaryType = 'arraybuffer'; let resto = new Uint8Array(0);
    s.onopen = () => s.send(pacote(0x10, [...texto('MQTT'), 4, 2, 0, 30, ...texto('lava' + this.id + Math.random().toString(36).slice(2, 6))]));
    s.onmessage = ({ data }) => { const j = new Uint8Array(resto.length + data.byteLength); j.set(resto); j.set(new Uint8Array(data), resto.length); resto = this.#ler(j); };
    s.onclose = () => { this.pronto = false; clearInterval(this.pulso); if (!this.fechado) setTimeout(() => !this.fechado && this.#abrir(), 2500); };
  }
  // separa os pacotes que chegaram; devolve o pedaço que ainda está incompleto
  #ler(b) {
    for (;;) {
      let tam = 0, k = 1, mult = 1, x;
      do { if (k >= b.length) return b; x = b[k++]; tam += (x & 127) * mult; mult *= 128; } while (x & 128);
      if (b.length < k + tam) return b;
      const tipo = b[0] >> 4, c = b.subarray(k, k + tam); b = b.slice(k + tam);
      if (tipo === 2 && c[1] === 0) this.s.send(pacote(0x82, [0, 1, ...texto(this.ouvirTopico), 0]));          // aceitou: pede para ouvir
      if (tipo === 9) { this.pronto = true; clearInterval(this.pulso); this.pulso = setInterval(() => this.#mandar(new Uint8Array([0xc0, 0])), 20000); }
      if (tipo === 3) { const n = (c[0] << 8) | c[1]; this.aoChegar(dec.decode(c.subarray(2, 2 + n)), dec.decode(c.subarray(2 + n))); }
    }
  }
  #mandar(p) { if (this.s?.readyState === 1) this.s.send(p); }
  publicar(topico, conteudo) { if (this.pronto) this.#mandar(pacote(0x30, [...texto(topico), ...cod.encode(conteudo)])); }
  fechar() { this.fechado = true; clearInterval(this.pulso); this.#mandar(new Uint8Array([0xe0, 0])); this.s?.close(); }
}
