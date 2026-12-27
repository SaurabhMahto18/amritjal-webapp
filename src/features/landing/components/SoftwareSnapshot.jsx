import { useSyncExternalStore } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import lightDashboard from "../assets/app-preview-dashboard-light.webp";
import darkDashboard from "../assets/app-preview-dashboard-dark.webp";
import lightPhone from "../assets/app-preview-phone-light.webp";
import darkPhone from "../assets/app-preview-phone-dark.webp";
import "../styles/software-snapshot.css";

function subscribeTheme(onChange) {
  window.addEventListener("amritjal:theme", onChange);
  return () => window.removeEventListener("amritjal:theme", onChange);
}
function getTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export default function SoftwareSnapshot({ priority = false }) {
  const { t } = useLanguage();
  const dark = useSyncExternalStore(subscribeTheme, getTheme, () => "light") === "dark";
  return <figure className="al-device-preview al-real-snapshot" aria-label={t("Actual app dashboard preview")}>
    <div className="al-device-stage">
      <div className="al-device-halo" aria-hidden="true"/>
      <div className="al-laptop">
        <div className="al-laptop-shell"><span className="al-laptop-camera" aria-hidden="true"/>
          <img src={dark ? darkDashboard : lightDashboard} alt={t("Actual app dashboard preview")}
            width="1440" height="900" decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}/>
        </div>
        <div className="al-laptop-base" aria-hidden="true"><span/></div>
      </div>
      <div className="al-phone">
        <div className="al-phone-shell"><span className="al-phone-camera" aria-hidden="true"/>
          <img src={dark ? darkPhone : lightPhone} alt={t("Mobile dashboard preview")} width="390" height="844"
            decoding="async" loading={priority ? "eager" : "lazy"}/>
        </div>
      </div>
    </div>
    <div className="al-device-labels"><span><Monitor size={15}/>{t("Desktop")}</span><span><Smartphone size={15}/>{t("Mobile")}</span></div>
    <figcaption>{t("Actual app interface · sample data")}</figcaption>
  </figure>;
}
