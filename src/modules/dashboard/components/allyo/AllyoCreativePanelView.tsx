import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    CheckCircle2,
    Clock3,
    ExternalLink,
    FileText,
    Film,
    Layers3,
    Palette,
    Search,
    UserRound,
} from 'lucide-react';
import Modal from '../../../../components/common/Modal';
import { ALLYO_BORDER, AllyoPageHeader, FilterSelect, numericTaskId } from './AllyoUI';
import { CreativeGridSkeleton } from './AllyoSkeletons';
import { allyoService } from '../../../../services/allyoService';
import { isOperationalSupportOrManagement } from './allyoUserPresentation';

type AssetKind = 'image' | 'video' | 'pdf';

interface CreativeAsset {
    id: string;
    taskId: string;
    taskPublicId: string;
    taskName: string;
    designName: string;
    projectName: string;
    client: string;
    designer: string;
    designerAvatar?: string | null;
    specialty: string;
    versions: number;
    versionLabel: string;
    approved: boolean;
    approvedVersion: number;
    deliveredAt: string;
    deliveredAtTs: number;
    format: string;
    kind: AssetKind;
    imageUrl: string | null;
    fileUrl: string;
}

const detectAssetKind = (design: any): AssetKind | null => {
    const url = String(design.thumbnailUrl || design.fileUrl || '').trim();
    if (!url) return null;
    const ct = String(design.contentType || '').toLowerCase();
    const probe = url.toLowerCase().split('?')[0];
    if (ct.startsWith('text/')) return null;
    if (ct.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|svg)$/.test(probe)) return 'image';
    if (ct.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/.test(probe)) return 'video';
    if (ct === 'application/pdf' || /\.pdf$/.test(probe)) return 'pdf';
    // Fallback: if thumbnailUrl exists, treat as image
    if (design.thumbnailUrl) return 'image';
    return null;
};

const formatLabelForKind = (kind: AssetKind, specialty: string) => {
    if (kind === 'video') return `${specialty} • Vídeo`;
    if (kind === 'pdf') return `${specialty} • PDF`;
    return `${specialty} • Imagem`;
};

