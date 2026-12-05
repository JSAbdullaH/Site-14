import { team } from "../landingData";
import { Reveal } from "../components/Reveal";
import { t } from "@/i18n";

export function Team() {
  return (
    <section id="team" className="bg-(--l-bg) py-30">
      <Reveal className="wrap flex flex-col items-center text-center">
        <p className="text-[12px] font-semibold tracking-[.08em] text-[#B93A07]">{t("landing.team.eyebrow")}</p>
        <h2 className="mt-3.5 font-semibold text-[clamp(30px,_3.4vw,_44px)] tracking-[-0.035em] leading-[1.08] max-w-[560px]">{t("landing.team.title")}</h2>
        <p className="mt-5.5 max-w-[420px] text-[15px] leading-[1.5] text-(--l-muted)">.</p>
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
              <div aria-hidden="true" className="dots h-[220px] box-border"></div>
              <span className="font-pixel text-[18px] tracking-[.04em]" style={{ color: m.color }}>{m.role}</span>
            </Reveal>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
