import FeatureScene from "./FeatureScenes";
import "../styles/feature-showcase.css";

const types=["delivery","customers","stock","payments","invoices","events","staff","reports","settings"];
export default function FeatureShowcase({features,t}) {
  return <div className="afs-grid grid grid-cols-1 min-[601px]:grid-cols-2 min-[1101px]:grid-cols-3 gap-3 items-stretch">{features.map(([Icon,title,desc,color],index)=>(
    <article key={title} className={"afs-card afs-card-"+(types[index]||"other")+" afs-color-"+color}>
      <div className="afs-card-copy relative min-w-0"><span className="afs-icon"><Icon size={23}/></span><h3>{t(title)}</h3><p>{t(desc)}</p></div>
      <div className="afs-art-tile relative grid place-items-center aspect-square w-full overflow-hidden" aria-hidden="true"><FeatureScene index={index}/></div>
    </article>
  ))}</div>;
}
