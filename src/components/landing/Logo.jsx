import { Link } from "react-router-dom";
import { BrandLogo, BRAND_LABEL } from "../common/BrandLogo";
export default function Logo() {
  return <Link to="/" aria-label={BRAND_LABEL} className="inline-flex items-center"><BrandLogo decorative/></Link>;
}
