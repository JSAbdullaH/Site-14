import { useEffect, useMemo, useRef, useState } from "react";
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

export default function FloorView({ floor, workers, zones, selectedId, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => setImg(null), [floor.image_url]);

  const toImage = useMemo(() => (img ? floorFrame(floor, img.w, img.h) : null), [floor, img]);
  const scale = img && box ? Math.min(box.w / img.w, box.h / img.h) : 0;

  return (
    <div ref={boxRef} className="s14-floor" onClick={() => onSelect(null)}>
      <div
        className="s14-floor-stage"
        style={img ? { width: img.w * scale, height: img.h * scale } : { visibility: "hidden" }}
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
                  style={{ left: `${(p.x / img.w) * 100}%`, top: `${(p.y / img.h) * 100}%` }}
                  title={w.full_name}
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
