import api from './api';

export interface AllyoDemandFile {
    id: string;
    name: string;
    fileKey?: string;
    contentType?: string;
    sizeBytes?: number;
    category?: string;
    fileUrl?: string;
    downloadUrl?: string;
    createdAt?: string;
}

export interface AllyoDemandBriefing {
    objective?: string;
    targetAudience?: string;
    deliverables?: string[];
    formats?: string[];
    creativeDirection?: string[];
    references?: string;
    referenceLinks?: string[];
    notes?: string;
    creditsEstimated?: number;
    creditsConsumed?: number;
    estimatedHours?: number;
    durationHours?: number;
}

export interface AllyoReviewComment {
    id: number;
    author: string;
    text: string;
    time: string;
    resolved: boolean;
    version: number;
    page?: number;
    point?: { x: number; y: number };
    annotationId?: number;
    createdAt?: string;
}

export interface AllyoReviewAnnotation {
    id: number;
    type: 'draw' | 'arrow' | 'rectangle' | 'text' | string;
    version: number;
    page?: number;
    color: string;
    width: number;
    points?: Array<{ x: number; y: number }>;
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    point?: { x: number; y: number };
    text?: string;
    [key: string]: any;
}

export interface AllyoDesignAsset {
    id: number;
    projectId: string;
    taskId?: string | null;
    name: string;
    version: string;
    color: string;
    approved: boolean;
    fileUrl?: string;
    sourceFileUrl?: string;
    thumbnailUrl?: string;
    contentType?: string;
    textContent?: string | null;
    createdAt: string;
    comments?: AllyoReviewComment[];
    annotations?: AllyoReviewAnnotation[];
}

export interface AllyoClient {
    id: string;
    name: string;
    slug?: string;
    segment: string;
    monthlyCredits: number;
    creditBank?: number;
    availableCredits?: number;
    usedCredits: number;
    cam: string;
    contractEnd: string;
    contractEndDate?: string;
    since: string;
    logo?: string;
    projectsCount?: number;
    usersCount?: number;
    legalName?: string;
    document?: string;
    area?: string;
    tier?: '1' | '2' | '3' | string;
    contractStart?: string;
    responsibleEmail?: string;
    fileNamingPattern?: string;
    aiRestricted?: boolean;
    requireTwoFactor?: boolean;
    billingStatus?: 'OK' | 'Aviso' | 'Bloqueado' | string;
    notes?: string;
    creativeDirection?: string;
    team?: string[];
    teamMemberIds?: string[];
    teamMembers?: AllyoUser[];
    operationalPolicy?: {
        planName: string;
        contractStatus: 'VIGENTE' | 'EM_RENOVACAO' | 'SUSPENSO' | 'ENCERRADO';
        planStatus: 'ATIVO' | 'PAUSADO' | 'CANCELADO';
        boosterIncluded: boolean;
        monthlyBoosterUnits: number;
        simultaneousTaskLimit: number;
    };
}

export interface ClientsResponse {
    count: number;
    clients: AllyoClient[];
}

export type AllyoUserCategory =
    | 'ATENDIMENTO'
    | 'CRIATIVO'
    | 'CLIENTE'
    | 'ADMIN_ATENDIMENTO'
    | 'ADMIN_CRIATIVO'
    | 'CRIATIVO_SMB'
    | 'SQUAD_LEADER'
    | 'CREATIVE_EXCELLENCE_SR_MANAGER'
    | 'CREATIVE_ACCOUNT_MANAGER'
    | 'CREATIVE_QUALITY_SPECIALIST'
    | 'CREATIVE_ACCOUNT_SUPPORT'
    | 'CUSTOMER_SUPPORT'
    | 'ART_DIRECTOR'
    | 'GRAPHIC_DESIGNER'
    | 'COPYWRITER'
    | 'MOTION_DESIGNER'
    | 'VIDEO_MAKER'
    | 'WEB_DEVELOPER'
    | 'VOICEOVER';

export interface AllyoUser {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    category: AllyoUserCategory;
    categoryLabel?: string;
    role?: string;
    jobTitle?: string;
    team?: string;
    language?: string;
    status?: 'Ativo' | 'Convite enviado' | 'Inativo' | string;
    hierarchy?: { level: number; label: string };
    client?: { id: string; name: string } | null;
    createdAt?: string;
}

