// A CARRUAGEM DE ANA JANSEN: dois cavalos sem cabeça, boleia vazia, janelas acesas por dentro. Voa nas ruas largas e não cabe em beco.
import * as T from 'three';
import { glb, bola } from './mapa.js';
import { luzDoLugar } from './gente.js';
let modelo = null; export const preparaCarruagem = () => (modelo ??= glb('gente/carruagem.glb').then((g) => { const m = {}; g.scene.traverse((o) => { if (o.parent === g.scene) m[o.name] = o; }); return m; }));
const PERNAS = [['f', -.15, .52, 0], ['f', .15, .52, .12], ['t', -.16, -.72, .5], ['t', .16, -.72, .62]];
export const LARGURA = .95; // raio dela na carruagem: é isso que não deixa entrar nos becos

export class Carruagem {
  static async cria() { return new Carruagem(await preparaCarruagem()); }
  constructor(m) {
    const r = this.raiz = new T.Group(), copia = (n, pai, x, y, z) => { const o = new T.Group(); o.add(m[n].clone()); o.position.set(x, y, z); o.traverse((q) => { q.frustumCulled = false; }); pai.add(o); return o; }; this.corpo = new T.Group(); r.add(this.corpo); copia('caixa', this.corpo, 0, 0, 0); this.rodas = []; for (const s of [-1, 1]) { this.rodas.push([copia('roda_f', r, s * .82, .46, 1.32), .46], [copia('roda_t', r, s * .84, .66, -1.22), .66]); }
    this.cavalos = [-.5, .5].map((x, i) => { const c = new T.Group(); c.position.set(x, 0, 3.5); r.add(c); const t = new T.Group(); c.add(t); copia('cavalo', t, 0, 0, 0); copia('arreio', t, 0, 0, 0); const pernas = PERNAS.map(([n, px, pz, f]) => { const q = new T.Group(); q.position.set(px, n === 'f' ? 1.21 : 1.23, pz); c.add(q); copia('coxa_' + n, q, 0, 0, 0); const j = new T.Group(); j.position.set(0, -.55, n === 'f' ? 0 : -.16); q.add(j); copia('canela_' + n, j, 0, 0, 0); return { q, j, f: f + i * .07, tras: n === 't' }; });
      const fogo = [0, 1, 2, 3].map((k) => { const s = new T.Sprite(new T.SpriteMaterial({ map: bola('rgba(255,255,255,1)', .06), color: k ? 0xff5a14 : 0xffc060, blending: T.AdditiveBlending, depthWrite: false, fog: false })); c.add(s); return s; }); return { c, t, pernas, fogo, i }; });
    this.luz = luzDoLugar(r); for (const q of this.luz.mats) { q.envMapIntensity = .7; if (q.name === 'janela') q.emissiveIntensity = 1; }
    const pinta = (x, y, z, cor, s, o) => { const q = new T.Sprite(new T.SpriteMaterial({ map: bola('rgba(255,255,255,1)', .02), color: cor, blending: T.AdditiveBlending, depthWrite: false, opacity: o })); q.position.set(x, y, z); q.scale.setScalar(s); r.add(q); return q; }; this.lamp = [-.82, .82].map((x) => pinta(x, 2.01, 1.26, 0xff8a3a, 1.5, .9)); pinta(-.8, 1.9, 0, 0xff3010, 1.6, .25); pinta(.8, 1.9, 0, 0xff3010, 1.6, .25);
    const g = this.chao = new T.Mesh(new T.PlaneGeometry(9, 11), new T.MeshBasicMaterial({ map: bola('rgba(255,255,255,.5)', .02), color: 0xff6a24, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .5 })); g.rotation.x = -Math.PI / 2; g.position.set(0, .07, 2.4); r.add(g); this.passada = 0; this.giro = 0; this.vel = 0; this.t = Math.random() * 9;
  }
  poe(x, z, giro) { this.raiz.position.set(x, 0, z); this.giro = giro; this.ax = x; this.az = z; }
  passo(dt, x, z, giro, som, meu) {
    this.t += dt; const t = this.t, v = Math.hypot(x - (this.ax ?? x), z - (this.az ?? z)) / Math.max(dt, .001); this.ax = x; this.az = z; this.vel += (Math.min(v, 9) - this.vel) * Math.min(1, dt * 7); this.giro += Math.atan2(Math.sin(giro - this.giro), Math.cos(giro - this.giro)) * Math.min(1, dt * 5); const r = this.raiz; r.position.set(x, 0, z); r.rotation.y = this.giro + Math.PI; const w = this.vel, a = Math.min(1, w / 4);
    for (const [q, R] of this.rodas) q.rotation.x += w * dt / R; this.corpo.position.y = Math.abs(Math.sin(t * 9)) * .025 * a; this.corpo.rotation.z = Math.sin(t * 6.3) * .02 * a; this.corpo.rotation.x = Math.sin(t * 7.7) * .015 * a;
    this.passada = (this.passada + w * dt / 3.1) % 1; for (const c of this.cavalos) { const p = this.passada; c.c.position.y = Math.sin((p + c.i * .07) * 6.283) * .06 * a; c.t.rotation.x = Math.sin((p + c.i * .07) * 6.283 + .8) * .045 * a; for (const l of c.pernas) { const f = (p + l.f) * 6.283, s = Math.sin(f); l.q.rotation.x = -s * .62 * a + (l.tras ? .05 : 0) + (1 - a) * Math.max(0, Math.sin(t * 1.3 + l.f * 9) - .93) * 5; l.j.rotation.x = (l.tras ? .12 : 0) + Math.max(0, Math.cos(f)) * 1.15 * a; }
      c.fogo.forEach((s, k) => { const q = (t * 1.6 + k / 4 + c.i * .3) % 1; s.position.set(Math.sin(t * 9 + k * 2) * .03, 2.14 + q * .62, 1.22 - q * (.10 + w * .07)); s.scale.setScalar((.62 - q * .36) * (.9 + .2 * Math.sin(t * 31 + k))); s.material.opacity = (1 - q) * .95; }); }
    for (const l of this.lamp) l.material.opacity = .75 + .2 * Math.sin(t * 17) * Math.sin(t * 5.1); this.chao.material.opacity = .42 + .1 * Math.sin(t * 13);
    // os cascos: quatro batidas por galope, ouvidas de longe
    if (som && w > .6) { const n = Math.floor(this.passada * 8); if (n !== this.ultN) { this.ultN = n; if ([0, 1, 4, 5].includes(n)) som.toca('casco' + (1 + Math.floor(Math.random() * 3)), { pos: meu ? null : { x, z }, v: meu ? .4 : 1, tom: .9 + Math.random() * .16, alcance: 48, eco: .5 }); if (n === 3 && Math.random() < .2) som.toca('corrente', { pos: meu ? null : { x, z }, v: .5, alcance: 30 }); } }
  }
  solta() { this.raiz.removeFromParent(); for (const m of this.luz.mats) m.dispose(); }
}

