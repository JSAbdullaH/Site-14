import type { CSSProperties } from "react";
import { features } from "../landingData";
import { useFeatureScene } from "../hooks/useFeatureScene";
import { t } from "@/i18n";

const pad = (n: number) => String(n + 1).padStart(2, "0");

export function Features() {
  const { sceneRef, active, progress, featureState, goTo } = useFeatureScene(features.length);
  return (
    <section ref={sceneRef} id="features" className="feature-scene bg-(--l-alt)">
      <div className="feature-stage">
        <div className="wrap feature-head flex flex-col items-center text-center gap-3.5">
          <p className="text-[12px] font-semibold tracking-[.08em] text-[#B93A07]">{t("landing.features.eyebrow")}</p>
          <h2 className="font-semibold text-[clamp(30px,_3.4vw,_44px)] tracking-[-0.035em] leading-[1.08] max-w-[620px]">{t("landing.features.title")}</h2>
        </div>

        <div className="wrap feature-grid">
          {features.map((f, i) => (
            <div key={f.img} className={`feature-item ${featureState(i)}`}>
              <div className="feature-visual" style={{ "--tint": f.tint } as CSSProperties}>
                <div aria-hidden="true" className="pixgrid-lite absolute inset-0 opacity-70"></div>
                <figure className="fx-window" dir="ltr">
                  <div className="fx-bar" aria-hidden="true">
                    <span className="fx-dots"><i></i><i></i><i></i></span>
                    <span className="fx-url">site14 <span className="opacity-50">/</span> {f.label}</span>
                  </div>
                  <div className="fx-shot">
                    <img src={f.img} alt={f.alt} width={1755} height={1320} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
                  </div>
                </figure>
                <div className="fx-chip glass" aria-hidden="true">
                  <span className="fx-chip-dot" style={{ background: f.dot }}></span>
                  {f.chip}
                </div>
              </div>

              <div className="feature-text flex flex-col justify-center gap-8 py-6">
                <div>
                  <p className="mb-3.5 font-[Geist_Mono,IBM_Plex_Sans_Arabic,monospace] text-[12px] text-(--l-muted)">{f.eyebrow}</p>
                  <h3 className="font-semibold text-[clamp(28px,_2.6vw,_36px)] leading-[1.1] tracking-[-0.035em]">
                    {f.title[0]}<br />{f.title[1]}
                  </h3>
                  <p className="mt-4.5 text-[15px] text-(--l-body)">{f.lead}</p>
                </div>
                <p className="max-w-[340px] text-[15px] leading-[1.55] text-(--l-body)">{f.body}</p>
              </div>
            </div>
          ))}
        </div>

        <nav className="wrap feature-progress" aria-label={t("landing.features.tour")}>
          {features.map((f, i) => {
            const fill = Math.min(Math.max(progress * features.length - i, 0), 1);
            return (
              <button
                key={f.img}
                type="button"
                className={i === active ? "is-on" : undefined}
                aria-current={i === active ? "step" : undefined}
                onClick={() => goTo(i)}
              >
                <span className="fp-label"><span className="fp-num">{pad(i)}</span>{f.label}</span>
                <span className="fp-track" aria-hidden="true"><span style={{ transform: `scaleX(${fill})` }}></span></span>
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