export interface UsersResponse {
    count: number;
    users: AllyoUser[];
}

export type AllyoImpersonationResponse =
    | {
        mode: 'manyspace';
        token: string;
        user: import('../types').User;
        expiresAt: string;
    }
    | {
        mode: 'allyo-space';
        redirectUrl: string;
        expiresAt?: string;
    };

export interface AllyoPermissions {
    canManageWorkspace: boolean;
    canManageProjects: boolean;
    category: AllyoUserCategory | null;
    source: 'workspace' | 'allyo-category' | 'none';
}

export type AllyoCatalogProductStatus = 'draft' | 'published' | 'archived';

export interface AllyoCatalogProduct {
    code: string;
    name: string;
    description: string;
    imageUrl?: string | null;
    category: string;
    subcategory?: string | null;
    specialistRole: string;
    status: AllyoCatalogProductStatus;
    catalogVisibility: 'public' | 'internal';
    publishedInPublicCatalog: boolean;
    visibleToClient: boolean;
    slaHours: number;
    deliveryQuantity?: number | null;
    billing: {
        label?: string | null;
        ruleKey?: string | null;
        unit: string;
        step: number;
        includedGroups: number;
        includedQuantity: number;
        countablePieces: boolean;
        maxQuantity?: number | null;
        unitNote?: string | null;
        wordsPerUnit?: number | null;
        characterCredits?: number | null;
    };
    credits: {
        original: number;
        additional?: number | null;
        resize?: number | null;
        variation?: number | null;
        additionalAllowed: boolean;
        resizeAllowed: boolean;
        variationAllowed: boolean;
    };
    formats: {
        editable: string[];
        final: string[];
        available: string[];
        sizesAndRatios: string[];
        channels: string[];
    };
    addons: Array<{ code: string; name: string; credits: number; billable: boolean }>;
    relatedOptions: string[];
    sourceUrl?: string | null;
    version?: number;
    effectiveFrom?: string | null;
    effectiveUntil?: string | null;
}

export interface AllyoCatalogResponse {
    products: AllyoCatalogProduct[];
    engine?: Record<string, unknown>;
    managementPolicy?: Record<string, unknown>;
    schemaVersion?: string;
}

export type AllyoCatalogProductPayload = Omit<AllyoCatalogProduct, 'version' | 'effectiveFrom' | 'effectiveUntil'>;

export interface CreateAllyoUserPayload {
    name: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    category: AllyoUserCategory;
    jobTitle?: string;
    team?: string;
    language: string;
    clientId?: string;
}

export interface UpdateAllyoUserPayload extends Omit<CreateAllyoUserPayload, 'email' | 'avatarUrl'> {
    status?: 'Ativo' | 'Convite enviado' | 'Inativo';
}

export interface CreateAllyoClientPayload {
    name: string;
    legalName?: string;
    document?: string;
    segment: string;
    area?: string;
    tier: '1' | '2' | '3';
    monthlyCredits: number;
    contractStart?: string;
    contractEnd?: string;
    cam?: string;
    responsibleEmail?: string;
    logo?: string;
    fileNamingPattern?: string;
    aiRestricted: boolean;
    requireTwoFactor: boolean;
    billingStatus: 'OK' | 'Aviso' | 'Bloqueado';
    notes?: string;
    creativeDirection?: string;
    teamMemberIds: string[];
    operationalPolicy: {
        planName: string;
        contractStatus: 'VIGENTE' | 'EM_RENOVACAO' | 'SUSPENSO' | 'ENCERRADO';
        planStatus: 'ATIVO' | 'PAUSADO' | 'CANCELADO';
        boosterIncluded: boolean;
        monthlyBoosterUnits: number;
        simultaneousTaskLimit: number;
    };
}

