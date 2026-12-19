import {act,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router';
import {afterEach,expect,it,vi} from 'vitest';
import userEvent from '@testing-library/user-event';
import {FloodRiskCard} from './FloodRiskCard';
import type {LocalFloodRisk} from './floodRiskData';
const now=Date.parse('2026-12-16T03:00:00Z');
const risk=(level:LocalFloodRisk['level']='high'):LocalFloodRisk=>({area:'Subang Jaya',level,ruleVersion:'local-risk-v1',inputFingerprint:'test',triggerGaugeIds:['jps-27877'],reasonCode:'water_danger',observedAt:new Date(now-60000).toISOString(),validUntil:new Date(now+60000).toISOString(),originKind:'townCentre',distanceKm:3.184,coverage:{rainfall:true,water:true},rainfall:null,water:null});
afterEach(()=>vi.useRealTimers());
it('shows the server level, actual distance and exact station map destination',async()=>{
 vi.setSystemTime(now);render(<MemoryRouter><FloodRiskCard area="Subang Jaya" source={async()=>risk()}/></MemoryRouter>);
 expect(await screen.findByRole('heading',{name:'High flood risk'})).toBeVisible();expect(screen.getByText('3.2 km from Subang Jaya town centre')).toBeVisible();
 expect(screen.getByRole('link',{name:'View risk on map'})).toHaveAttribute('href',expect.stringContaining('record=jps-27877'));expect(screen.queryByText(/10 km|JPS|MET|safety/)).toBeNull();
});
it.each([['moderate','Moderate flood risk'],['low','Low flood risk'],['unavailable','Risk unavailable']] as const)('shows %s with text independent of colour',async(level,title)=>{
 vi.setSystemTime(now);render(<MemoryRouter><FloodRiskCard area="Subang Jaya" source={async()=>risk(level)}/></MemoryRouter>);expect(await screen.findByRole('heading',{name:title})).toBeVisible();
});
it('clears previous area immediately and never retains risk after a failed request',async()=>{
 vi.setSystemTime(now);const source=vi.fn(async(area:string)=>{if(area==='Puchong')throw Error('missing');return risk();});
 const view=render(<MemoryRouter><FloodRiskCard area="Subang Jaya" source={source}/></MemoryRouter>);await screen.findByRole('heading',{name:'High flood risk'});
 view.rerender(<MemoryRouter><FloodRiskCard area="Puchong" source={source}/></MemoryRouter>);expect(screen.queryByRole('heading',{name:'High flood risk'})).toBeNull();await screen.findByRole('heading',{name:'Risk unavailable'});
});
it('expires a current result without waiting for another network response',async()=>{
 vi.useFakeTimers();vi.setSystemTime(now);
 await act(async()=>{render(<MemoryRouter><FloodRiskCard area="Subang Jaya" source={async()=>risk()}/></MemoryRouter>);});
 expect(screen.getByRole('heading',{name:'High flood risk'})).toBeVisible();await act(async()=>{await vi.advanceTimersByTimeAsync(60001);});expect(screen.queryByRole('heading',{name:'High flood risk'})).toBeNull();
});
it('does not load the RPC while disabled',async()=>{
 const source=vi.fn(async()=>risk());render(<MemoryRouter><FloodRiskCard area="Subang Jaya" enabled={false} source={source}/></MemoryRouter>);await waitFor(()=>expect(source).not.toHaveBeenCalled());expect(screen.queryByRole('region',{name:'Flood risk'})).toBeNull();
});

it('keeps the map action keyboard focusable and routes Volunteer to its map',async()=>{
 vi.setSystemTime(now);const user=userEvent.setup();
 render(<MemoryRouter initialEntries={['/volunteer/home']}><FloodRiskCard area="Subang Jaya" source={async()=>risk()}/></MemoryRouter>);
 const link=await screen.findByRole('link',{name:'View risk on map'});await user.tab();expect(link).toHaveFocus();expect(link).toHaveAttribute('href',expect.stringContaining('/volunteer/map?'));
});

it('Klang keeps the correct town, distance and triggering gauge map link',async()=>{
 vi.setSystemTime(now);
 render(<MemoryRouter><FloodRiskCard area="Klang" source={async()=>({...risk(),area:'Klang',triggerGaugeIds:['jps-3014080_'],distanceKm:0.76})}/></MemoryRouter>);
 expect(await screen.findByRole('heading',{name:'High flood risk'})).toBeVisible();
 expect(screen.getByText('0.8 km from Klang town centre')).toBeVisible();
 expect(screen.getByRole('link',{name:'View risk on map'})).toHaveAttribute('href',expect.stringContaining('record=jps-3014080_'));
});
