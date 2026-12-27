// 人偶手上拿的學校用品（文具、教具、掃具、運動用品）。
// 同一份檔案也放在 3D 溪口校園 site/js/hold-items.js；兩邊要一起改，人偶在兩個網站才會長得一樣。
// 座標：手臂轉軸是原點，手掌在 y≈-0.62；人偶正面朝 -Z；side＝-1 左手、1 右手，side*x 往身體外側。
import * as THREE from 'three';

// 順序就是選單順序；3D 校園存檔用編號，只能往後加，不能插隊或刪除。
export const HOLD_GROUPS = [
  ['文具', ['pencil', 'ruler', 'book', 'triangle', 'eraser']],
  ['教具', ['globe', 'magnifier', 'tablet']],
  ['掃具', ['broom', 'dustpan', 'mop']],
  ['運動', ['basketball', 'soccer', 'volleyball', 'glove', 'jumprope', 'pingpong', 'bottle']],
];
export const HOLD_NAMES = {
  pencil: '鉛筆', ruler: '直尺', book: '課本', triangle: '三角板', eraser: '板擦',
  globe: '地球儀', magnifier: '放大鏡', tablet: '平板',
  broom: '掃把', dustpan: '長柄畚箕', mop: '拖把',
  basketball: '籃球', soccer: '足球', volleyball: '排球', glove: '棒球手套', jumprope: '跳繩', pingpong: '桌球拍', bottle: '水壺',
};

const mats = new Map();
const M = (color) => { if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color })); return mats.get(color); };
const texs = new Map();
// 像素貼圖（同一種只畫一次）；材質不共用，匯出時才不會互相影響。
function pix(name, draw, size = 16) {
  if (!texs.has(name)) {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; texs.set(name, t);
  }
  return new THREE.MeshLambertMaterial({ map: texs.get(name) });
}
function B(g, w, h, d, m, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? M(m) : m);
  b.position.set(x, y, z); b.castShadow = true; g.add(b); return b;
}
// 方塊球：三個交叉的長方體，像像素畫的圓。
function ball(g, r, m, x, y, z) {
  const s = r * 0.74;
  for (const [w, h, d] of [[r * 2, s * 2, s * 2], [s * 2, r * 2, s * 2], [s * 2, s * 2, r * 2]]) B(g, w, h, d, m, x, y, z);
}
const fill = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

