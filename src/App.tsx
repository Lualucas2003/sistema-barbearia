import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Scissors, LogIn, Lock, Mail } from 'lucide-react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { BarberProvider, useBarberState } from './context/BarberContext';
import { UnitAuthProvider, useUnitAuth, OWNER_AUTH, type UnitAuth } from './context/UnitAuthContext';
import { UnitContextProvider } from './context/UnitContext';
import { Sidebar } from './components/Sidebar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PlatformAdminPage } from './pages/PlatformAdminPage';
import { PlatformLogin } from './pages/PlatformLogin';
import { ClientPortalPage } from './pages/public/ClientPortalPage';
import { MODULE_PAGES } from './pages/moduleRegistry';
import { getTheme, themeVars, buildSurfaceStyle } from './data/themes';
import { slugify } from './data/store';
import { SurfaceBackground } from './components/SurfaceBackground';
import type { ModuleKey, Unit, Barber } from './types';

type HashRoute = { kind: 'cliente' | 'barbearia'; ref: string } | null;

/** Resolve a unidade por slug do nome (preferido) ou por id (compatibilidade). */
function resolveUnit(units: Unit[], ref: string): Unit | undefined {
  return units.find((u) => slugify(u.name) === ref) ?? units.find((u) => u.id === ref);
}

