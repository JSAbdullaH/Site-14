import type { IndoorFloor, LatLng } from "../types";

const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LNG = 111320;

export type ImagePoint = { x: number; y: number; inside: boolean };

export function floorFrame(floor: IndoorFloor, width: number, height: number) {
  const o = floor.top_left;
  const k = Math.cos((o.lat * Math.PI) / 180);
  const local = (p: LatLng) => ({ x: (p.lng - o.lng) * M_PER_DEG_LNG * k, y: (p.lat - o.lat) * M_PER_DEG_LAT });
  const u = local(floor.top_right);
  const v = local(floor.bottom_left);
  const det = u.x * v.y - u.y * v.x;
  return (p: LatLng): ImagePoint => {
    const q = local(p);
    const s = (q.x * v.y - q.y * v.x) / det;
    const t = (u.x * q.y - u.y * q.x) / det;
    return { x: s * width, y: t * height, inside: s >= 0 && s <= 1 && t >= 0 && t <= 1 };
  };
}