const AllyoCreativePanelView = () => {
    const [, setSearchParams] = useSearchParams();
    const [client, setClient] = useState('Todos');
    const [specialty, setSpecialty] = useState('Todos');
    const [approvalFilter, setApprovalFilter] = useState('Todos');
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<CreativeAsset | null>(null);
    const [creatives, setCreatives] = useState<CreativeAsset[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        allyoService.getDemands()
            .then((res) => {
                if (!active) return;
                if (res && Array.isArray(res.demands)) {
                    const list: CreativeAsset[] = [];
                    res.demands.forEach((d) => {
                        if (!Array.isArray(d.designs) || d.designs.length === 0) return;

                        const versionCountByTask = new Map<string, Set<number>>();
                        d.designs.forEach((design) => {
                            const key = design.taskId || d.id;
                            const match = String(design.version || '1').match(/\d+/);
                            const num = match ? Math.max(1, Number(match[0])) : 1;
                            const set = versionCountByTask.get(key) || new Set<number>();
                            set.add(num);
                            versionCountByTask.set(key, set);
                        });

                        d.designs.forEach((design: any) => {
                            const kind = detectAssetKind(design);
                            const fileUrl = String(design.fileUrl || design.thumbnailUrl || '').trim();
                            if (!kind || !fileUrl) return;

                            const relatedTask =
                                d.tasksList?.find((task) => task.id === design.taskId || task.publicId === design.taskId) ||
                                d.tasksList?.[0];

                            const members = Array.isArray(relatedTask?.members) ? relatedTask.members : [];
                            const responsibleMember = members.find(
                                (m: any) => String(m?.role || '').toUpperCase() === 'RESPONSIBLE' && !isOperationalSupportOrManagement(m)
                            );
                            const designerName =
                                responsibleMember?.name ||
                                relatedTask?.assignee ||
                                (Array.isArray(d.team) ? d.team[0] : '') ||
                                'Equipe Allyo';

                            const key = design.taskId || d.id;
                            const distinctVersions = versionCountByTask.get(key)?.size || 1;
                            const versionNumMatch = String(design.version || '1').match(/\d+/);
                            const currentVersionNum = versionNumMatch ? Math.max(1, Number(versionNumMatch[0])) : 1;
                            const createdDate = new Date(design.createdAt || d.updatedAt || Date.now());
                            const spec = relatedTask?.team || d.service || 'Design';

                            list.push({
                                id: String(design.id),
                                taskId: relatedTask?.id || d.id,
                                taskPublicId: relatedTask?.publicId || numericTaskId(relatedTask?.id || d.id),
                                taskName: relatedTask?.title || d.name,
                                designName: design.name || relatedTask?.title || d.name,
                                projectName: d.name,
                                client: d.workspace?.name || 'Cliente Allyo',
                                designer: designerName,
                                designerAvatar: responsibleMember?.avatarUrl || null,
                                specialty: spec,
                                versions: distinctVersions,
                                versionLabel: design.version || `V${currentVersionNum}`,
                                approved: Boolean(design.approved || relatedTask?.status === 'Concluída'),
                                approvedVersion: design.approved ? currentVersionNum : 0,
                                deliveredAt: Number.isNaN(createdDate.getTime()) ? '—' : createdDate.toLocaleDateString('pt-BR'),
                                deliveredAtTs: Number.isNaN(createdDate.getTime()) ? 0 : createdDate.getTime(),
                                format: formatLabelForKind(kind, spec),
                                kind,
                                imageUrl: kind === 'image' ? String(design.thumbnailUrl || fileUrl) : (design.thumbnailUrl || null),
                                fileUrl,
                            });
                        });
                    });

                    list.sort((a, b) => b.deliveredAtTs - a.deliveredAtTs);
                    setCreatives(list);
                }
            })
            .catch((err) => console.warn('[AllyoCreativePanelView] Erro ao carregar criativos:', err))
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => { active = false; };
    }, []);

    const clientsList = useMemo(
        () => Array.from(new Set(creatives.map((c) => c.client).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
        [creatives]
    );

    const specialtiesList = useMemo(
        () => Array.from(new Set(creatives.map((c) => c.specialty).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR')),
        [creatives]
    );

    const visibleCreatives = useMemo(() => {
        const q = query.trim().toLocaleLowerCase('pt-BR');
        return creatives.filter((c) => {
            if (client !== 'Todos' && c.client !== client) return false;
            if (specialty !== 'Todos' && c.specialty !== specialty) return false;
            if (approvalFilter === 'Aprovados' && !c.approved) return false;
            if (approvalFilter === 'Em revisão' && c.approved) return false;
            if (q && ![c.taskName, c.designName, c.projectName, c.client, c.designer, c.taskPublicId].some((v) => String(v || '').toLocaleLowerCase('pt-BR').includes(q))) {
                return false;
            }
            return true;
        });
    }, [creatives, client, specialty, approvalFilter, query]);

    const openTask = (taskId: string) => {
        setSelected(null);
        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('view', 'task-detail');
            next.set('task', taskId);
            return next;
        });
    };

    return (
        <div className="h-full overflow-y-auto bg-white font-sans text-black dark:bg-zinc-950 dark:text-white">
            <AllyoPageHeader title="Painel Criativo" />

            <div className={`relative z-30 flex min-h-[71px] flex-wrap items-center gap-[10px] border-b px-5 py-4 sm:px-[30px] ${ALLYO_BORDER}`}>
                <span className="mr-1 text-sm font-medium">Filtros</span>
                <label className="flex min-h-9 items-center gap-2 rounded-full border border-[#e5e5e5] bg-white px-3 dark:border-zinc-700 dark:bg-zinc-900">
                    <Search size={13} />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        className="w-36 bg-transparent text-xs outline-none"
                        placeholder="Buscar entrega"
                    />
                </label>
                <FilterSelect label="Cliente" value={client} options={clientsList} onChange={setClient} />
                <FilterSelect label="Especialidade" value={specialty} options={specialtiesList} onChange={setSpecialty} />
                <FilterSelect label="Status" value={approvalFilter} options={['Aprovados', 'Em revisão']} onChange={setApprovalFilter} />
                <span className="ml-auto text-[11px] font-medium text-[#8a8a8a]">
                    {isLoading ? 'Carregando...' : `${visibleCreatives.length} ${visibleCreatives.length === 1 ? 'design entregue' : 'designs entregues'}`}
                </span>
            </div>

            <main className="p-5 sm:p-[30px]">
                {isLoading ? (
                    <CreativeGridSkeleton count={10} />
                ) : visibleCreatives.length > 0 && (
                    <div className="grid grid-cols-1 gap-[12px] min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                        {visibleCreatives.map((creative) => (
                            <CreativeCard key={creative.id} creative={creative} onClick={() => setSelected(creative)} />
                        ))}
                    </div>
                )}

                {!isLoading && visibleCreatives.length === 0 && (
                    <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                        <strong className="text-sm font-semibold">Nenhum design encontrado</strong>
                        <span className="mt-2 text-xs text-[#7f7f7f]">As entregas visuais enviadas para os clientes aparecerão aqui.</span>
                    </div>
                )}
            </main>

            <CreativeDetailsModal
                creative={selected}
                onClose={() => setSelected(null)}
                onOpenTask={openTask}
            />
        </div>
    );
};

