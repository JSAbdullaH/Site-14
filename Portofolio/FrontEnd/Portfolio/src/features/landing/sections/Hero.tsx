import { Link } from "react-router-dom";
import ThemeToggle from "@/shared/components/ThemeToggle";
import { accent } from "../landingData";
import { Reveal } from "../components/Reveal";
import { t } from "@/i18n";

export function Hero() {
  return (
    <header className="hero-video relative overflow-hidden min-h-[820px] bg-(--h-bg)">
      <div aria-hidden="true" className="absolute inset-0 bg-[url(/videos/hero-poster.jpg)] max-[860px]:bg-[url(/videos/hero-poster-mobile.jpg)] bg-cover bg-center">
        <video autoPlay muted loop playsInline preload="metadata" className="size-full object-cover motion-reduce:hidden">
          <source src="/videos/hero-mobile.mp4" media="(max-width: 860px)" type="video/mp4" />
          <source src="/videos/hero-web.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,_rgba(0,0,0,.55),_rgba(0,0,0,.35)_45%,_rgba(0,0,0,.6))]"></div>
      </div>
      <nav className="wrap relative grid grid-cols-[1fr_auto_1fr] items-center gap-6 pt-7" aria-label={t("landing.nav.main")}>
        <span aria-hidden="true" />
        <div className="nav-links text-[13px] text-(--h-nav)">
          <a href="#features">{t("landing.nav.product")}</a>
          <a href="#how">{t("landing.nav.how")}</a>
          <a href="#team">{t("landing.nav.team")}</a>
          <a href="#faq">{t("landing.nav.faq")}</a>
        </div>
        <div className="justify-self-end flex items-center gap-2">
          <ThemeToggle className="text-[var(--h-nav)] hover:bg-[var(--h-glass)] hover:text-[var(--h-fg)]" />
          <Link to="/signin" className="l-btn l-btn-sm l-btn-secondary glass hide-sm">{t("auth.signIn")}</Link>
          <Link to="/signin" className="l-btn l-btn-sm l-btn-primary">{t("landing.signUp")}</Link>
        </div>
      </nav>
      <Reveal className="wrap relative flex flex-col items-center text-center pt-30 pb-37.5">
        <h1 className="font-semibold text-[clamp(40px,_5.4vw,_74px)] leading-[1.04] tracking-[-0.04em] text-(--h-fg) max-w-[1120px] text-balance">
          {t("landing.hero.title1")}<br />
          <span className="font-pixel font-medium tracking-[-0.01em]" style={{ color: accent }}>{t("landing.hero.title2")}</span>
        </h1>
        <p className="mt-7 max-w-[520px] text-[16px] leading-[1.55] text-(--h-sub)">{t("landing.hero.body")}</p>
        <div className="flex flex-wrap justify-center gap-2 mt-8.5">
          <Link to="/signin" className="l-btn l-btn-primary">{t("landing.createAccount")}</Link>
        </div>
      </Reveal>
      <div aria-hidden="true" className="absolute left-0 right-0 bottom-0 h-[180px] bg-[linear-gradient(to_bottom,_transparent,_var(--l-bg))]"></div>
    </header>
  );
}
