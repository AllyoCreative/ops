import React from 'react';
import { ALLYO_BORDER } from './AllyoUI';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`animate-pulse rounded-lg bg-[#eceee9] dark:bg-zinc-800/80 ${className}`} aria-hidden="true" />
);

export const TaskRowsSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
    <div aria-busy="true" aria-label="Carregando tarefas">
        {Array.from({ length: count }).map((_, index) => (
            <div
                key={index}
                className={`grid min-h-[78px] w-full grid-cols-[minmax(220px,1.35fr)_90px_90px_110px_minmax(155px,1fr)_105px_18px] items-center gap-5 border-t px-5 py-4 sm:px-[30px] ${ALLYO_BORDER}`}
            >
                <div className="flex min-w-0 items-center gap-[10px]">
                    <SkeletonBlock className="h-[35px] w-[35px] shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <SkeletonBlock className="h-3.5 w-3/4 max-w-[240px]" />
                        <SkeletonBlock className="h-2.5 w-1/2 max-w-[170px]" />
                    </div>
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-12" />
                    <SkeletonBlock className="h-3.5 w-10" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-8" />
                    <SkeletonBlock className="h-3.5 w-14" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-12" />
                    <SkeletonBlock className="h-3.5 w-20" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-14" />
                    <SkeletonBlock className="h-3.5 w-32" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-10" />
                    <SkeletonBlock className="h-3.5 w-20" />
                </div>
                <SkeletonBlock className="h-4 w-4 rounded-full" />
            </div>
        ))}
    </div>
);

export const TaskDetailSkeleton: React.FC = () => (
    <div aria-busy="true" aria-label="Carregando tarefa" className="h-full overflow-y-auto bg-white font-sans text-black dark:bg-zinc-950 dark:text-white">
        {/* Header */}
        <header className={`sticky top-0 z-20 flex h-[75px] items-center justify-between border-b bg-white/95 px-5 sm:px-[30px] dark:bg-zinc-950/95 ${ALLYO_BORDER}`}>
            <div className="flex items-center gap-3">
                <SkeletonBlock className="h-8 w-8 rounded-full" />
                <div className="space-y-1.5">
                    <SkeletonBlock className="h-4 w-48 sm:w-72" />
                    <SkeletonBlock className="h-2.5 w-36" />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <SkeletonBlock className="h-8 w-24 rounded-full" />
                <SkeletonBlock className="hidden h-8 w-28 rounded-full sm:block" />
            </div>
        </header>

        {/* Subbar (status / credits / deadline / actions) */}
        <div className={`flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-[30px] ${ALLYO_BORDER}`}>
            <div className="flex flex-wrap items-center gap-5">
                <SkeletonBlock className="h-9 w-36 rounded-full" />
                <SkeletonBlock className="h-8 w-24 rounded-full" />
                <SkeletonBlock className="h-8 w-44 rounded-full" />
            </div>
            <div className="flex items-center gap-2">
                <SkeletonBlock className="h-9 w-28 rounded-full" />
                <SkeletonBlock className="h-9 w-32 rounded-full" />
            </div>
        </div>

        {/* 2-column body */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className={`space-y-6 border-b p-5 sm:p-[30px] xl:border-b-0 xl:border-r ${ALLYO_BORDER}`}>
                {/* Tabs */}
                <div className="flex items-center gap-2">
                    <SkeletonBlock className="h-9 w-24 rounded-full" />
                    <SkeletonBlock className="h-9 w-28 rounded-full" />
                    <SkeletonBlock className="h-9 w-24 rounded-full" />
                    <SkeletonBlock className="h-9 w-24 rounded-full" />
                </div>

                {/* Briefing card */}
                <div className={`space-y-4 rounded-[18px] border p-6 ${ALLYO_BORDER}`}>
                    <SkeletonBlock className="h-4 w-36" />
                    <div className="space-y-2.5">
                        <SkeletonBlock className="h-3.5 w-full" />
                        <SkeletonBlock className="h-3.5 w-11/12" />
                        <SkeletonBlock className="h-3.5 w-4/5" />
                    </div>
                    <div className="grid gap-3 pt-2 sm:grid-cols-2">
                        <SkeletonBlock className="h-20 w-full rounded-[14px]" />
                        <SkeletonBlock className="h-20 w-full rounded-[14px]" />
                    </div>
                </div>

                {/* Deliverables / workspace card */}
                <div className={`space-y-4 rounded-[18px] border p-6 ${ALLYO_BORDER}`}>
                    <div className="flex items-center justify-between">
                        <SkeletonBlock className="h-4 w-44" />
                        <SkeletonBlock className="h-8 w-28 rounded-full" />
                    </div>
                    <SkeletonBlock className="h-36 w-full rounded-[14px]" />
                </div>
            </div>

            {/* Right sidebar */}
            <aside className="space-y-5 p-5 sm:p-6">
                <div className={`space-y-3 rounded-[16px] border p-4 ${ALLYO_BORDER}`}>
                    <SkeletonBlock className="h-3.5 w-28" />
                    <div className="flex items-center gap-2.5">
                        <SkeletonBlock className="h-8 w-8 rounded-full" />
                        <div className="flex-1 space-y-1.5">
                            <SkeletonBlock className="h-3 w-28" />
                            <SkeletonBlock className="h-2.5 w-20" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <SkeletonBlock className="h-8 w-8 rounded-full" />
                        <div className="flex-1 space-y-1.5">
                            <SkeletonBlock className="h-3 w-32" />
                            <SkeletonBlock className="h-2.5 w-24" />
                        </div>
                    </div>
                </div>

                <div className={`space-y-3 rounded-[16px] border p-4 ${ALLYO_BORDER}`}>
                    <SkeletonBlock className="h-3.5 w-32" />
                    <SkeletonBlock className="h-14 w-full rounded-[12px]" />
                    <SkeletonBlock className="h-14 w-full rounded-[12px]" />
                </div>
            </aside>
        </div>
    </div>
);

export const ClientRowsSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
    <div aria-busy="true" aria-label="Carregando clientes">
        {Array.from({ length: count }).map((_, index) => (
            <div
                key={index}
                className={`grid min-h-[78px] w-full grid-cols-[minmax(210px,1.2fr)_120px_140px_180px_150px_18px] items-center gap-[50px] border-b px-5 py-4 sm:px-[30px] max-xl:grid-cols-[minmax(190px,1fr)_120px_160px_130px_18px] max-lg:grid-cols-[minmax(190px,1fr)_140px_130px_18px] max-sm:grid-cols-[1fr_105px_18px] ${ALLYO_BORDER}`}
            >
                <div className="flex items-center gap-[10px]">
                    <SkeletonBlock className="h-[35px] w-[35px] shrink-0 rounded-[10px]" />
                    <SkeletonBlock className="h-3.5 w-32" />
                </div>
                <div className="space-y-2 max-lg:hidden">
                    <SkeletonBlock className="h-2 w-14" />
                    <SkeletonBlock className="h-3.5 w-20" />
                </div>
                <div className="space-y-2 max-xl:hidden">
                    <SkeletonBlock className="h-2 w-20" />
                    <SkeletonBlock className="h-3.5 w-24" />
                </div>
                <div className="space-y-2 max-sm:hidden">
                    <SkeletonBlock className="h-2 w-24" />
                    <SkeletonBlock className="h-3.5 w-28" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-24" />
                    <SkeletonBlock className="h-3.5 w-20" />
                </div>
                <SkeletonBlock className="h-4 w-4 rounded-full" />
            </div>
        ))}
    </div>
);

