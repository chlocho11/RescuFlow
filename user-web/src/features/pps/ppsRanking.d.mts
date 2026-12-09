export type PpsPoint={lat:number;lng:number};
export type PpsOption={id:string;name:string;district:string;mukim:string;position:PpsPoint;distanceKm:number;occupancyPercent:number|null;capacity:string;sourceUpdatedAt:string|null;reason:string};
export type PpsResult={retrievedAt:string;mode:'rules'|'ai';options:PpsOption[]};
export function recommendPps(snapshot:unknown,point:PpsPoint):PpsResult;
export function validatePpsSnapshot(snapshot:unknown):unknown;
export function validPoint(point:unknown):boolean;
