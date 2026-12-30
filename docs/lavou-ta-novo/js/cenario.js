// O lava-jato em volta do carro: rua, prédios, muro, telhado, coqueiros, bandeirinhas e luz.
import * as THREE from 'three';
import { pecas, juntar, textura } from './modelos.js';
import { pintarMuro, pintarPiso, pintarCeu, pintarSombra } from './pinturas.js';

const PI = Math.PI;
// [modelo, x, z, giro, altura]
const CIDADE = [
  ...[-24, -16, -8, 0, 8, 16, 24].map((x) => [x === 8 ? 'road_straight_crossing' : 'road_straight', x, 16, PI / 2, -0.4]),
  ['building_G', -16, 24, PI, -0.4], ['building_B', -8, 24, PI, -0.4], ['building_E', 0, 24, PI, -0.4], ['building_A', 8, 24, PI, -0.4], ['building_H', 16, 24, PI, -0.4],
  ['building_D', 16, 4, -PI / 2, -0.4], ['building_F', 16, -4, -PI / 2, -0.4], ['building_C', -16, 4, PI / 2, -0.4], ['building_A', -16, -4, PI / 2, -0.4],
  ['building_B', -13, -17, 0, -0.4], ['building_A', 12, -17, 0, -0.4], ['building_H', 21, -17, 0, -0.4],
  ['watertower', 9.6, -5.6, 0, 0], ['streetlight', -10.6, 11, PI / 2, 0], ['streetlight', 10.6, 11, PI / 2, 0],
  ['bench', -9, -1.6, PI / 2, 0], ['bench', -9, 1.4, PI / 2, 0], ['bush', -9.2, -4, 0, 0], ['bush', -9.2, 3.8, 0, 0], ['bush', 9.4, 7.6, 0, 0], ['bush', -9.4, 8, 0, 0],
  ['box_A', 8.6, -3, 0.3, 0], ['box_B', 8.2, -2.1, 1, 0], ['dumpster', 10.4, 2, -PI / 2, 0], ['firehydrant', -8, 10.6, 0, 0],
  ['car_stationwagon', -7, 14.2, PI / 2, 0.02], ['car_hatchback', -1.6, 14.2, PI / 2, 0.02],
];
const OBJETOS = [
  ['table_round_A_small', -8, -0.1, 0, 0], ['chair_stool', -7.2, 0.7, 0, 0], ['chair_stool', -7.2, -1, 0, 0],
  ['crate', 6.8, -6, 0.1, 0], ['crate', 6.9, -6, 0.3, 0.8], ['jar_A_large', 5.2, -6.7, 0, 1], ['jar_A_large', 4.5, -6.7, 0, 1], ['jar_A_large', 3.8, -6.7, 0, 1],
];

export function montarCenario(reflexoDoCarro) {
  const g = new THREE.Group();
  g.add(malha('cidade', CIDADE), malha('objetos', OBJETOS, 1), piso(), reflexoDoCarro, muro(), telhado(), oficina(), bandeirinhas(), ceu(), sombras());
  for (const [x, z, h, s] of [[-7.6, -9.4, 8.2, 1], [-4.4, -10.4, 9.6, 2], [4.2, -9.8, 8.8, 3], [10.8, -8, 7.4, 4], [-11, 9.4, 7, 5], [12, 8.8, 7.6, 6]]) g.add(coqueiro(x, z, h, s));
  return g;
}

// Escurece de leve perto do chão: imita a sombra dos cantos sem pesar no celular.
function pintura(opcoes) {
  const m = new THREE.MeshLambertMaterial(opcoes);
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying float altura;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\naltura=(modelMatrix*vec4(position,1.)).y/length(modelMatrix[1].xyz);');
    s.fragmentShader = 'varying float altura;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.62,.56,.6),vec3(1.),smoothstep(-.2,1.5,altura));');
  };
  return m;
}
const solido = (geo, cor, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, pintura({ color: cor, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; return m; };

function malha(pacote, lista, escala) {
  const partes = lista.flatMap(([nome, x, z, giro, y]) => {
    const sobe = nome.startsWith('car_') ? 0.28 : 0;
    return pecas(pacote, nome, escala).map((p) => p.geometria.translate(p.posicao[0], p.posicao[1] + sobe, p.posicao[2]).rotateY(giro).translate(x, y, z));
  });
  const m = new THREE.Mesh(juntar(partes), pintura({ map: textura(pacote) }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

function piso() {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: pintarPiso(), transparent: true, roughness: 0.55 }));
  p.receiveShadow = true; p.renderOrder = 1;
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#7fb0bd' })); fundo.position.y = -2.4;
  g.add(p, fundo); return g;
}

function sombras() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: pintarSombra(), transparent: true, depthWrite: false });
  for (const [x, z, a, b] of [[0, 0, 2.7, 5], [-8, -0.1, 2, 2], [-7.2, 0.7, 1.1, 1.1], [-7.2, -1, 1.1, 1.1], [6.8, -6, 2.8, 2.8], [9.6, -5.6, 3, 3], [8.5, -2.6, 1.8, 2.4]]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-PI / 2), mat); s.position.set(x, 0.008, z); s.renderOrder = 2; g.add(s);
  }
  return g;
}