export const UserRowsSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
    <div aria-busy="true" aria-label="Carregando usuários">
        {Array.from({ length: count }).map((_, index) => (
            <div
                key={index}
                className={`grid min-h-[78px] w-full grid-cols-[minmax(210px,1.3fr)_190px_130px_minmax(160px,1fr)_110px_42px_18px] items-center gap-5 border-b px-5 py-4 sm:px-[30px] max-xl:grid-cols-[minmax(210px,1.3fr)_180px_minmax(160px,1fr)_110px_42px_18px] max-lg:grid-cols-[minmax(210px,1.2fr)_180px_110px_42px_18px] max-sm:grid-cols-[minmax(0,1fr)_100px_42px] ${ALLYO_BORDER}`}
            >
                <div className="flex items-center gap-3">
                    <SkeletonBlock className="h-9 w-9 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <SkeletonBlock className="h-3.5 w-32" />
                        <SkeletonBlock className="h-2.5 w-44" />
                    </div>
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-16" />
                    <SkeletonBlock className="h-3.5 w-28" />
                </div>
                <div className="space-y-2 max-xl:hidden">
                    <SkeletonBlock className="h-2 w-16" />
                    <SkeletonBlock className="h-3.5 w-24" />
                </div>
                <div className="space-y-2 max-lg:hidden">
                    <SkeletonBlock className="h-2 w-20" />
                    <SkeletonBlock className="h-3.5 w-28" />
                </div>
                <SkeletonBlock className="h-6 w-16 rounded-full max-sm:hidden" />
                <SkeletonBlock className="h-9 w-9 rounded-full" />
                <SkeletonBlock className="h-4 w-4 rounded-full max-sm:hidden" />
            </div>
        ))}
    </div>
);

