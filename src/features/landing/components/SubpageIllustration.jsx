import PublicScene from "./PublicScenes";
import "../styles/public-subpages.css";
export default function SubpageIllustration({kind="setup",compact=false}) {
 return <div className={"ap-art ap-scene-tile relative overflow-hidden min-w-0 ap-art-"+kind+(compact?" ap-art-compact":"")} data-kind={kind} aria-hidden="true"><PublicScene kind={kind}/></div>;
}
export function PageHeadingArt({kind}) {return <div className="ap-heading-art"><SubpageIllustration kind={kind}/></div>}