const ITEMS = {
  pencil(g) {
    g.rotation.x = -0.6; g.scale.setScalar(1.4);
    B(g, 0.04, 0.32, 0.04, '#f2c230', 0, 0.06, 0);
    B(g, 0.044, 0.025, 0.044, '#c9cdd1', 0, 0.232, 0);
    B(g, 0.042, 0.05, 0.042, '#f08fa6', 0, 0.27, 0);
    B(g, 0.03, 0.05, 0.03, '#ecd2a6', 0, -0.125, 0);
    B(g, 0.014, 0.03, 0.014, '#2f2f33', 0, -0.165, 0);
  },
  ruler(g) {
    g.rotation.x = -0.5; g.scale.setScalar(1.25);
    const tick = pix('ruler', (c) => { fill(c, '#f7dc6f', 0, 0, 16, 16); for (let y = 0; y < 16; y += 2) fill(c, '#5b4a1e', 0, y, y % 8 ? 3 : 6, 1); });
    B(g, 0.07, 0.46, 0.012, '#f7dc6f', 0, 0.12, 0).material = [M('#f7dc6f'), M('#f7dc6f'), M('#f7dc6f'), M('#f7dc6f'), tick, tick];
  },
  book(g, side) {
    g.position.y -= 0.12;
    const cover = pix('book', (c) => { fill(c, '#2f7fd0', 0, 0, 16, 16); fill(c, '#fff5de', 3, 3, 10, 4); fill(c, '#2f7fd0', 4, 4, 8, 1); fill(c, '#f2c230', 5, 10, 6, 3); });
    B(g, 0.012, 0.36, 0.28, '#2f7fd0', side * 0.034, 0, 0).material = side > 0 ? [cover, M('#2f7fd0'), M('#2f7fd0'), M('#2f7fd0'), M('#2f7fd0'), M('#2f7fd0')] : [M('#2f7fd0'), cover, M('#2f7fd0'), M('#2f7fd0'), M('#2f7fd0'), M('#2f7fd0')];
    B(g, 0.012, 0.36, 0.28, '#2f7fd0', -side * 0.034, 0, 0);
    B(g, 0.08, 0.36, 0.014, '#1f5e9e', 0, 0, 0.147);
    B(g, 0.056, 0.34, 0.27, '#fbf8ef', 0, 0, -0.004);
  },
  triangle(g) {
    g.rotation.set(-0.35, 0, 0); g.scale.setScalar(1.35); g.position.z -= 0.04;
    for (let i = 0; i < 6; i++) B(g, 0.012, 0.05, 0.3 - i * 0.05, '#7fcf9f', 0, i * 0.05, -0.15 + (0.3 - i * 0.05) / 2);
  },
  eraser(g, side) {
    g.position.set(g.position.x + side * 0.02, g.position.y - 0.02, g.position.z - 0.06); g.scale.setScalar(1.6);
    B(g, 0.08, 0.05, 0.16, '#b9844f', 0, 0, 0);
    B(g, 0.084, 0.03, 0.164, '#4d4f56', 0, -0.04, 0);
    B(g, 0.086, 0.012, 0.166, '#f1f1ee', 0, -0.061, 0);
  },
  globe(g, side) {
    g.position.set(g.position.x + side * 0.04, g.position.y - 0.04, g.position.z - 0.02);
    const earth = pix('globe', (c) => { fill(c, '#3d8fd6', 0, 0, 16, 16); for (const [x, y, w, h] of [[2, 3, 4, 3], [3, 6, 2, 4], [9, 2, 4, 2], [10, 4, 3, 5], [12, 10, 3, 3], [6, 12, 3, 2]]) fill(c, '#5cb85c', x, y, w, h); fill(c, '#ffffff', 0, 0, 16, 1); });
    B(g, 0.13, 0.03, 0.13, '#6b4a2b', 0, -0.02, 0);
    B(g, 0.025, 0.12, 0.025, '#c9a227', 0, 0.06, 0);
    B(g, 0.2, 0.2, 0.2, earth, 0, 0.23, 0);
    B(g, 0.02, 0.26, 0.02, '#c9a227', side * 0.115, 0.23, 0);
    B(g, 0.12, 0.02, 0.02, '#c9a227', side * 0.06, 0.37, 0);
  },
  magnifier(g) {
    g.rotation.x = -0.4; g.scale.setScalar(1.25);
    B(g, 0.035, 0.16, 0.035, '#2f2f33', 0, 0.02, 0);
    for (const [w, h, x, y] of [[0.18, 0.025, 0, 0.29], [0.18, 0.025, 0, 0.13], [0.025, 0.14, -0.078, 0.21], [0.025, 0.14, 0.078, 0.21]]) B(g, w, h, 0.03, '#2f2f33', x, y, 0);
    B(g, 0.13, 0.135, 0.012, '#cdebf6', 0, 0.21, 0);
  },
  tablet(g, side) {
    g.position.set(g.position.x + side * 0.02, g.position.y + 0.04, g.position.z - 0.03); g.rotation.set(0, 0, -side * 0.35);
    const screen = pix('tablet', (c) => { fill(c, '#1d1d22', 0, 0, 16, 16); fill(c, '#7cc6f2', 1, 1, 14, 13); for (const [x, y, col] of [[3, 3, '#f2c230'], [7, 3, '#ef6f6c'], [11, 3, '#5cb85c'], [3, 8, '#9b7be0'], [7, 8, '#ffffff'], [11, 8, '#f08fa6']]) fill(c, col, x, y, 2, 2); fill(c, '#3a3a40', 7, 15, 2, 1); });
    B(g, 0.25, 0.33, 0.02, '#1d1d22', 0, 0.12, 0).material = [M('#1d1d22'), M('#1d1d22'), M('#1d1d22'), M('#1d1d22'), M('#1d1d22'), screen];
  },
  broom(g, side) {
    g.position.set(g.position.x + side * 0.04, g.position.y + 0.02, 0); g.rotation.set(0.08, 0, side * 0.12);
    B(g, 0.035, 1.04, 0.035, '#c98b4a', 0, -0.07, 0);
    B(g, 0.1, 0.05, 0.06, '#c0392b', 0, -0.48, 0);
    B(g, 0.2, 0.13, 0.06, '#e2c275', 0, -0.57, 0);
  },
  dustpan(g, side) {
    g.position.set(g.position.x + side * 0.04, g.position.y + 0.02, 0); g.rotation.set(0.08, 0, side * 0.12);
    B(g, 0.035, 0.94, 0.035, '#8a8f98', 0, -0.12, 0);
    B(g, 0.24, 0.02, 0.2, '#2e7dd1', 0, -0.6, -0.08);
    B(g, 0.24, 0.1, 0.02, '#2e7dd1', 0, -0.55, 0.03);
    for (const sx of [-1, 1]) B(g, 0.02, 0.08, 0.2, '#2e7dd1', sx * 0.11, -0.56, -0.08);
  },
  mop(g, side) {
    g.position.set(g.position.x + side * 0.04, g.position.y + 0.02, 0); g.rotation.set(0.08, 0, side * 0.12);
    B(g, 0.035, 0.96, 0.035, '#3a7bd5', 0, -0.07, 0);
    B(g, 0.2, 0.035, 0.05, '#2f2f33', 0, -0.47, 0);
    for (let i = 0; i < 6; i++) B(g, 0.03, 0.12 + (i % 2) * 0.03, 0.05, i % 2 ? '#e6e2d6' : '#cfcabb', -0.085 + i * 0.034, -0.55 - (i % 2) * 0.015, 0);
  },
  basketball(g, side) {
    const m = pix('basketball', (c) => { fill(c, '#e8742a', 0, 0, 16, 16); fill(c, '#2a1a12', 7, 0, 2, 16); fill(c, '#2a1a12', 0, 7, 16, 2); fill(c, '#2a1a12', 3, 2, 1, 12); fill(c, '#2a1a12', 12, 2, 1, 12); });
    ball(g, 0.11, m, side * 0.1, -0.05, -0.04);
  },
  soccer(g, side) {
    const m = pix('soccer', (c) => { fill(c, '#f7f7f4', 0, 0, 16, 16); for (const [x, y] of [[6, 6], [1, 1], [12, 1], [1, 12], [12, 12]]) fill(c, '#222226', x, y, 4, 4); });
    ball(g, 0.11, m, side * 0.1, -0.05, -0.04);
  },
  volleyball(g, side) {
    const m = pix('volleyball', (c) => { fill(c, '#f7f7f4', 0, 0, 16, 16); fill(c, '#2f6fd0', 0, 3, 16, 4); fill(c, '#f2c230', 0, 10, 16, 4); });
    ball(g, 0.105, m, side * 0.1, -0.05, -0.04);
  },
  glove(g, side) {
    g.position.z -= 0.06;
    B(g, 0.16, 0.2, 0.07, '#8b5a2b', 0, 0.02, 0);
    B(g, 0.05, 0.12, 0.06, '#8b5a2b', -side * 0.1, -0.02, 0);
    B(g, 0.17, 0.04, 0.075, '#6b4220', 0, -0.07, 0);
    const m = pix('baseball', (c) => { fill(c, '#fbfaf3', 0, 0, 16, 16); for (let y = 2; y < 14; y += 3) { fill(c, '#d63a3a', 3, y, 2, 1); fill(c, '#d63a3a', 11, y, 2, 1); } });
    ball(g, 0.045, m, 0, 0.05, -0.06);
  },
  jumprope(g) {
    B(g, 0.04, 0.12, 0.04, '#e53935', 0, 0, 0);
    B(g, 0.016, 0.44, 0.016, '#f2c230', 0, -0.28, 0);
    B(g, 0.016, 0.016, 0.14, '#f2c230', 0, -0.5, 0.06);
    B(g, 0.016, 0.24, 0.016, '#f2c230', 0, -0.38, 0.13);
    B(g, 0.04, 0.12, 0.04, '#e53935', 0, -0.2, 0.13);
  },
  pingpong(g) {
    g.rotation.x = -0.3;
    B(g, 0.04, 0.12, 0.03, '#c49a6c', 0, 0.02, 0);
    B(g, 0.17, 0.18, 0.012, '#c49a6c', 0, 0.17, 0);
    B(g, 0.16, 0.17, 0.006, '#d32f2f', 0, 0.17, -0.009);
    B(g, 0.16, 0.17, 0.006, '#26262b', 0, 0.17, 0.009);
  },
  bottle(g) {
    g.position.set(g.position.x, g.position.y - 0.08, 0);
    B(g, 0.03, 0.08, 0.1, '#1c1c1e', 0, -0.02, 0);
    B(g, 0.13, 0.06, 0.13, '#1c1c1e', 0, -0.09, 0);
    B(g, 0.12, 0.34, 0.12, '#3b4c66', 0, -0.29, 0);
    B(g, 0.122, 0.04, 0.122, '#8fa3bf', 0, -0.36, 0);
  },
};

// 做出手拿物：回傳已放在手掌位置的群組（加到手臂轉軸上）；不認得的名稱回傳 null。
export function buildHoldItem(kind, side) {
  if (!Object.hasOwn(ITEMS, kind)) return null;
  const g = new THREE.Group(); g.name = `手拿物_${kind}`;
  g.position.set(side * 0.02, -0.66, -0.12);
  ITEMS[kind](g, side);
  return g;
}
