import {useCallback,useSyncExternalStore} from "react";
import "./responsive-only.css";

// Share a single matchMedia subscription per breakpoint instead of mounting
// both large record lists (or two sets of form components) and hiding one.
const queries={sm:"(min-width: 40rem)",md:"(min-width: 48rem)",lg:"(min-width: 64rem)"};
const stores=new Map();
function viewportStore(at){
  if(typeof window==="undefined")return null;
  if(!Object.hasOwn(queries,at))throw new Error("Unknown responsive breakpoint");
  if(!stores.has(at)){
    const media=window.matchMedia(queries[at]),listeners=new Set();
    const change=()=>{for(const listener of listeners)listener();};
    stores.set(at,{media,listeners,change});
  }
  return stores.get(at);
}
export function useWideViewport(at="md"){
  const subscribe=useCallback(listener=>{
    const store=viewportStore(at);if(!store)return()=>{};
    if(store.listeners.size===0)store.media.addEventListener("change",store.change);
    store.listeners.add(listener);
    return()=>{store.listeners.delete(listener);if(store.listeners.size===0)store.media.removeEventListener("change",store.change);};
  },[at]);
  const snapshot=useCallback(()=>viewportStore(at)?.media.matches??false,[at]);
  return useSyncExternalStore(subscribe,snapshot,()=>false);
}
export default function ResponsiveOnly({at="md",wide,children}){
  const isWide=useWideViewport(at);
  return isWide===wide?children():null;
}
