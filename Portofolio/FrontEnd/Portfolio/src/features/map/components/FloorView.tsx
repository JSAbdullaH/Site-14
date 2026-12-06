import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Geofence, IndoorFloor, PositionedWorker } from "../types";
import { TEAMS, avatarSvg } from "@/shared/components/avatar";
import { STATUS } from "./status";
import { firstName, initials } from "./format";
import { floorFrame } from "./floorMath";

type Props = {
  floor: IndoorFloor;
  workers: PositionedWorker[];
  zones: Geofence[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

type Size = { w: number; h: number };
type View = { s: number; x: number; y: number };

const MAX_ZOOM = 8;

function clampView(v: View, img: Size, box: Size, min: number): View {
  const s = Math.min(Math.max(v.s, min), min * MAX_ZOOM);
  const w = img.w * s;
  const h = img.h * s;
  const x = w <= box.w ? (box.w - w) / 2 : Math.min(0, Math.max(box.w - w, v.x));
  const y = h <= box.h ? (box.h - h) / 2 : Math.min(0, Math.max(box.h - h, v.y));
  return { s, x, y };
}

export default function FloorView({ floor, workers, zones, selectedId, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<Size | null>(null);
  const [box, setBox] = useState<Size | null>(null);
  const [view, setView] = useState<View | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);

  const cover = img && box ? Math.max(box.w / img.w, box.h / img.h) : 0;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setImg(null);
    setView(null);
  }, [floor.image_url]);

  useEffect(() => {
    if (!img || !box) return;
    setView((v) =>
      v ? clampView(v, img, box, cover) : clampView({ s: cover, x: (box.w - img.w * cover) / 2, y: (box.h - img.h * cover) / 2 }, img, box, cover),
    );
  }, [img, box, cover]);

  const zoomAt = useCallback(
    (px: number, py: number, factor: number) => {
      if (!img || !box) return;
      setView((v) => {
        if (!v) return v;
        const s = Math.min(Math.max(v.s * factor, cover), cover * MAX_ZOOM);
        const k = s / v.s;
        return clampView({ s, x: px - (px - v.x) * k, y: py - (py - v.y) * k }, img, box, cover);
      });
    },
    [img, box, cover],
  );

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: React.PointerEvent) => {
    boxRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) moved.current = false;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !img || !box) return;
    const all = [...pointers.current.values()];
    if (all.length === 2) {
      const other = all.find((p) => p !== prev)!;
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      const r = boxRef.current!.getBoundingClientRect();
      if (before > 0) zoomAt((e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top, after / before);
      moved.current = true;
    } else {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) {
        if (Math.abs(dx) + Math.abs(dy) > 3) moved.current = true;
        setView((v) => (v ? clampView({ s: v.s, x: v.x + dx, y: v.y + dy }, img, box, cover) : v));
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };

  const toImage = useMemo(() => (img ? floorFrame(floor, img.w, img.h) : null), [floor, img]);

  return (
    <div
      ref={boxRef}
      className="s14-floor"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={(e) => {
        const r = boxRef.current!.getBoundingClientRect();
        zoomAt(e.clientX - r.left, e.clientY - r.top, 2);
      }}
      onClick={() => {
        if (!moved.current) onSelect(null);
      }}
    >
      <div
        className="s14-floor-stage"
        style={
          img && view
            ? ({
                width: img.w,
                height: img.h,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
                "--inv": 1 / view.s,
              } as React.CSSProperties)
            : { visibility: "hidden" }
        }
      >
        <img
          src={floor.image_url}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={(e) => setImg({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        />
        {img && toImage && (
          <>
            <svg className="s14-floor-zones" viewBox={`0 0 ${img.w} ${img.h}`} preserveAspectRatio="none">
              {zones
                .filter((z) => z.is_active && !z.is_outdoor)
                .map((z) => (
                  <polygon
                    key={z.id}
                    points={z.boundary.coordinates[0]
                      .map(([lng, lat]) => {
                        const p = toImage({ lat, lng });
                        return `${p.x},${p.y}`;
                      })
                      .join(" ")}
                  />
                ))}
            </svg>
            {workers.map((w) => {
              const p = toImage({ lat: w.latitude, lng: w.longitude });
              if (!p.inside) return null;
              const team = w.team ? TEAMS[w.team].color : "#BDBAB4";
              return (
                <button
                  key={w.employee_id}
                  type="button"
                  className={`s14-floor-worker${w.employee_id === selectedId ? " is-selected" : ""}`}
                  style={{ left: p.x, top: p.y }}
                  title={w.full_name}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(w.employee_id);
                  }}
                >
                  <span className="s14-tag" style={{ borderColor: team }}>
                    {firstName(w.full_name)}
                  </span>
                  {w.avatar ? (
                    <span
                      dangerouslySetInnerHTML={{
                        __html: avatarSvg({ avatar: w.avatar, glasses: w.glasses, team: w.team }, 2),
                      }}
                    />
                  ) : (
                    <span className="s14-floor-dot" style={{ background: STATUS[w.status].color }}>
                      {initials(w.full_name)}
                    </span>
                  )}
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
