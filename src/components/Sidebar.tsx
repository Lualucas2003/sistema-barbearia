import React from 'react';
import { motion } from 'motion/react';
import { Scissors, ArrowLeft, LogOut } from 'lucide-react';
import { orderModules } from '../data/modules';
import type { ModuleKey, Unit } from '../types';

type SidebarProps = {
  unit: Unit;
  modules: ModuleKey[];
  activeTab: ModuleKey;
  setActiveTab: (tab: ModuleKey) => void;
  onExit: () => void;
  /** Texto do botão de saída (ex.: "Administração Geral" ou "Sair"). */
  exitLabel?: string;
};

export function Sidebar({ unit, modules, activeTab, setActiveTab, onExit, exitLabel = 'Administração Geral' }: SidebarProps) {
  const tabs = orderModules(modules);
  const ExitIcon = exitLabel === 'Sair' ? LogOut : ArrowLeft;

  return (
    <nav className="w-full h-[calc(72px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] md:w-64 md:h-[100dvh] md:pb-0 bg-white border-t md:border-t-0 md:border-r border-slate-200 flex flex-row md:flex-col md:pt-8 md:pb-4 shrink-0 md:overflow-y-auto z-50">
      <div className="hidden md:block px-4 mb-6">
        <button
          onClick={onExit}
          className="flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-slate-700 transition-colors mb-6"
        >
          <ExitIcon className="w-4 h-4" />
          {exitLabel}
        </button>
        <div className="flex items-center gap-3">
          {unit.logoUrl ? (
            <img src={unit.logoUrl} alt={unit.name} className="w-10 h-10 rounded object-contain bg-white border border-slate-200 shrink-0" />
          ) : (
            <div className="w-10 h-10 bg-brand-red rounded flex items-center justify-center text-white shrink-0">
              <Scissors className="w-6 h-6" />
            </div>
          )}
          <div className="overflow-hidden">
            <h1 className="font-display text-lg font-bold tracking-wide text-slate-900 uppercase leading-tight truncate">
              {unit.name}
            </h1>
            {(unit.tagline || unit.segment) && <p className="text-xs text-slate-500 font-medium truncate">{unit.tagline || unit.segment}</p>}
          </div>
        </div>
      </div>

      <div className="flex-1 px-1 md:px-4 flex flex-row md:flex-col items-stretch md:items-center justify-start md:justify-start gap-0.5 md:gap-2 h-full md:h-auto overflow-x-auto md:overflow-x-visible overflow-y-hidden md:overflow-y-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {/* Botão de sair no mobile */}
        <button
          onClick={onExit}
          className="md:hidden flex flex-col items-center justify-center gap-1 shrink-0 min-w-[56px] flex-1 h-full px-1 py-1 text-slate-400"
          title={exitLabel}
        >
          <ExitIcon className="w-6 h-6" />
          <span className="text-[10px] leading-tight">{exitLabel === 'Sair' ? 'Sair' : 'Geral'}</span>
        </button>

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 shrink-0 min-w-[56px] flex-1 md:flex-none md:w-full md:min-w-0 h-full md:h-auto px-1 py-1 md:px-4 md:py-3 text-center md:text-left font-medium rounded-lg transition-colors overflow-hidden group ${
                isActive ? 'text-brand-blue md:text-white' : 'text-slate-500 hover:text-slate-900 md:hover:bg-slate-100'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="active-tab"
                  className="hidden md:block absolute inset-0 bg-brand-blue"
                  initial={false}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              {isActive && (
                <motion.div
                  layoutId="active-tab-mobile"
                  className="md:hidden absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-brand-blue rounded-b-full"
                  initial={false}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <Icon className="w-6 h-6 md:w-5 md:h-5 relative z-10" />
              <span className="text-[10px] md:text-base relative z-10 leading-tight">{tab.short}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
