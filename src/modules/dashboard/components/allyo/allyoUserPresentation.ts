import type { AllyoUser, AllyoUserCategory } from '../../../../services/allyoService';

export const ALLYO_CATEGORY_LABELS: Record<AllyoUserCategory, string> = {
    CREATIVE_EXCELLENCE_SR_MANAGER: 'Creative Excellence Sr. Manager',
    ADMIN_ATENDIMENTO: 'Admin Atendimento',
    ADMIN_CRIATIVO: 'Admin Criativo',
    CREATIVE_ACCOUNT_MANAGER: 'Creative Account Manager',
    CREATIVE_QUALITY_SPECIALIST: 'Creative Quality Specialist',
    CREATIVE_ACCOUNT_SUPPORT: 'Creative Account Support',
    CUSTOMER_SUPPORT: 'Customer Support',
    SQUAD_LEADER: 'Squad Leader',
    ATENDIMENTO: 'Atendimento',
    ART_DIRECTOR: 'Art Director',
    GRAPHIC_DESIGNER: 'Graphic Designer',
    COPYWRITER: 'Copywriter',
    MOTION_DESIGNER: 'Motion Designer',
    VIDEO_MAKER: 'Video Maker / Editor de Vídeo',
    WEB_DEVELOPER: 'Web Developer',
    VOICEOVER: 'Locução / Áudio',
    CRIATIVO: 'Criativo (Geral)',
    CRIATIVO_SMB: 'Criativo SMB',
    CLIENTE: 'Cliente',
};

export const allyoUserRoleLabel = (user: AllyoUser) =>
    user.jobTitle?.trim() || user.categoryLabel?.trim() || ALLYO_CATEGORY_LABELS[user.category] || user.role?.trim() || 'Criativo';

export const isAssignableAllyoUser = (user: AllyoUser) =>
    user.category !== 'CLIENTE' && String(user.status || 'Ativo').toLocaleLowerCase('pt-BR') !== 'inativo';

export const normalizeAllyoPerson = (value: string) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('pt-BR');

const CREATIVE_EARNINGS_CATEGORIES = new Set<string>([
    'ART_DIRECTOR',
    'GRAPHIC_DESIGNER',
    'COPYWRITER',
    'MOTION_DESIGNER',
    'VIDEO_MAKER',
    'WEB_DEVELOPER',
    'VOICEOVER',
    'CRIATIVO',
    'CRIATIVO_SMB',
]);

const MANAGEMENT_CATEGORIES = new Set<string>([
    'CREATIVE_EXCELLENCE_SR_MANAGER',
    'ADMIN_ATENDIMENTO',
    'ADMIN_CRIATIVO',
    'CREATIVE_ACCOUNT_MANAGER',
    'CREATIVE_QUALITY_SPECIALIST',
    'CREATIVE_ACCOUNT_SUPPORT',
    'CUSTOMER_SUPPORT',
    'SQUAD_LEADER',
    'ATENDIMENTO',
    'CLIENTE',
]);

export const isEarningsEligibleUser = (user?: { category?: string | null; role?: string | null; jobTitle?: string | null } | null): boolean => {
    if (!user) return false;
    const cat = String(user.category || '').toUpperCase();
    if (cat && CREATIVE_EARNINGS_CATEGORIES.has(cat)) return true;
    if (cat && MANAGEMENT_CATEGORIES.has(cat)) return false;
    const role = String(user.role || '').toUpperCase();
    if (['ADMIN', 'OWNER', 'SUPER_ADMIN', 'CLIENT'].includes(role)) return false;
    const title = normalizeAllyoPerson(user.jobTitle || '');
    if (/(cam\b|cas\b|cqs\b|account\s*manager|account\s*support|atendimento|gest|gerente|admin|squad\s*leader|customer\s*support)/i.test(title)) {
        return false;
    }
    return /(diretor(?:a)?\s+de\s+arte|art\s*director|graphic\s*designer|designer|copywriter|copy|redator|motion|video\s*maker|videomaker|editor|web\s*dev|dev\b|voiceover|locut|criativo)/i.test(title);
};

export const isArtDirectorUser = (user?: { category?: string | null; jobTitle?: string | null } | null): boolean => {
    if (!user) return false;
    if (String(user.category || '').toUpperCase() === 'ART_DIRECTOR') return true;
    return /(diretor(?:a)?\s+de\s+arte|art\s*director)/i.test(normalizeAllyoPerson(user.jobTitle || ''));
};

export const isCamUser = (user?: { category?: string | null; jobTitle?: string | null } | null): boolean => {
    if (!user) return false;
    const cat = String(user.category || '').toUpperCase();
    if (cat === 'CREATIVE_ACCOUNT_MANAGER') return true;
    return /(\bcam\b|creative\s*account\s*manager|account\s*manager)/i.test(normalizeAllyoPerson(user.jobTitle || ''));
};

export const isOperationalSupportOrManagement = (user?: { category?: string | null; role?: string | null; jobTitle?: string | null } | null): boolean => {
    if (!user) return false;
    const cat = String(user.category || '').toUpperCase();
    if (cat && MANAGEMENT_CATEGORIES.has(cat)) return true;
    const title = normalizeAllyoPerson(user.jobTitle || '');
    return /(\bcam\b|\bcas\b|\bcqs\b|account\s*manager|account\s*support|quality\s*specialist|atendimento|customer\s*support|squad\s*leader|administrador|admin\b|gerente|direcao)/i.test(title);
};
