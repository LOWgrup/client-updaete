import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X } from "lucide-react";
import { useAccounts } from "../lib/accounts";
import { SkinHead } from "./SkinHead";
const win=()=>getCurrentWindow();
export function TitleBar(){
 const {active}=useAccounts();
 return <div className="h-10 shrink-0 flex items-center bg-[#080808] border-b border-[#282313] pl-4">
  <div data-tauri-drag-region className="flex h-full items-center gap-2.5 text-[11px] font-bold tracking-[.2em] shrink-0"><img src="/low-client-logo.png" alt="" className="w-5 h-5 rounded-md object-cover"/><span data-tauri-drag-region className="text-white">LOW CLIENT</span><span data-tauri-drag-region className="text-[#9b7b00] text-[9px] tracking-[.18em]">ULTIMATE</span></div>
  <div data-tauri-drag-region className="flex-1 h-full min-w-4"/>
  <div className="flex h-full items-center shrink-0">{active&&<div className="flex items-center gap-2 mr-4 text-xs text-[#aaa28d]"><SkinHead url={active.skin_url} name={active.name} size={18}/><span className="text-[#f4edda] font-medium">{active.name}</span></div>}
   <button onClick={()=>win().minimize()} className="w-11 h-full grid place-items-center text-[#8e8776] hover:bg-[#1b1912] hover:text-white"><Minus size={15}/></button>
   <button onClick={()=>win().toggleMaximize()} className="w-11 h-full grid place-items-center text-[#8e8776] hover:bg-[#1b1912] hover:text-white"><Square size={12}/></button>
   <button onClick={()=>win().close()} className="w-11 h-full grid place-items-center text-[#8e8776] hover:bg-red-600 hover:text-white"><X size={16}/></button>
  </div>
 </div>;
}
export function Logo({size=24}:{size?:number}){return <img src="/low-client-logo.png" width={size} height={size} alt="LOW CLIENT" className="rounded-md object-cover inline-block"/>}
