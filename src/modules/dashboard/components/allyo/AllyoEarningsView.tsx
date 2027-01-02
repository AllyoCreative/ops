import { useEffect, useMemo, useState } from 'react';
import {
    ArrowUpCircle,
    Check,
    Clock,
    Download,
    FileSearch,
    Lock,
    RotateCw,
    Zap,
} from 'lucide-react';
import Modal from '../../../../components/common/Modal';
import { ALLYO_BORDER, AllyoPageHeader, FilterSelect } from './AllyoUI';
import { EarningsTableSkeleton } from './AllyoSkeletons';
import { allyoService, type AllyoDemand, type EarningsRulesConfig, type EarningsTier } from '../../../../services/allyoService';
import { normalizeAllyoTaskStatus, payableTaskIdsAfterStackClosure } from './allyoOperationalPolicy';
import { useAuth } from '../../../../context/AuthContext';
import { isArtDirectorUser, isEarningsEligibleUser, isOperationalSupportOrManagement, normalizeAllyoPerson } from './allyoUserPresentation';

interface DeliveryRow {
    id: string;
    title: string;
    projectName: string;
    approvedAt: string;
    approvedDateTime: string;
    monthKey: string;
    monthLabel: string;
    versions: number;
    credits: number;
    baseCredits: number;
    boosters: number;
    boosterCredits: number;
    boosterHoursSaved: number;
    statusReason?: string;
}

export const DEFAULT_EARNINGS_RULES: EarningsRulesConfig = {
    artDirector: {
        label: 'Diretor de Arte',
        tiers: [
            { minCredits: 0, maxCredits: 69.99, ratePerCredit: 50, fixedAmount: null, label: '<70 créditos aprovados' },
            { minCredits: 70, maxCredits: 71, ratePerCredit: 0, fixedAmount: 4000, label: '70–71 créditos aprovados' },
            { minCredits: 71.01, maxCredits: null, ratePerCredit: 70, fixedAmount: null, label: '>71 créditos aprovados' },
        ],
    },
    creative: {
        label: 'Demais Criativos (Copy, Designer, Motion, Vídeo, Web, Locução)',
        tiers: [
            { minCredits: 0, maxCredits: 29.99, ratePerCredit: 40, fixedAmount: null, label: '<30 créditos aprovados' },
            { minCredits: 30, maxCredits: 75, ratePerCredit: 50, fixedAmount: null, label: '30–75 créditos aprovados' },
            { minCredits: 75.01, maxCredits: null, ratePerCredit: 60, fixedAmount: null, label: '>75 créditos aprovados' },
        ],
    },
};

export function findActiveTier(credits: number, tiers: EarningsTier[]): EarningsTier | null {
    if (!tiers.length) return null;
    for (const tier of tiers) {
        const minOk = credits >= tier.minCredits;
        const maxOk = tier.maxCredits === null || credits <= tier.maxCredits;
        if (minOk && maxOk) return tier;
    }
    return tiers[tiers.length - 1];
}

export function calculateProgressiveEarnings(credits: number, tiers: EarningsTier[]): { amount: number; activeTier: EarningsTier | null; nextTier: EarningsTier | null } {
    const activeTier = findActiveTier(credits, tiers);
    const activeIdx = activeTier ? tiers.indexOf(activeTier) : -1;
    const nextTier = activeIdx >= 0 && activeIdx < tiers.length - 1 ? tiers[activeIdx + 1] : null;
    if (credits <= 0 || !activeTier) {
        return { amount: 0, activeTier, nextTier };
    }
    if (activeTier.fixedAmount !== null && activeTier.fixedAmount !== undefined && activeTier.fixedAmount > 0) {
        return { amount: activeTier.fixedAmount, activeTier, nextTier };
    }
    return { amount: Math.round(credits * activeTier.ratePerCredit * 100) / 100, activeTier, nextTier };
}