export interface AllyoDemand {
    id: string;
    name: string;
    service: string;
    status: 'Em andamento' | 'Em revisão' | 'Concluído' | 'Rascunho' | string;
    deadline?: string;
    progress: number;
    tasks: number;
    unread: number;
    accent?: string;
    team: string[];
    description?: string;
    workspace?: { id: string; name: string; plan?: string };
    briefing?: AllyoDemandBriefing | null;
    tasksList?: AllyoDemandTask[];
    designsCount: number;
    designs?: AllyoDesignAsset[];
    files?: AllyoDemandFile[];
    messagesCount: number;
    createdAt: string;
    updatedAt: string;
}

export interface AllyoDemandTask {
    id: string;
    publicId: string;
    projectId: string;
    title: string;
    team: string;
    assignee?: string | null;
    assigneeId?: string | null;
    status: 'A iniciar' | 'Em andamento' | 'Em revisão' | 'Concluído' | string;
    delivery?: string | null;
    version?: string | null;
    taskType?: string | null;
    deliverySchema?: { taskType?: string | null; [key: string]: unknown } | null;
    workflowStage?: string;
    dependsOn?: string[];
    requiresClientApproval?: boolean;
    dependencyBlocked?: boolean;
    credits?: number;
    creditsConsumed?: number;
    estimatedHours?: number;
    deadlineAt?: string | null;
    originalDeadlineAt?: string | null;
    booster?: {
        approvedUnits: number;
        pendingRequest?: AllyoBoosterRequest | null;
        requests?: AllyoBoosterRequest[];
    };
    deadlineDays?: number;
    orderIndex?: number;
    files?: AllyoDemandFile[];
    briefing?: {
        inheritedFromProject: boolean;
        taskType?: string | null;
        catalogCode?: string | null;
        overview?: string | null;
        objective?: string | null;
        audience?: string | null;
        tone?: string | null;
        deliverables: string[];
        formats: string[];
        creativeDirection: string[];
        references?: string;
        referenceLinks?: string[];
        deliverySchema?: {
            version?: number;
            taskType?: string | null;
            structure?: string | null;
            itemLabel?: string | null;
            items?: Array<{
                id?: string;
                position?: number;
                label?: string;
                title?: string;
                copy?: string;
                instructions?: string;
                cta?: string;
            }>;
        };
    };
    feedback?: {
        id?: string;
        rating: number;
        comment?: string | null;
        createdAt?: string;
    } | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface AllyoBoosterRequest {
    id: string;
    taskId: string;
    projectId: string;
    workspaceId?: string | null;
    requestedByName?: string | null;
    reason?: string | null;
    units: number;
    credits: number;
    slaHours: number;
    revisionNumber: number;
    category?: string | null;
    startsAt: string;
    originalDeadlineAt?: string | null;
    acceleratedDeadlineAt: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    decisionNote?: string | null;
    createdAt: string;
}

export interface DemandsResponse {
    count: number;
    demands: AllyoDemand[];
    metrics?: {
        averageRating?: number | null;
        ratingCount?: number;
        recentFeedbacks?: Array<{
            id: string;
            rating: number;
            comment?: string | null;
            taskTitle?: string;
            clientName?: string;
            createdAt?: string;
        }>;
    };
}

export interface DesignSubmission {
    name: string;
    taskId?: string;
    version?: string;
    color?: string;
    fileKey?: string;
    fileUrl?: string;
    sourceFileUrl?: string;
    thumbnailUrl?: string;
    textContent?: string;
    aiGenerated?: boolean;
    files?: Array<{
        name: string;
        fileKey?: string;
        fileUrl?: string;
        thumbnailUrl?: string;
        sourceFileUrl?: string;
        order: number;
    }>;
}

export interface OpsInboxParticipant {
    id: string;
    name: string;
    role?: string | null;
    initials?: string | null;
    avatarUrl?: string | null;
}

export interface OpsInboxThread {
    id: string;
    sourceType?: 'client' | 'project';
    projectId?: string;
    workspaceId: string;
    workspaceName: string;
    workspaceLogo?: string | null;
    title: string;
    subtitle?: string;
    kind: string;
    status?: string;
    completed?: boolean;
    participants?: OpsInboxParticipant[];
    messagesCount: number;
    lastMessage: {
        id: string;
        text: string;
        authorName: string;
        authorRole?: string | null;
        createdAt: string;
    } | null;
    updatedAt: string;
}

export interface OpsInboxMessage {
    id: string;
    threadId: string;
    authorName: string;
    authorRole?: string | null;
    initials: string;
    text: string;
    createdAt: string;
    isTeam?: boolean;
    isInternal?: boolean;
}

export interface OpsBrandBrainKit {
    id: string;
    name: string;
    initials: string;
    color?: string | null;
    description?: string | null;
    profile?: Record<string, any> | null;
    assets: Array<{
        id: string;
        name: string;
        folder: string;
        meta: string;
        url: string | null;
    }>;
}

export interface ProjectMessagePayload {
    person?: string;
    role?: string;
    initials?: string;
    text: string;
}

export const allyoService = {
    async getPermissions(): Promise<AllyoPermissions> {
        const response = await api.get('/ops/permissions');
        return response.data;
    },

    async getCatalog(): Promise<AllyoCatalogResponse> {
        const response = await api.get('/ops/catalog');
        return response.data;
    },

    async uploadCatalogProductImage(file: File, productCode?: string): Promise<{ imageUrl: string; persisted: boolean }> {
        try {
            const presignRes = await api.post('/ops/catalog/images/presign', {
                fileName: file.name,
                contentType: file.type || 'image/png',
                productCode,
            });
            const { uploadUrl, fileUrl } = presignRes.data || {};
            if (uploadUrl && fileUrl) {
                const putRes = await fetch(uploadUrl, {
                    method: 'PUT',
                    headers: { 'Content-Type': file.type || 'image/png' },
                    body: file,
                });
                if (putRes.ok) {
                    return { imageUrl: fileUrl, persisted: true };
                }
            }
        } catch {
            // fallback para upload multipart via servidor
        }
        const formData = new FormData();
        formData.append('file', file);
        if (productCode) formData.append('productCode', productCode);
        const response = await api.post('/ops/catalog/images', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 120_000,
        });
        return response.data;
    },

