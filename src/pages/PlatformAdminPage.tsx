import React, { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  Blocks,
  Settings,
  Tag,
  QrCode,
  PanelLeftClose,
  PanelLeft,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react';
import { OverviewSection } from './admin/OverviewSection';
import { UnitsSection } from './admin/UnitsSection';
import { ModulesSection } from './admin/ModulesSection';
import { ServicesOverviewSection } from './admin/ServicesOverviewSection';
import { PaymentsSection } from './admin/PaymentsSection';
import { SettingsSection } from './admin/SettingsSection';

type SectionKey = 'overview' | 'units' | 'services' | 'payments' | 'modules' | 'settings';

interface MenuItem {
  key: SectionKey;
  label: string;
  icon: LucideIcon;
}

const MENU: MenuItem[] = [
  { key: 'overview', label: 'Painel', icon: LayoutDashboard },
  { key: 'units', label: 'Unidades', icon: Building2 },
  { key: 'services', label: 'Serviços', icon: Tag },
  { key: 'payments', label: 'Pagamentos', icon: QrCode },
  { key: 'modules', label: 'Módulos', icon: Blocks },
  { key: 'settings', label: 'Configurações', icon: Settings },
];

export function PlatformAdminPage() {
  const [section, setSection] = useState<SectionKey>('overview');
  const [collapsed, setCollapsed] = useState(false);

  const current = MENU.find((m) => m.key === section)!;

  return (
    <div className="flex w-full h-screen bg-slate-100 overflow-hidden text-slate-900">
      {/* Sidebar escura estilo WordPress */}
      <aside
        className={`bg-slate-900 text-slate-300 flex flex-col shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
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
        </div>

        <nav className="flex-1 py-3">
          {MENU.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setSection(item.key)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors border-l-[3px] ${
                  active
                    ? 'bg-white/5 text-white border-blue-500'
                    : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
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
          className="h-12 border-t border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {collapsed ? <PanelLeft className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
      </aside>

      {/* Área principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-5 md:px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">Administração Geral</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">{current.label}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-slate-900 leading-tight">Administrador</div>
              <div className="text-[11px] text-slate-400 leading-tight">Painel central</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">A</div>
          </div>
        </header>

        {/* Conteúdo da seção */}
        <main className="flex-1 overflow-y-auto p-5 md:p-8">
          <h1 className="text-2xl font-display font-bold text-slate-900 uppercase tracking-tight mb-6">{current.label}</h1>
          {section === 'overview' && <OverviewSection onGoToUnits={() => setSection('units')} />}
          {section === 'units' && <UnitsSection />}
          {section === 'services' && <ServicesOverviewSection />}
          {section === 'payments' && <PaymentsSection />}
          {section === 'modules' && <ModulesSection />}
          {section === 'settings' && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}
