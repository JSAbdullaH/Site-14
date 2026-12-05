import { Link } from "react-router-dom";
import { Wordmark } from "@/shared/components/Wordmark";
import { Reveal } from "../components/Reveal";
import { t } from "@/i18n";

export function Footer() {
  return (
    <footer className="after-panels bg-[#141414] text-[rgba(255,255,255,.7)] pt-18 pb-9 border-t border-t-[rgba(255,255,255,.08)]">
      <Reveal className="wrap flex flex-col gap-14">
        <div className="flex flex-wrap gap-12 justify-between">
          <div className="flex-[1_1_260px] max-w-[320px] flex flex-col gap-3.5">
            <Link to="/" aria-label={t("landing.home")} className="self-start text-[#F4F3EF]"><Wordmark height={36} label="SITE14" /></Link>
            <p className="text-[13.5px] leading-[1.55]">{t("landing.footer.body")}</p>
          </div>
          <div className="flex-[2_1_480px] grid grid-cols-[repeat(auto-fit,_minmax(140px,_1fr))] gap-8 text-[13.5px]">
            <div className="flex flex-col gap-3">
              <span className="text-[12px] font-semibold tracking-[.06em] text-[#fff]">{t("landing.footer.product")}</span>
              <a href="#features">{t("landing.footer.liveMap")}</a>
              <a href="#features">{t("landing.footer.history")}</a>
              <a href="#features">{t("landing.footer.reports")}</a>
              <a href="#features">{t("landing.footer.tasks")}</a>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[12px] font-semibold tracking-[.06em] text-[#fff]">{t("landing.footer.team")}</span>
              <a href="#team">{t("landing.meetTeam")}</a>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[12px] font-semibold tracking-[.06em] text-[#fff]">{t("landing.footer.account")}</span>
              <Link to="/signin">{t("auth.signIn")}</Link>
              <Link to="/signin">{t("landing.signUp")}</Link>
              <a href="#faq">{t("landing.nav.faq")}</a>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-4 pt-6 border-t border-t-[rgba(255,255,255,.08)] text-[12.5px]">
          <span>© 2026 SITE14</span>
          <span>{t("landing.footer.city")}</span>
        </div>
      </Reveal>
    </footer>
  );
}
