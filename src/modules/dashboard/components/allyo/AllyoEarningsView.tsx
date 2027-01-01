import { useEffect, useMemo, useState } from 'react';
import { Clock, Download, Lock } from 'lucide-react';
import { ALLYO_BORDER, AllyoPageHeader, FilterSelect } from './AllyoUI';
import { allyoService, type AllyoDemand, type EarningsRulesConfig, type EarningsTier } from '../../../../services/allyoService';
import { normalizeAllyoTaskStatus, payableTaskIdsAfterStackClosure } from './allyoOperationalPolicy';
import { useAuth } from '../../../../context/AuthContext';
import { isArtDirectorUser, isEarningsEligibleUser, normalizeAllyoPerson } from './allyoUserPresentation';

interface DeliveryRow {
    id: string;
    title: string;
    projectName: string;
    approvedAt: string;
    versions: number;
    credits: number;
    boosters: number;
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
    const members = (task as any).members as Array<{ userId?: string; name?: string; role?: string }> | undefined;
    if (Array.isArray(members) && members.length > 0) {
        const responsible = members.find((m) => m.role === 'RESPONSIBLE');
        if (responsible) {
            if (user.id && responsible.userId) return responsible.userId === user.id;
            if (user.name && responsible.name) return normalizeAllyoPerson(responsible.name) === normalizeAllyoPerson(user.name);
            return false;
        }
    }
    const assigneeName = (task as any).assigneeName || task.assignee || '';
    if (!assigneeName || !user.name) return false;
    return normalizeAllyoPerson(assigneeName) === normalizeAllyoPerson(user.name);
}

