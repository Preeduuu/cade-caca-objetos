// Corpo e roupa de gente comum, vestidos no esqueleto dos bonecos da KayKit.
// Tudo é montado com o boneco parado de braços abertos; cada peça fica presa a um osso e anda com ele.
import * as THREE from 'three';

const PELE = { clara: '#e0a47c', morena: '#b9795a', escura: '#80503c' };
export const GUARDA_ROUPA = {
  raimundo: { pele: 'clara',  camisa: '#f3ead2', listra: '#2f7fb5', calca: '#7a6348', tenis: '#4b3a2b' },
  lourdes:  { pele: 'escura', camisa: '#e8517f', vestido: '#e8517f', bolinha: '#fff3e0', calca: '#80503c', tenis: '#fff1d6' },
  zeca:     { pele: 'morena', camisa: '#ffc23d', calca: '#33506e', tenis: '#f4f1ea', calma: 0.5 },
  iara:     { pele: 'morena', camisa: '#2f9a84', calca: '#3b3f52', tenis: '#8a4b34', oculos: '#23262b' },
  neto:     { pele: 'escura', camisa: '#4d78a8', bolso: '#3f6793', calca: '#27364d', tenis: '#1d2126', calma: 0.35, distintivo: '#ffc23d' },
  ajudante: { pele: 'escura', camisa: '#e03a2f', avental: '#0b6b60', calca: '#3c5d84', tenis: '#fff6e6' },
};

// Relaxa a sobrancelha brava de alguns modelos.
function acalmar(modelo, r) {
  modelo.traverse((o) => {
    if (!o.isSkinnedMesh || !r.calma) return;
    o.geometry = o.geometry.clone(); const p = (o.geometry.attributes.position = o.geometry.attributes.position.clone());
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); let y = p.getY(i);
      if (z > 0.24 && y > 1.66 && y < 1.795 && Math.abs(x) < 0.36) y -= (Math.abs(x) - 0.2) * r.calma;
      p.setXYZ(i, x, y, z);
    }
    o.geometry.computeVertexNormals(); p.needsUpdate = true;
  });
}