export const ProjectRowsSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
    <div aria-busy="true" aria-label="Carregando projetos">
        {Array.from({ length: count }).map((_, index) => (
            <div
                key={index}
                className={`grid min-h-[78px] w-full grid-cols-[minmax(230px,1.35fr)_minmax(120px,.7fr)_90px_120px_minmax(150px,1fr)_105px_18px] items-center gap-5 border-t px-5 py-4 sm:px-[30px] max-xl:grid-cols-[minmax(210px,1.3fr)_120px_90px_minmax(150px,1fr)_105px_18px] max-lg:grid-cols-[minmax(200px,1fr)_90px_minmax(140px,1fr)_105px_18px] max-sm:grid-cols-[minmax(0,1fr)_92px_18px] ${ALLYO_BORDER}`}
            >
                <div className="flex items-center gap-[10px]">
                    <SkeletonBlock className="h-[35px] w-[35px] shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <SkeletonBlock className="h-3.5 w-44" />
                        <SkeletonBlock className="h-2.5 w-32" />
                    </div>
                </div>
                <div className="space-y-2 max-xl:hidden">
                    <SkeletonBlock className="h-2 w-12" />
                    <SkeletonBlock className="h-3.5 w-24" />
                </div>
                <div className="space-y-2">
                    <SkeletonBlock className="h-2 w-12" />
                    <SkeletonBlock className="h-3.5 w-8" />
                </div>
                <div className="space-y-2 max-lg:hidden">
                    <SkeletonBlock className="h-2 w-16" />
                    <SkeletonBlock className="h-3.5 w-12" />
                </div>
                <div className="space-y-2 max-sm:hidden">
                    <SkeletonBlock className="h-2 w-20" />
                    <SkeletonBlock className="h-3.5 w-32" />
                </div>
                <div className="space-y-2 max-sm:hidden">
                    <SkeletonBlock className="h-2 w-12" />
                    <SkeletonBlock className="h-3.5 w-20" />
                </div>
                <SkeletonBlock className="h-4 w-4 rounded-full" />
            </div>
        ))}
    </div>
);

export const CreativeGridSkeleton: React.FC<{ count?: number }> = ({ count = 10 }) => (
    <div aria-busy="true" aria-label="Carregando criativos" className="grid grid-cols-1 gap-[10px] min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {Array.from({ length: count }).map((_, index) => (
            <div key={index} className="relative aspect-square overflow-hidden rounded-[10px] bg-[#eceee9] dark:bg-zinc-800/80 animate-pulse">
                <div className="absolute bottom-[10px] left-[10px] h-7 w-28 rounded-full bg-white/80 dark:bg-zinc-700/80" />
            </div>
        ))}
    </div>
);

export const EarningsTableSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
    <div aria-busy="true" aria-label="Carregando ganhos" className="divide-y divide-[#e5e5e5] dark:divide-zinc-800">
        {Array.from({ length: count }).map((_, index) => (
            <div key={index} className="grid grid-cols-[15%_23%_18%_22%_8%_14%] items-center px-[30px] py-4">
                <div className="space-y-1.5 pr-3">
                    <SkeletonBlock className="h-3.5 w-16" />
                    <SkeletonBlock className="h-2.5 w-24" />
                </div>
                <div className="px-3">
                    <SkeletonBlock className="h-3.5 w-28" />
                </div>
                <div className="flex gap-1.5 px-3">
                    <SkeletonBlock className="h-6 w-7 rounded-md" />
                    <SkeletonBlock className="h-6 w-7 rounded-md" />
                </div>
                <div className="px-3">
                    <SkeletonBlock className="h-3.5 w-24" />
                </div>
                <div className="flex justify-center px-2">
                    <SkeletonBlock className="h-8 w-8 rounded-lg" />
                </div>
                <div className="flex justify-end pl-3">
                    <SkeletonBlock className="h-3.5 w-6" />
                </div>
            </div>
        ))}
    </div>
);

export const InboxListSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
    <div aria-busy="true" aria-label="Carregando conversas" className="space-y-1 p-2">
        {Array.from({ length: count }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-xl px-3 py-3">
                <SkeletonBlock className="h-9 w-9 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <SkeletonBlock className="h-3.5 w-28" />
                        <SkeletonBlock className="h-2.5 w-10" />
                    </div>
                    <SkeletonBlock className="h-2.5 w-40" />
                </div>
            </div>
        ))}
    </div>
);

export const InboxMessagesSkeleton: React.FC = () => (
    <div aria-busy="true" aria-label="Carregando mensagens" className="space-y-5 p-6">
        <div className="flex items-start gap-3">
            <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
            <div className="space-y-2">
                <SkeletonBlock className="h-3 w-24" />
                <SkeletonBlock className="h-14 w-64 rounded-2xl sm:w-80" />
            </div>
        </div>
        <div className="flex items-start justify-end gap-3">
            <div className="flex flex-col items-end space-y-2">
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-12 w-56 rounded-2xl sm:w-72" />
            </div>
        </div>
        <div className="flex items-start gap-3">
            <SkeletonBlock className="h-8 w-8 shrink-0 rounded-full" />
            <div className="space-y-2">
                <SkeletonBlock className="h-3 w-28" />
                <SkeletonBlock className="h-16 w-72 rounded-2xl sm:w-96" />
            </div>
        </div>
    </div>
);