/** Lê o hash da URL: #/agendamento/<slug> (portal do cliente) ou #/empresa/<slug> (sistema da unidade). */
function useHashRoute(): HashRoute {
  const parse = (): HashRoute => {
    // 'empresa'/'barbearia' = sistema da unidade; 'agendamento'/'cliente' = portal do cliente.
    const m = window.location.hash.match(/^#\/(agendamento|cliente|empresa|barbearia)\/(.+)$/);
    if (!m) return null;
    const kind = m[1] === 'empresa' || m[1] === 'barbearia' ? 'barbearia' : 'cliente';
    return { kind, ref: decodeURIComponent(m[2]) };
  };
  const [route, setRoute] = useState<HashRoute>(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

function InvalidLink() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-center p-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">Link inválido</h1>
        <p className="text-slate-500">Esta unidade não foi encontrada.</p>
      </div>
    </div>
  );
}

/** Rota pública do cliente (sem painel administrativo). */
function ClientPortalRoute({ unitRef }: { unitRef: string }) {
  const { units } = usePlatform();
  const unit = resolveUnit(units, unitRef);
  if (!unit) return <InvalidLink />;
  return (
    <BarberProvider unitId={unit.id}>
      <ClientPortalPage unit={unit} />
    </BarberProvider>
  );
}

/** Rota direta para o sistema operacional da unidade (link da barbearia). */
function UnitDeepLink({ unitRef }: { unitRef: string }) {
  const { units } = usePlatform();
  const unit = resolveUnit(units, unitRef);
  if (!unit) return <InvalidLink />;
  return (
    <BarberProvider unitId={unit.id}>
      <UnitAuthGate unit={unit} />
    </BarberProvider>
  );
}

const sessionKey = (id: string) => `barbearia:session:${id}`;

/** Lê a sessão salva: 'owner' ou um barberId. */
function readSessionId(unitId: string): string | null {
  try {
    return sessionStorage.getItem(sessionKey(unitId));
  } catch {
    return null;
  }
}

/** Exige login antes de liberar o sistema da unidade e resolve as capacidades pelo perfil. */
function UnitAuthGate({ unit }: { unit: Unit }) {
  const { barbers, roles } = useBarberState();
  const [sessionId, setSessionId] = useState<string | null>(() => readSessionId(unit.id));

  const login = (id: string) => {
    try { sessionStorage.setItem(sessionKey(unit.id), id); } catch { /* ignore */ }
    setSessionId(id);
  };
  // Sair pelo link do estabelecimento volta ao LOGIN da unidade (não ao painel pai).
  const logout = () => {
    try { sessionStorage.removeItem(sessionKey(unit.id)); } catch { /* ignore */ }
    setSessionId(null);
  };

  if (!sessionId) {
    return <UnitLogin unit={unit} barbers={barbers} onSuccess={login} />;
  }

  // Resolve quem está logado e suas capacidades.
  let auth: UnitAuth;
  if (sessionId === 'owner') {
    auth = OWNER_AUTH;
  } else {
    const barber = barbers.find((b) => b.id === sessionId);
    if (!barber) {
      // barbeiro removido → invalida sessão
      try { sessionStorage.removeItem(sessionKey(unit.id)); } catch { /* ignore */ }
      return <UnitLogin unit={unit} barbers={barbers} onSuccess={login} />;
    }
    const role = roles.find((r) => r.id === barber.roleId);
    auth = role
      ? { isOwner: false, barberId: barber.id, allowedModules: role.modules, viewAll: role.viewAll, editServices: role.editServices, manageTeam: role.manageTeam }
      : { isOwner: false, barberId: barber.id, allowedModules: 'all', viewAll: false, editServices: false, manageTeam: false };
  }

  return (
    <UnitAuthProvider value={auth}>
      <UnitShell unit={unit} onExit={logout} exitLabel="Sair" />
    </UnitAuthProvider>
  );
}

/** Tela de login do sistema da barbearia (dono ou barbeiro). */
function UnitLogin({ unit, barbers, onSuccess }: { unit: Unit; barbers: Barber[]; onSuccess: (sessionId: string) => void }) {
  // Unidade de demonstração já vem com as credenciais do dono preenchidas.
  const [email, setEmail] = useState(unit.demo ? unit.ownerEmail ?? '' : '');
  const [password, setPassword] = useState(unit.demo ? unit.ownerPassword ?? '' : '');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const mail = email.trim().toLowerCase();
    const ownerPass = unit.ownerPassword ?? '123';
    const isOwner = !!unit.ownerEmail && mail === unit.ownerEmail.toLowerCase() && password === ownerPass;
    const barber = barbers.find(
      (b) => b.email && b.email.toLowerCase() === mail && (b.password ?? '123') === password,
    );
    if (isOwner) {
      setError('');
      onSuccess('owner');
    } else if (barber) {
      setError('');
      onSuccess(barber.id);
    } else {
      setError('E-mail ou senha inválidos.');
    }
  };

  return (
    <div style={themeVars(getTheme(unit.themeId), unit.themeDark)} className="min-h-[100dvh] bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl shadow-sm w-full max-w-sm p-8">
        <div className="flex flex-col items-center mb-6 text-center">
          {unit.logoUrl ? (
            <img src={unit.logoUrl} alt={unit.name} className="w-14 h-14 rounded-xl object-contain bg-white border border-slate-200 mb-3" />
          ) : (
            <div className="w-14 h-14 bg-brand-red rounded-xl flex items-center justify-center text-white mb-3">
              <Scissors className="w-7 h-7" />
            </div>
          )}
          <h1 className="font-display text-xl font-bold uppercase tracking-wide text-slate-900">{unit.name}</h1>
          <p className="text-sm text-slate-500">Acesso ao sistema</p>
        </div>

        {unit.demo && (
          <p className="mb-4 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-center">
            Unidade de <strong>demonstração</strong> — credenciais já preenchidas. É só entrar.
          </p>
        )}

        <label className="block mb-3">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">E-mail</span>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <Mail className="w-4 h-4 text-slate-400" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none" required />
          </div>
        </label>

        <label className="block mb-4">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Senha</span>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <Lock className="w-4 h-4 text-slate-400" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••" className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none" required />
          </div>
        </label>

        {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

        <button type="submit" className="w-full flex items-center justify-center gap-2 bg-brand-blue hover:opacity-90 text-white font-semibold py-3 rounded-lg transition-opacity">
          <LogIn className="w-4 h-4" /> Entrar
        </button>
      </form>
    </div>
  );
}

/** Casca de uma unidade: barra lateral com módulos liberados + página ativa. */
function UnitShell({ unit, onExit, exitLabel }: { unit: Unit; onExit: () => void; exitLabel?: string }) {
  const auth = useUnitAuth();
  // Módulos visíveis = módulos da unidade ∩ permitidos pelo perfil.
  const visibleModules =
    auth.allowedModules === 'all' ? unit.modules : unit.modules.filter((m) => auth.allowedModules.includes(m));

  const [activeTab, setActiveTab] = useState<ModuleKey>(visibleModules[0]);
  const safeTab = visibleModules.includes(activeTab) ? activeTab : visibleModules[0];
  const ActivePage = safeTab ? MODULE_PAGES[safeTab] : undefined;

  return (
    <UnitContextProvider value={unit}>
    <div style={buildSurfaceStyle({ themeId: unit.themeId, dark: unit.themeDark, bgColor: unit.bgColor })} className="relative flex flex-col-reverse md:flex-row w-full h-[100dvh] bg-slate-50 overflow-hidden text-slate-900">
      {unit.bgImageUrl && (
        <SurfaceBackground imageUrl={unit.bgImageUrl} dark={unit.themeDark} bgColor={unit.bgColor} opacity={unit.bgImageOpacity} blur={unit.bgImageBlur} />
      )}
      <Sidebar unit={unit} modules={visibleModules} activeTab={safeTab} setActiveTab={setActiveTab} onExit={onExit} exitLabel={exitLabel} />

      <main className="flex-1 overflow-y-auto relative z-10 md:pb-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={safeTab ?? 'empty'}
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {ActivePage ? (
              <ErrorBoundary key={safeTab}>
                <ActivePage />
              </ErrorBoundary>
            ) : (
              <div className="p-10 text-center text-slate-500">Seu perfil não tem acesso a nenhum módulo. Fale com o administrador.</div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
    </UnitContextProvider>
  );
}

function AppShell() {
  const { currentUnit, exitUnit, currentUser } = usePlatform();
  const route = useHashRoute();

  // Links compartilháveis (cliente/barbearia) têm autenticação própria e
  // independem do login do sistema pai.
  if (route?.kind === 'cliente') return <ClientPortalRoute unitRef={route.ref} />;
  if (route?.kind === 'barbearia') return <UnitDeepLink unitRef={route.ref} />;

  // Sistema pai exige login.
  if (!currentUser) {
    return <PlatformLogin />;
  }

  if (!currentUnit) {
    return <PlatformAdminPage />;
  }

  return (
    // key={currentUnit.id} remonta a subárvore ao trocar de unidade,
    // garantindo carga limpa dos dados daquela unidade.
    <React.Fragment key={currentUnit.id}>
      <BarberProvider unitId={currentUnit.id}>
        <UnitShell unit={currentUnit} onExit={exitUnit} />
      </BarberProvider>
    </React.Fragment>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlatformProvider>
        <AppShell />
      </PlatformProvider>
    </ErrorBoundary>
  );
}
