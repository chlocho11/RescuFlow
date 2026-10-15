import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import "./MobilePage.css";

export function MobilePage({title, back="/", backLabel="Home", large=false, desktop=false, children}: {title:string; back?:string; backLabel?:string; large?:boolean; desktop?:boolean; children:ReactNode}) {
  if (desktop) return <>{children}</>;
  return <div className={`ios-page${large?" ios-page-large":""}`}>
    <header className="ios-navigation"><Link to={back} aria-label={`Back to ${backLabel}`}><ChevronLeft size={25}/><span>{backLabel}</span></Link><span className="ios-navigation-title">{large?"":title}</span><span className="ios-navigation-balance" aria-hidden="true"/></header>
    {large?<h1 className="ios-large-title">{title}</h1>:<h1 className="ios-visually-hidden">{title}</h1>}
    {children}
  </div>;
}
