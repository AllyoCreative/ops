import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';

interface AllyoSubmitConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (options?: { aiGenerated: boolean }) => void | Promise<void>;
    isLoading?: boolean;
    description?: string;
}

export const AllyoSubmitConfirmModal: React.FC<AllyoSubmitConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    isLoading = false,
    description,
}) => {
    const [aiGenerated, setAiGenerated] = useState(false);

    useEffect(() => {
        if (isOpen) setAiGenerated(false);
    }, [isOpen]);
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isLoading) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
            onClick={() => {
                if (!isLoading) onClose();
            }}
        >
            <div
                className="relative w-full max-w-[370px] overflow-hidden rounded-2xl bg-white p-5 shadow-2xl transition-all dark:bg-[#18231b] dark:border dark:border-zinc-800"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Botão de fechar sutil */}
                <button
                    type="button"
                    onClick={() => {
                        if (!isLoading) onClose();
                    }}
                    aria-label="Fechar"
                    disabled={isLoading}
                    className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/5 text-zinc-400 transition hover:bg-black/10 hover:text-zinc-700 disabled:opacity-40 dark:bg-white/5 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                    <X size={15} />
                </button>

                {/* Banner com gradiente e ilustração 3D */}
                <div className="overflow-hidden rounded-xl bg-gradient-to-r from-[#fcd3e1] via-[#dccbf8] to-[#b6bcf8] shadow-inner">
                    <img
                        src="/brands/allyo/task-approval-banner.png"
                        alt="Tarefa indo para aprovação"
                        className="w-full h-auto object-cover select-none pointer-events-none"
                        draggable={false}
                    />
                </div>

                {/* Conteúdo textual */}
                <div className="mt-4 text-center">
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                        Tarefa indo para aprovação
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 px-2 sm:px-3">
                        {description || 'Confirme se a visualização e o arquivo aberto pertencem à versão atual da tarefa. Os dois serão enviados juntos para aprovação.'}
                    </p>
                </div>

                {/* Checkbox selo IA */}
                <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-left text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    <input
                        type="checkbox"
                        checked={aiGenerated}
                        onChange={(e) => setAiGenerated(e.target.checked)}
                        disabled={isLoading}
                        className="h-4 w-4 accent-[#1c3d32]"
                    />
                    <Sparkles size={14} className="shrink-0 text-emerald-700" />
                    <span>Contém elementos gerados com IA (exibe selo IA no Space)</span>
                </label>

                {/* Botão de envio azul */}
                <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void onConfirm({ aiGenerated })}
                    className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5770FF] text-sm font-semibold text-white shadow-sm transition hover:bg-[#465fe6] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isLoading ? (
                        <>
                            <Loader2 size={16} className="animate-spin text-white" />
                            <span>Enviando para aprovação...</span>
                        </>
                    ) : (
                        'Enviar'
                    )}
                </button>
            </div>
        </div>
    );
};

export default AllyoSubmitConfirmModal;
