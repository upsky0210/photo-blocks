import assert from 'node:assert/strict';
import { SKIN_REAL, SKIN_FANTASY, nearestSkin } from '../js/figure/skin-tones.js';

// 照片取到的膚色只會換成真實膚色，不會變成奇幻膚色。
const real = new Set(SKIN_REAL.map(([h]) => h));
for (const hex of ['#7a9a60', '#f0c8a8', '#3a2418', '#c08060', '#9a7a90', '#ffffff', '#000000', 'bad']) assert(real.has(nearestSkin(hex)), hex);
for (const [h] of SKIN_REAL) assert.equal(nearestSkin(h), h);
for (const [h] of SKIN_FANTASY) assert(!real.has(h));
assert.equal(nearestSkin('#7a9a60'), '#c98c63');   // 綠色色偏：照明暗程度挑，不挑最白
assert.equal(nearestSkin('#ffffff'), '#f6d7c3');
assert.equal(nearestSkin('#000000'), '#4a2c1d');
console.log('膚色色塊：通過');
