import {act,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {MemoryRouter} from 'react-router';
import {AppNotificationsProvider,useAppNotifications} from './AppNotifications';
import {AppNotificationFeed,AppNotificationNotice} from './AppNotificationViews';
import type {AppNotification,AppNotificationSource} from './appNotificationData';
vi.mock('../../lib/firebase',()=>({auth:{currentUser:null}}));vi.mock('../../lib/supabase',()=>({supabase:{}}));
const row=(kind:AppNotification['kind'],id:string):AppNotification=>({id,kind,reference:kind==='chat'?'80000000-0000-4000-8000-000000000001':null,area:kind==='chat'?null:'Subang Jaya',severity:kind==='flood_risk'?'danger':null,title:kind==='flood_risk'?'High flood risk detected near Subang Jaya':kind==='rain_forecast'?'Rain forecast':'Rescue message',body:kind==='flood_risk'?'3.2 km from town centre':kind==='rain_forecast'?'Up to 85% chance of rain, 4–6 pm MYT':'Open message',details:{pushEligible:true},at:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),read:false});
afterEach(()=>localStorage.clear());
it('groups risk and forecast in Warnings while rescue chat stays in Updates',async()=>{
 localStorage.setItem('rescuflow:forecast-area','Subang Jaya');
 const records=[row('flood_risk','80000000-0000-4000-8000-000000000002'),row('rain_forecast','80000000-0000-4000-8000-000000000003'),row('chat','80000000-0000-4000-8000-000000000004')];
 const source:AppNotificationSource={load:async()=>({status:'ready',records}),markRead:vi.fn()};
 const view=render(<MemoryRouter><AppNotificationsProvider uid="one" role="volunteer" source={source}><AppNotificationFeed role="volunteer" category="warnings"/></AppNotificationsProvider></MemoryRouter>);
 await screen.findByText('High flood risk detected near Subang Jaya');expect(screen.getByText(/85% chance/)).toBeVisible();expect(screen.queryByText('Rescue message')).toBeNull();
 expect(screen.getAllByRole('link').every(link=>link.getAttribute('href')==='/volunteer/alerts')).toBe(true);
 view.rerender(<MemoryRouter><AppNotificationsProvider uid="one" role="volunteer" source={source}><AppNotificationFeed role="volunteer" category="updates"/></AppNotificationsProvider></MemoryRouter>);
 await screen.findByText('Rescue message');expect(screen.queryByText('Rain forecast')).toBeNull();
});
it.each(['flood_risk','rain_forecast'] as const)('respects town and banner settings for %s',async kind=>{
 localStorage.setItem('rescuflow:forecast-area','Subang Jaya');let records:AppNotification[]=[];
 const source:AppNotificationSource={load:async()=>({status:'ready',records}),markRead:vi.fn()};
 function View(){const feed=useAppNotifications();return <><button onClick={feed.reload}>Reload</button><span>{feed.records.length} events</span><AppNotificationNotice role="citizen" monitoringEnabled={false}/></>;}
 render(<MemoryRouter><AppNotificationsProvider uid="one" role="citizen" source={source}><View/></AppNotificationsProvider></MemoryRouter>);await screen.findByText('0 events');
 records=[row(kind,'80000000-0000-4000-8000-000000000005')];act(()=>screen.getByRole('button').click());await screen.findByText('1 events');expect(screen.queryByRole('status',{name:'New notification'})).toBeNull();
 records=[{...records[0],id:'80000000-0000-4000-8000-000000000006',area:'Puchong'}];act(()=>screen.getByRole('button').click());await waitFor(()=>expect(screen.getByText('0 events')).toBeVisible());
});
