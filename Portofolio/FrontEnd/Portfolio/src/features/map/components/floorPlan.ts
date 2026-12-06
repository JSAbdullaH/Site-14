import type { Maps } from "@/shared/lib/googleMaps";
import type { IndoorFloor } from "../types";

export type FloorPlanOverlay = { remove: () => void };

export const floorLabel = (f: IndoorFloor) => f.name || (f.floor_number === null ? "Floor plan" : `Floor ${f.floor_number}`);

/**
 * Lays an IndoorAtlas floor plan image on the map. The image is placed by three of its corners,
 * so it keeps the rotation and scale it was given in the IndoorAtlas console.
 * It sits in the lowest pane: zones, the site outline and workers stay on top of it.
 */
export function floorPlanOverlay(
  api: Maps,
  map: google.maps.Map,
  floor: IndoorFloor,
  onError?: () => void,
): FloorPlanOverlay {
  class FloorPlan extends api.OverlayView {
    private readonly img = document.createElement("img");

    onAdd() {
      const img = this.img;
      img.alt = "";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.draggable = false;
      Object.assign(img.style, {
        position: "absolute",
        left: "0",
        top: "0",
        maxWidth: "none",
        transformOrigin: "0 0",
        pointerEvents: "none",
        opacity: "0.92",
        transition: "opacity 200ms",
      });
      img.onload = () => this.draw();
      // IndoorAtlas image links expire: say so instead of failing silently.
      img.onerror = () => onError?.();
      img.src = floor.image_url;
      this.getPanes()?.mapPane.appendChild(img);
    }

    draw() {
      const proj = this.getProjection();
      const { naturalWidth: w, naturalHeight: h } = this.img;
      if (!proj || !w || !h) return;
      const px = (c: { lat: number; lng: number }) => proj.fromLatLngToDivPixel(new api.LatLng(c.lat, c.lng));
      const tl = px(floor.top_left);
      const tr = px(floor.top_right);
      const bl = px(floor.bottom_left);
      if (!tl || !tr || !bl) return;
      // Maps the image's own axes onto the map: (w, 0) lands on the top right corner, (0, h) on the bottom left.
      const a = (tr.x - tl.x) / w;
      const b = (tr.y - tl.y) / w;
      const c = (bl.x - tl.x) / h;
      const d = (bl.y - tl.y) / h;
      this.img.style.width = `${w}px`;
      this.img.style.height = `${h}px`;
      this.img.style.transform = `matrix(${a}, ${b}, ${c}, ${d}, ${tl.x}, ${tl.y})`;
    }

    onRemove() {
      this.img.remove();
    }
  }

  const overlay = new FloorPlan();
  overlay.setMap(map);
  return { remove: () => overlay.setMap(null) };
}

export const floorCorners = (f: IndoorFloor) =>
  [f.top_left, f.top_right, f.bottom_left, f.bottom_right].filter((c): c is { lat: number; lng: number } => Boolean(c));
