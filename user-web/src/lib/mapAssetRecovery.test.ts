import {afterEach,expect,it,vi} from "vitest";
import {installMapAssetRecovery} from "./mapAssetRecovery";
let cleanup: (()=>void)|undefined;
afterEach(()=>{cleanup?.();sessionStorage.clear();history.replaceState({},"","/");vi.restoreAllMocks();Object.defineProperty(navigator,"onLine",{configurable:true,value:true});});
const fail=()=>{const event=new Event("vite:preloadError",{cancelable:true});window.dispatchEvent(event);return event;};
it.each(["/map?area=Klang&layer=shelters","/volunteer/map?area=Klang"])("recovers stale chunks once on %s and keeps the URL",path=>{
 history.replaceState({},"",path);const reload=vi.fn();cleanup=installMapAssetRecovery(reload);
 expect(fail().defaultPrevented).toBe(true);fail();expect(reload).toHaveBeenCalledTimes(1);expect(location.pathname+location.search).toBe(path);
 cleanup();cleanup=installMapAssetRecovery(reload);fail();expect(reload).toHaveBeenCalledTimes(1);
});
it.each(["/sos","/volunteer/missions","/"])("does not reload unrelated screens %s",path=>{
 history.replaceState({},"",path);const reload=vi.fn();cleanup=installMapAssetRecovery(reload);expect(fail().defaultPrevented).toBe(false);expect(reload).not.toHaveBeenCalled();
});
it("does not reload an offline map",()=>{
 history.replaceState({},"","/map");Object.defineProperty(navigator,"onLine",{configurable:true,value:false});const reload=vi.fn();cleanup=installMapAssetRecovery(reload);fail();expect(reload).not.toHaveBeenCalled();
});
it("does not risk a loop when storage is blocked",()=>{
 history.replaceState({},"","/map");vi.spyOn(Storage.prototype,"setItem").mockImplementation(()=>{throw Error("blocked")});const reload=vi.fn();cleanup=installMapAssetRecovery(reload);fail();expect(reload).not.toHaveBeenCalled();
});
