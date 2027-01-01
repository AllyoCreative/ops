import React, { useEffect, useState } from 'react';
import { Camera, Volume2, VolumeX } from 'lucide-react';
import Modal from '../../../../components/common/Modal';
import { useAuth } from '../../../../context/AuthContext';
import { useToast } from '../../../../context/ToastContext';
import api from '../../../../services/api';
import { AllyoField, AllyoInput, AllyoPrimaryButton, AllyoSecondaryButton, AllyoSelect, AllyoToggle } from './AllyoForm';
import { isNotificationSoundMuted, playNotificationSound, setNotificationSoundMuted } from '../../../../utils/notificationSound';

export type AccountModalTab = 'profile' | 'preferences' | null;

export const AllyoUserAccountModal: React.FC<{
    tab: AccountModalTab;
    onClose: () => void;
}> = ({ tab, onClose }) => {
    const { user, refreshUser } = useAuth();
    const { addToast } = useToast();
    const [name, setName] = useState('');
    const [jobTitle, setJobTitle] = useState('');
    const [phone, setPhone] = useState('');
    const [language, setLanguage] = useState('pt-BR');
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [saving, setSaving] = useState(false);
    const [soundMuted, setSoundMuted] = useState(() => isNotificationSoundMuted());

    useEffect(() => {
        if (!tab || !user) return;
        setName(user.name || '');
        setJobTitle(user.jobTitle || '');
        setPhone((user as any).phone || '');
        setLanguage((user as any).language || 'pt-BR');
        setAvatarUrl(user.avatarUrl || null);
        setNewPassword('');
        setSoundMuted(isNotificationSoundMuted());
    }, [tab, user]);

    const handleAvatar = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 1.5 * 1024 * 1024) {
            addToast({ type: 'warning', title: 'Imagem muito grande', message: 'Escolha uma foto de até 1,5 MB.' });
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') setAvatarUrl(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const handleSaveProfile = async (event: React.FormEvent) => {
        event.preventDefault();
        if (name.trim().length < 2) {
            addToast({ type: 'warning', title: 'Informe seu nome completo' });
            return;
        }
        if (newPassword && newPassword.length < 8) {
            addToast({ type: 'warning', title: 'A nova senha deve ter no mínimo 8 caracteres' });
            return;
        }
        setSaving(true);
        try {
            await api.patch('/auth/me', {
                name: name.trim(),
                jobTitle: jobTitle.trim() || undefined,
                phone: phone.trim(),
                language,
                avatarUrl: avatarUrl || null,
                ...(newPassword ? { newPassword } : {}),
            });
            await refreshUser();
            addToast({ type: 'success', title: 'Perfil atualizado' });
            onClose();
        } catch (error: any) {
            addToast({
                type: 'error',
                title: 'Não foi possível salvar o perfil',
                message: error.response?.data?.error || 'Tente novamente em alguns instantes.',
            });
        } finally {
            setSaving(false);
        }
    };

    const toggleSound = (enabled: boolean) => {
        const nextMuted = !enabled;
        setSoundMuted(nextMuted);
        setNotificationSoundMuted(nextMuted);
        if (enabled) playNotificationSound(true);
    };

    const initials = (name || user?.name || 'AL')
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <Modal
            isOpen={Boolean(tab)}
            onClose={onClose}
            title={tab === 'preferences' ? 'Preferências' : 'Meu perfil'}
            size="md"
            footer={
                tab === 'profile' ? (
                    <>
                        <AllyoSecondaryButton type="button" onClick={onClose}>Cancelar</AllyoSecondaryButton>
                        <AllyoPrimaryButton type="submit" form="allyo-profile-form" disabled={saving}>
                            {saving ? 'Salvando...' : 'Salvar alterações'}
                        </AllyoPrimaryButton>
                    </>
                ) : (
                    <AllyoPrimaryButton type="button" onClick={onClose}>Concluir</AllyoPrimaryButton>
                )
            }
        >
            {tab === 'profile' ? (
                <form id="allyo-profile-form" onSubmit={handleSaveProfile} className="space-y-5">
                    <div className="flex items-center gap-4">
                        <label className="group relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0d1e1d] text-sm font-bold text-[#d7e7b1]">
                            {avatarUrl ? (
                                <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
                            ) : (
                                initials
                            )}
                            <span className="absolute inset-0 hidden items-center justify-center bg-black/55 text-white group-hover:flex">
                                <Camera size={16} />
                            </span>
                            <input type="file" accept="image/*" className="sr-only" onChange={handleAvatar} />
                        </label>
                        <div>
                            <strong className="block text-sm font-semibold">{user?.name}</strong>
                            <span className="block text-xs text-zinc-500">{user?.email}</span>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <AllyoField label="Nome completo" required className="sm:col-span-2">
                            <AllyoInput required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
                        </AllyoField>
                        <AllyoField label="Cargo">
                            <AllyoInput value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Ex.: Copywriter" />
                        </AllyoField>
                        <AllyoField label="Telefone">
                            <AllyoInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+55 (11) 99999-9999" />
                        </AllyoField>
                        <AllyoField label="Idioma">
                            <AllyoSelect value={language} onChange={(e) => setLanguage(e.target.value)}>
                                <option value="pt-BR">Português (Brasil)</option>
                                <option value="en">English</option>
                                <option value="es">Español</option>
                            </AllyoSelect>
                        </AllyoField>
                        <AllyoField label="Nova senha" hint="opcional">
                            <AllyoInput
                                type="password"
                                minLength={8}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Mínimo 8 caracteres"
                                autoComplete="new-password"
                            />
                        </AllyoField>
                    </div>
                </form>
            ) : (
                <div className="space-y-4">
                    <AllyoToggle
                        checked={!soundMuted}
                        onChange={toggleSound}
                        label="Som de notificações"
                        description="Toca um alerta sonoro quando chegam novas mensagens, entregas ou tarefas."
                    />
                    <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-[#fafbf8] px-4 py-3 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                        <span className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                            {soundMuted ? <VolumeX size={15} /> : <Volume2 size={15} className="text-[#739044]" />}
                            {soundMuted ? 'Alertas sonoros silenciados' : 'Alertas sonoros ativados'}
                        </span>
                        <button
                            type="button"
                            onClick={() => playNotificationSound(true)}
                            className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        >
                            Testar som
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
};