    async removeCatalogProductImage(code: string): Promise<{ success: boolean; productCode: string }> {
        const response = await api.delete(`/ops/catalog/products/${encodeURIComponent(code)}/image`);
        return response.data;
    },

    async createCatalogProduct(data: AllyoCatalogProductPayload): Promise<{ product: AllyoCatalogProduct }> {
        const response = await api.post('/ops/catalog/products', data);
        return response.data;
    },

    async updateCatalogProduct(code: string, data: Partial<AllyoCatalogProductPayload> & { expectedVersion?: number }): Promise<{ product: AllyoCatalogProduct }> {
        const response = await api.patch(`/ops/catalog/products/${encodeURIComponent(code)}`, data);
        return response.data;
    },

    async publishCatalogProduct(code: string, expectedVersion?: number): Promise<{ product: AllyoCatalogProduct }> {
        const response = await api.post(`/ops/catalog/products/${encodeURIComponent(code)}/publish`, expectedVersion ? { expectedVersion } : {});
        return response.data;
    },

    async archiveCatalogProduct(code: string): Promise<{ success: boolean; code: string; status: 'archived' }> {
        const response = await api.delete(`/ops/catalog/products/${encodeURIComponent(code)}`);
        return response.data;
    },

    /**
     * Busca todas as demandas dos clientes no Allyo Space
     */
    async getDemands(params?: { status?: string; workspaceId?: string }): Promise<DemandsResponse> {
        const response = await api.get('/ops/demands', { params });
        return response.data;
    },

    async getBoosterRequests(status?: AllyoBoosterRequest['status']): Promise<{ count: number; requests: AllyoBoosterRequest[] }> {
        const response = await api.get('/ops/boosters', { params: { status } });
        return response.data;
    },

    async requestBooster(data: {
        taskId: string;
        projectId: string;
        workspaceId?: string;
        reason?: string;
        units: number;
        credits: number;
        slaHours: number;
        revisionNumber?: number;
        category?: string;
        startsAt: string;
        originalDeadlineAt?: string;
    }): Promise<{ request: AllyoBoosterRequest }> {
        const response = await api.post('/ops/boosters', data);
        return response.data;
    },

