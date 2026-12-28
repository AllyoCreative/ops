import React, { useState } from 'react';
import Modal from '../../../../components/common/Modal';
import { allyoService } from '../../../../services/allyoService';
import { useToast } from '../../../../context/ToastContext';

export const AllyoPlanProposalModal: React.FC<{
    isOpen: boolean;
    projectId: string;
    projectName: string;
    initialScope?: string;
    initialCredits?: number;
    initialDeadline?: string;
    onClose: () => void;
    onSent?: () => void;
}> = ({
    isOpen,
    projectId,
    projectName,
    initialScope = '',
    initialCredits = 4,
    initialDeadline = '',
    onClose,
    onSent,
}) => {
    const { addToast } = useToast();
    const [scope, setScope] = useState(initialScope);
    const [deliverablesText, setDeliverablesText] = useState('');
    const [estimatedCredits, setEstimatedCredits] = useState(String(initialCredits || 4));
    const [estimatedHours, setEstimatedHours] = useState('16');
    const [deadline, setDeadline] = useState(initialDeadline);
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!scope.trim() || saving) return;
        setSaving(true);
        try {
            const deliverables = deliverablesText
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean);
            await allyoService.sendProjectPlanProposal(projectId, {
                scope: scope.trim(),
                deliverables: deliverables.length > 0 ? deliverables : undefined,
                estimatedCredits: Number(estimatedCredits) || 0,
                estimatedHours: Number(estimatedHours) || undefined,
                deadline: deadline.trim() || undefined,
                note: note.trim() || undefined,
            });
            addToast({ type: 'success', title: 'Plano enviado ao cliente', message: 'O card de aprovação foi atualizado no Space.' });
            onSent?.();
            onClose();
        } catch {
            addToast({ type: 'error', title: 'Não foi possível enviar o plano do projeto.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Enviar plano · ${projectName}`} size="md">
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                    <label className="mb-1 block font-semibold text-zinc-800">Escopo do plano</label>
                    <textarea
                        rows={3}
                        required
                        value={scope}
                        onChange={(e) => setScope(e.target.value)}
                        placeholder="Descreva o que será entregue neste projeto..."
                        className="w-full rounded-lg border border-zinc-300 p-2.5 text-xs focus:border-zinc-900 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="mb-1 block font-semibold text-zinc-800">Entregáveis (um por linha, opcional)</label>
                    <textarea
                        rows={3}
                        value={deliverablesText}
                        onChange={(e) => setDeliverablesText(e.target.value)}
                        placeholder={'1 vídeo motion 9:16 (15-30s)\nArquivos editáveis After Effects'}
                        className="w-full rounded-lg border border-zinc-300 p-2.5 text-xs focus:border-zinc-900 focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="mb-1 block font-semibold text-zinc-800">Créditos</label>
                        <input
                            type="number"
                            min={0}
                            step="0.5"
                            required
                            value={estimatedCredits}
                            onChange={(e) => setEstimatedCredits(e.target.value)}
                            className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block font-semibold text-zinc-800">Horas est.</label>
                        <input
                            type="number"
                            min={1}
                            value={estimatedHours}
                            onChange={(e) => setEstimatedHours(e.target.value)}
                            className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block font-semibold text-zinc-800">Prazo</label>
                        <input
                            type="date"
                            value={deadline}
                            onChange={(e) => setDeadline(e.target.value)}
                            className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
                        />
                    </div>
                </div>

                <div>
                    <label className="mb-1 block font-semibold text-zinc-800">Mensagem no chat (opcional)</label>
                    <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Ex.: Revise o escopo acima e clique em Aprovar plano para iniciarmos."
                        className="h-9 w-full rounded-lg border border-zinc-300 px-2.5 text-xs"
                    />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={saving || !scope.trim()}
                        className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                    >
                        {saving ? 'Enviando...' : 'Enviar para aprovação'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};