function muro() {
  const lado = pintura({ color: '#e8d5ab' });
  const m = new THREE.Mesh(new THREE.BoxGeometry(17, 4.25, 0.35), [lado, lado, lado, lado, pintura({ map: pintarMuro() }), lado]);
  m.position.set(0, 2.125, -7.4); m.castShadow = m.receiveShadow = true;
  return m;
}

// Telha ondulada sobre a parte de trás, presa em postes pintados.
function telhado() {
  const g = new THREE.Group(), folha = new THREE.PlaneGeometry(18.4, 2.6, 184, 1).rotateX(-PI / 2), p = folha.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 14) * 0.05);
  folha.computeVertexNormals();
  const telha = solido(folha, '#d8643a', 0, 4.62, -6.5, 0.16); telha.castShadow = false;   // senão o letreiro fica no escuro
  g.add(telha);
  g.add(solido(new THREE.BoxGeometry(18.4, 0.16, 0.1), '#0b6b60', 0, 4.36, -5.28));
  for (const x of [-8.8, 8.8]) g.add(solido(new THREE.CylinderGeometry(0.09, 0.09, 4.4, 10), '#fff1d6', x, 2.2, -5.3), solido(new THREE.CylinderGeometry(0.095, 0.095, 1.1, 10), '#e03a2f', x, 0.55, -5.3));
  return g;
}

// Coisas de lava-jato: prateleira de produtos, pneus, tambor, baldes, carretel da mangueira.
function oficina() {
  const g = new THREE.Group();
  g.add(solido(new THREE.BoxGeometry(2.6, 0.08, 0.5), '#a86a3c', 4.5, 0.98, -6.7), solido(new THREE.BoxGeometry(2.6, 0.08, 0.5), '#a86a3c', 4.5, 0.4, -6.7));
  for (const x of [3.3, 5.7]) g.add(solido(new THREE.BoxGeometry(0.08, 1, 0.5), '#8a5430', x, 0.5, -6.7));
  for (const [i, cor] of ['#ffc23d', '#2459a6', '#e03a2f', '#0e8a78', '#ffc23d'].entries()) g.add(solido(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 12), cor, 3.6 + i * 0.44, 0.61, -6.7), solido(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 8), '#fff6e6', 3.6 + i * 0.44, 0.83, -6.7));
  for (let i = 0; i < 4; i++) g.add(solido(new THREE.TorusGeometry(0.34, 0.14, 10, 22), '#2b2a2d', -6.4 + (i % 2) * 0.06, 0.14 + i * 0.27, -6.3, PI / 2));
  for (const [i, cor] of [[0, '#fff1d6'], [1, '#ffc23d']]) g.add(solido(new THREE.TorusGeometry(0.34, 0.14, 10, 22), cor, -5.4, 0.14 + i * 0.27, -6.4, PI / 2));
  g.add(solido(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 20), '#2459a6', -7.5, 0.575, -6.2));
  for (const y of [0.38, 0.78]) g.add(solido(new THREE.TorusGeometry(0.42, 0.025, 6, 24), '#1b4482', -7.5, y, -6.2, PI / 2));
  for (const [x, z, cor] of [[2.4, -5.9, '#e03a2f'], [1.75, -6.2, '#ffc23d'], [-3.6, 3.9, '#2459a6']]) {
    g.add(solido(new THREE.CylinderGeometry(0.27, 0.2, 0.44, 18, 1, true), cor, x, 0.22, z));
    const espuma = solido(new THREE.SphereGeometry(0.25, 14, 8, 0, 7, 0, PI / 2), '#fdfefb', x, 0.36, z); espuma.scale.y = 0.55; g.add(espuma);
  }
  return g;
}