export function isTaskAssignedToUser(
    task: NonNullable<AllyoDemand['tasksList']>[number],
    user: { id?: string; name?: string | null },
): boolean {
    const matchesMember = (m?: { userId?: string; name?: string } | null) => {
        if (!m) return false;
        if (user.id && m.userId && m.userId === user.id) return true;
        if (user.name && m.name && normalizeAllyoPerson(m.name) === normalizeAllyoPerson(user.name)) return true;
        return false;
    };

    const members = (task as any).members as Array<{ userId?: string; name?: string; role?: string; jobTitle?: string | null; category?: string | null }> | undefined;
    if (Array.isArray(members) && members.length > 0) {
        const responsible = members.find((m) => m.role === 'RESPONSIBLE');
        if (responsible) {
            if (matchesMember(responsible)) return true;
            // Se o slot principal ainda estiver com alguém de gestão/admin (não elegível a ganhos),
            // reconhece o especialista criativo alocado na equipe da tarefa.
            if (isOperationalSupportOrManagement(responsible)) {
                return members.some((m) => matchesMember(m));
            }
            return false;
        }
        if (members.some((m) => matchesMember(m))) return true;
    }
    const assigneeName = (task as any).assigneeName || task.assignee || '';
    if (!assigneeName || !user.name) return false;
    return normalizeAllyoPerson(assigneeName) === normalizeAllyoPerson(user.name);
}

const MONTHS_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const formatCredits = (value: number) => `${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ${value === 1 ? 'crédito' : 'créditos'}`;
const formatBrl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const downloadReport = (rows: DeliveryRow[]) => {
    const header = ['ID da Tarefa', 'Tarefa', 'Projeto', 'Data de aprovação', 'Versões', 'Créditos', 'Boosters Utilizados'];
    const csv = [header, ...rows.map((row) => [row.id, row.title, row.projectName, row.approvedDateTime, row.versions, row.credits, row.boosters])]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'allyo-extrato-ganhos.csv';
    link.click();
    URL.revokeObjectURL(url);
};

const countDistinctVersions = (designs: Array<{ version?: string | null }>) => {
    if (!designs.length) return 0;
    const versionNums = new Set(
        designs.map((d) => {
            const match = String(d.version || '1').match(/\d+/);
            return match ? Math.max(1, Number(match[0])) : 1;
        }),
    );
    return versionNums.size;
};

const buildVersionCreditSplit = (baseCredits: number, versions: number): number[] => {
    const count = Math.max(1, versions);
    if (count === 1) return [Math.round(baseCredits * 100) / 100];
    // 70% na aprovação final + 30% distribuído nas entregas intermediárias (espelhando o detalhamento da Faster)
    const finalShare = Math.round(baseCredits * 0.7 * 100) / 100;
    const priorTotal = Math.max(0, Math.round((baseCredits - finalShare) * 100) / 100);
    const eachPrior = Math.round((priorTotal / (count - 1)) * 100) / 100;
    const splits = Array.from({ length: count - 1 }, () => eachPrior);
    const sumPrior = splits.reduce((s, v) => s + v, 0);
    splits.push(Math.max(0, Math.round((baseCredits - sumPrior) * 100) / 100));
    return splits;
};

