// 角色卡 PNG 裡藏一份角色檔（JSON），讓「角色卡 PNG」也能匯入 3D 溪口校園、也能在這裡重新開啟。
// 放在 PNG 的 tEXt 區塊（關鍵字 photo-blocks-figure，內容是 UTF-8 JSON 的 base64），看圖軟體會忽略它。
// 3D 溪口校園 site/js/png-card.js 是同一份，兩邊一起改。
const KEY = 'photo-blocks-figure';
const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
let table;
function crc32(bytes) {
  if (!table) { table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const toB64 = (text) => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
const fromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

export const isPng = (bytes) => bytes.length > 8 && SIG.every((v, i) => bytes[i] === v);

// 把角色檔放進 PNG；回傳新的 Blob。
export async function addFigureToPng(blob, figure) {
  const png = new Uint8Array(await blob.arrayBuffer());
  if (!isPng(png)) return blob;
  const data = new TextEncoder().encode(KEY + '\0' + toB64(JSON.stringify(figure)));
  const chunk = new Uint8Array(12 + data.length), view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set([116, 69, 88, 116], 4);                       // 'tEXt'
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  const end = png.length - 12;                            // IEND 一定在最後 12 bytes
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, end)); out.set(chunk, end); out.set(png.subarray(end), end + chunk.length);
  return new Blob([out], { type: 'image/png' });
}

// 從 PNG 取出角色檔；沒有就回傳 null。
export function readFigureFromPng(bytes) {
  if (!isPng(bytes)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let p = 8; p + 12 <= bytes.length;) {
    const len = view.getUint32(p), type = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
    if (p + 12 + len > bytes.length) break;
    if (type === 'tEXt') {
      const body = bytes.subarray(p + 8, p + 8 + len), zero = body.indexOf(0);
      if (zero > 0 && new TextDecoder().decode(body.subarray(0, zero)) === KEY) {
        try { return JSON.parse(fromB64(new TextDecoder().decode(body.subarray(zero + 1)))); } catch { return null; }
      }
    }
    if (type === 'IEND') break;
    p += 12 + len;
  }
  return null;
}
