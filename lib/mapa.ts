// Mapa de fundo com as imagens do OpenStreetMap (uso livre, com o crédito na tela).
const T = 256;
/** Posição no mapa-múndi, em pixels, no zoom z. */
export function pixel(lat: number, lng: number, z: number) {
  const n = T * 2 ** z, r = (lat * Math.PI) / 180;
  return { x: ((lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n };
}
export const imagem = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
/** Quadrado do mapa em volta da empresa: imagens e pontos em porcentagem do lado. */
export function recorte(lat: number, lng: number, km: number, pts: { lat: number; lng: number }[]) {
  const porKm = (z: number) => (T * 2 ** z) / (40075 * Math.cos((lat * Math.PI) / 180)), lado = km * 5.1; // 5 pontos e uma folga na borda
  const z = Math.min(18, Math.max(3, Math.ceil(Math.log2(520 / (porKm(0) * lado))))), w = lado * porKm(z), c = pixel(lat, lng, z), x0 = c.x - w / 2, y0 = c.y - w / 2;
  const tiles: { src: string; x: number; y: number }[] = [];
  for (let y = Math.floor(y0 / T); y * T < y0 + w; y++) for (let x = Math.floor(x0 / T); x * T < x0 + w; x++) tiles.push({ src: imagem(z, x, y), x: ((x * T - x0) / w) * 100, y: ((y * T - y0) / w) * 100 });
  return { tiles, tam: (T / w) * 100, pts: pts.map((p) => { const q = pixel(p.lat, p.lng, z); return { x: ((q.x - x0) / w) * 100, y: ((q.y - y0) / w) * 100 }; }) };
}
/** Pontos cercados só de água no mapa. Ninguém pesquisa ali, então não são medidos. Na dúvida, o ponto conta. */
export async function pontosNaAgua(pts: { lat: number; lng: number }[]): Promise<number[]> {
  const z = 15, cache = new Map<string, Promise<CanvasRenderingContext2D | null>>();
  const abrir = (x: number, y: number) => {
    const u = imagem(z, x, y);
    if (!cache.has(u)) cache.set(u, new Promise((ok) => {
      const i = new Image(), t = setTimeout(() => ok(null), 8000); i.crossOrigin = "anonymous"; i.onerror = () => { clearTimeout(t); ok(null); };
      i.onload = () => { clearTimeout(t); const c = document.createElement("canvas"); c.width = c.height = T; const k = c.getContext("2d", { willReadFrequently: true }); k?.drawImage(i, 0, 0); ok(k); }; i.src = u;
    }));
    return cache.get(u)!;
  };
  const azul = async (x: number, y: number) => {
    const k = await abrir(Math.floor(x / T), Math.floor(y / T)); if (!k) return false;
    const [r, g, b] = k.getImageData(Math.floor(x) % T, Math.floor(y) % T, 1, 1).data; return Math.abs(r - 170) < 10 && Math.abs(g - 211) < 10 && Math.abs(b - 223) < 10;
  };
  const R = 20; // cerca de 85 m
  const r = await Promise.all(pts.map(async (p) => { const c = pixel(p.lat, p.lng, z), v = await Promise.all([[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [14, 14], [-14, 14], [14, -14], [-14, -14]].map(([a, b]) => azul(c.x + a, c.y + b))); return v.filter(Boolean).length >= 8; }));
  return r.flatMap((a, i) => (a ? [i] : []));
}