const formatCredits = (value: number) => `${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ${value === 1 ? 'crédito' : 'créditos'}`;
const formatBrl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const downloadReport = (rows: DeliveryRow[]) => {
    const header = ['ID da Tarefa', 'Tarefa', 'Projeto', 'Data de aprovação', 'Versões', 'Créditos', 'Boosters Utilizados'];
    const csv = [header, ...rows.map((row) => [row.id, row.title, row.projectName, row.approvedAt, row.versions, row.credits, row.boosters])]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'allyo-ganhos.csv';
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

const AllyoEarningsView = () => {
    const { user } = useAuth();
    const [period, setPeriod] = useState('Todas as entregas');
    const [tab, setTab] = useState<'approved' | 'pending'>('approved');
    const [demands, setDemands] = useState<AllyoDemand[]>([]);
    const [rules, setRules] = useState<EarningsRulesConfig>(DEFAULT_EARNINGS_RULES);
    const [isLoading, setIsLoading] = useState(false);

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

    const approvedCredits = useMemo(
        () => Math.round(approvedTasks.reduce((sum, entry) => sum + Number(entry.task.credits ?? 0), 0) * 100) / 100,
        [approvedTasks],
    );
    const pendingCredits = useMemo(
        () => Math.round(pendingTasks.reduce((sum, entry) => sum + Number(entry.task.credits ?? 0), 0) * 100) / 100,
        [pendingTasks],
    );

    const { amount: totalEarnings, activeTier, nextTier } = useMemo(
        () => calculateProgressiveEarnings(approvedCredits, activeProfile.tiers),
        [activeProfile.tiers, approvedCredits],
    );

    const toRows = (list: typeof approvedTasks): DeliveryRow[] =>
        list.map(({ demand, task, taskDesigns, statusReason }) => {
            const sourceDesigns = taskDesigns.length > 0
                ? taskDesigns
                : (demand.tasksList?.length === 1 ? (demand.designs || []) : []);
            const versionCount = countDistinctVersions(sourceDesigns) || 1;
            return {
                id: task.publicId || task.id,
                title: task.title,
                projectName: demand.name,
                approvedAt: new Date(task.updatedAt || demand.updatedAt || demand.createdAt).toLocaleDateString('pt-BR'),
                versions: versionCount,
                credits: Number(task.credits ?? 0),
                boosters: Number(task.booster?.approvedUnits || 0),
                statusReason,
            };
        });

    const approvedRows = useMemo(() => toRows(approvedTasks), [approvedTasks]);
    const pendingRows = useMemo(() => toRows(pendingTasks), [pendingTasks]);

    const visibleRows = useMemo(() => {
        const base = tab === 'approved' ? approvedRows : pendingRows;
        if (period !== 'Últimos 30 dias') return base;
        return base.filter((row) => {
            const [day, month, year] = row.approvedAt.split('/').map(Number);
            return Date.now() - new Date(year, month - 1, day).getTime() <= 30 * 24 * 60 * 60 * 1000;
        });
    }, [approvedRows, pendingRows, period, tab]);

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
                        <span className="block text-[10px] font-semibold uppercase tracking-[.06em] text-[#9f9f9f]">Saldo liberado</span>
                        <strong className="mt-[5px] block font-season text-[24px] font-normal">
                            {formatBrl(totalEarnings)}
                        </strong>
                        <span className="mt-1 block text-[11px] text-[#739044]">
                            Regra ativa: {activeProfile.label}
                        </span>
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
                            Atualmente, <strong>{pendingCredits.toLocaleString('pt-BR')} créditos</strong> ({pendingRows.length} {pendingRows.length === 1 ? 'tarefa' : 'tarefas'}) aguardam aprovação definitiva do cliente ou o fechamento completo da stack.
                        </p>
                        <p className="mt-2 text-[10px] leading-4 text-[#999]">
                            O crédito entra como pendente após o envio para aprovação e é liberado no saldo quando todas as tarefas da stack forem aprovadas em definitivo.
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
                                Liberadas ({approvedRows.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab('pending')}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                    tab === 'pending' ? 'bg-[#131f15] text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}
                            >
                                <Clock size={12} /> Pendentes ({pendingRows.length})
                            </button>
                        </div>
                        <div className="flex items-center gap-[10px]">
                            <FilterSelect label="Período" value={period} options={['Todas as entregas', 'Últimos 30 dias']} onChange={setPeriod} />
                            <button
                                type="button"
                                disabled={visibleRows.length === 0}
                                onClick={() => downloadReport(visibleRows)}
                                className="inline-flex min-h-9 items-center gap-[10px] rounded-full bg-[#131f15] px-[15px] py-2 text-xs font-semibold text-white transition hover:bg-[#253829] disabled:opacity-40"
                            >
                                <Download size={13} /> <span className="hidden sm:inline">Baixar relatório</span>
                            </button>
                        </div>
                    </div>
                    <div className="custom-scrollbar overflow-x-auto">
                        <table className="w-full min-w-[780px] table-fixed text-left">
                            <thead>
                                <tr className={`border-b text-xs font-semibold text-[#666] ${ALLYO_BORDER}`}>
                                    <th className="w-[14%] px-[30px] py-[15px]">ID</th>
                                    <th className="w-[26%] px-3 py-[15px]">Tarefa / Projeto</th>
                                    <th className="w-[18%] px-3 py-[15px]">{tab === 'approved' ? 'Aprovação' : 'Situação'}</th>
                                    <th className="w-[12%] px-3 py-[15px]">Versões</th>
                                    <th className="w-[16%] px-3 py-[15px]">Créditos</th>
                                    <th className="w-[14%] py-[15px] pl-3 pr-[30px] text-right">Boosters</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleRows.map((row) => (
                                    <tr key={row.id} className={`border-b text-sm font-medium transition-colors hover:bg-[#fafbf8] dark:hover:bg-zinc-900/60 ${ALLYO_BORDER}`}>
                                        <td className="truncate px-[30px] py-4 font-mono text-xs">{row.id}</td>
                                        <td className="px-3 py-4">
                                            <strong className="block truncate text-xs font-semibold">{row.title}</strong>
                                            <span className="block truncate text-[11px] font-normal text-[#888]">{row.projectName}</span>
                                        </td>
                                        <td className="px-3 py-4 text-xs">
                                            {tab === 'approved' ? (
                                                row.approvedAt
                                            ) : (
                                                <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                                    {row.statusReason}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-4"><VersionBadges count={row.versions} /></td>
                                        <td className="px-3 py-4 text-xs">{formatCredits(row.credits)}</td>
                                        <td className="py-4 pl-3 pr-[30px] text-right text-xs">{row.boosters}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {!isLoading && visibleRows.length === 0 && (
                            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                                <strong className="text-sm font-semibold">
                                    {tab === 'approved' ? 'Nenhuma entrega liberada ainda' : 'Nenhum crédito pendente no momento'}
                                </strong>
                                <span className="mt-2 max-w-md text-xs text-[#7f7f7f]">
                                    {tab === 'approved'
                                        ? 'Quando todas as tarefas de uma stack forem aprovadas definitivamente pelo cliente, seus créditos aparecerão liberados aqui.'
                                        : 'As tarefas enviadas por você para revisão do cliente aparecerão aqui até a aprovação final de toda a stack.'}
                                </span>
                            </div>
                        )}
                    </div>
                </main>
            </div>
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

const VersionBadges = ({ count }: { count: number }) => (
    <span className="inline-flex flex-wrap gap-[3px]">
        {Array.from({ length: Math.max(1, count) }, (_, index) => <span key={index} className="rounded-[3px] border border-[#c2c2c2] px-1 py-[3px] text-[10px] leading-none">{index + 1}ª</span>)}
    </span>
);

export default AllyoEarningsView;
