import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Blocks,
  Settings,
  Tag,
  QrCode,
  Users,
  ShieldHalf,
  LogOut,
  PanelLeftClose,
  PanelLeft,
  LayoutGrid,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { OverviewSection } from './admin/OverviewSection';
import { UnitsSection } from './admin/UnitsSection';
import { ModulesSection } from './admin/ModulesSection';
import { ServicesOverviewSection } from './admin/ServicesOverviewSection';
import { PaymentsSection } from './admin/PaymentsSection';
import { SettingsSection } from './admin/SettingsSection';
import { UsersSection } from './admin/UsersSection';
import { RolesSection } from './admin/RolesSection';
import type { PlatformPermission } from '../types';

interface MenuItem {
  key: PlatformPermission;
  label: string;
  icon: LucideIcon;
}

const MENU: MenuItem[] = [
  { key: 'overview', label: 'Painel', icon: LayoutDashboard },
  { key: 'units', label: 'Unidades', icon: Building2 },
  { key: 'services', label: 'Serviços', icon: Tag },
  { key: 'payments', label: 'Pagamentos', icon: QrCode },
  { key: 'modules', label: 'Módulos', icon: Blocks },
  { key: 'users', label: 'Usuários', icon: Users },
  { key: 'roles', label: 'Perfis', icon: ShieldHalf },
  { key: 'settings', label: 'Configurações', icon: Settings },
];

export function PlatformAdminPage() {
  const { currentUser, hasPermission, logoutPlatform } = usePlatform();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Apenas as seções permitidas para o usuário logado.
  const menu = useMemo(() => MENU.filter((m) => hasPermission(m.key)), [hasPermission]);
  const [section, setSection] = useState<PlatformPermission>(menu[0]?.key ?? 'overview');

  // Garante que a seção ativa seja sempre uma permitida.
  const activeKey = menu.some((m) => m.key === section) ? section : (menu[0]?.key ?? 'overview');
  const current = menu.find((m) => m.key === activeKey);

  const initial = (currentUser?.name ?? 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="flex w-full h-[100dvh] bg-slate-100 overflow-hidden text-slate-900">
      {/* Backdrop do drawer no mobile */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 z-40"
          aria-hidden
        />
      )}

      {/* Sidebar escura estilo WordPress (drawer no mobile) */}
      <aside className={`bg-slate-900 text-slate-300 flex flex-col shrink-0 transition-all duration-200 z-50 fixed md:static inset-y-0 left-0 w-60 ${collapsed ? 'md:w-16' : 'md:w-60'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className={`flex items-center gap-3 h-16 border-b border-white/10 ${collapsed ? 'justify-center px-0' : 'px-5'}`}>
          <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="leading-tight overflow-hidden">
              <div className="font-display font-bold text-white text-sm uppercase tracking-wide truncate">Sistema Pai</div>
              <div className="text-[10px] text-slate-400 truncate">Administração Geral</div>
            </div>
          )}
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden ml-auto p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 py-3">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = activeKey === item.key;
            return (
              <button
                key={item.key}
                onClick={() => { setSection(item.key); setMobileOpen(false); }}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors border-l-[3px] ${
                  active ? 'bg-white/5 text-white border-blue-500' : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className="h-12 border-t border-white/10 hidden md:flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {collapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
      </aside>

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 shrink-0 gap-2">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              title="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-slate-400 hidden sm:inline">Administração Geral</span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="font-semibold text-slate-900 truncate">{current?.label}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-slate-900 leading-tight">{currentUser?.name}</div>
              <div className="text-[11px] text-slate-400 leading-tight">{currentUser?.isSuperAdmin ? 'Super admin' : 'Usuário'}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">{initial}</div>
            <button onClick={logoutPlatform} title="Sair" className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Conteúdo da seção */}
        <main className="flex-1 overflow-y-auto p-5 md:p-8">
          <h1 className="text-2xl font-display font-bold text-slate-900 uppercase tracking-tight mb-6">{current?.label}</h1>
          {activeKey === 'overview' && <OverviewSection onGoToUnits={() => setSection('units')} />}
          {activeKey === 'units' && <UnitsSection />}
          {activeKey === 'services' && <ServicesOverviewSection />}
          {activeKey === 'payments' && <PaymentsSection />}
          {activeKey === 'modules' && <ModulesSection />}
          {activeKey === 'users' && <UsersSection />}
          {activeKey === 'roles' && <RolesSection />}
          {activeKey === 'settings' && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}
