import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { RescueCommunication } from './RescueCommunication';
import type { Conversation, ConversationSource } from './conversationData';
const reference = '00000000-0000-4000-8000-000000000001';
const current = (): Conversation => ({ reference, status: 'assigned', actorRole: 'citizen', canSend: true, partner: { name: 'TEST Volunteer', phone: '+60 12-345 6789' }, messages: [], hasOlder: false });
const uid = vi.hoisted(() => ({ value: 'citizen' }));

// An explicit actor allows isolated integration without an application session.
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
it('opens real messages and safe phone link, preserving text and idempotency on uncertain retry', async () => {
 const send = vi.fn<ConversationSource['send']>().mockRejectedValueOnce(new Error('Unknown outcome')).mockImplementation(async (_, __, text) => ({ id: 'TEST-message', senderRole: 'citizen', text, at: '2026-11-22T00:00:00Z' }));
 const source = { load: vi.fn(async () => current()), send };
 render(<RescueCommunication reference={reference} actorUid={uid.value} source={source} />);
 expect(await screen.findByRole('link', { name: 'Call Volunteer' })).toHaveAttribute('href','tel:+60123456789');
 await userEvent.click(screen.getByRole('button', { name: 'Message' }));
 await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'TEST ONLY check in');
 await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
 expect(await screen.findByRole('alert')).toHaveTextContent('could not be confirmed');
 expect(screen.getByRole('textbox')).toHaveValue('TEST ONLY check in');
 await userEvent.click(screen.getByRole('button', { name: 'Send message' }));
 await screen.findByText('TEST ONLY check in', { selector: 'p' });
 expect(send.mock.calls[0][1]).toBe(send.mock.calls[1][1]); expect(screen.getByRole('textbox')).toHaveValue('');
});
it('becomes read-only on completion and removes phone actions', async () => {
 const source = { load: async () => ({ ...current(), status: 'completed' as const, canSend: false, partner: { name: 'TEST Volunteer', phone: null } }), send: vi.fn() };
 render(<RescueCommunication reference={reference} actorUid="citizen" source={source} initiallyOpen />);
 expect(await screen.findByText('Read-only after completion.')).toBeInTheDocument();
 expect(screen.queryByRole('textbox')).toBeNull(); expect(screen.queryByRole('link', { name: /Call/ })).toBeNull();
});
it('polls only while visible and never shows prior account data after an identity change', async () => {
 vi.useFakeTimers(); const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
 const source = { load: vi.fn(async () => current()), send: vi.fn() };
 const { rerender } = render(<RescueCommunication reference={reference} actorUid="citizen" source={source} initiallyOpen />);
 await act(async () => {}); expect(screen.getByText('TEST Volunteer')).toBeInTheDocument();
 visibility.mockReturnValue('hidden'); act(() => document.dispatchEvent(new Event('visibilitychange')));
 await act(async () => vi.advanceTimersByTimeAsync(15000)); expect(source.load).toHaveBeenCalledTimes(1);
 rerender(<RescueCommunication reference={reference} actorUid={undefined} source={source} initiallyOpen />);
 expect(screen.queryByText('TEST Volunteer')).toBeNull();
});
it('shows an honest unavailable state rather than a fabricated chat on denial', async () => {
 render(<RescueCommunication reference={reference} actorUid="citizen" source={{ load: async () => { throw Error('denied'); }, send: vi.fn() }} initiallyOpen />);
 expect(await screen.findByText(/Conversation unavailable/)).toBeInTheDocument();
 expect(screen.queryByRole('textbox')).toBeNull();
});

