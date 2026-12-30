// Carrega os modelos da pasta arte/ e devolve geometrias do Three.js.
import * as THREE from 'three';
import { ESCALA_PACOTE } from './config.js';

const pacotes = {};

async function carregarPacote(nome) {
  const resposta = await fetch(`arte/${nome}.json`);
  if (!resposta.ok) throw new Error(`Não achei arte/${nome}.json`);
  const textura = await new THREE.TextureLoader().loadAsync(`arte/${nome}.png`);
  textura.flipY = false;                       // padrão do formato glTF
  textura.colorSpace = THREE.SRGBColorSpace;
  pacotes[nome] = { modelos: await resposta.json(), textura };
}

export const carregarModelos = () => Promise.all(['cidade', 'objetos'].map(carregarPacote));
export const textura = (pacote) => pacotes[pacote].textura;

// Cada modelo é uma lista de peças: { nome, geometria, posicao }
export function pecas(pacote, modelo, escala = ESCALA_PACOTE) {
  return pacotes[pacote].modelos[modelo].map((p) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
    g.setIndex(p.indice);
    g.scale(escala, escala, escala);
    return { nome: p.nome, geometria: g, posicao: p.t.map((v) => v * escala) };
  });
}

// Junta várias geometrias numa só, para o celular desenhar tudo de uma vez.
export function juntar(lista) {
  const pos = [], nor = [], uv = [], ind = [];
  for (const g of lista) {
    const base = pos.length / 3;
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (const v of g.attributes.uv.array) uv.push(v);
    for (const i of g.index.array) ind.push(i + base);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  r.setIndex(ind);
  return r;
}
