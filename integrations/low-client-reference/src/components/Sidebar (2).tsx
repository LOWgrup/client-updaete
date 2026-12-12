import type { ReactNode } from "react";
import { Rocket, Gamepad2, Puzzle, Radio, Globe, Shirt, Image, Settings, UserCircle2, ChevronRight } from "lucide-react";
import type { ComponentType } from "react";
import { tr } from "../i18n/tr";
import { useAccounts } from "../lib/accounts";
import { SkinHead } from "./SkinHead";

export type Page = "home" | "profiles" | "mods" | "servers" | "worlds" | "skins" | "gallery" | "accounts" | "settings";
const groups: { title:string; items:{id:Page;icon:ComponentType<{size?:number;strokeWidth?:number}>;label:string}[] }[] = [
 {title:"OYUN",items:[{id:"home",icon:Rocket,label:tr.nav.home},{id:"profiles",icon:Gamepad2,label:tr.nav.profiles},{id:"mods",icon:Puzzle,label:tr.nav.mods}]},
 {title:"KEŞFET",items:[{id:"servers",icon:Radio,label:tr.nav.servers},{id:"worlds",icon:Globe,label:tr.nav.worlds},{id:"skins",icon:Shirt,label:tr.nav.skins},{id:"gallery",icon:Image,label:tr.nav.gallery}]}
];
export function Sidebar({page,onChange}:{page:Page;onChange:(p:Page)=>void}) {
 const {active}=useAccounts();
 return <aside className="w-[224px] shrink-0 bg-[#090909] border-r border-[#282313] flex flex-col px-3 py-4">
  <div className="flex items-center gap-3 px-2 pb-5 border-b border-[#282313]">
   <img src="/low-client-logo.png" alt="LOW CLIENT" className="w-11 h-11 rounded-xl object-cover shadow-[0_0_22px_rgba(245,196,0,.12)]"/>
   <div className="min-w-0"><div className="text-[15px] font-black tracking-[.18em] text-white">LOW CLIENT</div><div className="text-[9px] font-bold tracking-[.28em] text-[#d7ad00] mt-1">PLAY WITHOUT LIMITS</div></div>
  </div>
  <div className="pt-5 space-y-5">{groups.map(g=><div key={g.title}><div className="px-3 mb-2 text-[9px] font-extrabold tracking-[.24em] text-[#776d4e]">{g.title}</div><div className="space-y-1">{g.items.map(it=><NavButton key={it.id} active={page===it.id} label={it.label} onClick={()=>onChange(it.id)}><it.icon size={18} strokeWidth={1.7}/></NavButton>)}</div></div>)}</div>
  <div className="flex-1"/>
  <div className="rounded-xl border border-[#302a1a] bg-[#11100c] p-2 mb-3"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#f5c400] shadow-[0_0_10px_#f5c400]"/><span className="text-[10px] text-[#c5b987] font-semibold tracking-wide">LOW CLIENT SYSTEM</span></div><div className="text-[9px] text-[#706a59] mt-1 pl-4">Minecraft Java Edition</div></div>
  <NavButton active={page==="settings"} label={tr.nav.settings} onClick={()=>onChange("settings")}><Settings size={18} strokeWidth={1.7}/></NavButton>
  <NavButton active={page==="accounts"} label={active?.name??tr.nav.accounts} onClick={()=>onChange("accounts")}>{active?<SkinHead url={active.skin_url} name={active.name} size={22}/>:<UserCircle2 size={19} strokeWidth={1.7}/>}</NavButton>
  <div className="text-[9px] text-[#5d584b] text-center mt-3 tracking-widest">ULTIMATE EDITION</div>
 </aside>;
}
function NavButton({active,label,onClick,children}:{active:boolean;label:string;onClick:()=>void;children:ReactNode}) {
 return <button onClick={onClick} title={label} className={`relative w-full h-10 px-3 rounded-lg flex items-center gap-3 text-left text-[12px] font-semibold transition-all ${active?"bg-[#f5c400] text-[#171300] shadow-[0_5px_18px_rgba(245,196,0,.13)]":"text-[#aaa28d] hover:text-white hover:bg-[#19170f]"}`}>
 {children}<span className="flex-1 truncate">{label}</span>{active&&<ChevronRight size={14}/>}</button>;
}