export const fotoTabua = () => new T.TextureLoader().loadAsync('tex/tabua_d.webp').then((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.guarda = true; return t; });
/* ---- a guarita de madeira, esconderijo da rua ---- */
export function guarita(tex) {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ map: tex, color: 0x8a7a62, roughness: .9 }), e = new T.MeshStandardMaterial({ map: tex, color: 0x4a4236, roughness: .9 }), n = new T.MeshStandardMaterial({ color: 0x040404, roughness: 1 }); const cx = (w, h, d, x, y, z, q = m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), q); const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) * .5 + x * .3, uv.getY(i) * h * .5); o.position.set(x, y, z); g.add(o); return o; };
  cx(1.1, 2.06, .06, 0, 1.03, -.40); for (const s of [-1, 1]) { cx(.06, 2.06, .84, s * .54, 1.03, 0); cx(.09, 2.12, .09, s * .54, 1.06, .40, e); cx(.09, 2.12, .09, s * .54, 1.06, -.40, e); } cx(1.0, 1.98, .01, 0, 1.02, .30, n); cx(.98, .72, .05, 0, .40, .37); cx(.98, .10, .06, 0, .80, .38, e); for (let i = 0; i < 9; i++) { const o = cx(.96, .10, .018, 0, .92 + i * .125, .37); o.rotation.x = .62; } cx(.98, .08, .06, 0, 2.04, .38, e); cx(.03, .12, .05, .38, .98, .42, e);
  for (const s of [-1, 1]) { const o = cx(.76, .05, 1.12, s * .31, 2.27, 0, e); o.rotation.z = -s * .5; } const f = new T.Shape(); f.moveTo(-.56, 0); f.lineTo(.56, 0); f.lineTo(0, .34); const t = new T.Mesh(new T.ShapeGeometry(f), m); t.position.set(0, 2.08, .40); g.add(t); const u = t.clone(); u.rotation.y = Math.PI; u.position.z = -.40; g.add(u); return g;
}
/* ---- a vela que ela oferece ---- */
export function velaAcesa(vivos) { const g = new T.Group(), v = vivos.vela.clone(); v.scale.setScalar(1.15); g.add(v); const s = new T.Sprite(new T.SpriteMaterial({ map: bola('rgba(255,255,255,1)', .05), color: 0xffa04a, blending: T.AdditiveBlending, depthWrite: false })); s.position.y = .33; s.scale.setScalar(.9); g.add(s); const c = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), new T.MeshBasicMaterial({ map: bola('rgba(255,255,255,.7)', .02), color: 0xff8a3a, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .55 })); c.rotation.x = -Math.PI / 2; c.position.y = .05; g.add(c); g.chama = s; return g; }
