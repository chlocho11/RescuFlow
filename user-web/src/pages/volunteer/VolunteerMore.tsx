import { BookOpen,ChevronRight,FileCheck,Info,LogOut,Phone,Settings as SettingsIcon,User } from "lucide-react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

export function VolunteerMore() {
  const location = useLocation();
  const { signOut } = useSession();
  const groups=[[
    {to:"/volunteer/profile",text:"Profile",icon:User,color:"#677585"},
    {to:"/volunteer/settings",text:"Settings",icon:SettingsIcon,color:"#677585"},
    {to:"/volunteer/application-status",text:"Application and credentials",icon:FileCheck,color:"#2563eb"},
  ],[
    {to:"/volunteer/preparedness",text:"Preparedness",icon:BookOpen,color:"#248a55"},
    {to:"/volunteer/contacts",text:"Emergency contacts",icon:Phone,color:"#d52d3d"},
    {to:"/volunteer/about",text:"About RescuFlow",icon:Info,color:"#2563eb"},
  ]];
  return <MobilePage title="More" large back="/volunteer/home" backLabel="Home"><div className="ios-more">{groups.map((group,i)=><div className="ios-inset-group" key={i}>{group.map(({to,text,icon:Icon,color})=><Link to={to} state={navigationOrigin(location)} key={to}><span style={{background:color}}><Icon size={20}/></span><strong>{text}</strong><ChevronRight size={17}/></Link>)}</div>)}<Link className="ios-signout" to="/" onClick={signOut}><LogOut size={20}/>Sign out</Link></div></MobilePage>;
}
