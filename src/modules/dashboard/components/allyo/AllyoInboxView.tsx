import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Search, Send } from 'lucide-react';
import { allyoService, type OpsInboxMessage, type OpsInboxThread } from '../../../../services/allyoService';
import { socketService } from '../../../../services/socketService';
import { useToast } from '../../../../context/ToastContext';
import { ALLYO_BORDER, AllyoPageHeader } from './AllyoUI';

const formatTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
};

const AllyoInboxView: React.FC = () => {
    const { addToast } = useToast();
    const [threads, setThreads] = useState<OpsInboxThread[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [messages, setMessages] = useState<OpsInboxMessage[]>([]);
    const [search, setSearch] = useState('');
    const [draft, setDraft] = useState('');
    const [loadingThreads, setLoadingThreads] = useState(true);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [sending, setSending] = useState(false);

    const loadThreads = useCallback(async () => {
        try {
            const res = await allyoService.getInboxThreads();
            setThreads(res.threads || []);
            if (!selectedId && res.threads?.length) {
                setSelectedId(res.threads[0].id);
            }
        } catch {
            addToast({ type: 'error', title: 'Erro ao carregar Inbox', message: 'Não foi possível buscar as conversas.' });
        } finally {
            setLoadingThreads(false);
        }
    }, [addToast, selectedId]);

    const loadMessages = useCallback(async (threadId: string) => {
        setLoadingMsgs(true);
        try {
            const res = await allyoService.getInboxMessages(threadId);
            setMessages(res.messages || []);
        } catch {
            addToast({ type: 'error', title: 'Erro ao carregar mensagens' });
        } finally {
            setLoadingMsgs(false);
        }
    }, [addToast]);

    useEffect(() => {
        void loadThreads();
    }, [loadThreads]);

    useEffect(() => {
        if (selectedId) void loadMessages(selectedId);
    }, [selectedId, loadMessages]);

    useEffect(() => {
        const handleRealtime = () => {
            void loadThreads();
            if (selectedId) void loadMessages(selectedId);
        };
        socketService.on('INBOX_MESSAGE_SENT', handleRealtime);
        return () => socketService.off('INBOX_MESSAGE_SENT', handleRealtime);
    }, [loadMessages, loadThreads, selectedId]);

    const filteredThreads = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return threads;
        return threads.filter(
            (t) =>
                t.title.toLowerCase().includes(q) ||
                t.workspaceName.toLowerCase().includes(q) ||
                (t.lastMessage?.text || '').toLowerCase().includes(q),
        );
    }, [search, threads]);

    const selectedThread = threads.find((t) => t.id === selectedId) || null;

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedId || !draft.trim() || sending) return;
        setSending(true);
        try {
            const created = await allyoService.sendInboxMessage(selectedId, draft.trim());
            setMessages((curr) => (curr.some((m) => m.id === created.id) ? curr : [...curr, created]));
            setDraft('');
            void loadThreads();
        } catch {
            addToast({ type: 'error', title: 'Não foi possível enviar a mensagem.' });
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="flex h-full flex-col bg-white dark:bg-zinc-950">
            <AllyoPageHeader
                title="Inbox de Clientes"
                actions={
                    <button
                        type="button"
                        onClick={() => void loadThreads()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                        <RefreshCw size={13} /> Atualizar
                    </button>
                }
            />

            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)]">
                <aside className={`flex min-h-0 flex-col border-r ${ALLYO_BORDER} bg-[#fafbfa]`}>
                    <div className="border-b border-zinc-200 p-3">
                        <label className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5">
                            <Search size={14} className="text-zinc-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar cliente ou conversa..."
                                className="w-full bg-transparent text-xs outline-none"
                            />
                        </label>
                    </div>

                    <div className="custom-scrollbar flex-1 overflow-y-auto divide-y divide-zinc-100">
                        {loadingThreads ? (
                            <p className="p-4 text-xs text-zinc-500">Carregando conversas...</p>
                        ) : filteredThreads.length === 0 ? (
                            <div className="p-6 text-center text-xs text-zinc-500">
                                <MessageSquare size={20} className="mx-auto mb-2 text-zinc-400" />
                                Nenhuma conversa de cliente encontrada.
                            </div>
                        ) : (
                            filteredThreads.map((t) => {
                                const active = t.id === selectedId;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setSelectedId(t.id)}
                                        className={`w-full px-4 py-3 text-left transition ${
                                            active ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-100 text-zinc-900'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`text-[11px] font-semibold uppercase tracking-wide ${active ? 'text-zinc-300' : 'text-emerald-700'}`}>
                                                {t.workspaceName}
                                            </span>
                                            <span className={`text-[10px] ${active ? 'text-zinc-400' : 'text-zinc-400'}`}>
                                                {formatTime(t.updatedAt)}
                                            </span>
                                        </div>
                                        <strong className="mt-0.5 block truncate text-xs font-semibold">{t.title}</strong>
                                        {t.lastMessage && (
                                            <p className={`mt-1 line-clamp-2 text-[11px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                                                {t.lastMessage.authorName}: {t.lastMessage.text}
                                            </p>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </aside>

                <section className="flex min-h-0 flex-col">
                    {!selectedThread ? (
                        <div className="flex flex-1 items-center justify-center text-xs text-zinc-500">
                            Selecione uma conversa para responder ao cliente.
                        </div>
                    ) : (
                        <>
                            <header className="border-b border-zinc-200 px-5 py-3.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                                    {selectedThread.workspaceName}
                                </span>
                                <h3 className="text-sm font-semibold text-zinc-900">{selectedThread.title}</h3>
                            </header>

                            <div className="custom-scrollbar flex-1 overflow-y-auto space-y-3 p-5 bg-zinc-50/40">
                                {loadingMsgs ? (
                                    <p className="text-xs text-zinc-500">Carregando mensagens...</p>
                                ) : messages.length === 0 ? (
                                    <p className="text-xs text-zinc-500">Nenhuma mensagem nesta conversa ainda.</p>
                                ) : (
                                    messages.map((msg) => (
                                        <div key={msg.id} className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs">
                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold text-white">
                                                        {msg.initials || 'AL'}
                                                    </span>
                                                    <strong className="text-xs font-semibold text-zinc-900">{msg.authorName}</strong>
                                                    <span className="text-[11px] text-zinc-400">{msg.authorRole}</span>
                                                </div>
                                                <span className="text-[11px] text-zinc-400">{formatTime(msg.createdAt)}</span>
                                            </div>
                                            <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-700">{msg.text}</p>
                                        </div>
                                    ))
                                )}
                            </div>

                            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-zinc-200 p-4 bg-white">
                                <input
                                    value={draft}
                                    onChange={(e) => setDraft(e.target.value)}
                                    placeholder={`Responder para ${selectedThread.workspaceName}...`}
                                    className="flex-1 h-10 rounded-xl border border-zinc-300 px-3.5 text-xs focus:outline-none focus:border-zinc-900"
                                    disabled={sending}
                                />
                                <button
                                    type="submit"
                                    disabled={sending || !draft.trim()}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                                >
                                    <Send size={13} /> Enviar
                                </button>
                            </form>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
};

export default AllyoInboxView;
