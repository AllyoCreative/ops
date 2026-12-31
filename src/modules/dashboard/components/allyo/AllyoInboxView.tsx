import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Building2, FolderKanban, MessageSquare, RefreshCw, Search, Send } from 'lucide-react';
import { allyoService, type OpsInboxMessage, type OpsInboxParticipant, type OpsInboxThread } from '../../../../services/allyoService';
import { socketService } from '../../../../services/socketService';
import { useToast } from '../../../../context/ToastContext';
import { ALLYO_BORDER, AllyoPageHeader } from './AllyoUI';

const formatTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
};

const statusPillClass = (status?: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('altera')) return 'bg-amber-100 text-amber-800';
    if (s.includes('revis')) return 'bg-blue-100 text-blue-800';
    if (s.includes('conclu')) return 'bg-zinc-200 text-zinc-600';
    if (s.includes('andamento')) return 'bg-emerald-100 text-emerald-800';
    return 'bg-zinc-100 text-zinc-600';
};

const AVATAR_TONES = [
    { bg: '#fde8e8', fg: '#9b1c1c' },
    { bg: '#e6f4ea', fg: '#1b4332' },
    { bg: '#e8eefc', fg: '#1e3a8a' },
    { bg: '#fef3c7', fg: '#92400e' },
    { bg: '#f3e8ff', fg: '#6b21a8' },
];

const COMPANY_TONES = [
    { bg: '#e8f1ec', fg: '#1b382f' },
    { bg: '#ebeefa', fg: '#273c75' },
    { bg: '#f7ece4', fg: '#6e3f1d' },
    { bg: '#f1eaf7', fg: '#4c2870' },
    { bg: '#e7f2f5', fg: '#1d4e5f' },
];

