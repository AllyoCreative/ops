import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Palette, Sparkles, Type } from 'lucide-react';
import Modal from '../../../../components/common/Modal';
import { allyoService, type OpsBrandBrainKit } from '../../../../services/allyoService';
import { useToast } from '../../../../context/ToastContext';

export const AllyoBrandBrainDrawer: React.FC<{
    workspaceId: string | null;
    clientName?: string;
    onClose: () => void;
}> = ({ workspaceId, clientName, onClose }) => {
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [kits, setKits] = useState<OpsBrandBrainKit[]>([]);
    const [activeKitId, setActiveKitId] = useState<string | null>(null);

    useEffect(() => {
        if (!workspaceId) return;
        let active = true;
        setLoading(true);
        allyoService
            .getClientBrandBrain(workspaceId)
            .then((res) => {
                if (!active) return;
                setKits(res.kits || []);
                setActiveKitId(res.kits?.[0]?.id || null);
            })
            .catch(() => {
                if (active) addToast({ type: 'error', title: 'Não foi possível carregar o Brand Brain deste cliente.' });
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [addToast, workspaceId]);

    const currentKit = kits.find((k) => k.id === activeKitId) || kits[0] || null;
    const profile = currentKit?.profile || null;

    return (
        <Modal
            isOpen={Boolean(workspaceId)}
            onClose={onClose}
            title={`Brand Brain · ${clientName || 'Cliente'}`}
            size="xl"
        >
            {loading ? (
                <p className="py-10 text-center text-xs text-zinc-500">Carregando Brand Brain e assets...</p>
            ) : !currentKit ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                    Este cliente ainda não possui nenhum Brand Kit cadastrado no Brand Brain.
                </p>
            ) : (
                <div className="space-y-6 text-xs">
                    {kits.length > 1 && (
                        <div className="flex flex-wrap gap-2">
                            {kits.map((k) => (
                                <button
                                    key={k.id}
                                    type="button"
                                    onClick={() => setActiveKitId(k.id)}
                                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                                        k.id === currentKit.id ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                                    }`}
                                >
                                    {k.name}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="flex items-start gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                        <div
                            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white overflow-hidden"
                            style={{ background: currentKit.color || '#1c3d32' }}
                        >
                            {profile?.logoUrl ? (
                                <img src={profile.logoUrl} alt={currentKit.name} className="h-full w-full object-contain bg-white p-1" />
                            ) : (
                                currentKit.initials
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-900">{currentKit.name}</strong>
                            <p className="mt-1 text-zinc-600">{profile?.tagline || currentKit.description || 'Sem tagline definida.'}</p>
                            {profile?.websiteUrl && (
                                <a
                                    href={profile.websiteUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                                >
                                    {profile.websiteUrl} <ExternalLink size={11} />
                                </a>
                            )}
                        </div>
                    </div>

                    {Array.isArray(profile?.palette) && profile.palette.length > 0 && (
                        <div>
                            <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-zinc-900">
                                <Palette size={14} /> Paleta oficial
                            </h4>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                {profile.palette.map((c: any, idx: number) => (
                                    <button
                                        key={`${c.hex}-${idx}`}
                                        type="button"
                                        onClick={() => {
                                            void navigator.clipboard?.writeText(c.hex);
                                            addToast({ type: 'success', title: `Cor ${c.hex} copiada` });
                                        }}
                                        className="rounded-lg border border-zinc-200 p-2 text-left hover:border-zinc-400"
                                    >
                                        <span className="block h-10 w-full rounded-md border border-black/10" style={{ background: c.hex }} />
                                        <strong className="mt-1.5 block truncate text-zinc-900">{c.name}</strong>
                                        <span className="font-mono text-[11px] text-zinc-500">{c.hex}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {Array.isArray(profile?.fonts) && profile.fonts.length > 0 && (
                        <div>
                            <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-zinc-900">
                                <Type size={14} /> Tipografia
                            </h4>
                            <div className="grid gap-2 sm:grid-cols-2">
                                {profile.fonts.map((f: any, idx: number) => (
                                    <div key={idx} className="rounded-lg border border-zinc-200 p-3">
                                        <strong className="text-zinc-900">{f.name}</strong>
                                        <span className="ml-2 text-[11px] text-zinc-500">{f.role}</span>
                                        {f.sample && <p className="mt-1 text-zinc-600">{f.sample}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {profile?.strategy && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {profile.strategy.toneOfVoice?.summary && (
                                <div className="rounded-lg border border-zinc-200 p-3.5">
                                    <h4 className="mb-1 flex items-center gap-1.5 font-semibold text-zinc-900">
                                        <Sparkles size={13} /> Tom de voz
                                    </h4>
                                    <p className="text-zinc-600 leading-relaxed">{profile.strategy.toneOfVoice.summary}</p>
                                </div>
                            )}
                            {profile.strategy.brandStrategy?.positioning && (
                                <div className="rounded-lg border border-zinc-200 p-3.5">
                                    <h4 className="mb-1 font-semibold text-zinc-900">Posicionamento</h4>
                                    <p className="text-zinc-600 leading-relaxed">{profile.strategy.brandStrategy.positioning}</p>
                                </div>
                            )}
                        </div>
                    )}

                    <div>
                        <h4 className="mb-2 font-semibold text-zinc-900">Arquivos da Marca ({currentKit.assets.length})</h4>
                        {currentKit.assets.length === 0 ? (
                            <p className="text-zinc-500">Nenhum arquivo enviado ainda nas pastas da marca.</p>
                        ) : (
                            <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                                {currentKit.assets.map((asset) => (
                                    <div key={asset.id} className="flex items-center justify-between gap-3 px-3 py-2">
                                        <div className="min-w-0">
                                            <strong className="block truncate text-zinc-900">{asset.name}</strong>
                                            <span className="text-[11px] text-zinc-500">{asset.folder} · {asset.meta}</span>
                                        </div>
                                        {asset.url && (
                                            <a
                                                href={asset.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                                            >
                                                <Download size={12} /> Abrir
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
};