    async decideBooster(id: string, status: 'APPROVED' | 'REJECTED', note?: string): Promise<{ request: AllyoBoosterRequest }> {
        const response = await api.patch(`/ops/boosters/${encodeURIComponent(id)}/decision`, { status, note });
        return response.data;
    },

    /**
     * Busca todos os clientes / workspaces cadastrados na Allyo Space
     */
    async getClients(params?: { scope?: 'assigned' }): Promise<ClientsResponse> {
        const response = await api.get('/ops/clients', { params });
        return response.data;
    },

    /**
     * Cadastra uma empresa que responde contratualmente pelos projetos.
     */
    async createClient(data: CreateAllyoClientPayload): Promise<{ client: AllyoClient }> {
        const response = await api.post('/ops/clients', data);
        return response.data;
    },

    async updateClient(id: string, data: CreateAllyoClientPayload): Promise<{ client: AllyoClient }> {
        const response = await api.patch(`/ops/clients/${id}`, data);
        return response.data;
    },

    async addClientCredits(id: string, data: { amount: number; note?: string }): Promise<{ client: AllyoClient }> {
        const response = await api.post(`/ops/clients/${id}/credits`, data);
        return response.data;
    },

    /**
     * Lista usuários internos e usuários dos clientes com sua posição hierárquica.
     */
    async getUsers(params?: { category?: AllyoUserCategory; clientId?: string }): Promise<UsersResponse> {
        const response = await api.get('/ops/users', { params });
        return response.data;
    },

    /**
     * Cria um usuário e deriva suas permissões a partir da categoria informada.
     */
    async createUser(data: CreateAllyoUserPayload): Promise<{ user: AllyoUser }> {
        const response = await api.post('/ops/users', data);
        return response.data;
    },

    async updateUser(id: string, data: UpdateAllyoUserPayload): Promise<{ user: AllyoUser }> {
        const response = await api.patch(`/ops/users/${id}`, data);
        return response.data;
    },

    async impersonateUser(id: string): Promise<AllyoImpersonationResponse> {
        const response = await api.post(`/ops/users/${encodeURIComponent(id)}/impersonate`);
        return response.data;
    },

