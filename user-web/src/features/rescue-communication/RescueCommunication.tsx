import { useContext, useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone, Send } from 'lucide-react';
import { SessionContext } from '../../app/context';
import { conversationSource, phoneHref, type Conversation, type ConversationSource } from './conversationData';
import './RescueCommunication.css';
export function RescueCommunication({ reference, source = conversationSource, actorUid, initiallyOpen = false, completed = false }: { reference: string; source?: ConversationSource; actorUid?: string; initiallyOpen?: boolean; completed?: boolean }) {
 const session = useContext(SessionContext);
 const uid = actorUid ?? session?.session?.uid;
 return <CommunicationWorkspace key={JSON.stringify([reference,uid])} reference={reference} source={source} uid={uid} initiallyOpen={initiallyOpen} completed={completed} />;
}
function CommunicationWorkspace({ reference, source, uid, initiallyOpen, completed }: { reference: string; source: ConversationSource; uid?: string; initiallyOpen: boolean; completed: boolean }) {
 const [open,setOpen] = useState(initiallyOpen), [snapshot,setSnapshot] = useState<Conversation>(), [text,setText] = useState(''), [busy,setBusy] = useState(false), [error,setError] = useState(''), [loadError,setLoadError] = useState(false), [attempt,setAttempt] = useState(0);
 const lifetime = useRef<AbortController | null>(null), pending = useRef<{ text: string; id: string } | null>(null);
 const acknowledgedRevision = useRef(0);
 useEffect(() => {
  const controller = new AbortController(); lifetime.current = controller;
  let timer: number | undefined, loading = false;
  const schedule = () => { window.clearTimeout(timer); if (!controller.signal.aborted && document.visibilityState === 'visible') timer = window.setTimeout(read,5000); };
  async function read() {
   window.clearTimeout(timer);
   if (!uid || loading || controller.signal.aborted || document.visibilityState !== 'visible') return;
   loading = true;
   const startedRevision = acknowledgedRevision.current;
   try { const result = await source.load(reference,{ actorUid: uid, signal: controller.signal }); if (!controller.signal.aborted) {
    // A poll started before a send acknowledgement may contain an older message list.
    // Still apply server permissions immediately; the next poll reconciles messages.
    setSnapshot(previous => previous && startedRevision !== acknowledgedRevision.current ? { ...result, messages: previous.messages } : result); setLoadError(false);
   } }
   catch { if (!controller.signal.aborted) { setSnapshot(undefined); setLoadError(true); } }
   finally { loading = false; schedule(); }
  }
  const resume = () => { window.clearTimeout(timer); if (document.visibilityState === 'visible') void read(); };
  void read(); document.addEventListener('visibilitychange',resume); window.addEventListener('online',resume);
  return () => { controller.abort(); window.clearTimeout(timer); document.removeEventListener('visibilitychange',resume); window.removeEventListener('online',resume); };
 },[reference,source,uid,attempt]);
 async function send() {
  const controller = lifetime.current, clean = text.trim();
  if (!uid || !snapshot?.canSend || completed || busy || !clean || [...clean].length > 2000 || !controller || controller.signal.aborted) return;
  if (!pending.current || pending.current.text !== clean) pending.current = { text: clean, id: crypto.randomUUID() };
  setBusy(true); setError('');
  try {
   const saved = await source.send(reference,pending.current.id,clean,{ actorUid: uid, signal: controller.signal });
   if (controller.signal.aborted) return;
   acknowledgedRevision.current += 1;
   setSnapshot(previous => previous && ({ ...previous, messages: [...previous.messages.filter(item => item.id !== saved.id),saved].slice(-100) }));
   pending.current = null; setText('');
  } catch { if (!controller.signal.aborted) setError('Message could not be confirmed. Your text is kept; retry to check the same send.'); }
  finally { if (!controller.signal.aborted) setBusy(false); }
 }
 const canSend = !completed && !!snapshot?.canSend && !loadError;
 const phone = canSend ? phoneHref(snapshot?.partner.phone ?? null) : null;
 const partnerRole = snapshot?.actorRole === 'volunteer' ? 'Citizen' : 'Volunteer';
 return <section className="rescue-communication" aria-label="Rescue communication">
  <h3>{snapshot?.partner.name || `Assigned ${partnerRole}`}</h3>
  <div className="rescue-communication-actions"><button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open}><MessageCircle size={17} aria-hidden="true" />{completed || snapshot?.status === 'completed' ? 'View conversation' : 'Message'}</button>{phone && <a href={phone}><Phone size={17} aria-hidden="true" />Call {partnerRole}</a>}</div>
  {(!uid || loadError) ? <div role="status"><p>Conversation unavailable. Only the Citizen and assigned, approved Volunteer can access it.</p>{uid && <button type="button" onClick={() => { setAttempt(value => value + 1); setLoadError(false); setBusy(false); }}>Retry conversation</button>}</div> : !snapshot ? <p role="status">Loading contact and conversation…</p> : <>
   {!phone && canSend && <p>Phone number unavailable.</p>}
   {open && <div className="rescue-conversation">
    {snapshot.hasOlder && <p>Showing the latest 100 messages. Earlier messages are retained.</p>}
    <div className="rescue-message-list" role="log" aria-label="Rescue messages" aria-live="polite">
     {!snapshot.messages.length && <p>No messages yet.</p>}
     {snapshot.messages.map(item => <article key={item.id} className={item.senderRole === snapshot.actorRole ? 'is-own' : ''}><strong>{item.senderRole === snapshot.actorRole ? 'You' : partnerRole}</strong><p>{item.text}</p><time dateTime={item.at}>{new Intl.DateTimeFormat('en-MY',{ day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kuala_Lumpur' }).format(new Date(item.at))} MYT</time></article>)}
    </div>
    {!canSend ? <p>{completed || snapshot.status === 'completed' ? 'Read-only after completion.' : 'This conversation is read-only.'}</p> : <form onSubmit={event => { event.preventDefault(); void send(); }}>
     <label>Message<textarea maxLength={2000} required value={text} disabled={busy} onChange={event => setText(event.target.value)} /></label>
     {error && <p role="alert">{error}</p>}
     <button type="submit" disabled={busy || !text.trim()}><Send size={17} aria-hidden="true" />{busy ? 'Sending…' : 'Send message'}</button>
    </form>}
   </div>}
  </>}
 </section>;
}
