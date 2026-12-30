// Fotos dos produtos da loja, tiradas dos próprios modelos 3D do jogo.
import * as THREE from 'three';
import { CATALOGO } from './loja.js';
import { fazerLanca } from './mangueira.js';

function produto(cor) {
  const g = new THREE.Group(), por = (geo, c, y) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); o.position.y = y; g.add(o); };
  por(new THREE.CapsuleGeometry(0.07, 0.12, 6, 20), cor, 0); por(new THREE.CylinderGeometry(0.0725, 0.0725, 0.07, 20), '#0b6b60', -0.01); por(new THREE.CylinderGeometry(0.03, 0.036, 0.05, 14), '#23302f', 0.145);
  g.rotation.z = -0.15; return g;
}
// turma = bonecos: tira também o retrato dos clientes
export function fotografar(turma) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), fotos = {}; r.setSize(180, 180);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10), sol = new THREE.DirectionalLight('#fff', 3); sol.position.set(1, 2, 2);
  cena.add(sol, new THREE.HemisphereLight('#fff', '#c08a63', 2.2));
  for (const [tipo, { itens }] of Object.entries(CATALOGO)) for (const i of itens) {
    const o = tipo === 'produto' ? produto(i.cor) : fazerLanca(tipo === 'lavadora' ? i.cor : '#8b9796', tipo === 'bico' ? i.cor : '#ffc23d');
    o.position.set(0, 0, 0); if (tipo !== 'produto') { o.rotation.set(0, 1.15, 0); o.position.set(tipo === 'bico' ? -0.17 : -0.07, tipo === 'bico' ? 0 : 0.03, tipo === 'bico' ? -0.09 : 0); }
    cam.position.set(0, 0.02, tipo === 'bico' ? 0.28 : tipo === 'produto' ? 0.62 : 0.66); cam.lookAt(0, 0, 0);
    cena.add(o); r.render(cena, cam); fotos[i.id] = r.domElement.toDataURL(); cena.remove(o);
  }
  cam.fov = 26; cam.updateProjectionMatrix(); cam.position.set(0.5, 1.3, 2.6); cam.lookAt(0, 1.2, 0);
  for (const [nome, b] of Object.entries(turma.gente)) {
    const g = b.grupo, volta = [g.parent, g.position.clone(), g.rotation.y, g.visible]; g.position.set(0, 0, 0); g.rotation.y = 0; g.visible = true;
    cena.add(g); r.render(cena, cam); fotos[nome] = r.domElement.toDataURL(); volta[0].add(g); g.position.copy(volta[1]); g.rotation.y = volta[2]; g.visible = volta[3];
  }
  r.dispose(); r.forceContextLoss(); return fotos;
}