    /**
     * Atualiza o estado do projeto. O prazo é calculado automaticamente pela stack.
     */
    async updateProjectStatus(
        projectId: string,
        data: {
            status?: 'Em andamento' | 'Em revisão' | 'Concluído' | 'Rascunho' | string;
            progress?: number;
            tasks?: number;
        }
    ) {
        const response = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/status`, data);
        return response.data;
    },

    async deleteProject(projectId: string): Promise<{ success: boolean; projectId: string }> {
        const response = await api.delete(`/ops/projects/${encodeURIComponent(projectId)}`, {
            data: { confirmProjectId: projectId },
        });
        return response.data;
    },

    async createProjectTask(projectId: string, data: { title: string; team?: string; assignee?: string | null; assigneeId?: string | null; status?: string; delivery?: string | null; taskType?: string | null; workflowStage?: string; dependsOn?: string[]; requiresClientApproval?: boolean; credits?: number; deadlineDays?: number; orderIndex?: number }) {
        const response = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/tasks`, data);
        return response.data;
    },

    async updateTask(taskId: string, data: { status?: string; title?: string; team?: string; assignee?: string | null; assigneeId?: string | null; delivery?: string | null; version?: string | null; taskType?: string | null; workflowStage?: string; dependsOn?: string[]; requiresClientApproval?: boolean; credits?: number; deadlineDays?: number; orderIndex?: number }) {
        const response = await api.patch(`/ops/tasks/${encodeURIComponent(taskId)}`, data);
        return response.data;
    },

    async getTaskMembers(taskId: string): Promise<{
        members: Array<{ userId: string; name: string; jobTitle?: string | null; avatarUrl?: string | null; role: 'RESPONSIBLE' | 'OBSERVER' }>;
        candidates: AllyoUser[];
    }> {
        const response = await api.get(`/ops/tasks/${encodeURIComponent(taskId)}/members`);
        return response.data;
    },

    async updateTaskMembers(
        taskId: string,
        members: Array<{ userId: string; role: 'RESPONSIBLE' | 'OBSERVER' }>,
        actorName = 'Equipe Allyo',
    ) {
        const response = await api.put(`/ops/tasks/${encodeURIComponent(taskId)}/members`, { members, actorName });
        return response.data;
    },

    async deleteTask(taskId: string) {
        const response = await api.delete(`/ops/tasks/${encodeURIComponent(taskId)}`);
        return response.data;
    },

    /**
     * Faz upload de arquivo para a entrega (PDF, imagem, etc) — usa presigned URL direta para Cloudflare R2 quando disponível
     */
    async uploadDeliveryFile(
        projectId: string,
        file: File,
        onProgress?: (percent: number) => void
    ): Promise<{ name: string; size: number; fileKey: string; fileUrl: string; contentType: string }> {
        const contentType = file.type || 'application/octet-stream';
        try {
            const presignRes = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/designs/presign`, {
                fileName: file.name,
                contentType,
            });
            const { uploadUrl, fileKey, fileUrl } = presignRes.data || {};
            if (uploadUrl && fileKey && fileUrl) {
                await new Promise<void>((resolve, reject) => {
                    const xhr = new XMLHttpRequest();
                    xhr.open('PUT', uploadUrl);
                    xhr.setRequestHeader('Content-Type', contentType);
                    xhr.upload.onprogress = (ev) => {
                        if (ev.lengthComputable && onProgress) {
                            onProgress(Math.round((ev.loaded * 100) / ev.total));
                        }
                    };
                    xhr.onload = () => {
                        if (xhr.status >= 200 && xhr.status < 300) resolve();
                        else reject(new Error(`R2 upload failed with HTTP ${xhr.status}`));
                    };
                    xhr.onerror = () => reject(new Error('R2 upload network error'));
                    xhr.send(file);
                });
                onProgress?.(100);
                return {
                    name: file.name,
                    size: file.size,
                    fileKey,
                    fileUrl,
                    contentType,
                };
            }
        } catch {
            // fallback para upload multipart via servidor
        }

        const dataBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
            reader.readAsDataURL(file);
        });
        const response = await api.post(
            `/ops/projects/${encodeURIComponent(projectId)}/designs/upload`,
            {
                fileName: file.name,
                contentType,
                dataBase64,
            },
            {
                timeout: 90_000,
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total && onProgress) {
                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        onProgress(percent);
                    }
                },
            }
        );
        onProgress?.(100);
        return response.data;
    },

    /**
     * Submete uma nova versão de design para revisão do cliente
     */
    async submitDesignRevision(projectId: string, data: DesignSubmission) {
        const response = await api.post(`/ops/projects/${projectId}/designs`, data);
        return response.data;
    },

    /**
     * Envia mensagem no chat da demanda
     */
    async sendProjectMessage(projectId: string, data: ProjectMessagePayload) {
        const response = await api.post(`/ops/projects/${projectId}/messages`, data);
        return response.data;
    },

    async requestProjectClosure(projectId: string, note?: string) {
        const response = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/closure-request`, { note });
        return response.data;
    },

    /**
     * Atribui criativos à equipe da demanda
     */
    async assignProjectTeam(projectId: string, teamMemberIds: string[]) {
        const response = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/assign`, { teamMemberIds });
        return response.data;
    },

    /**
     * Alterna a liberação do Brand Brain para o cliente
     */
    async updateBrandBrainAccess(workspaceId: string, access: 'available' | 'unavailable') {
        const response = await api.post(`/ops/workspaces/${workspaceId}/brand-brain`, { access });
        return response.data;
    },

    /**
     * Busca os detalhes completos da entrega com anotações e comentários pontuais
     */
    async getDesignReview(designId: number): Promise<AllyoDesignAsset> {
        const response = await api.get(`/ops/designs/${designId}/review`);
        return response.data;
    },

    /**
     * Alterna o status de resolvido de um comentário na revisão
     */
    async toggleCommentResolved(designId: number, commentId: number, resolved: boolean): Promise<{ id: number; resolved: boolean }> {
        const response = await api.patch(`/ops/designs/${designId}/comments/${commentId}`, { resolved });
        return response.data;
    },

    /**
     * Adiciona um comentário da equipe na revisão da entrega
     */
    async addDesignComment(designId: number, data: { text: string; version?: number; page?: number; point?: { x: number; y: number }; annotationId?: number }): Promise<any> {
        const response = await api.post(`/ops/designs/${designId}/comments`, data);
        return response.data;
    },

    /**
     * Busca o histórico de mensagens do projeto
     */
    async getProjectMessages(projectId: string): Promise<{ count: number; messages: any[] }> {
        const response = await api.get(`/ops/projects/${encodeURIComponent(projectId)}/messages`);
        return response.data;
    },

    /**
     * Lista todas as conversas da Caixa de Entrada (Inbox geral dos clientes)
     */
    async getInboxThreads(params?: { search?: string; workspaceId?: string; includeCompleted?: boolean }): Promise<{
        threads: OpsInboxThread[];
        clientChannels?: OpsInboxThread[];
        projectThreads?: OpsInboxThread[];
        completedProjectsCount?: number;
    }> {
        const response = await api.get('/ops/inbox', {
            params: {
                ...params,
                ...(params?.includeCompleted ? { includeCompleted: 'true' } : {}),
            },
        });
        return response.data;
    },

    /**
     * Busca as mensagens de uma conversa da Caixa de Entrada
     */
    async getInboxMessages(threadId: string): Promise<{ thread: any; messages: OpsInboxMessage[] }> {
        const response = await api.get(`/ops/inbox/threads/${encodeURIComponent(threadId)}/messages`);
        return response.data;
    },

    /**
     * Responde uma conversa da Caixa de Entrada como equipe Allyo
     */
    async sendInboxMessage(threadId: string, text: string): Promise<OpsInboxMessage> {
        const response = await api.post(`/ops/inbox/threads/${encodeURIComponent(threadId)}/messages`, { text });
        return response.data;
    },

    /**
     * Envia proposta de plano de projeto (créditos + prazo + escopo) para aprovação do cliente no Space
     */
    async sendProjectPlanProposal(
        projectId: string,
        data: {
            scope: string;
            deliverables?: string[];
            estimatedCredits?: number;
            estimatedHours?: number;
            deadline?: string;
            note?: string;
        }
    ): Promise<{ success: boolean; project: any }> {
        const response = await api.post(`/ops/projects/${encodeURIComponent(projectId)}/plan-proposal`, data);
        return response.data;
    },

    /**
     * Consulta o Brand Brain e os arquivos da Biblioteca de um cliente
     */
    async getClientBrandBrain(workspaceId: string): Promise<{ workspace: { id: string; name: string }; kits: OpsBrandBrainKit[] }> {
        const response = await api.get(`/ops/clients/${encodeURIComponent(workspaceId)}/brand-brain`);
        return response.data;
    },

    /**
     * Exclui permanentemente um cliente (banco de dados + arquivos no Cloudflare R2)
     */
    async deleteClient(clientId: string): Promise<{ success: boolean; deletedObjects?: number }> {
        const response = await api.delete(`/ops/clients/${encodeURIComponent(clientId)}`);
        return response.data;
    },

    /**
     * Ativa a trava de segurança interna marcando o workspace atual do operador como isInternal = true
     */
    async bootstrapInternalWorkspace(): Promise<{ success: boolean; workspaceId: string; isInternal: boolean }> {
        const response = await api.post('/ops/bootstrap-internal');
        return response.data;
    },

    async getEarningsRules(): Promise<{ rules: EarningsRulesConfig; defaults: EarningsRulesConfig }> {
        const response = await api.get('/ops/earnings-rules');
        return response.data;
    },

    async updateEarningsRules(rules: EarningsRulesConfig): Promise<{ rules: EarningsRulesConfig }> {
        const response = await api.put('/ops/earnings-rules', rules);
        return response.data;
    },
};

export interface EarningsTier {
    minCredits: number;
    maxCredits: number | null;
    ratePerCredit: number;
    fixedAmount?: number | null;
    label: string;
}

export interface EarningsProfileRule {
    label: string;
    tiers: EarningsTier[];
}

export interface EarningsRulesConfig {
    artDirector: EarningsProfileRule;
    creative: EarningsProfileRule;
}

export default allyoService;