const CreativeCard = ({ creative, onClick }: { creative: CreativeAsset; onClick: () => void }) => {
    const [imgError, setImgError] = useState(false);

    return (
        <button
            type="button"
            onClick={onClick}
            className="group relative aspect-square min-w-0 overflow-hidden rounded-[12px] border border-[#eceee9] bg-[#142320] text-left shadow-sm outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(19,31,21,.16)] focus-visible:ring-2 focus-visible:ring-[#9db669] focus-visible:ring-offset-2 dark:border-zinc-800"
        >
            {creative.kind === 'image' && creative.imageUrl && !imgError ? (
                <img
                    src={creative.imageUrl}
                    alt={creative.designName}
                    loading="lazy"
                    onError={() => setImgError(true)}
                    className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
            ) : creative.kind === 'video' ? (
                <div className="relative flex h-full w-full items-center justify-center bg-[#0f1c19]">
                    <video
                        src={creative.fileUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 h-full w-full object-cover opacity-85"
                    />
                    <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                        <Film size={20} />
                    </span>
                </div>
            ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#f5f7f2] p-5 text-center text-[#3d4a3a] dark:bg-zinc-900 dark:text-zinc-300">
                    <FileText size={28} className="text-[#72894c]" />
                    <span className="line-clamp-2 text-xs font-semibold">{creative.designName}</span>
                    <span className="text-[10px] text-[#7f8778]">{creative.client}</span>
                </div>
            )}

            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

            <span className="absolute right-[10px] top-[10px] rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                {creative.client}
            </span>

            <span className="absolute bottom-[10px] left-[10px] flex h-[28px] max-w-[calc(100%-20px)] items-center gap-[7px] rounded-full bg-white/95 py-1 pl-1 pr-3 shadow-[0_2px_8px_rgba(0,0,0,.18)] backdrop-blur-sm">
                {creative.designerAvatar ? (
                    <img src={creative.designerAvatar} alt="" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#003f35] text-[9px] font-bold text-white">
                        {creative.designer.slice(0, 2).toUpperCase()}
                    </span>
                )}
                <span className="truncate text-[10px] font-semibold text-black">{creative.designer}</span>
            </span>
        </button>
    );
};

const CreativeDetailsModal = ({
    creative,
    onClose,
    onOpenTask,
}: {
    creative: CreativeAsset | null;
    onClose: () => void;
    onOpenTask: (taskId: string) => void;
}) => (
    <Modal isOpen={Boolean(creative)} onClose={onClose} title="Detalhes do criativo" size="xl">
        {creative && (
            <div className="grid gap-6 md:grid-cols-[minmax(280px,1.05fr)_minmax(280px,.95fr)]">
                <div>
                    <div className="overflow-hidden rounded-[14px] bg-[#142320]">
                        {creative.kind === 'video' ? (
                            <video src={creative.fileUrl} controls className="aspect-square w-full bg-black object-contain" />
                        ) : creative.kind === 'image' && creative.imageUrl ? (
                            <img src={creative.imageUrl} alt={creative.designName} className="aspect-square w-full object-contain bg-[#f5f6f3] dark:bg-zinc-900" />
                        ) : (
                            <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 bg-[#f5f7f2] p-6 text-center dark:bg-zinc-900">
                                <FileText size={38} className="text-[#72894c]" />
                                <strong className="text-sm text-black dark:text-white">{creative.designName}</strong>
                                <a
                                    href={creative.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#131f15] px-4 py-2 text-xs font-semibold text-white"
                                >
                                    <ExternalLink size={13} /> Abrir PDF
                                </a>
                            </div>
                        )}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-[#7f7f7f] dark:text-zinc-400">
                        <span>{creative.format} • {creative.versionLabel}</span>
                        <span className={`inline-flex items-center gap-1.5 font-medium ${creative.approved ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                            <CheckCircle2 size={13} /> {creative.approved ? 'Aprovado' : 'Em revisão'}
                        </span>
                    </div>
                </div>

                <div className="flex min-w-0 flex-col justify-between">
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-[.08em] text-[#9db669]">{creative.client}</span>
                        <h2 className="mt-2 font-season text-[26px] font-normal leading-tight text-black dark:text-white">{creative.designName}</h2>
                        <p className="mt-1.5 text-xs text-[#7f7f7f]">{creative.projectName} · Tarefa #{creative.taskPublicId}</p>

                        <div className={`mt-6 grid grid-cols-2 border-y ${ALLYO_BORDER}`}>
                            <Detail icon={<UserRound size={16} />} label="RESPONSÁVEL" value={creative.designer} detail={creative.specialty} />
                            <Detail icon={<Layers3 size={16} />} label="VERSÕES FEITAS" value={`${creative.versions} ${creative.versions === 1 ? 'versão' : 'versões'}`} detail={`Entrega ${creative.versionLabel}`} borderLeft />
                            <Detail icon={<Clock3 size={16} />} label="DATA DE ENVIO" value={creative.deliveredAt} detail="Último registro" />
                            <Detail icon={<Palette size={16} />} label="FORMATO" value={creative.format.split(' • ')[0]} detail={creative.format.split(' • ')[1]} borderLeft />
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => onOpenTask(creative.taskId)}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#131f15] px-5 text-xs font-semibold text-white transition hover:bg-[#233626] dark:bg-[#9db669] dark:text-[#0d1e1d]"
                        >
                            Abrir tarefa
                        </button>
                        <a
                            href={creative.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#e5e5e5] px-4 text-xs font-semibold text-black transition hover:border-[#9db669] dark:border-zinc-700 dark:text-white"
                        >
                            <ExternalLink size={13} /> Abrir arquivo
                        </a>
                    </div>
                </div>
            </div>
        )}
    </Modal>
);

const Detail = ({ icon, label, value, detail, borderLeft = false }: { icon: React.ReactNode; label: string; value: string; detail: string; borderLeft?: boolean }) => (
    <div className={`min-w-0 px-3 py-4 first:pl-0 even:pr-0 ${borderLeft ? 'border-l border-[#e5e5e5] pl-4 dark:border-zinc-800' : ''}`}>
        <span className="flex items-center gap-2 text-[#9db669]">{icon}<span className="text-[9px] font-bold tracking-[.04em] text-[#7f7f7f] dark:text-zinc-500">{label}</span></span>
        <strong className="mt-3 block truncate text-sm font-semibold text-black dark:text-white">{value}</strong>
        <span className="mt-1 block truncate text-[10px] text-[#9f9f9f]">{detail}</span>
    </div>
);

export default AllyoCreativePanelView;