it('recovers a pending send after polling failure and retry without changing its message key', async () => {
 vi.useFakeTimers(); vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 let finish!: (value: Awaited<ReturnType<ConversationSource['send']>>) => void;
 const source = { load: vi.fn().mockResolvedValueOnce(current()).mockRejectedValueOnce(Error('offline')).mockResolvedValue(current()), send: vi.fn<ConversationSource['send']>().mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;})).mockImplementation(async(_,__,text)=>({id:'TEST-message',senderRole:'citizen',text,at:'2026-11-22T00:00:00Z'})) };
 render(<RescueCommunication reference={reference} actorUid="citizen" source={source} initiallyOpen />);
 await act(async()=>{});
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'TEST retry'}}); fireEvent.click(screen.getByRole('button',{name:'Send message'}));
 await act(async()=>vi.advanceTimersByTimeAsync(5000));
 fireEvent.click(screen.getByRole('button',{name:'Retry conversation'})); await act(async()=>{});
 expect(screen.getByRole('textbox')).toHaveValue('TEST retry'); expect(screen.getByRole('button',{name:'Send message'})).toBeEnabled();
 fireEvent.click(screen.getByRole('button',{name:'Send message'})); await act(async()=>{});
 expect(source.send.mock.calls[0][1]).toBe(source.send.mock.calls[1][1]);
 await act(async()=>finish({id:'TEST-message',senderRole:'citizen',text:'TEST retry',at:'2026-11-22T00:00:00Z'}));
});

it('keeps an acknowledged message when an older in-flight poll finishes afterwards', async () => {
 vi.useFakeTimers(); vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 let finishPoll!: (value: Conversation) => void;
 const saved = { id:'TEST-acknowledged', senderRole:'citizen' as const, text:'TEST ONLY acknowledged', at:'2026-11-23T00:00:00Z' };
 const source = { load: vi.fn<ConversationSource['load']>().mockResolvedValueOnce(current()).mockImplementationOnce(()=>new Promise(resolve=>{finishPoll=resolve;})).mockResolvedValue({ ...current(), messages:[saved] }), send: vi.fn<ConversationSource['send']>().mockResolvedValue(saved) };
 render(<RescueCommunication reference={reference} actorUid="citizen" source={source} initiallyOpen />);
 await act(async()=>{});
 await act(async()=>vi.advanceTimersByTimeAsync(5000));
 fireEvent.change(screen.getByRole('textbox'),{target:{value:saved.text}}); fireEvent.click(screen.getByRole('button',{name:'Send message'}));
 await act(async()=>{});
 expect(screen.getByText(saved.text,{selector:'p'})).toBeInTheDocument();
 await act(async()=>finishPoll({ ...current(), status:'completed', canSend:false, partner:{ name:'TEST Volunteer', phone:null } }));
 expect(screen.getByText(saved.text,{selector:'p'})).toBeInTheDocument();
 expect(screen.getByText('Read-only after completion.')).toBeInTheDocument();
 expect(screen.queryByRole('textbox')).toBeNull(); expect(screen.queryByRole('link',{name:/Call/})).toBeNull();
 await act(async()=>vi.advanceTimersByTimeAsync(5000));
 expect(source.load).toHaveBeenCalledTimes(3);
 expect(screen.getByText(saved.text,{selector:'p'})).toBeInTheDocument();
});

it('does not overlap slow polls on reconnect and ignores late data from a previous account', async () => {
 vi.useFakeTimers(); vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');
 let finishOld!: (value: Conversation) => void;
 const source = { load:vi.fn<ConversationSource['load']>().mockImplementationOnce(()=>new Promise(resolve=>{finishOld=resolve;})).mockResolvedValue({ ...current(), partner:{name:'TEST new partner',phone:null} }), send:vi.fn() };
 const { rerender } = render(<RescueCommunication reference={reference} actorUid="TEST old account" source={source} initiallyOpen />);
 act(()=>{ window.dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); });
 await act(async()=>vi.advanceTimersByTimeAsync(15000));
 expect(source.load).toHaveBeenCalledTimes(1);
 rerender(<RescueCommunication reference={reference} actorUid="TEST new account" source={source} initiallyOpen />);
 await act(async()=>{});
 expect(screen.getByText('TEST new partner')).toBeInTheDocument();
 await act(async()=>finishOld(current()));
 expect(screen.queryByText('TEST Volunteer')).toBeNull();
 expect(screen.getByText('TEST new partner')).toBeInTheDocument();
 expect(source.load.mock.calls[0][1].signal.aborted).toBe(true);
});
