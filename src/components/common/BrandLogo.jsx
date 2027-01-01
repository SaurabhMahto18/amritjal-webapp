import "./brand-logo.css";

export const BRAND_NAME = "JalVyapar";
export const BRAND_LABEL = "JalVyapar by Amrit Jal";
export const BRAND_MARK = "/jalvyapar-mark.svg";

function ThemedAsset({ asset, className = "", decorative = false }) {
  return <span className={"jv-brand-asset " + className} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : BRAND_LABEL} aria-hidden={decorative ? true : undefined}>
    <img className="jv-brand-light" src={`/jalvyapar-${asset}-light.svg`} alt="" decoding="async"/>
    <img className="jv-brand-dark" src={`/jalvyapar-${asset}-dark.svg`} alt="" decoding="async"/>
  </span>;
}
export function BrandLogo({ className = "", decorative = false }) {
  return <ThemedAsset asset="logo" className={"jv-lockup " + className} decorative={decorative}/>;
}
export function BrandWordmark({ className = "", decorative = false }) {
  return <ThemedAsset asset="wordmark" className={"jv-wordmark " + className} decorative={decorative}/>;
}
export function BrandMark({ className = "", decorative = false, ...props }) {
  return <img src={BRAND_MARK} className={"jv-mark " + className} alt={decorative ? "" : BRAND_LABEL} decoding="async" {...props}/>;
}