const isLogoImageUrl = (val?: string | null) =>
    Boolean(val && (/^https?:\/\//i.test(val) || val.startsWith('/') || val.startsWith('data:image/')));

const CompanyLogoBadge: React.FC<{
    name: string;
    logo?: string | null;
    size?: 'sm' | 'md';
    inverted?: boolean;
}> = ({ name, logo, size = 'md', inverted = false }) => {
    const dim = size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-9 w-9 text-xs';
    const hash = Array.from(name || 'A').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const tone = COMPANY_TONES[hash % COMPANY_TONES.length];
    const initials = (name || 'AL')
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    if (isLogoImageUrl(logo)) {
        return (
            <span
                className={`inline-flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-full border ${
                    inverted ? 'border-white/20 bg-white' : 'border-zinc-200/90 bg-white'
                }`}
            >
                <img src={logo!} alt={name} className="h-full w-full object-cover" />
            </span>
        );
    }

    return (
        <span
            style={inverted ? { background: 'rgba(255,255,255,0.16)', color: '#ffffff' } : { background: tone.bg, color: tone.fg }}
            className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full font-semibold tracking-tight`}
        >
            {initials}
        </span>
    );
};

const OpsAvatarStack: React.FC<{ participants?: OpsInboxParticipant[] }> = ({ participants = [] }) => {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    if (!participants.length) return null;
    const visible = participants.slice(0, 5);
    const overflow = participants.length - visible.length;
    const hovered = hoveredIdx != null ? visible[hoveredIdx] : null;
    const hoveredTone = hoveredIdx != null ? AVATAR_TONES[hoveredIdx % AVATAR_TONES.length] : AVATAR_TONES[0];
    const localTime = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date());

    return (
        <div className="relative inline-flex shrink-0 items-center" onMouseLeave={() => setHoveredIdx(null)}>
            <div className="inline-flex items-center">
                {visible.map((p, idx) => {
                    const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    const active = hoveredIdx === idx;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onFocus={() => setHoveredIdx(idx)}
                            onBlur={() => setHoveredIdx(null)}
                            aria-label={p.name}
                            style={{
                                marginLeft: idx === 0 ? 0 : -7,
                                zIndex: active ? 20 : visible.length - idx,
                                background: tone.bg,
                                color: tone.fg,
                            }}
                            className={`relative inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white text-[10px] font-semibold transition-transform ${
                                active ? '-translate-y-0.5 scale-105 shadow-md' : ''
                            }`}
                        >
                            {p.avatarUrl ? (
                                <img src={p.avatarUrl} alt={p.name} className="h-full w-full object-cover" />
                            ) : (
                                (p.initials || p.name.slice(0, 2)).toUpperCase()
                            )}
                        </button>
                    );
                })}
                {overflow > 0 && (
                    <span
                        style={{ marginLeft: -7 }}
                        className="relative z-0 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-zinc-100 text-[10px] font-semibold text-zinc-600"
                    >
                        +{overflow}
                    </span>
                )}
            </div>

            {hovered && (
                <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-[calc(100%+10px)] z-50 flex min-w-[268px] max-w-[320px] items-center gap-4 rounded-[18px] border border-zinc-200/80 bg-white px-5 py-4 shadow-[0_14px_36px_rgba(15,23,42,0.14)]"
                >
                    <div
                        style={{ background: hoveredTone.bg, color: hoveredTone.fg }}
                        className="flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-semibold"
                    >
                        {hovered.avatarUrl ? (
                            <img src={hovered.avatarUrl} alt={hovered.name} className="h-full w-full object-cover" />
                        ) : (
                            (hovered.initials || hovered.name.slice(0, 2)).toUpperCase()
                        )}
                    </div>
                    <div className="min-w-0">
                        <strong className="block truncate text-[15px] font-semibold text-zinc-900">{hovered.name}</strong>
                        <span className="mt-0.5 block text-xs text-zinc-600">{hovered.role || 'Equipe Allyo'}</span>
                        <span className="mt-0.5 block text-[11.5px] text-zinc-400">{localTime} horário local</span>
                    </div>
                </div>
            )}
        </div>
    );
};

const AllyoInboxView: React.FC = () => {
    const { addToast } = useToast();
    const [clientChannels, setClientChannels] = useState<OpsInboxThread[]>([]);
    const [projectThreads, setProjectThreads] = useState<OpsInboxThread[]>([]);
    const [completedCount, setCompletedCount] = useState(0);
    const [showCompleted, setShowCompleted] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [messages, setMessages] = useState<OpsInboxMessage[]>([]);
    const [search, setSearch] = useState('');
    const [draft, setDraft] = useState('');
    const [loadingThreads, setLoadingThreads] = useState(true);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const [sending, setSending] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = chatEndRef.current?.parentElement?.parentElement;
        if (container) {
            container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
        }
    }, [messages.length, selectedId]);

    const loadThreads = useCallback(async () => {
        try {
            const res = await allyoService.getInboxThreads({ includeCompleted: showCompleted });
            const clients = res.clientChannels || (res.threads || []).filter((t) => t.sourceType === 'client' || t.kind === 'account');
            const projects = res.projectThreads || (res.threads || []).filter((t) => t.sourceType === 'project' || t.kind === 'project');
            setClientChannels(clients);
            setProjectThreads(projects);
            setCompletedCount(res.completedProjectsCount || 0);
            const all = [...projects, ...clients];
            setSelectedId((curr) => (curr && all.some((item) => item.id === curr) ? curr : all[0]?.id || null));
        } catch {
            addToast({ type: 'error', title: 'Erro ao carregar Inbox', message: 'Não foi possível buscar as conversas.' });
        } finally {
            setLoadingThreads(false);
        }
    }, [addToast, showCompleted]);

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
        else setMessages([]);
    }, [selectedId, loadMessages]);

    useEffect(() => {
        const handleRealtime = () => {
            void loadThreads();
            if (selectedId) void loadMessages(selectedId);
        };
        socketService.on('INBOX_MESSAGE_SENT', handleRealtime);
        socketService.on('MESSAGE_SENT', handleRealtime);
        socketService.on('STATUS_UPDATED', handleRealtime);
        return () => {
            socketService.off('INBOX_MESSAGE_SENT', handleRealtime);
            socketService.off('MESSAGE_SENT', handleRealtime);
            socketService.off('STATUS_UPDATED', handleRealtime);
        };
    }, [loadMessages, loadThreads, selectedId]);

    const matchesQuery = useCallback((t: OpsInboxThread) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            t.title.toLowerCase().includes(q) ||
            t.workspaceName.toLowerCase().includes(q) ||
            (t.subtitle || '').toLowerCase().includes(q) ||
            (t.lastMessage?.text || '').toLowerCase().includes(q)
        );
    }, [search]);

    const filteredClients = useMemo(() => clientChannels.filter(matchesQuery), [clientChannels, matchesQuery]);
    const filteredProjects = useMemo(() => projectThreads.filter(matchesQuery), [projectThreads, matchesQuery]);

    const selectedThread = useMemo(
        () => [...projectThreads, ...clientChannels].find((t) => t.id === selectedId) || null,
        [clientChannels, projectThreads, selectedId],
    );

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

    const renderThreadRow = (t: OpsInboxThread) => {
        const active = t.id === selectedId;
        const isProject = t.sourceType === 'project' || t.kind === 'project';
        return (
            <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                    active ? 'bg-[#1b382f] text-white' : 'hover:bg-zinc-100/80 text-zinc-900'
                }`}
            >
                <CompanyLogoBadge name={t.workspaceName} logo={t.workspaceLogo} size="md" inverted={active} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <strong className={`truncate text-[13px] font-semibold ${active ? 'text-white' : 'text-zinc-900'}`}>
                            {isProject ? t.title : t.workspaceName}
                        </strong>
                        <span className={`shrink-0 text-[10.5px] ${active ? 'text-white/65' : 'text-zinc-400'}`}>
                            {formatTime(t.updatedAt)}
                        </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className={`truncate text-[11.5px] ${active ? 'text-emerald-200/90' : 'text-zinc-500'}`}>
                            {isProject ? t.workspaceName : 'Canal direto com a equipe'}
                        </span>
                        {isProject && t.status && (
                            <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    active ? 'bg-white/15 text-zinc-100' : statusPillClass(t.status)
                                }`}
                            >
                                {t.status}
                            </span>
                        )}
                    </div>
                    {t.lastMessage ? (
                        <p className={`mt-1 line-clamp-1 text-[11.5px] ${active ? 'text-white/75' : 'text-zinc-500'}`}>
                            {t.lastMessage.authorName}: {t.lastMessage.text}
                        </p>
                    ) : (
                        <p className={`mt-1 text-[11.5px] ${active ? 'text-white/55' : 'text-zinc-400'}`}>
                            {isProject ? 'Nenhuma mensagem ainda' : 'Pronto para conversar'}
                        </p>
                    )}
                </div>
            </button>
        );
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

            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[336px_minmax(0,1fr)]">
                <aside className={`flex min-h-0 flex-col border-r ${ALLYO_BORDER} bg-[#fafbfa]`}>
                    <div className="space-y-2 border-b border-zinc-200 p-3">
                        <label className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5">
                            <Search size={14} className="text-zinc-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar cliente ou projeto..."
                                className="w-full bg-transparent text-xs outline-none"
                            />
                        </label>
                        <div className="flex items-center justify-between gap-1.5">
                            <button
                                type="button"
                                onClick={() => setShowCompleted(false)}
                                className={`flex-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                                    !showCompleted ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100'
                                }`}
                            >
                                Ativos
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowCompleted(true)}
                                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                                    showCompleted ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100'
                                }`}
                            >
                                <Archive size={11} /> Encerrados {completedCount > 0 ? `(${completedCount})` : ''}
                            </button>
                        </div>
                    </div>

                    <div className="custom-scrollbar flex-1 overflow-y-auto">
                        {loadingThreads ? (
                            <p className="p-4 text-xs text-zinc-500">Carregando conversas...</p>
                        ) : filteredClients.length === 0 && filteredProjects.length === 0 ? (
                            <div className="p-6 text-center text-xs text-zinc-500">
                                <MessageSquare size={20} className="mx-auto mb-2 text-zinc-400" />
                                Nenhuma conversa ativa encontrada.
                            </div>
                        ) : (
                            <>
                                {filteredClients.length > 0 && (
                                    <div>
                                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200/70 bg-[#f5f6f4] px-4 py-2 text-[11.5px] font-medium text-zinc-500">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Building2 size={12} /> Clientes
                                            </span>
                                            <span className="text-[11px] text-zinc-400">{filteredClients.length}</span>
                                        </div>
                                        <div className="divide-y divide-zinc-100">
                                            {filteredClients.map(renderThreadRow)}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <div className="sticky top-0 z-10 flex items-center justify-between border-y border-zinc-200/70 bg-[#f5f6f4] px-4 py-2 text-[11.5px] font-medium text-zinc-500">
                                        <span className="inline-flex items-center gap-1.5">
                                            <FolderKanban size={12} /> {showCompleted ? 'Projetos' : 'Projetos em aberto'}
                                        </span>
                                        <span className="text-[11px] text-zinc-400">{filteredProjects.length}</span>
                                    </div>
                                    {filteredProjects.length === 0 ? (
                                        <p className="px-4 py-4 text-[11.5px] text-zinc-400">
                                            Nenhum projeto em aberto no momento. Projetos concluídos ficam salvos na aba Mensagens de cada tarefa.
                                        </p>
                                    ) : (
                                        <div className="divide-y divide-zinc-100">
                                            {filteredProjects.map(renderThreadRow)}
                                        </div>
                                    )}
                                </div>
                            </>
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
                            <header className="relative z-20 flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3.5">
                                <div className="flex min-w-0 items-center gap-3">
                                    <CompanyLogoBadge name={selectedThread.workspaceName} logo={selectedThread.workspaceLogo} size="md" />
                                    <div className="min-w-0">
                                        <h3 className="truncate text-[14px] font-semibold text-zinc-900">
                                            {selectedThread.sourceType === 'project' ? selectedThread.title : selectedThread.workspaceName}
                                        </h3>
                                        <span className="block truncate text-[11.5px] text-zinc-500">
                                            {selectedThread.sourceType === 'project'
                                                ? selectedThread.workspaceName
                                                : 'Canal direto com a equipe'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                    <OpsAvatarStack participants={selectedThread.participants} />
                                    {selectedThread.sourceType === 'project' && selectedThread.status && (
                                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusPillClass(selectedThread.status)}`}>
                                            {selectedThread.status}
                                        </span>
                                    )}
                                </div>
                            </header>

                            <div className="custom-scrollbar flex-1 overflow-y-auto bg-[#f7f8f6] px-6 py-5">
                                <div className="mx-auto flex w-full max-w-[780px] flex-col gap-3.5">
                                    {loadingMsgs ? (
                                        <p className="py-8 text-center text-xs text-zinc-500">Carregando mensagens...</p>
                                    ) : messages.length === 0 ? (
                                        <p className="py-8 text-center text-xs text-zinc-400">Nenhuma mensagem nesta conversa ainda.</p>
                                    ) : (
                                        messages.map((msg) => {
                                            const isTeam = msg.isTeam !== undefined
                                                ? Boolean(msg.isTeam)
                                                : !(msg.authorRole || '').toLowerCase().includes('cliente');
                                            return (
                                                <div key={msg.id} className={`flex flex-col ${isTeam ? 'items-end' : 'items-start'}`}>
                                                    <div className={`mb-1 flex items-center gap-2 ${isTeam ? 'flex-row-reverse' : ''}`}>
                                                        {!isTeam && (
                                                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-900">
                                                                {msg.initials || 'CL'}
                                                            </span>
                                                        )}
                                                        <strong className="text-[11.5px] font-semibold text-zinc-800">{msg.authorName}</strong>
                                                        {msg.authorRole && (
                                                            <span className="text-[10.5px] text-zinc-400">{msg.authorRole}</span>
                                                        )}
                                                        <span className="text-[10.5px] text-zinc-400">· {formatTime(msg.createdAt)}</span>
                                                    </div>
                                                    <div
                                                        className={`max-w-[72%] whitespace-pre-wrap px-4 py-2.5 text-[13px] leading-relaxed ${
                                                            isTeam
                                                                ? 'rounded-2xl rounded-br-sm bg-[#1b382f] text-white shadow-2xs'
                                                                : 'rounded-2xl rounded-bl-sm border border-zinc-200/90 bg-white text-zinc-800 shadow-2xs'
                                                        }`}
                                                    >
                                                        {msg.text}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                    <div ref={chatEndRef} />
                                </div>
                            </div>

                            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-zinc-200 p-4 bg-white">
                                <input
                                    value={draft}
                                    onChange={(e) => setDraft(e.target.value)}
                                    placeholder={
                                        selectedThread.sourceType === 'project'
                                            ? `Responder no projeto ${selectedThread.title}...`
                                            : `Responder no canal direto de ${selectedThread.workspaceName}...`
                                    }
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
