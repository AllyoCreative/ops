import { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, Save, Trash2, Users } from 'lucide-react';
import { ALLYO_BORDER, AllyoPageHeader } from './AllyoUI';
import { AllyoPrimaryButton, AllyoSecondaryButton } from './AllyoForm';
import { allyoService, type AllyoDemand, type AllyoUser, type EarningsRulesConfig, type EarningsTier } from '../../../../services/allyoService';
import { useToast } from '../../../../context/ToastContext';
import {
    calculateProgressiveEarnings,
    DEFAULT_EARNINGS_RULES,
    isTaskAssignedToUser,
} from './AllyoEarningsView';
import { normalizeAllyoTaskStatus, payableTaskIdsAfterStackClosure } from './allyoOperationalPolicy';
import { allyoUserRoleLabel, isArtDirectorUser, isEarningsEligibleUser } from './allyoUserPresentation';

const formatBrl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const AllyoEarningsRulesView = () => {
    const { addToast } = useToast();
    const [rules, setRules] = useState<EarningsRulesConfig>(DEFAULT_EARNINGS_RULES);
    const [defaults, setDefaults] = useState<EarningsRulesConfig>(DEFAULT_EARNINGS_RULES);
    const [users, setUsers] = useState<AllyoUser[]>([]);
    const [demands, setDemands] = useState<AllyoDemand[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        Promise.allSettled([
            allyoService.getEarningsRules(),
            allyoService.getUsers(),
            allyoService.getDemands(),
        ])
            .then(([rulesRes, usersRes, demandsRes]) => {
                if (rulesRes.status === 'fulfilled') {
                    setRules(rulesRes.value.rules);
                    setDefaults(rulesRes.value.defaults);
                }
                if (usersRes.status === 'fulfilled') setUsers(usersRes.value.users || []);
                if (demandsRes.status === 'fulfilled') setDemands(demandsRes.value.demands || []);
            })
            .finally(() => setLoading(false));
    }, []);

    const updateTier = (
        profileKey: 'artDirector' | 'creative',
        index: number,
        patch: Partial<EarningsTier>,
    ) => {
        setRules((prev) => {
            const nextTiers = prev[profileKey].tiers.map((tier, idx) => (idx === index ? { ...tier, ...patch } : tier));
            return { ...prev, [profileKey]: { ...prev[profileKey], tiers: nextTiers } };
        });
    };

    const addTier = (profileKey: 'artDirector' | 'creative') => {
        setRules((prev) => {
            const current = prev[profileKey].tiers;
            const last = current[current.length - 1];
            const nextMin = last ? (last.maxCredits ?? last.minCredits) + 1 : 0;
            const newTier: EarningsTier = {
                minCredits: nextMin,
                maxCredits: null,
                ratePerCredit: last?.ratePerCredit || 50,
                fixedAmount: null,
                label: `>${Math.max(0, nextMin - 1)} créditos aprovados`,
            };
            return {
                ...prev,
                [profileKey]: { ...prev[profileKey], tiers: [...current, newTier] },
            };
        });
    };

    const removeTier = (profileKey: 'artDirector' | 'creative', index: number) => {
        setRules((prev) => {
            if (prev[profileKey].tiers.length <= 1) return prev;
            return {
                ...prev,
                [profileKey]: {
                    ...prev[profileKey],
                    tiers: prev[profileKey].tiers.filter((_, idx) => idx !== index),
                },
            };
        });
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await allyoService.updateEarningsRules(rules);
            setRules(res.rules);
            addToast({ type: 'success', title: 'Regras de remuneração salvas', message: 'Os valores já valem para o cálculo de ganhos de toda a equipe criativa.' });
        } catch (error: any) {
            addToast({ type: 'error', title: 'Não foi possível salvar as regras', message: error.response?.data?.error || 'Verifique os valores informados.' });
        } finally {
            setSaving(false);
        }
    };

    const creativeSummary = useMemo(() => {
        const eligibleUsers = users.filter((u) => isEarningsEligibleUser(u));
        return eligibleUsers.map((member) => {
            let approvedCredits = 0;
            let pendingCredits = 0;
            let approvedCount = 0;

            for (const demand of demands) {
                const activeTasks = (demand.tasksList || []).filter((t) => normalizeAllyoTaskStatus(t.status) !== 'Inativa');
                const payableIds = payableTaskIdsAfterStackClosure(activeTasks);
                for (const task of activeTasks) {
                    if (!isTaskAssignedToUser(task, member)) continue;
                    const taskDesigns = (demand.designs || []).filter(
                        (d) => d.taskId === task.id || (!d.taskId && activeTasks.length === 1),
                    );
                    const norm = normalizeAllyoTaskStatus(task.status);
                    const submitted = taskDesigns.length > 0 || ['Em revisão', 'Alteração', 'Concluída'].includes(norm);
                    const approved = norm === 'Concluída' || taskDesigns.some((d) => d.approved);
                    const credits = Number(task.credits ?? 0);
                    if (approved && payableIds.has(task.id)) {
                        approvedCredits += credits;
                        approvedCount += 1;
                    } else if (submitted) {
                        pendingCredits += credits;
                    }
                }
            }

            approvedCredits = Math.round(approvedCredits * 100) / 100;
            pendingCredits = Math.round(pendingCredits * 100) / 100;
            const profile = isArtDirectorUser(member) ? rules.artDirector : rules.creative;
            const { amount, activeTier } = calculateProgressiveEarnings(approvedCredits, profile.tiers);

            return {
                member,
                ruleLabel: isArtDirectorUser(member) ? 'Diretor de Arte' : 'Demais Criativos',
                approvedCredits,
                pendingCredits,
                approvedCount,
                activeTierLabel: activeTier?.label || '—',
                amount,
            };
        });
    }, [demands, rules, users]);

    const renderRuleCard = (profileKey: 'artDirector' | 'creative', subtitle: string) => {
        const profile = rules[profileKey];
        return (
            <section className={`rounded-[16px] border bg-white p-5 dark:bg-zinc-900 ${ALLYO_BORDER}`}>
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{profile.label}</h3>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">{subtitle}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => addTier(profileKey)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200"
                    >
                        <Plus size={12} /> Faixa
                    </button>
                </div>

                <div className="mt-4 space-y-3">
                    {profile.tiers.map((tier, idx) => (
                        <div key={idx} className="space-y-2.5 rounded-xl border border-zinc-200 bg-[#fafbf8] p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                            <div className="flex items-end gap-2">
                                <div className="min-w-0 flex-1">
                                    <span className="block text-[10px] font-semibold uppercase tracking-[.05em] text-zinc-500">
                                        Faixa {idx + 1} · Rótulo exibido ao criativo
                                    </span>
                                    <input
                                        value={tier.label}
                                        onChange={(e) => updateTier(profileKey, idx, { label: e.target.value })}
                                        placeholder="Ex.: <30 créditos aprovados"
                                        className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium outline-none focus:border-[#9db669] dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                </div>
                                <button
                                    type="button"
                                    disabled={profile.tiers.length <= 1}
                                    onClick={() => removeTier(profileKey, idx)}
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-zinc-400 hover:border-red-100 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                                    title="Remover faixa"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                <div>
                                    <span className="block text-[10px] font-medium text-zinc-500">De (cr.)</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={tier.minCredits}
                                        onChange={(e) => updateTier(profileKey, idx, { minCredits: Number(e.target.value) || 0 })}
                                        className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs outline-none focus:border-[#9db669] dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                </div>
                                <div>
                                    <span className="block text-[10px] font-medium text-zinc-500">Até (cr.)</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="Sem limite"
                                        value={tier.maxCredits ?? ''}
                                        onChange={(e) => updateTier(profileKey, idx, { maxCredits: e.target.value === '' ? null : Number(e.target.value) })}
                                        className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs outline-none focus:border-[#9db669] dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                </div>
                                <div>
                                    <span className="block text-[10px] font-medium text-zinc-500">R$ / crédito</span>
                                    <input
                                        type="number"
                                        step="1"
                                        min="0"
                                        value={tier.ratePerCredit}
                                        onChange={(e) => updateTier(profileKey, idx, { ratePerCredit: Number(e.target.value) || 0 })}
                                        className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs outline-none focus:border-[#9db669] dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                </div>
                                <div>
                                    <span className="block text-[10px] font-medium text-zinc-500">Fixo (R$)</span>
                                    <input
                                        type="number"
                                        step="1"
                                        min="0"
                                        placeholder="Opcional"
                                        value={tier.fixedAmount ?? ''}
                                        onChange={(e) => updateTier(profileKey, idx, { fixedAmount: e.target.value === '' ? null : Number(e.target.value) })}
                                        className="mt-1 h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-xs outline-none focus:border-[#9db669] dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        );
    };

    return (
        <div className="h-full overflow-y-auto bg-white font-sans text-black dark:bg-zinc-950 dark:text-white">
            <AllyoPageHeader
                title="Regras de Remuneração"
                actions={
                    <div className="flex items-center gap-2">
                        <AllyoSecondaryButton type="button" onClick={() => setRules(defaults)} disabled={saving}>
                            <RotateCcw size={13} /> Restaurar padrão
                        </AllyoSecondaryButton>
                        <AllyoPrimaryButton type="button" onClick={() => void handleSave()} disabled={saving || loading}>
                            <Save size={13} /> {saving ? 'Salvando...' : 'Salvar regras'}
                        </AllyoPrimaryButton>
                    </div>
                }
            />

            <div className="mx-auto max-w-6xl space-y-6 p-6">
                <div className="rounded-[14px] border border-[#dce7c4] bg-[#f8faf3] p-4 text-xs leading-5 text-[#4f5d38] dark:border-[#9db669]/30 dark:bg-[#9db669]/10 dark:text-[#d7e5be]">
                    <strong>Regras operacionais ativas:</strong> somente especialistas do time criativo alocados como responsáveis na tarefa entram na conta (equipe de gestão, CAM, CAS e CQS não possuem ganhos por crédito). Em projetos com stack, os créditos permanecem em <em>Pendentes</em> após o envio para revisão e só são liberados quando <strong>todas as tarefas da stack</strong> forem aprovadas em definitivo pelo cliente.
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                    {renderRuleCard('artDirector', 'Aplicada exclusivamente para usuários da categoria Art Director / Diretor de Arte.')}
                    {renderRuleCard('creative', 'Aplicada para Copywriter, Graphic Designer, Motion Designer, Video Maker, Web Developer e Locução.')}
                </div>

                <section className={`rounded-[16px] border bg-white dark:bg-zinc-900 ${ALLYO_BORDER}`}>
                    <div className={`flex items-center justify-between border-b px-5 py-4 ${ALLYO_BORDER}`}>
                        <div className="flex items-center gap-2">
                            <Users size={15} className="text-[#739044]" />
                            <h3 className="text-sm font-semibold">Resumo de ganhos do time criativo ({creativeSummary.length})</h3>
                        </div>
                        <span className="text-[11px] text-zinc-500">Gestão / CAM / CAS / CQS excluídos automaticamente</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-xs">
                            <thead>
                                <tr className={`border-b text-[#666] ${ALLYO_BORDER}`}>
                                    <th className="px-5 py-3 font-semibold">Criativo</th>
                                    <th className="px-3 py-3 font-semibold">Regra</th>
                                    <th className="px-3 py-3 font-semibold">Cr. liberados</th>
                                    <th className="px-3 py-3 font-semibold">Cr. pendentes</th>
                                    <th className="px-3 py-3 font-semibold">Faixa atual</th>
                                    <th className="px-5 py-3 text-right font-semibold">Saldo liberado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {creativeSummary.map((row) => (
                                    <tr key={row.member.id} className={`border-b last:border-b-0 hover:bg-[#fafbf8] dark:hover:bg-zinc-800/40 ${ALLYO_BORDER}`}>
                                        <td className="px-5 py-3.5">
                                            <strong className="block font-semibold text-zinc-900 dark:text-zinc-100">{row.member.name}</strong>
                                            <span className="text-[11px] text-zinc-500">{allyoUserRoleLabel(row.member)}</span>
                                        </td>
                                        <td className="px-3 py-3.5 text-zinc-600 dark:text-zinc-300">{row.ruleLabel}</td>
                                        <td className="px-3 py-3.5 font-semibold">{row.approvedCredits.toLocaleString('pt-BR')} cr</td>
                                        <td className="px-3 py-3.5 text-amber-700 dark:text-amber-400">{row.pendingCredits.toLocaleString('pt-BR')} cr</td>
                                        <td className="px-3 py-3.5 text-zinc-500">{row.activeTierLabel}</td>
                                        <td className="px-5 py-3.5 text-right font-semibold text-[#556b2f] dark:text-[#d0f08e]">{formatBrl(row.amount)}</td>
                                    </tr>
                                ))}
                                {creativeSummary.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-8 text-center text-zinc-500">
                                            Nenhum integrante criativo elegível cadastrado ainda.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default AllyoEarningsRulesView;
