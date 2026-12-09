import { team } from "../landingData";
import { portraits } from "../teamPortraits";
import { Reveal } from "../components/Reveal";
import { t } from "@/i18n";

function PixelPortrait({ id, label }: { id: string; label: string }) {
  const p = portraits[id];
  if (!p) return null;
  const w = p.cols * 10 - 1;
  const h = p.rows.length * 10 - 1;
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" className="w-[76%] h-auto max-h-[200px]">
      {p.rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "." ? null : <rect key={`${x}-${y}`} x={x * 10} y={y * 10} width={9} height={9} fill={p.palette[c]} />
        )
      )}
    </svg>
  );
}

function StampLink({ href, label, color }: { href: string; label: string; color: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-pixel text-[14px] tracking-[.04em] uppercase px-2.5 py-1 border-2 border-dashed bg-transparent transition-transform hover:border-solid hover:-translate-y-0.5"
      style={{ color, borderColor: color }}
    >
      {label} ↗
    </a>
  );
}

export function Team() {
  return (
    <section id="team" className="bg-(--l-bg) py-30">
      <Reveal className="wrap flex flex-col items-center text-center">
        <p className="text-[12px] font-semibold tracking-[.08em] text-[#B93A07]">{t("landing.team.eyebrow")}</p>
        <h2 className="mt-3.5 font-semibold text-[clamp(30px,_3.4vw,_44px)] tracking-[-0.035em] leading-[1.08] max-w-[560px]">{t("landing.team.title")}</h2>
        <div className="flex flex-wrap justify-center gap-7 mt-16 w-full">
          {team.map((m, i) => (
            <Reveal key={m.name} className="stamp relative flex-[1_1_230px] max-w-[280px] bg-(--l-stamp) pt-7.5 pb-6.5 px-6.5 box-border text-start flex flex-col gap-4.5" style={{ transitionDelay: `${i * 120}ms` }}>
              <div aria-hidden="true" className="holes-x top-[-7px]"></div>
              <div aria-hidden="true" className="holes-x bottom-[-7px]"></div>
              <div aria-hidden="true" className="holes-y left-[-7px]"></div>
              <div aria-hidden="true" className="holes-y right-[-7px]"></div>
              <div className="font-pixel" style={{ color: m.color }}>
                <div className="text-[30px] leading-none tracking-[.01em]">{m.first}</div>
                <div className="text-[19px] mt-2">{m.name}</div>
              </div>
              <div className="dots h-[220px] box-border flex items-center justify-center">
                <PixelPortrait id={m.id} label={m.name} />
              </div>
              <span className="font-pixel text-[18px] tracking-[.04em]" style={{ color: m.color }}>{m.role}</span>
              <div className="flex flex-wrap gap-2.5">
                {m.github && <StampLink href={m.github} label="GitHub" color={m.color} />}
                {m.linkedin && <StampLink href={m.linkedin} label="LinkedIn" color={m.color} />}
              </div>
            </Reveal>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
