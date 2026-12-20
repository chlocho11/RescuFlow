import {render,screen} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {beforeEach,expect,it,vi} from "vitest";
import {MissionShelter,loadMissionShelter} from "./MissionShelter";
vi.mock("../../components/data/monitoringRefresh",()=>({monitoringUpdatedEvent:"test-monitoring-updated"}));
const data=vi.hoisted(()=>({load:vi.fn()}));
vi.mock("../monitoring-data/publishedMonitoring",()=>({loadMonitoringPayload:data.load}));
const point={lat:3,lng:101};
const shelter=(id:string,lat:number,occupancyPercent:number|null=20,active=true)=>({id,state:"SEL",name:id,district:"Klang",mukim:"",lat,lng:101,occupancyPercent,active,disaster:"Banjir",sourceUpdatedAt:"2026-12-19T08:00:00Z"});
const snapshot=(shelters:ReturnType<typeof shelter>[])=>({schemaVersion:1,retrievedAt:"2026-12-19T08:00:00Z",regions:[{state:"SEL"},{state:"WLH"}],shelters});
beforeEach(()=>vi.clearAllMocks());
it("reuses geographic ranking and skips full or closed shelters",async()=>{
 data.load.mockResolvedValue(snapshot([shelter("Full",3,100),shelter("Closed",3,10,false),shelter("Far",3.1),shelter("Nearest",3.01)]));
 const result=await loadMissionShelter(point,new AbortController().signal);
 expect(result.options).toHaveLength(1);expect(result.options[0].name).toBe("Nearest");
 expect(result.options[0].distanceKm).toBeCloseTo(1.112,2);
 expect(data.load).toHaveBeenCalledWith("pps",expect.stringContaining("data/jkm-shelters.json"),expect.any(AbortSignal));
});
it("routes from the Citizen SOS to the nearest shelter, not the Volunteer location",async()=>{
 data.load.mockResolvedValue(snapshot([shelter("Nearest",3.01)]));render(<MissionShelter point={point}/>);
 expect(await screen.findByText("Nearest")).toBeVisible();expect(screen.getByText(/1.1 km from SOS/)).toBeVisible();
 const url=new URL(screen.getByRole("link",{name:"Directions from SOS"}).getAttribute("href")!);
 expect(url.origin).toBe("https://www.google.com");expect(url.searchParams.get("origin")).toBe("3,101");expect(url.searchParams.get("destination")).toBe("3.01,101");expect(url.searchParams.get("travelmode")).toBe("driving");
});
it("does not invent coordinates when SOS has no saved point",()=>{
 render(<MissionShelter/>);expect(screen.getByText("Saved SOS location unavailable.")).toBeVisible();expect(data.load).not.toHaveBeenCalled();expect(screen.queryByRole("link")).toBeNull();
});
it("shows an empty state when all listed shelters are full",async()=>{
 data.load.mockResolvedValue(snapshot([shelter("Full",3,100)]));render(<MissionShelter point={point}/>);
 expect(await screen.findByText("No open shelter with reported space is listed.")).toBeVisible();expect(screen.queryByRole("link")).toBeNull();
});
it("allows retry and labels unconfirmed capacity",async()=>{
 data.load.mockRejectedValueOnce(new Error("Offline")).mockResolvedValue(snapshot([shelter("Unknown",3.01,null)]));render(<MissionShelter point={point}/>);
 await userEvent.click(await screen.findByRole("button",{name:"Retry shelters"}));expect(await screen.findByText(/Capacity unconfirmed/)).toBeVisible();expect(screen.getByText(/Confirm space with Admin/)).toBeVisible();
});
