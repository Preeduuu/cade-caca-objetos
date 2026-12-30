// Peças que o pacote da KayKit não tem: o que fica embaixo do carro e dentro do capô.
import * as THREE from 'three';

const PI = Math.PI;
// Cantos da paleta da KayKit, para as peças terem a mesma cor do resto
const PALETA = { claro: [0.19, 0.06], cinza: [0.31, 0.14], escuro: [0.43, 0.12], preto: [0.56, 0.16], cobre: [0.69, 0.08] };
const pintar = (geo, cor) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...PALETA[cor]); return geo; };
const cano = (raio, comp) => new THREE.CylinderGeometry(raio, raio, comp, 12);

// Geometrias no espaço do carro (frente = +z). Entram na lataria e se sujam como ela.
export function pecasDeBaixo() {
  const g = [];
  const por = (geo, cor, x, y, z, rx = 0, rz = 0) => g.push(pintar(geo.rotateX(rx).rotateZ(rz).translate(x, y, z), cor));
  por(new THREE.BoxGeometry(0.62, 0.2, 0.5), 'cinza', 0, 0.33, 1);                 // cárter do motor
  por(new THREE.BoxGeometry(0.42, 0.08, 0.36), 'escuro', 0, 0.2, 1);
  por(cano(0.12, 0.7), 'cinza', 0, 0.22, 0.45, PI / 2);                             // câmbio
  por(cano(0.035, 1.35), 'claro', 0, 0.17, -0.45, PI / 2);                          // cardã
  for (const z of [0.98, -1.02]) por(cano(0.05, 1.2), 'escuro', 0, 0.28, z, 0, PI / 2); // eixos
  por(new THREE.SphereGeometry(0.15, 14, 10), 'cinza', 0, 0.28, -1.02);             // diferencial
  por(cano(0.035, 1.5), 'cobre', 0.36, 0.17, 0, PI / 2);                            // escapamento
  por(new THREE.CapsuleGeometry(0.1, 0.36, 5, 12), 'claro', 0.36, 0.15, -0.55, PI / 2);
  por(new THREE.BoxGeometry(0.56, 0.12, 0.5), 'escuro', -0.36, 0.17, -0.45);        // tanque
  return g;
}

// O cofre do motor: só para olhar, não suja.
export function fazerMotor() {
  const g = new THREE.Group(), m = (cor, brilho = 0.6) => new THREE.MeshStandardMaterial({ color: cor, roughness: brilho, side: THREE.DoubleSide });
  const por = (geo, mat, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  const preto = m('#262a2b', 0.9), aco = m('#aab6ba', 0.35), vermelho = m('#e03a2f', 0.4), amarelo = m('#ffc23d'), borracha = m('#1c1e1f', 0.8);
  por(new THREE.BoxGeometry(1.3, 0.02, 0.66), preto, 0, 0.47, 1.03);
  for (const [w, d, x, z] of [[1.3, 0.02, 0, 0.7], [1.3, 0.02, 0, 1.36], [0.02, 0.66, -0.65, 1.03], [0.02, 0.66, 0.65, 1.03]]) por(new THREE.BoxGeometry(w, 0.26, d), preto, x, 0.6, z);
  por(new THREE.BoxGeometry(0.5, 0.14, 0.34), aco, -0.02, 0.55, 1);
  por(new THREE.BoxGeometry(0.4, 0.06, 0.2), vermelho, -0.02, 0.65, 1);
  for (let i = 0; i < 4; i++) por(new THREE.BoxGeometry(0.03, 0.02, 0.17), aco, -0.17 + i * 0.1, 0.685, 1);
  por(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 20), borracha, 0.38, 0.64, 0.88); por(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), aco, 0.38, 0.69, 0.88);
  por(new THREE.BoxGeometry(0.24, 0.13, 0.17), borracha, -0.46, 0.58, 0.86);
  por(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), vermelho, -0.52, 0.66, 0.86); por(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), aco, -0.4, 0.66, 0.86);
  por(new THREE.BoxGeometry(0.17, 0.12, 0.15), m('#e9f3f2', 0.3), 0.47, 0.57, 1.18); por(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), m('#2459a6'), 0.47, 0.645, 1.18);
  por(new THREE.BoxGeometry(0.84, 0.16, 0.05), aco, -0.05, 0.56, 1.31); for (let i = 0; i < 16; i++) por(new THREE.BoxGeometry(0.012, 0.13, 0.056), preto, -0.44 + i * 0.052, 0.56, 1.31);
  por(new THREE.TorusGeometry(0.03, 0.008, 8, 16), amarelo, 0.2, 0.7, 1.14, PI / 2);   // vareta do óleo
  const tubo = (pts, r, mat) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 8), mat));
  tubo([[-0.3, 0.6, 1.3], [-0.3, 0.68, 1.22], [-0.22, 0.64, 1.1]], 0.03, borracha);
  tubo([[0.3, 0.63, 0.9], [0.2, 0.69, 0.86], [0.1, 0.65, 0.92]], 0.03, borracha);
  tubo([[-0.52, 0.68, 0.86], [-0.36, 0.7, 0.8], [-0.2, 0.62, 0.86]], 0.011, vermelho);
  return g;
}

// Separa os triângulos do capô do resto da lataria. Devolve [resto, capô].
export function recortarCapo(geo) {
  const p = geo.attributes.position, i = geo.index.array, resto = [], capo = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let k = 0; k < i.length; k += 3) {
    const v = [a, b, c]; v.forEach((q, j) => q.fromBufferAttribute(p, i[k + j]));
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const xs = v.map((q) => Math.abs(q.x)), paralama = Math.min(...xs) > 0.5 && Math.max(...xs) > 0.79;
    const ehCapo = n.y > 0.55 && v.every((q) => q.y > 0.66 && q.z > 0.66) && !paralama;
    (ehCapo ? capo : resto).push(i[k], i[k + 1], i[k + 2]);
  }
  return [resto, capo].map((indice) => { const g = geo.clone(); g.setIndex(indice); return g; });
}