function coqueiro(x, z, altura, semente) {
  const g = new THREE.Group(), tomba = Math.sin(semente * 9) * 1.1, topo = new THREE.Vector3(tomba, altura, Math.cos(semente * 5) * 0.5);
  const tronco = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(tomba * 0.15, altura * 0.5, 0), topo]), 10, 0.15, 8);
  g.add(solido(tronco, '#a57a50', 0, 0, 0));
  const pos = [], ind = [];
  for (let f = 0; f < 11; f++) {
    const a = (f / 11) * PI * 2 + semente, comp = 2.5 + Math.sin(f * 3 + semente) * 0.4, cai = 1 + (f % 3) * 0.55, dx = Math.cos(a), dz = Math.sin(a), base = pos.length / 3;
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, r = comp * t, y = topo.y + 0.75 * Math.sin(t * 2) - cai * t * t * 1.5, l = 0.44 * Math.sin(Math.min(1, t * 1.15 + 0.08) * PI) ** 0.7;
      pos.push(topo.x + dx * r - dz * l, y - l * 0.55, topo.z + dz * r + dx * l, topo.x + dx * r, y, topo.z + dz * r, topo.x + dx * r + dz * l, y - l * 0.55, topo.z + dz * r - dx * l);
      if (k) { const b = base + k * 3; ind.push(b - 3, b, b - 2, b, b + 1, b - 2, b - 2, b + 1, b - 1, b + 1, b + 2, b - 1); }
    }
  }
  const folhas = new THREE.BufferGeometry(); folhas.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); folhas.setIndex(ind); folhas.computeVertexNormals();
  g.add(solido(folhas, semente % 2 ? '#3f9a4d' : '#2f8650', 0, 0, 0));
  for (let i = 0; i < 4; i++) g.add(solido(new THREE.SphereGeometry(0.17, 10, 8), '#c98a3c', topo.x + Math.cos(i * 1.7) * 0.25, topo.y - 0.15, topo.z + Math.sin(i * 1.7) * 0.25));
  g.position.set(x, 0, z); return g;
}

function bandeirinhas() {
  const cores = ['#e03a2f', '#ffc23d', '#0e8a78', '#2459a6', '#fff6e6'].map((c) => new THREE.Color(c));
  const pos = [], cor = [], fio = [];
  for (const [a, b] of [[[-8.8, 4.7, -5.2], [9, 5.6, 9]], [[8.8, 4.7, -5.2], [-9, 5.6, 9]], [[-9, 5.6, 9], [9, 5.6, 9]], [[-10, 5.4, 2], [10, 5.4, 2]]]) {
    const ponto = (t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t - (i === 1 ? Math.sin(t * PI) * 1 : 0));
    for (let i = 0; i < 38; i++) {
      // bandeirinha de São João: retângulo com um V cortado embaixo
      const p = ponto(i / 38), q = ponto((i + 0.7) / 38), m = p.map((v, k) => (v + q[k]) / 2), vira = Math.sin(i * 2.3) * 0.12;
      const p2 = [p[0], p[1] - 0.44, p[2] + vira], q2 = [q[0], q[1] - 0.44, q[2] + vira], v = [m[0], m[1] - 0.27, m[2] + vira * 0.6];
      pos.push(...p, ...p2, ...v, ...p, ...v, ...q, ...q, ...v, ...q2);
      for (let k = 0; k < 9; k++) cor.push(...cores[i % 5].toArray());
      fio.push(...p, ...ponto((i + 1) / 38));
    }
  }
  const g = new THREE.BufferGeometry(), gf = new THREE.BufferGeometry(), grupo = new THREE.Group();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); gf.setAttribute('position', new THREE.Float32BufferAttribute(fio, 3));
  grupo.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), new THREE.LineSegments(gf, new THREE.LineBasicMaterial({ color: '#4a4a48' })));
  return grupo;
}

const ceu = () => new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.MeshBasicMaterial({ map: pintarCeu(), side: THREE.BackSide, fog: false }));

// Um carro que passa na rua de vez em quando, para o bairro não parecer parado.
export class Transito {
  constructor() { this.carros = ['car_taxi', 'car_sedan'].map((m, i) => { const c = malha('cidade', [[m, 0, 0, -PI / 2, 0]]); c.castShadow = false; c.position.set(0, 0.02, 17.8); return c; }); this.grupo = new THREE.Group(); this.grupo.add(...this.carros); this.t = 6; }
  atualizar(dt) { this.t += dt; this.carros.forEach((c, i) => { const k = ((this.t + i * 9) % 18) / 7; c.visible = k < 1; c.position.x = (1 - k * 2) * 34; }); }
}

export function montarLuz() {
  const grupo = new THREE.Group(), sol = new THREE.DirectionalLight('#ffd49a', 3.5);
  sol.position.set(11, 10.5, 12); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; sol.shadow.radius = 3;
  grupo.add(sol, sol.target, new THREE.HemisphereLight('#bfe3f5', '#c08a63', 1.9));
  // a sombra não acompanha a escala do grupo sozinha
  grupo.userData.ajustar = (escala) => {
    const s = sol.shadow.camera, L = 13 * escala;
    s.left = s.bottom = -L; s.right = s.top = L; s.near = 0.5 * escala; s.far = 45 * escala; s.updateProjectionMatrix();
  };
  grupo.userData.ajustar(1);
  return grupo;
}
