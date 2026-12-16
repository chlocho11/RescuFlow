// Public-safe result of the canonical trusted SQL calculation. No client risk formula.
export type FloodRiskLevel = 'high' | 'moderate' | 'low' | 'unavailable';
export type RiskMeasurement = {stationId:string; value:number; observedAt:string};
export type LocalFloodRisk = {
 area:string; level:FloodRiskLevel; ruleVersion:'local-risk-v1'; inputFingerprint:string;
 triggerGaugeIds:string[]; reasonCode:string; observedAt:string|null; validUntil:string|null;
 originKind:'townCentre'; distanceKm:number|null; coverage:{rainfall:boolean;water:boolean};
 rainfall:RiskMeasurement|null; water:RiskMeasurement|null;
};
