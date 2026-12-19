import test from "node:test";
import assert from "node:assert/strict";
import { forecastFailure, logForecastFailure } from "./diagnostics.mjs";
test("records provider status without provider bodies or exception text", () => {
  const logs=[]; const e=forecastFailure("provider_http",429);e.message="SECRET RESPONSE";
  logForecastFailure("Klang",e,(...v)=>logs.push(v));
  assert.deepEqual(JSON.parse(logs[0][1]),{area:"Klang",category:"provider_http",status:429});
  assert.ok(!JSON.stringify(logs).includes("SECRET"));
});
test("classifies timeouts/network/validation and bounds status", () => {
  for (const [error,category] of [[{name:"TimeoutError"},"timeout"],[{name:"TypeError"},"network"],[{message:"SECRET",category:"SECRET",status:999},"invalid_response"]]) {
    let record;logForecastFailure("Subang Jaya",error,(_,v)=>record=JSON.parse(v));
    assert.deepEqual(record,{area:"Subang Jaya",category});
  }
});
