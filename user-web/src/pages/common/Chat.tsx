import { useParams } from 'react-router';
import { MobilePage } from '../../app/layouts/MobilePage';
import { RescueCommunication } from '../../features/rescue-communication/RescueCommunication';
export function Chat({ role = 'citizen' }: { role?: 'citizen' | 'volunteer' | 'admin' }) {
 const { id } = useParams();
 if (role === 'admin' || !id) return <p role="status">Conversation unavailable. Citizen and assigned Volunteer only.</p>;
 return <MobilePage title="Messages" back={role === 'volunteer' ? `/volunteer/missions?tab=active&case=${encodeURIComponent(id)}` : '/track'} backLabel="Rescue"><RescueCommunication reference={id} initiallyOpen /></MobilePage>;
}