const AllyoEarningsView = () => {
    const { user } = useAuth();
    const [period, setPeriod] = useState('Todos os períodos');
    const [tab, setTab] = useState<'approved' | 'pending'>('approved');
    const [demands, setDemands] = useState<AllyoDemand[]>([]);
    const [rules, setRules] = useState<EarningsRulesConfig>(DEFAULT_EARNINGS_RULES);
    const [isLoading, setIsLoading] = useState(true);
    const [detailRow, setDetailRow] = useState<DeliveryRow | null>(null);

    const eligible = isEarningsEligibleUser(user);
    const isArtDirector = isArtDirectorUser(user);

    useEffect(() => {
        if (!eligible) return;
        setIsLoading(true);
        Promise.allSettled([allyoService.getDemands(), allyoService.getEarningsRules()])
            .then(([demandsRes, rulesRes]) => {
                if (demandsRes.status === 'fulfilled' && Array.isArray(demandsRes.value.demands)) {
                    setDemands(demandsRes.value.demands);
                }
                if (rulesRes.status === 'fulfilled' && rulesRes.value?.rules) {
                    setRules(rulesRes.value.rules);
                }
            })
            .finally(() => setIsLoading(false));
    }, [eligible]);

    const activeProfile = isArtDirector ? rules.artDirector : rules.creative;

    const taskEntries = useMemo(() => {
        if (!user || !eligible) return [];
        return demands.flatMap((demand) => {
            const allTasks = demand.tasksList || [];
            const activeTasks = allTasks.filter((t) => normalizeAllyoTaskStatus(t.status) !== 'Inativa');
            const payableIds = payableTaskIdsAfterStackClosure(activeTasks);
            const totalActive = activeTasks.length;
            const doneActive = activeTasks.filter((t) => normalizeAllyoTaskStatus(t.status) === 'Concluída').length;

            return activeTasks
                // Regra 1: somente tarefas onde o criativo está alocado como responsável
                .filter((task) => isTaskAssignedToUser(task, user))
                .map((task) => {
                    const taskDesigns = (demand.designs || []).filter(
                        (design) => design.taskId === task.id || (!design.taskId && activeTasks.length === 1),
                    );
                    const normalizedStatus = normalizeAllyoTaskStatus(task.status);
                    const hasSubmittedVersion =
                        taskDesigns.length > 0 ||
                        ['Em revisão', 'Alteração', 'Concluída'].includes(normalizedStatus) ||
                        (activeTasks.length === 1 && demand.designsCount > 0);
                    const taskApproved =
                        normalizedStatus === 'Concluída' ||
                        taskDesigns.some((design) => design.approved);
                    // Regra 2: só libera o crédito quando TODAS as tarefas da stack estiverem aprovadas em definitivo
                    const stackClosed = payableIds.has(task.id);
                    const statusReason = taskApproved && !stackClosed
                        ? `Aprovada · aguardando stack (${doneActive}/${totalActive})`
                        : normalizedStatus === 'Alteração'
                            ? 'Em ajuste após revisão'
                            : 'Aguardando aprovação do cliente';

                    return {
                        demand,
                        task,
                        taskDesigns,
                        hasSubmittedVersion,
                        taskApproved,
                        stackClosed,
                        statusReason,
                    };
                });
        });
    }, [demands, eligible, user]);

    const approvedTasks = useMemo(
        () => taskEntries.filter((entry) => entry.taskApproved && entry.stackClosed),
        [taskEntries],
    );
    const pendingTasks = useMemo(
        () => taskEntries.filter((entry) => entry.hasSubmittedVersion && (!entry.taskApproved || !entry.stackClosed)),
        [taskEntries],
    );

    const toRows = (list: typeof approvedTasks): DeliveryRow[] =>
        list.map(({ demand, task, taskDesigns, statusReason }) => {
            const sourceDesigns = taskDesigns.length > 0
                ? taskDesigns
                : (demand.tasksList?.length === 1 ? (demand.designs || []) : []);
            const versionCount = countDistinctVersions(sourceDesigns) || 1;
            const dateObj = new Date(task.updatedAt || demand.updatedAt || demand.createdAt);
            const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
            const dateStr = validDate.toLocaleDateString('pt-BR');
            const timeStr = validDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const monthKey = `${validDate.getFullYear()}-${String(validDate.getMonth() + 1).padStart(2, '0')}`;
            const monthLabel = `${MONTHS_PT[validDate.getMonth()]}/${validDate.getFullYear()}`;
            const totalCredits = Number(task.credits ?? 0);
            const boosters = Number(task.booster?.approvedUnits || (task.briefing as any)?.boosterUnits || 0);
            const boosterCredits = Number((task.booster as any)?.credits || (task.briefing as any)?.boosterCredits || boosters);
            const boosterHoursSaved = Number((task.booster as any)?.hoursSaved || (task.briefing as any)?.boosterHoursSaved || boosters * 24);
            const baseCredits = Math.max(0, Math.round((totalCredits - boosterCredits) * 100) / 100);

            return {
                id: task.publicId || task.id,
                title: task.title,
                projectName: demand.name,
                approvedAt: dateStr,
                approvedDateTime: `${dateStr} • ${timeStr}`,
                monthKey,
                monthLabel,
                versions: versionCount,
                credits: totalCredits,
                baseCredits,
                boosters,
                boosterCredits,
                boosterHoursSaved,
                statusReason,
            };
        });

    const approvedRows = useMemo(() => toRows(approvedTasks), [approvedTasks]);
    const pendingRows = useMemo(() => toRows(pendingTasks), [pendingTasks]);

    const periodOptions = useMemo(() => {
        const months = new Map<string, string>();
        [...approvedRows, ...pendingRows].forEach((r) => months.set(r.monthKey, r.monthLabel));
        const sortedLabels = Array.from(months.entries())
            .sort((a, b) => b[0].localeCompare(a[0]))
            .map(([, label]) => label);
        return ['Todos os períodos', ...sortedLabels];
    }, [approvedRows, pendingRows]);

    const periodApprovedRows = useMemo(
        () => (period === 'Todos os períodos' ? approvedRows : approvedRows.filter((r) => r.monthLabel === period)),
        [approvedRows, period],
    );
    const periodPendingRows = useMemo(
        () => (period === 'Todos os períodos' ? pendingRows : pendingRows.filter((r) => r.monthLabel === period)),
        [pendingRows, period],
    );

    const approvedCredits = useMemo(
        () => Math.round(periodApprovedRows.reduce((sum, row) => sum + row.credits, 0) * 100) / 100,
        [periodApprovedRows],
    );
    const pendingCredits = useMemo(
        () => Math.round(periodPendingRows.reduce((sum, row) => sum + row.credits, 0) * 100) / 100,
        [periodPendingRows],
    );

    const { amount: totalEarnings, activeTier, nextTier } = useMemo(
        () => calculateProgressiveEarnings(approvedCredits, activeProfile.tiers),
        [activeProfile.tiers, approvedCredits],
    );

    const visibleRows = tab === 'approved' ? periodApprovedRows : periodPendingRows;

    if (!eligible) {
        return (
            <div className="flex h-full flex-col items-center justify-center bg-white px-6 text-center dark:bg-zinc-950">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                    <Lock size={20} />
                </span>
                <strong className="mt-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Página exclusiva para o time criativo
                </strong>
                <p className="mt-1.5 max-w-md text-xs leading-5 text-zinc-500">
                    A remuneração por créditos aprovados se aplica apenas aos especialistas criativos alocados nas entregas. Para configurar as regras de faixas, acesse <strong>Gestão → Remuneração</strong>.
                </p>
            </div>
        );
    }

    const progressTarget = nextTier ? nextTier.minCredits : (activeTier?.minCredits || 1);
    const progressPct = nextTier ? Math.min(100, Math.round((approvedCredits / Math.max(1, progressTarget)) * 100)) : 100;

    return (
        <div className="h-full overflow-y-auto bg-white font-sans text-black dark:bg-zinc-950 dark:text-white">
            <AllyoPageHeader title="Meus Ganhos" />
            <div className="grid min-h-[calc(100%_-_75px)] grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)]">
                <aside className={`border-b xl:border-b-0 xl:border-r ${ALLYO_BORDER}`}>
                    <div className={`border-b p-[30px] ${ALLYO_BORDER}`}>
                        <span className="block text-[10px] font-semibold uppercase tracking-[.06em] text-[#9f9f9f]">Saldo</span>
                        <strong className="mt-[5px] block font-season text-[24px] font-normal">
                            {formatBrl(totalEarnings)}
                        </strong>
                    </div>
                    <div className={`border-b px-[30px] py-5 ${ALLYO_BORDER}`}>
                        <h2 className="text-sm font-medium">Receita progressiva</h2>
                        <p className="mt-[10px] text-xs leading-[1.35] text-[#858585]">
                            O valor que você recebe por crédito é progressivo e dinâmico. Confira abaixo as recompensas relacionadas ao seu desempenho:
                        </p>
                        <div className="mt-5 rounded-[12px] border border-[#dce7c4] bg-[#f8faf3] p-3.5 dark:border-[#d0f08e]/20 dark:bg-[#d0f08e]/5">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-[10px] font-bold uppercase tracking-[.06em] text-[#739044] dark:text-[#d0f08e]">Seu nível atual</span>
                                <span className="text-xs font-semibold text-black dark:text-white">{approvedCredits.toLocaleString('pt-BR')} créditos aprovados</span>
                            </div>
                            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e5ecd7] dark:bg-zinc-800">
                                <div className="h-full rounded-full bg-[#9db669]" style={{ width: `${progressPct}%` }} />
                            </div>
                            <p className="mt-2 text-[10px] leading-4 text-[#7b8669] dark:text-zinc-400">
                                {nextTier
                                    ? `Faltam ${Math.max(0, Math.round((nextTier.minCredits - approvedCredits) * 100) / 100).toLocaleString('pt-BR')} créditos para o próximo nível.`
                                    : 'Parabéns! Você atingiu a faixa máxima de remuneração.'}
                            </p>
                        </div>
                    </div>
                    {activeProfile.tiers.map((tier, index) => (
                        <Tier
                            key={`${tier.label}-${index}`}
                            label={tier.label}
                            value={tier.fixedAmount ? formatBrl(tier.fixedAmount) : formatBrl(tier.ratePerCredit)}
                            current={activeTier === tier}
                        />
                    ))}
                    <div className={`border-b px-[30px] py-5 ${ALLYO_BORDER}`}>
                        <h2 className="text-sm font-medium">Créditos pendentes</h2>
                        <p className="mt-[10px] text-xs leading-[1.35] text-[#858585]">
                            Atualmente, <strong>{pendingCredits.toLocaleString('pt-BR')} créditos</strong> aguardam aprovação do cliente. Após aprovação, serão transferidos diretamente para sua lista de créditos aprovados.
                        </p>
                    </div>
                </aside>

                <main className="min-w-0">
                    <div className={`flex min-h-[91px] flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-[30px] ${ALLYO_BORDER}`}>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setTab('approved')}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                    tab === 'approved' ? 'bg-[#131f15] text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}
                            >
                                Liberadas ({periodApprovedRows.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab('pending')}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                    tab === 'pending' ? 'bg-[#131f15] text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}
                            >
                                <Clock size={12} /> Pendentes ({periodPendingRows.length})
                            </button>
                        </div>
                        <div className="flex items-center gap-[10px]">
                            <FilterSelect label="Período" value={period} options={periodOptions} onChange={setPeriod} />
                            <button
                                type="button"
                                disabled={visibleRows.length === 0}
                                onClick={() => downloadReport(visibleRows)}
                                className="inline-flex min-h-9 items-center gap-[10px] rounded-full bg-[#131f15] px-[15px] py-2 text-xs font-semibold text-white transition hover:bg-[#253829] disabled:opacity-40"
                            >
                                <Download size={13} /> <span className="hidden sm:inline">Baixar extrato</span>
                            </button>
                        </div>
                    </div>
                    <div className="custom-scrollbar overflow-x-auto">
                        <table className="w-full min-w-[820px] table-fixed text-left">
                            <thead>
                                <tr className={`border-b text-xs font-semibold text-[#666] ${ALLYO_BORDER}`}>
                                    <th className="w-[15%] px-[30px] py-[15px]">Tarefa (id)</th>
                                    <th className="w-[23%] px-3 py-[15px]">{tab === 'approved' ? 'Data de aprovação' : 'Situação'}</th>
                                    <th className="w-[18%] px-3 py-[15px]">Entregas em que trabalhei</th>
                                    <th className="w-[22%] px-3 py-[15px]">Créditos</th>
                                    <th className="w-[8%] px-2 py-[15px]" />
                                    <th className="w-[14%] py-[15px] pl-3 pr-[30px] text-right">Boosters Utilizados</th>
                                </tr>
                            </thead>
                            <tbody>
                                {!isLoading && visibleRows.map((row) => (
                                    <tr key={row.id} className={`border-b text-sm font-medium transition-colors hover:bg-[#fafbf8] dark:hover:bg-zinc-900/60 ${ALLYO_BORDER}`}>
                                        <td className="px-[30px] py-4">
                                            <div className="flex items-center gap-1.5">
                                                {row.boosters > 0 && (
                                                    <span
                                                        title={`Booster ativo (${row.boosters}× · ${row.boosterHoursSaved}h de antecipação)`}
                                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#eef4e3] text-[#556b2f] dark:bg-[#9db669]/20 dark:text-[#d0f08e]"
                                                    >
                                                        <Zap size={12} fill="currentColor" />
                                                    </span>
                                                )}
                                                <span className="truncate font-mono text-xs font-semibold">{row.id}</span>
                                            </div>
                                            <span className="mt-0.5 block truncate text-[10px] font-normal text-[#888]" title={`${row.title} · ${row.projectName}`}>
                                                {row.title}
                                            </span>
                                        </td>
                                        <td className="px-3 py-4 text-xs text-zinc-600 dark:text-zinc-300">
                                            {tab === 'approved' ? (
                                                row.approvedDateTime
                                            ) : (
                                                <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                                    {row.statusReason}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-4"><VersionBadges count={row.versions} highlightLast={tab === 'approved'} /></td>
                                        <td className="px-3 py-4 text-xs">
                                            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
                                                <ArrowUpCircle size={14} className="shrink-0 text-[#739044]" />
                                                {formatCredits(row.credits)}
                                            </span>
                                        </td>
                                        <td className="px-2 py-4 text-center">
                                            <button
                                                type="button"
                                                title="Detalhes dos ganhos"
                                                onClick={() => setDetailRow(row)}
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 transition hover:bg-[#eef4e3] hover:text-[#556b2f] dark:bg-zinc-800 dark:text-zinc-300"
                                            >
                                                <FileSearch size={15} />
                                            </button>
                                        </td>
                                        <td className="py-4 pl-3 pr-[30px] text-right text-xs font-semibold">{row.boosters}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {isLoading && <EarningsTableSkeleton count={5} />}

                        {!isLoading && visibleRows.length === 0 && (
                            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                                <strong className="text-sm font-semibold">
                                    {tab === 'approved' ? 'Nenhuma entrega liberada neste período' : 'Nenhum crédito pendente no momento'}
                                </strong>
                                <span className="mt-2 max-w-md text-xs text-[#7f7f7f]">
                                    {tab === 'approved'
                                        ? 'Suas entregas aprovadas aparecerão aqui.'
                                        : 'Suas entregas em aprovação aparecerão aqui.'}
                                </span>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal Detalhes dos ganhos da tarefa (espelhando o detalhamento da Faster) */}
            <Modal
                isOpen={Boolean(detailRow)}
                onClose={() => setDetailRow(null)}
                title={detailRow ? `Detalhes dos ganhos #${detailRow.id}` : 'Detalhes dos ganhos'}
                size="sm"
            >
                {detailRow && (() => {
                    const splits = buildVersionCreditSplit(detailRow.baseCredits, detailRow.versions);
                    return (
                        <div className="space-y-4">
                            <div className="rounded-xl bg-[#fafbf8] px-3.5 py-2.5 text-xs dark:bg-zinc-900">
                                <strong className="block text-zinc-900 dark:text-zinc-100">{detailRow.title}</strong>
                                <span className="text-[11px] text-zinc-500">{detailRow.projectName}</span>
                            </div>

                            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {detailRow.boosters > 0 && (
                                    <div className="flex items-center justify-between gap-3 py-3">
                                        <div className="flex items-center gap-3">
                                            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#dce7c4] bg-[#f8faf3] text-[#556b2f] dark:border-[#9db669]/30 dark:bg-[#9db669]/15 dark:text-[#d0f08e]">
                                                <Zap size={16} fill="currentColor" />
                                            </span>
                                            <div>
                                                <strong className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">Booster</strong>
                                                <span className="text-[11px] text-zinc-500">{detailRow.boosterHoursSaved}h de antecipação</span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-semibold text-[#556b2f] dark:text-[#d0f08e]">
                                            +{detailRow.boosterCredits.toLocaleString('pt-BR')} {detailRow.boosterCredits === 1 ? 'crédito' : 'créditos'}
                                        </span>
                                    </div>
                                )}

                                {splits.map((creditPart, idx) => {
                                    const isFinal = idx === splits.length - 1;
                                    return (
                                        <div key={idx} className="flex items-center justify-between gap-3 py-3">
                                            <div className="flex items-center gap-3">
                                                <span
                                                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                                                        isFinal
                                                            ? 'border-[#dce7c4] bg-[#eef4e3] text-[#556b2f] dark:border-[#9db669]/30 dark:bg-[#9db669]/15 dark:text-[#d0f08e]'
                                                            : 'border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800'
                                                    }`}
                                                >
                                                    {isFinal ? <Check size={15} /> : <RotateCw size={14} />}
                                                </span>
                                                <div>
                                                    <strong className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {idx + 1}ª entrega
                                                    </strong>
                                                    <span className="text-[11px] text-zinc-500">Você atuou</span>
                                                </div>
                                            </div>
                                            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                                                {creditPart.toLocaleString('pt-BR')} {creditPart === 1 ? 'crédito' : 'créditos'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-between border-t border-zinc-200 pt-3.5 dark:border-zinc-800">
                                <strong className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Total</strong>
                                <strong className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                    {detailRow.credits.toLocaleString('pt-BR')} {detailRow.credits === 1 ? 'crédito' : 'créditos'}
                                </strong>
                            </div>
                        </div>
                    );
                })()}
            </Modal>
        </div>
    );
};

const Tier = ({ label, value, current = false }: { label: string; value: string; current?: boolean }) => (
    <div className={`relative flex items-center justify-between gap-4 border-b px-[30px] py-5 ${ALLYO_BORDER} ${current ? 'bg-[#fbfcf8] dark:bg-[#d0f08e]/[.035]' : ''}`}>
        {current && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-[#9db669]" />}
        <span className={`text-xs font-semibold ${current ? 'text-[#739044] dark:text-[#d0f08e]' : 'text-[#9f9f9f]'}`}>
            {label}
            {current && <small className="ml-2 rounded-full bg-[#eef4e3] px-2 py-1 text-[8px] font-bold uppercase tracking-[.06em] text-[#739044] dark:bg-[#d0f08e]/10 dark:text-[#d0f08e]">Atual</small>}
        </span>
        <strong className="shrink-0 font-season text-base font-normal">{value}</strong>
    </div>
);

const VersionBadges = ({ count, highlightLast = true }: { count: number; highlightLast?: boolean }) => (
    <span className="inline-flex flex-wrap gap-[4px]">
        {Array.from({ length: Math.max(1, count) }, (_, index) => {
            const isLast = highlightLast && index === Math.max(1, count) - 1;
            return (
                <span
                    key={index}
                    className={`rounded-[4px] border px-1.5 py-[3px] text-[10px] font-semibold leading-none ${
                        isLast
                            ? 'border-[#131f15] bg-[#131f15] text-[#d7e7b1] dark:border-[#9db669] dark:bg-[#9db669] dark:text-[#0d1e1d]'
                            : 'border-[#c8cbc4] bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                >
                    {index + 1}ª
                </span>
            );
        })}
    </span>
);

export default AllyoEarningsView;
