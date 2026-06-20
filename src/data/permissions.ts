import type { PlatformPermission } from '../types';

/** Catálogo de permissões do sistema pai, com rótulo amigável. */
export const PLATFORM_PERMISSIONS: { key: PlatformPermission; label: string }[] = [
  { key: 'overview', label: 'Painel' },
  { key: 'units', label: 'Unidades' },
  { key: 'services', label: 'Serviços' },
  { key: 'payments', label: 'Pagamentos' },
  { key: 'modules', label: 'Módulos' },
  { key: 'settings', label: 'Configurações' },
  { key: 'users', label: 'Usuários' },
  { key: 'roles', label: 'Perfis' },
];

export const ALL_PERMISSIONS: PlatformPermission[] = PLATFORM_PERMISSIONS.map((p) => p.key);