export function vestir(modelo, r) {
  acalmar(modelo, r);
  modelo.updateMatrixWorld(true);
  const osso = (n) => modelo.getObjectByName(n) ?? modelo.getObjectByName(n.replace('.', '')), onde = (n) => osso(n).getWorldPosition(new THREE.Vector3());
  const tinta = {}, mat = (c) => (tinta[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })), pele = PELE[r.pele];
  const prender = (geo, cor, no, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(cor)); m.position.set(x, y, z); m.castShadow = true; modelo.add(m); m.updateMatrixWorld(true); osso(no).attach(m); return m; };
  // cilindro de pontas redondas entre dois pontos
  const membro = (a, b, r1, r2, cor, no) => {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), 16, 1, true), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    const m = prender(g.applyQuaternion(q), cor, no, ...a.clone().add(b).multiplyScalar(0.5).toArray());
    prender(new THREE.SphereGeometry(r1, 14, 10), cor, no, ...a.toArray()); prender(new THREE.SphereGeometry(r2, 14, 10), cor, no, ...b.toArray()); return m;
  };
  const torno = (pts, cor, no) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28); g.scale(1, 1, 0.82); return prender(g, cor, no); };

  // tronco e pescoço
  torno([[0, 0.5], [0.3, 0.5], [0.335, 0.56], [0.33, 0.72], [0.31, 0.92], [0.29, 1.05], [0.23, 1.15], [0.12, 1.19], [0, 1.19]], r.camisa, 'chest');
  prender(new THREE.CylinderGeometry(0.12, 0.13, 0.14, 16), pele, 'chest', 0, 1.19, 0);
  prender(new THREE.TorusGeometry(0.135, 0.022, 8, 24).rotateX(Math.PI / 2), r.listra ?? r.camisa, 'chest', 0, 1.18, 0);
  if (r.listra) for (const [y, a] of [[0.66, 0.335], [0.82, 0.322], [0.98, 0.303]]) torno([[a, y - 0.03], [a + 0.006, y], [a - 0.002, y + 0.03]], r.listra, 'chest');
  // quadril
  torno([[0, 0.36], [0.2, 0.37], [0.3, 0.44], [0.322, 0.54], [0.31, 0.58], [0, 0.58]], r.vestido ?? r.calca, 'hips');
  if (r.vestido) {
    torno([[0.3, 0.62], [0.35, 0.5], [0.43, 0.3], [0.445, 0.27], [0.42, 0.27], [0.3, 0.5]], r.vestido, 'hips');
    for (let i = 0; i < 34; i++) { const t = i * 2.4, y = 0.31 + ((i * 7) % 34) / 34 * 0.7, a = (y > 0.56 ? 0.332 - (y - 0.6) * 0.09 : 0.35 + (0.5 - y) * 0.4) - 0.012; prender(new THREE.SphereGeometry(0.024, 10, 8), r.bolinha, y > 0.56 ? 'chest' : 'hips', Math.cos(t) * a, y, Math.sin(t) * a * 0.82); }
  }
  // braços: manga curta, antebraço e mão de pele
  for (const l of ['l', 'r']) {
    const s = l === 'l' ? 1 : -1, ombro = onde(`upperarm.${l}`), cotovelo = onde(`lowerarm.${l}`), pulso = onde(`wrist.${l}`), meio = ombro.clone().lerp(cotovelo, 0.72);
    membro(ombro.clone().lerp(cotovelo, 0.5), cotovelo, 0.082, 0.078, pele, `upperarm.${l}`); membro(ombro, meio, 0.12, 0.125, r.camisa, `upperarm.${l}`);
    membro(cotovelo, pulso, 0.078, 0.07, pele, `lowerarm.${l}`);
    prender(new THREE.SphereGeometry(0.105, 18, 14).scale(1.12, 0.9, 1), pele, `hand.${l}`, pulso.x + s * 0.07, pulso.y, pulso.z);
  }
  // pernas e tênis
  for (const l of ['l', 'r']) {
    const quadril = onde(`upperleg.${l}`), joelho = onde(`lowerleg.${l}`), pe = onde(`foot.${l}`);
    membro(quadril, joelho, 0.135, 0.12, r.calca, `upperleg.${l}`); membro(joelho, pe, 0.12, 0.1, r.calca, `lowerleg.${l}`);
    const sola = new THREE.CapsuleGeometry(0.105, 0.13, 6, 14).rotateX(Math.PI / 2).scale(1, 0.34, 1);
    prender(sola, r.tenis === '#fff6e6' || r.tenis === '#f4f1ea' ? '#d9d4c6' : '#f2ede0', `foot.${l}`, pe.x, 0.036, pe.z + 0.055);
    prender(new THREE.CapsuleGeometry(0.1, 0.11, 6, 14).rotateX(Math.PI / 2).scale(1, 0.72, 1), r.tenis, `foot.${l}`, pe.x, 0.095, pe.z + 0.05);
  }
  if (r.avental) {
    // peito preso ao tórax e saia presa ao quadril; o peito desce por cima da saia para não abrir fresta
    const pano = new THREE.MeshStandardMaterial({ color: r.avental, side: THREE.DoubleSide, roughness: 0.9 });
    const parte = (y1, y2, a1, a2, abre, no, z) => { prender(new THREE.CylinderGeometry(a2, a1, y2 - y1, 24, 1, true, -abre, abre * 2).scale(1, 1, 0.84), r.avental, no, 0, (y1 + y2) / 2, z).material = pano; };
    parte(0.3, 0.6, 0.385, 0.35, 1.1, 'hips', 0.01); parte(0.5, 0.74, 0.368, 0.35, 1.1, 'chest', 0.012); parte(0.72, 1.02, 0.352, 0.312, 0.62, 'chest', 0.012);
    for (const x of [-0.13, 0.13]) { const f = prender(new THREE.CapsuleGeometry(0.014, 0.2, 4, 8), '#fff6e6', 'chest', x, 1.1, 0.2); f.rotation.x = -0.75; }
    prender(new THREE.CapsuleGeometry(0.05, 0.1, 4, 12).rotateZ(Math.PI / 2).scale(1, 0.9, 0.3), '#ffc23d', 'chest', 0, 0.86, 0.292);
  }
  if (r.bolso) for (const x of [-0.13, 0.13]) prender(new THREE.BoxGeometry(0.12, 0.12, 0.03), r.bolso, 'chest', x, 0.94, 0.235).rotation.x = -0.12;
  if (r.distintivo) prender(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 6).rotateX(Math.PI / 2), r.distintivo, 'chest', 0.13, 0.96, 0.258);
  if (r.oculos) { for (const x of [-0.205, 0.205]) prender(new THREE.TorusGeometry(0.115, 0.016, 8, 24), r.oculos, 'head', x, 1.605, 0.47); prender(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8).rotateZ(Math.PI / 2), r.oculos, 'head', 0, 1.62, 0.49); }
}
