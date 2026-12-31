import React, { useEffect, useMemo, useState } from 'react';
import {
    BookOpen,
    CheckCircle2,
    Code2,
    Copy,
    Download,
    ExternalLink,
    FileText,
    FolderOpen,
    Image as ImageIcon,
    Layers,
    Palette,
    ShieldAlert,
    Sparkles,
    Target,
    Type,
    Users,
    XCircle,
} from 'lucide-react';
import Modal from '../../../../components/common/Modal';
import { allyoService, type OpsBrandBrainKit } from '../../../../services/allyoService';
import { useToast } from '../../../../context/ToastContext';

type BrandTab = 'visual' | 'strategy' | 'assets';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const clean = (hex || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
    return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
    };
}

function formatRgb(hex: string): string {
    const rgb = hexToRgb(hex);
    return rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : '';
}

function relativeLuminance(hex: string): number | null {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

function contrastRatio(hexA: string, hexB: string): number | null {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    if (l1 === null || l2 === null) return null;
    const light = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

function isImageAsset(name: string, meta?: string, url?: string | null): boolean {
    const sample = `${name} ${meta || ''} ${url || ''}`.toLowerCase();
    return /\.(png|jpe?g|webp|svg|gif|avif|ico)(\?|$|\s)/i.test(sample) || /\b(png|jpg|jpeg|svg|webp|imagem|logo)\b/i.test(sample);
}

function isFontAsset(name: string, meta?: string): boolean {
    const sample = `${name} ${meta || ''}`.toLowerCase();
    return /\.(woff2?|ttf|otf|eot)(\?|$|\s)/i.test(sample) || /\b(fonte|font|woff|ttf|otf)\b/i.test(sample);
}

const PALETTE_GROUP_LABELS: Record<string, string> = {
    brand: 'Cores da Marca',
    neutral: 'Neutras & Tipografia',
    surface: 'Superfícies & Fundos',
    other: 'Apoio & Semânticas',
};

export const AllyoBrandBrainDrawer: React.FC<{
    workspaceId: string | null;
    clientName?: string;
    onClose: () => void;
}> = ({ workspaceId, clientName, onClose }) => {
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [kits, setKits] = useState<OpsBrandBrainKit[]>([]);
    const [activeKitId, setActiveKitId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<BrandTab>('visual');
    const [activeFolder, setActiveFolder] = useState<string>('Todas');

    useEffect(() => {
        if (!workspaceId) return;
        let active = true;
        setLoading(true);
        setActiveTab('visual');
        setActiveFolder('Todas');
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
    const profile: any = currentKit?.profile || null;

    const logoEntries = useMemo(() => {
        if (!profile) return [];
        const la = profile.logoAssets || {};
        const items: Array<{ label: string; url: string; darkBg: boolean; hint: string }> = [];
        if (la.lockupPrimaryUrl) items.push({ label: 'Logo completo (Principal)', url: la.lockupPrimaryUrl, darkBg: false, hint: 'Uso em fundos claros' });
        if (la.lockupWhiteUrl) items.push({ label: 'Logo completo (Negativo)', url: la.lockupWhiteUrl, darkBg: true, hint: 'Uso em fundos escuros' });
        if (la.symbolPrimaryUrl) items.push({ label: 'Símbolo / Ícone (Principal)', url: la.symbolPrimaryUrl, darkBg: false, hint: 'Avatar, selo e marca reduzida' });
        if (la.symbolWhiteUrl) items.push({ label: 'Símbolo / Ícone (Negativo)', url: la.symbolWhiteUrl, darkBg: true, hint: 'Símbolo em fundos escuros' });
        if (la.appIconUrl) items.push({ label: 'App Icon', url: la.appIconUrl, darkBg: false, hint: 'Ícone quadrado de aplicativo' });
        if (la.faviconUrl) items.push({ label: 'Favicon', url: la.faviconUrl, darkBg: false, hint: 'Navegador / web' });
        if (items.length === 0 && profile.logoUrl) {
            items.push({ label: 'Logo oficial', url: profile.logoUrl, darkBg: false, hint: 'Arquivo principal extraído' });
        }
        return items;
    }, [profile]);

    const groupedPalette = useMemo(() => {
        const list: any[] = Array.isArray(profile?.palette) ? profile.palette : [];
        const hasGroups = list.some((c) => c.group);
        if (!hasGroups) return [{ key: 'all', label: 'Paleta Oficial', colors: list }];
        const order = ['brand', 'surface', 'neutral', 'other'];
        return order
            .map((key) => ({
                key,
                label: PALETTE_GROUP_LABELS[key] || key,
                colors: list.filter((c) => (c.group || 'other') === key),
            }))
            .filter((g) => g.colors.length > 0);
    }, [profile]);

    const assetFolders = useMemo(() => {
        const names = Array.from(new Set((currentKit?.assets || []).map((a) => a.folder || 'Geral')));
        return ['Todas', ...names];
    }, [currentKit]);

    const filteredAssets = useMemo(() => {
        const all = currentKit?.assets || [];
        if (activeFolder === 'Todas') return all;
        return all.filter((a) => (a.folder || 'Geral') === activeFolder);
    }, [activeFolder, currentKit]);

    const copyText = (value: string, label: string) => {
        void navigator.clipboard?.writeText(value);
        addToast({ type: 'success', title: `${label} copiado` });
    };

    const copyCssTokens = () => {
        if (!profile) return;
        const lines: string[] = [`:root {`];
        if (profile.primaryColor) lines.push(`  --brand-primary: ${profile.primaryColor};`);
        (profile.palette || []).forEach((c: any, idx: number) => {
            const slug = String(c.name || `color-${idx + 1}`)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
            lines.push(`  --color-${slug || idx + 1}: ${c.hex}; /* ${c.role || c.name || ''} */`);
        });
        (profile.fonts || []).forEach((f: any, idx: number) => {
            const roleSlug = String(f.role || `font-${idx + 1}`)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
            lines.push(`  --font-${roleSlug || idx + 1}: '${f.name}', sans-serif;`);
        });
        lines.push(`}`);
        copyText(lines.join('\n'), 'Tokens CSS');
    };

    return (
        <Modal
            isOpen={Boolean(workspaceId)}
            onClose={onClose}
            title={`Brand Brain · ${clientName || 'Cliente'}`}
            size="xl"
        >
            {loading ? (
                <p className="py-12 text-center text-xs text-zinc-500">Carregando Brand Brain completo e assets da marca...</p>
            ) : !currentKit ? (
                <p className="py-12 text-center text-xs text-zinc-500">
                    Este cliente ainda não possui nenhum Brand Kit cadastrado no Brand Brain.
                </p>
            ) : (
                <div className="space-y-5 text-xs">
                    {/* Seletor de Brand Kit quando a conta possui múltiplas marcas */}
                    {kits.length > 1 && (
                        <div className="flex flex-wrap gap-2">
                            {kits.map((k) => (
                                <button
                                    key={k.id}
                                    type="button"
                                    onClick={() => { setActiveKitId(k.id); setActiveFolder('Todas'); }}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                                        k.id === currentKit.id
                                            ? 'bg-[#0d1e1d] text-[#d7e7b1]'
                                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                                    }`}
                                >
                                    {k.name}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Cabeçalho rico da marca + ação técnica de copiar CSS Tokens */}
                    <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-[#fafbf8] p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                            <div
                                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 text-base font-bold text-white"
                                style={{ background: currentKit.color || profile?.primaryColor || '#1c3d32' }}
                            >
                                {logoEntries[0]?.url ? (
                                    <img src={logoEntries[0].url} alt={currentKit.name} className="h-full w-full bg-white object-contain p-1.5" />
                                ) : (
                                    currentKit.initials
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <strong className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{currentKit.name}</strong>
                                    {profile?.strategy?.brandStrategy?.category && (
                                        <span className="rounded-full bg-[#e8eedb] px-2.5 py-0.5 text-[10px] font-semibold text-[#556b2f]">
                                            {profile.strategy.brandStrategy.category}
                                        </span>
                                    )}
                                    {profile?.strategy?.parentCompany && (
                                        <span className="rounded-full bg-zinc-200/80 px-2.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                            Grupo {profile.strategy.parentCompany}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-zinc-600 dark:text-zinc-300">{profile?.tagline || currentKit.description || 'Sem tagline definida.'}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                    {profile?.websiteUrl && (
                                        <a
                                            href={profile.websiteUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                                        >
                                            {profile.websiteUrl} <ExternalLink size={11} />
                                        </a>
                                    )}
                                    {profile?.updatedAt && (
                                        <span className="text-[10px] text-zinc-400">
                                            Atualizado em {new Date(profile.updatedAt).toLocaleDateString('pt-BR')}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {profile && (
                            <button
                                type="button"
                                onClick={copyCssTokens}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[11px] font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                                <Code2 size={13} /> Copiar Tokens CSS
                            </button>
                        )}
                    </div>

                    {/* Navegação por abas */}
                    <div className="flex flex-wrap gap-1.5 border-b border-zinc-200 pb-2 dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={() => setActiveTab('visual')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                                activeTab === 'visual'
                                    ? 'bg-[#0d1e1d] text-[#d7e7b1]'
                                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                            }`}
                        >
                            <Palette size={13} /> Identidade Visual & Specs
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('strategy')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                                activeTab === 'strategy'
                                    ? 'bg-[#0d1e1d] text-[#d7e7b1]'
                                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                            }`}
                        >
                            <BookOpen size={13} /> Estratégia, Copy & Tom de Voz
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('assets')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                                activeTab === 'assets'
                                    ? 'bg-[#0d1e1d] text-[#d7e7b1]'
                                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                            }`}
                        >
                            <FolderOpen size={13} /> Arquivos & Biblioteca ({currentKit.assets.length})
                        </button>
                    </div>

                    {/* ABA 1: IDENTIDADE VISUAL & ESPECIFICAÇÕES TÉCNICAS */}
                    {activeTab === 'visual' && (
                        <div className="space-y-6">
                            {/* Logos oficiais com download */}
                            {logoEntries.length > 0 && (
                                <section>
                                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        <Layers size={14} /> Logos & Marcas Oficiais ({logoEntries.length})
                                    </h4>
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {logoEntries.map((item, idx) => (
                                            <div key={idx} className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                                                <div
                                                    className={`flex h-28 items-center justify-center p-4 ${
                                                        item.darkBg ? 'bg-[#111817]' : 'bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:12px_12px] bg-white'
                                                    }`}
                                                >
                                                    <img src={item.url} alt={item.label} className="max-h-20 max-w-full object-contain" />
                                                </div>
                                                <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                                                    <div className="min-w-0">
                                                        <strong className="block truncate text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">{item.label}</strong>
                                                        <span className="block truncate text-[10px] text-zinc-500">{item.hint}</span>
                                                    </div>
                                                    <a
                                                        href={item.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        download
                                                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 px-2 py-1 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200"
                                                    >
                                                        <Download size={11} /> Baixar
                                                    </a>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {/* Regras de uso do Logo */}
                            {profile?.logoUsage && (profile.logoUsage.clearSpace || profile.logoUsage.dos?.length > 0 || profile.logoUsage.donts?.length > 0) && (
                                <section className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                                    <h4 className="mb-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">Diretrizes de Aplicação do Logo</h4>
                                    {profile.logoUsage.clearSpace && (
                                        <p className="mb-3 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                                            <strong>Área de proteção (Clear Space):</strong> {profile.logoUsage.clearSpace}
                                        </p>
                                    )}
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {Array.isArray(profile.logoUsage.dos) && profile.logoUsage.dos.length > 0 && (
                                            <div>
                                                <span className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                    <CheckCircle2 size={13} /> Faça (Permitido)
                                                </span>
                                                <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                    {profile.logoUsage.dos.map((d: string, i: number) => <li key={i}>• {d}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                        {Array.isArray(profile.logoUsage.donts) && profile.logoUsage.donts.length > 0 && (
                                            <div>
                                                <span className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                                                    <XCircle size={13} /> Não faça (Evitar)
                                                </span>
                                                <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                    {profile.logoUsage.donts.map((d: string, i: number) => <li key={i}>• {d}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                </section>
                            )}

                            {/* Paleta Oficial Agrupada com HEX + RGB */}
                            {groupedPalette.length > 0 && groupedPalette.some((g) => g.colors.length > 0) && (
                                <section className="space-y-4">
                                    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        <Palette size={14} /> Paleta de Cores Oficial (clique para copiar HEX / RGB)
                                    </h4>
                                    {groupedPalette.map((group) => (
                                        <div key={group.key}>
                                            <span className="mb-2 block text-[10px] font-bold uppercase tracking-[.08em] text-zinc-500">{group.label}</span>
                                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                                                {group.colors.map((c: any, idx: number) => {
                                                    const rgb = formatRgb(c.hex);
                                                    return (
                                                        <div key={`${c.hex}-${idx}`} className="rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                                                            <button
                                                                type="button"
                                                                onClick={() => copyText(c.hex, `HEX ${c.hex}`)}
                                                                className="block h-12 w-full rounded-lg border border-black/10 transition hover:scale-[1.01]"
                                                                style={{ background: c.hex }}
                                                                title={`Copiar ${c.hex}`}
                                                            />
                                                            <strong className="mt-2 block truncate text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">{c.name}</strong>
                                                            {c.role && <span className="block truncate text-[10px] text-zinc-500">{c.role}</span>}
                                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => copyText(c.hex, `HEX ${c.hex}`)}
                                                                    className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
                                                                >
                                                                    {c.hex} <Copy size={9} />
                                                                </button>
                                                                {rgb && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => copyText(rgb, `RGB ${rgb}`)}
                                                                        className="rounded bg-zinc-50 px-1.5 py-0.5 font-mono text-[9px] text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-400"
                                                                    >
                                                                        {rgb}
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </section>
                            )}

                            {/* Combinações de Cores & Contraste WCAG */}
                            {Array.isArray(profile?.colourPairing) && profile.colourPairing.length > 0 && (
                                <section>
                                    <h4 className="mb-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">Combinações Aprovadas & Contraste (WCAG)</h4>
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {profile.colourPairing.map((pair: any, idx: number) => {
                                            const ratio = contrastRatio(pair.background, pair.foreground);
                                            const wcag = ratio ? (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Baixo') : null;
                                            return (
                                                <div key={idx} className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                                                    <div className="p-4" style={{ background: pair.background, color: pair.foreground }}>
                                                        <div className="flex items-center justify-between gap-2">
                                                            <strong className="text-sm font-semibold">{pair.name}</strong>
                                                            {wcag && (
                                                                <span className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold" style={{ background: pair.accent, color: pair.background }}>
                                                                    {ratio}:1 · {wcag}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-1.5 text-[11px] opacity-90">{pair.usage}</p>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2 bg-white px-3 py-2 font-mono text-[10px] text-zinc-500 dark:bg-zinc-900">
                                                        <span>BG {pair.background}</span>
                                                        <span>FG {pair.foreground}</span>
                                                        <span>ACC {pair.accent}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}

                            {/* Tipografia + Download de Fontes + Escala Tipográfica */}
                            {Array.isArray(profile?.fonts) && profile.fonts.length > 0 && (
                                <section className="space-y-3">
                                    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        <Type size={14} /> Tipografia & Arquivos de Fonte
                                    </h4>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {profile.fonts.map((f: any, idx: number) => (
                                            <div key={idx} className="rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                                                <div className="flex items-center justify-between gap-2">
                                                    <strong className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{f.name}</strong>
                                                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{f.role}</span>
                                                </div>
                                                {f.sample && <p className="mt-2 text-zinc-600 dark:text-zinc-300">{f.sample}</p>}
                                                {Array.isArray(f.files) && f.files.length > 0 && (
                                                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                                                        {f.files.map((ff: any, fi: number) => (
                                                            ff.url ? (
                                                                <a
                                                                    key={fi}
                                                                    href={ff.url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    download={ff.filename}
                                                                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                                                >
                                                                    <Download size={10} /> {ff.weight || ff.filename}
                                                                </a>
                                                            ) : null
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {Array.isArray(profile?.typeScale) && profile.typeScale.length > 0 && (
                                        <div className="rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                                            <span className="mb-2 block text-[10px] font-bold uppercase tracking-[.08em] text-zinc-500">Escala Tipográfica</span>
                                            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                                {profile.typeScale.map((t: any, idx: number) => (
                                                    <div key={idx} className="flex flex-wrap items-baseline justify-between gap-3 py-2">
                                                        <span className="w-28 shrink-0 font-mono text-[10px] text-zinc-500">
                                                            {t.label} {t.sizePx ? `· ${t.sizePx}px` : ''} {t.weight ? `· ${t.weight}` : ''}
                                                        </span>
                                                        <span
                                                            className="min-w-0 flex-1 truncate text-zinc-900 dark:text-zinc-100"
                                                            style={{ fontSize: Math.min(24, Math.max(12, Number(t.sizePx) || 14)), fontWeight: Number(t.weight) || 400 }}
                                                        >
                                                            {t.sample}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* Botões / CTAs + Iconografia & Ilustrações */}
                            <div className="grid gap-4 lg:grid-cols-2">
                                {Array.isArray(profile?.buttons) && profile.buttons.length > 0 && (
                                    <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                        <h4 className="mb-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">Botões & CTAs Oficiais</h4>
                                        <div className="flex flex-wrap gap-3">
                                            {profile.buttons.map((b: any, idx: number) => (
                                                <div key={idx} className="space-y-1">
                                                    <span
                                                        className="inline-block px-4 py-2 text-xs font-semibold"
                                                        style={{
                                                            background: b.variant === 'outline' ? 'transparent' : b.bg,
                                                            color: b.color,
                                                            borderRadius: b.radius || '8px',
                                                            border: b.variant === 'outline' ? `1.5px solid ${b.color}` : '1px solid transparent',
                                                        }}
                                                    >
                                                        {b.label}
                                                    </span>
                                                    <span className="block font-mono text-[9px] text-zinc-400">
                                                        {b.variant} · r:{b.radius || '8px'} · {b.bg}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}

                                {(profile?.iconography?.style || profile?.illustrations?.style) && (
                                    <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                        {profile.iconography?.style && (
                                            <div>
                                                <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Iconografia</h4>
                                                <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                    <strong>Estilo:</strong> {profile.iconography.style}
                                                    {profile.iconography.stroke ? ` · Traço: ${profile.iconography.stroke}` : ''}
                                                </p>
                                                {Array.isArray(profile.iconography.guidelines) && profile.iconography.guidelines.length > 0 && (
                                                    <ul className="mt-1 space-y-0.5 text-[11px] text-zinc-500">
                                                        {profile.iconography.guidelines.map((g: string, i: number) => <li key={i}>• {g}</li>)}
                                                    </ul>
                                                )}
                                            </div>
                                        )}
                                        {profile.illustrations?.style && (
                                            <div className="border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                                                <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Ilustrações & Direção de Arte</h4>
                                                <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">{profile.illustrations.style}</p>
                                                {Array.isArray(profile.illustrations.guidelines) && profile.illustrations.guidelines.length > 0 && (
                                                    <ul className="mt-1 space-y-0.5 text-[11px] text-zinc-500">
                                                        {profile.illustrations.guidelines.map((g: string, i: number) => <li key={i}>• {g}</li>)}
                                                    </ul>
                                                )}
                                            </div>
                                        )}
                                    </section>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ABA 2: ESTRATÉGIA, COPY & TOM DE VOZ */}
                    {activeTab === 'strategy' && (
                        <div className="space-y-5">
                            {!profile?.strategy ? (
                                <p className="py-8 text-center text-xs text-zinc-500">Nenhuma estratégia cadastrada neste Brand Brain ainda.</p>
                            ) : (
                                <>
                                    {/* Missão, Posicionamento, Pilares e Taglines */}
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {profile.strategy.brandStrategy?.mission && (
                                            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                                <h4 className="mb-1.5 flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                                                    <Target size={13} /> Missão
                                                </h4>
                                                <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">{profile.strategy.brandStrategy.mission}</p>
                                            </div>
                                        )}
                                        {profile.strategy.brandStrategy?.positioning && (
                                            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                                <h4 className="mb-1.5 font-semibold text-zinc-900 dark:text-zinc-100">Posicionamento</h4>
                                                <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">{profile.strategy.brandStrategy.positioning}</p>
                                            </div>
                                        )}
                                    </div>

                                    {Array.isArray(profile.strategy.brandStrategy?.taglines) && profile.strategy.brandStrategy.taglines.length > 0 && (
                                        <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                            <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">Taglines & Headlines por Contexto</h4>
                                            <div className="grid gap-2 sm:grid-cols-2">
                                                {profile.strategy.brandStrategy.taglines.map((t: any, i: number) => (
                                                    <div key={i} className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800/60">
                                                        <span className="block text-[10px] font-bold uppercase text-[#718548]">{t.context}</span>
                                                        <span className="mt-0.5 block text-xs font-medium text-zinc-900 dark:text-zinc-100">“{t.text}”</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    {(profile.strategy.brandStrategy?.pillarDetails?.length > 0 || profile.strategy.brandStrategy?.pillars?.length > 0) && (
                                        <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                            <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">Pilares de Marca</h4>
                                            {profile.strategy.brandStrategy.pillarDetails?.length > 0 ? (
                                                <div className="grid gap-2.5 sm:grid-cols-2">
                                                    {profile.strategy.brandStrategy.pillarDetails.map((p: any, i: number) => (
                                                        <div key={i} className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-800/40">
                                                            <strong className="block text-zinc-900 dark:text-zinc-100">{p.title}</strong>
                                                            <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">{p.detail}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {profile.strategy.brandStrategy.pillars.map((p: string, i: number) => (
                                                        <span key={i} className="rounded-full bg-[#e8eedb] px-3 py-1 text-[11px] font-medium text-[#4a5d29]">{p}</span>
                                                    ))}
                                                </div>
                                            )}
                                        </section>
                                    )}

                                    {/* Tom de Voz Completo */}
                                    {profile.strategy.toneOfVoice && (
                                        <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h4 className="flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                                                    <Sparkles size={13} /> Tom de Voz & Diretrizes de Copy
                                                </h4>
                                                {Array.isArray(profile.strategy.toneOfVoice.traits) && profile.strategy.toneOfVoice.traits.length > 0 && (
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {profile.strategy.toneOfVoice.traits.map((t: string, i: number) => (
                                                            <span key={i} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{t}</span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            {profile.strategy.toneOfVoice.summary && (
                                                <p className="leading-relaxed text-zinc-600 dark:text-zinc-300">{profile.strategy.toneOfVoice.summary}</p>
                                            )}
                                            {Array.isArray(profile.strategy.toneOfVoice.principles) && profile.strategy.toneOfVoice.principles.length > 0 && (
                                                <div className="grid gap-2 sm:grid-cols-2">
                                                    {profile.strategy.toneOfVoice.principles.map((pr: any, i: number) => (
                                                        <div key={i} className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800/50">
                                                            <strong className="block text-[11px] text-zinc-900 dark:text-zinc-100">{pr.title}</strong>
                                                            <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">{pr.detail}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {(profile.strategy.toneOfVoice.dos?.length > 0 || profile.strategy.toneOfVoice.donts?.length > 0) && (
                                                <div className="grid gap-3 border-t border-zinc-100 pt-3 sm:grid-cols-2 dark:border-zinc-800">
                                                    {profile.strategy.toneOfVoice.dos?.length > 0 && (
                                                        <div>
                                                            <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                                                <CheckCircle2 size={12} /> Use na copy
                                                            </span>
                                                            <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                                {profile.strategy.toneOfVoice.dos.map((d: string, i: number) => <li key={i}>• {d}</li>)}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {profile.strategy.toneOfVoice.donts?.length > 0 && (
                                                        <div>
                                                            <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                                                                <XCircle size={12} /> Evite na copy
                                                            </span>
                                                            <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                                                                {profile.strategy.toneOfVoice.donts.map((d: string, i: number) => <li key={i}>• {d}</li>)}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            {Array.isArray(profile.strategy.toneOfVoice.toneByChannel) && profile.strategy.toneOfVoice.toneByChannel.length > 0 && (
                                                <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
                                                    <span className="mb-2 block text-[10px] font-bold uppercase tracking-[.08em] text-zinc-500">Adaptação por Canal</span>
                                                    <div className="grid gap-2 sm:grid-cols-2">
                                                        {profile.strategy.toneOfVoice.toneByChannel.map((tc: any, i: number) => (
                                                            <div key={i} className="rounded-lg border border-zinc-100 p-2.5 dark:border-zinc-800">
                                                                <strong className="text-[11px] text-zinc-900 dark:text-zinc-100">{tc.channel}</strong>
                                                                <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">{tc.guidance}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )}

                                    {/* Públicos-alvo */}
                                    {Array.isArray(profile.strategy.audiences) && profile.strategy.audiences.length > 0 && (
                                        <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                            <h4 className="mb-2.5 flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                                                <Users size={13} /> Públicos-alvo & Mensagens-chave
                                            </h4>
                                            <div className="grid gap-2.5 sm:grid-cols-2">
                                                {profile.strategy.audiences.map((a: any, i: number) => (
                                                    <div key={i} className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-800/40">
                                                        <strong className="block text-zinc-900 dark:text-zinc-100">{a.segment || a.name}</strong>
                                                        {a.pain && <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300"><strong>Dor:</strong> {a.pain}</p>}
                                                        {a.message && <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400"><strong>Mensagem:</strong> {a.message}</p>}
                                                    </div>
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    {/* Produtos & Provas Sociais */}
                                    <div className="grid gap-4 lg:grid-cols-2">
                                        {Array.isArray(profile.strategy.products) && profile.strategy.products.length > 0 && (
                                            <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                                <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">Produtos & Serviços</h4>
                                                <div className="space-y-2">
                                                    {profile.strategy.products.map((prod: any, i: number) => (
                                                        <div key={i} className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800/50">
                                                            <strong className="block text-[11px] text-zinc-900 dark:text-zinc-100">{prod.name}</strong>
                                                            <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">{prod.description}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </section>
                                        )}
                                        {Array.isArray(profile.strategy.proofPoints) && profile.strategy.proofPoints.length > 0 && (
                                            <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                                <h4 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">Provas Sociais & Dados</h4>
                                                <div className="space-y-2">
                                                    {profile.strategy.proofPoints.map((pp: any, i: number) => (
                                                        <div key={i} className="flex items-start justify-between gap-2 rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800/50">
                                                            <div>
                                                                <strong className="text-xs text-zinc-900 dark:text-zinc-100">{pp.value}</strong>
                                                                <span className="ml-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">{pp.label}</span>
                                                                {pp.context && <p className="mt-0.5 text-[10px] text-zinc-500">{pp.context}</p>}
                                                            </div>
                                                            {pp.status === 'check_first' && (
                                                                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                                                                    <ShieldAlert size={10} /> Validar antes
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </section>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {/* ABA 3: ARQUIVOS & BIBLIOTECA DA MARCA */}
                    {activeTab === 'assets' && (
                        <div className="space-y-4">
                            {assetFolders.length > 2 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {assetFolders.map((folder) => (
                                        <button
                                            key={folder}
                                            type="button"
                                            onClick={() => setActiveFolder(folder)}
                                            className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                                                activeFolder === folder
                                                    ? 'bg-[#0d1e1d] text-[#d7e7b1]'
                                                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                                            }`}
                                        >
                                            {folder}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {filteredAssets.length === 0 ? (
                                <p className="py-8 text-center text-xs text-zinc-500">Nenhum arquivo enviado ainda nas pastas da marca.</p>
                            ) : (
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {filteredAssets.map((asset) => {
                                        const isImg = isImageAsset(asset.name, asset.meta, asset.url);
                                        const isFont = isFontAsset(asset.name, asset.meta);
                                        return (
                                            <div key={asset.id} className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                                                <div className="flex h-28 items-center justify-center bg-zinc-50 p-3 dark:bg-zinc-950">
                                                    {isImg && asset.url ? (
                                                        <img src={asset.url} alt={asset.name} className="max-h-24 max-w-full object-contain" />
                                                    ) : isFont ? (
                                                        <div className="flex flex-col items-center text-zinc-500">
                                                            <span className="font-serif text-3xl font-semibold text-zinc-800 dark:text-zinc-200">Aa</span>
                                                            <span className="mt-1 text-[10px] uppercase tracking-wider">Arquivo de Fonte</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center text-zinc-400">
                                                            {isImg ? <ImageIcon size={24} /> : <FileText size={24} />}
                                                            <span className="mt-1 text-[10px]">{asset.folder}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center justify-between gap-2 border-t border-zinc-100 p-3 dark:border-zinc-800">
                                                    <div className="min-w-0">
                                                        <strong className="block truncate text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">{asset.name}</strong>
                                                        <span className="block truncate text-[10px] text-zinc-500">{asset.folder} · {asset.meta}</span>
                                                    </div>
                                                    {asset.url && (
                                                        <a
                                                            href={asset.url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            download={asset.name}
                                                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-[10px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200"
                                                        >
                                                            <Download size={11} /> Baixar
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </Modal>
    );
};
