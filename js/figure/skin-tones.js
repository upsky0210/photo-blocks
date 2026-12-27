import { rgbToLab, hexToRgb } from '../color.js';

// 膚色色塊。照片辨識與吸色只會從「真實膚色」挑最接近的一個；
// 「奇幻膚色」是學生刻意選的角色造型（外星人、精靈…），事先調好，看起來不會像生病。
// 想要其他顏色，可以在「自訂」用調色盤。
export const SKIN_REAL = [
  ['#f6d7c3', '白皙'], ['#edbd96', '淺膚'], ['#e0a882', '自然'], ['#c98c63', '小麥'],
  ['#b0744d', '健康'], ['#8d5a3b', '深褐'], ['#6b4029', '巧克力'], ['#4a2c1d', '深色'],
];
export const SKIN_FANTASY = [
  ['#7cc96b', '外星綠'], ['#6fb2e8', '精靈藍'], ['#a989e0', '魔法紫'],
  ['#b9c3cc', '機器人銀'], ['#f09a3e', '南瓜橘'], ['#f2a5c8', '糖果粉'],
];

const lab = hex => rgbToLab(...hexToRgb(hex));
// 照片的色偏多半在色相（a、b），明暗（L）比較可靠，所以明暗的差距算重一點。
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) / 2, (a[2] - b[2]) / 2);

// 照片取到的膚色常被光線、陰影、背景反光帶偏；換成最接近的真實膚色。
export function nearestSkin(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return SKIN_REAL[1][0];
  const target = lab(hex);
  let best = SKIN_REAL[1][0], bestD = Infinity;
  for (const [h] of SKIN_REAL) { const d = dist(lab(h), target); if (d < bestD) { bestD = d; best = h; } }
  return best;
}
