import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MapPin,
  Instagram,
  LocateFixed,
  CreditCard,
  ExternalLink,
  ImagePlus,
  Trash2,
  Zap,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MODULES, MODULE_KEYS } from '../../data/modules';
import { fileToResizedDataUrl } from '../../data/image';
import { THEMES, DEFAULT_THEME_ID, getTheme, themeVars, shadeScale } from '../../data/themes';
import { SEGMENTS, DEFAULT_SEGMENT } from '../../data/segments';
import { Moon, Sun, KeyRound, Monitor, Smartphone } from 'lucide-react';
import {
  MONTHLY_FEE,
  SETUP_FEE,
  defaultBilling,
  brl,
  discountAmount,
  effectiveMonthly,
  firstMonthTotal,
  discountScopeLabel,
} from '../../data/billing';
import type { ModuleKey, Unit, Billing, Discount } from '../../types';

export function UnitEditor({ unit, onClose }: { unit?: Unit; onClose: () => void }) {
  const { addUnit, updateUnit, automations, modulePrices, conditions, unitMetric } = usePlatform();
  const isEditing = !!unit;
  const billing0 = unit?.billing ?? defaultBilling();

  // Básico
  const [name, setName] = useState(unit?.name ?? '');
  const [tagline, setTagline] = useState(unit?.tagline ?? '');
  const [segment, setSegment] = useState(unit?.segment ?? DEFAULT_SEGMENT);

  // Logo
  const [logoUrl, setLogoUrl] = useState(unit?.logoUrl ?? '');
  const [logoError, setLogoError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError('');
    try {
      const dataUrl = await fileToResizedDataUrl(file, 256);
      setLogoUrl(dataUrl);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Falha ao processar a imagem.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Localização
  const [address, setAddress] = useState(unit?.location?.address ?? '');
  const [latitude, setLatitude] = useState(unit?.location?.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(unit?.location?.longitude?.toString() ?? '');
  const [locating, setLocating] = useState(false);

  // Instagram
  const [instagram, setInstagram] = useState(unit?.instagram ?? '');

  // Login de acesso ao sistema
  const [ownerEmail, setOwnerEmail] = useState(unit?.ownerEmail ?? '');
  const [ownerPassword, setOwnerPassword] = useState(unit?.ownerPassword ?? '123');

  // Aparência — tela dos barbeiros
  const [themeId, setThemeId] = useState(unit?.themeId ?? DEFAULT_THEME_ID);
  const [themeDark, setThemeDark] = useState(unit?.themeDark ?? false);
  const [bgColor, setBgColor] = useState(unit?.bgColor ?? '');
  const [bgImage, setBgImage] = useState(unit?.bgImageUrl ?? '');
  const [bgOpacity, setBgOpacity] = useState(unit?.bgImageOpacity ?? 1);
  const [bgBlur, setBgBlur] = useState(unit?.bgImageBlur ?? 0);

  // Aparência — tela do cliente (agendamento)
  const [cThemeId, setCThemeId] = useState(unit?.clientThemeId ?? unit?.themeId ?? DEFAULT_THEME_ID);
  const [cThemeDark, setCThemeDark] = useState(unit?.clientThemeDark ?? unit?.themeDark ?? false);
  const [cBgColor, setCBgColor] = useState(unit?.clientBgColor ?? unit?.bgColor ?? '');
  const [cBgImage, setCBgImage] = useState(unit?.clientBgImageUrl ?? '');
  const [cBgOpacity, setCBgOpacity] = useState(unit?.clientBgImageOpacity ?? 1);
  const [cBgBlur, setCBgBlur] = useState(unit?.clientBgImageBlur ?? 0);

  const [scope, setScope] = useState<'barbeiros' | 'cliente'>('barbeiros');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const bgFileRef = useRef<HTMLInputElement>(null);
  const [bgError, setBgError] = useState('');

  // Escopo ativo (qual tela está sendo editada).
  const A = scope === 'barbeiros'
    ? { themeId, setThemeId, dark: themeDark, setDark: setThemeDark, bgColor, setBgColor, bgImage, setBgImage, opacity: bgOpacity, setOpacity: setBgOpacity, blur: bgBlur, setBlur: setBgBlur }
    : { themeId: cThemeId, setThemeId: setCThemeId, dark: cThemeDark, setDark: setCThemeDark, bgColor: cBgColor, setBgColor: setCBgColor, bgImage: cBgImage, setBgImage: setCBgImage, opacity: cBgOpacity, setOpacity: setCBgOpacity, blur: cBgBlur, setBlur: setCBgBlur };

  const handleBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgError('');
    try {
      const url = await fileToResizedDataUrl(file, 1280, 0.72);
      A.setBgImage(url);
    } catch (err) {
      setBgError(err instanceof Error ? err.message : 'Falha ao processar a imagem.');
    } finally {
      if (bgFileRef.current) bgFileRef.current.value = '';
    }
  };

  // Cobrança
  const [monthlyFee, setMonthlyFee] = useState(billing0.monthlyFee.toString());
  const [setupFee, setSetupFee] = useState(billing0.setupFee.toString());
  const [discountOn, setDiscountOn] = useState(!!billing0.discount);
  const [discountKind, setDiscountKind] = useState<Discount['kind']>(billing0.discount?.kind ?? 'percent');
  const [discountValue, setDiscountValue] = useState(billing0.discount?.value?.toString() ?? '');
  const [discountScope, setDiscountScope] = useState<Discount['scope']>(billing0.discount?.scope ?? 'forever');
  const [discountMonths, setDiscountMonths] = useState(billing0.discount?.months?.toString() ?? '3');

  // Módulos
  const [modules, setModules] = useState<ModuleKey[]>(unit?.modules ?? [...MODULE_KEYS]);
  const toggle = (key: ModuleKey) =>
    setModules((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const allOn = modules.length === MODULE_KEYS.length;

  // Automações contratadas
  const [automationIds, setAutomationIds] = useState<string[]>(unit?.automationIds ?? []);
  const toggleAutomation = (id: string) =>
    setAutomationIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const automationsTotal = useMemo(
    () => automationIds.reduce((sum, id) => sum + (automations.find((a) => a.id === id)?.price ?? 0), 0),
    [automationIds, automations],
  );

  // Módulos pagos liberados (preço somado à mensalidade)
  const paidModules = useMemo(
    () => MODULES.filter((m) => modules.includes(m.key) && (modulePrices[m.key] ?? 0) > 0),
    [modules, modulePrices],
  );
  const moduleAddonsTotal = useMemo(
    () => paidModules.reduce((sum, m) => sum + (modulePrices[m.key] ?? 0), 0),
    [paidModules, modulePrices],
  );

  // Condições de cobrança aplicáveis (avaliadas contra os módulos atualmente marcados)
  const appliedConditions = useMemo(() => {
    if (!unit) return [] as { id: string; label: string; amount: number }[];
    return conditions
      .map((c) => {
        if (c.requiresModules?.length && !c.requiresModules.some((m) => modules.includes(m))) return null;
        const qty = unitMetric(unit, c.metric);
        const extra = Math.max(0, qty - c.freeUpTo);
        if (extra <= 0) return null;
        return { id: c.id, label: `${c.name} (${extra}×)`, amount: extra * c.pricePerExtra };
      })
      .filter((x): x is { id: string; label: string; amount: number } => x !== null);
  }, [conditions, unit, modules, unitMetric]);
  const conditionsTotal = useMemo(
    () => appliedConditions.reduce((sum, c) => sum + c.amount, 0),
    [appliedConditions],
  );

  // Adicionais somados à mensalidade base = automações + módulos pagos + condições.
  const extrasTotal = automationsTotal + moduleAddonsTotal + conditionsTotal;

  // Pré-visualização da cobrança a partir do estado atual
  const previewBilling: Billing = useMemo(() => {
    const value = parseFloat(discountValue);
    return {
      monthlyFee: parseFloat(monthlyFee) || 0,
      setupFee: parseFloat(setupFee) || 0,
      discount:
        discountOn && value > 0
          ? {
              kind: discountKind,
              value,
              scope: discountScope,
              months: discountScope === 'period' ? Math.max(1, parseInt(discountMonths, 10) || 1) : undefined,
            }
          : undefined,
    };
  }, [monthlyFee, setupFee, discountOn, discountKind, discountValue, discountScope, discountMonths]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocalização não suportada neste navegador.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (err) => {
        alert('Não foi possível obter a localização: ' + err.message);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const latNum = latitude ? parseFloat(latitude) : undefined;
    const lngNum = longitude ? parseFloat(longitude) : undefined;
    const location =
      address.trim() || latNum !== undefined || lngNum !== undefined
        ? { address: address.trim() || undefined, latitude: latNum, longitude: lngNum }
        : undefined;

    const appearance = {
      themeId, themeDark, bgColor: bgColor || undefined, bgImageUrl: bgImage || undefined, bgImageOpacity: bgOpacity, bgImageBlur: bgBlur,
      clientThemeId: cThemeId, clientThemeDark: cThemeDark, clientBgColor: cBgColor || undefined, clientBgImageUrl: cBgImage || undefined, clientBgImageOpacity: cBgOpacity, clientBgImageBlur: cBgBlur,
    };
    const payload = { name, tagline, segment, logoUrl: logoUrl || undefined, ...appearance, ownerEmail, ownerPassword: ownerPassword || '123', modules, location, instagram, automationIds, billing: previewBilling };

    if (isEditing && unit) {
      updateUnit(unit.id, {
        name: name.trim(),
        tagline: tagline.trim() || undefined,
        segment: segment || undefined,
        logoUrl: logoUrl || undefined,
        ...appearance,
        ownerEmail: ownerEmail.trim() || undefined,
        ownerPassword: ownerPassword || '123',
        modules,
        location,
        instagram: instagram.replace(/^@/, '').trim() || undefined,
        automationIds,
        billing: previewBilling,
      });
    } else {
      addUnit(payload);
    }
    onClose();
  };

  const mapsUrl =
    latitude && longitude
      ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
      : null;
  const selectedAutomations = automations.filter((a) => automationIds.includes(a.id));
  const off = discountAmount(previewBilling.monthlyFee + extrasTotal, previewBilling.discount);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-semibold text-slate-900">{isEditing ? `Editar: ${unit?.name}` : 'Nova Unidade'}</h2>
      </div>

      {/* Dados básicos */}
      <Card title="Dados da unidade">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Logo */}
          <div className="shrink-0">
            <span className="block text-sm font-medium text-slate-700 mb-2">Logo do estabelecimento</span>
            <div className="flex items-center gap-3">
              <div className="w-20 h-20 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <ImagePlus className="w-7 h-7 text-slate-300" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input ref={fileRef} type="file" accept="image/*" onChange={handleLogoFile} className="hidden" />
                <button type="button" onClick={() => fileRef.current?.click()} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg font-medium text-sm transition-colors">
                  {logoUrl ? 'Trocar imagem' : 'Enviar imagem'}
                </button>
                {logoUrl && (
                  <button type="button" onClick={() => setLogoUrl('')} className="flex items-center gap-1.5 text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">
                    <Trash2 className="w-4 h-4" /> Remover
                  </button>
                )}
              </div>
            </div>
            {logoError && <p className="text-xs text-red-600 mt-2 max-w-[16rem]">{logoError}</p>}
            <p className="text-[11px] text-slate-400 mt-2 max-w-[16rem]">PNG ou JPG. A imagem é reduzida para até 256px automaticamente.</p>
          </div>

          {/* Nome / segmento / subtítulo */}
          <div className="grid sm:grid-cols-2 gap-5 flex-1 content-start">
            <Field label="Nome do estabelecimento *">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Studio Bella" className={inputCls} autoFocus required />
            </Field>
            <Field label="Segmento">
              <select value={segment} onChange={(e) => setSegment(e.target.value)} className={inputCls}>
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Subtítulo (opcional)">
              <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Ex: Beleza & Estética" className={inputCls} />
            </Field>
          </div>
        </div>
      </Card>

      {/* Localização */}
      <Card title="Endereço e localização" icon={<MapPin className="w-4 h-4 text-slate-400" />}>
        <Field label="Endereço">
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número, bairro, cidade" className={inputCls} />
        </Field>
        <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-4 items-end mt-4">
          <Field label="Latitude">
            <input type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="-8.0476" className={inputCls} />
          </Field>
          <Field label="Longitude">
            <input type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="-34.8770" className={inputCls} />
          </Field>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
          >
            <LocateFixed className="w-4 h-4" />
            {locating ? 'Localizando...' : 'Usar localização atual'}
          </button>
        </div>
        {mapsUrl && (
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 mt-3">
            <ExternalLink className="w-3.5 h-3.5" /> Ver no Google Maps
          </a>
        )}
      </Card>

      {/* Instagram */}
      <Card title="Redes sociais" icon={<Instagram className="w-4 h-4 text-slate-400" />}>
        <Field label="Instagram">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <span className="text-slate-400 text-sm">@</span>
            <input
              type="text"
              value={instagram.replace(/^@/, '')}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="seustudio"
              className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none"
            />
          </div>
        </Field>
      </Card>

      {/* Login de acesso */}
      <Card title="Acesso do administrador da unidade" icon={<KeyRound className="w-4 h-4 text-slate-400" />}>
        <p className="text-sm text-slate-500 mb-4">
          Login do <strong>administrador desta unidade</strong> (acesso total ao sistema do estabelecimento, pelo link do estabelecimento).
          Os profissionais têm acesso restrito e são cadastrados na aba Equipe, dentro do sistema.
        </p>
        <div className="grid sm:grid-cols-2 gap-5">
          <Field label="E-mail do administrador *">
            <input type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} placeholder="admin@estabelecimento.com" className={inputCls} required />
          </Field>
          <Field label="Senha">
            <input type="text" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} placeholder="123" className={inputCls} />
            <span className="text-[11px] text-slate-400 mt-1 block">Senha padrão: 123</span>
          </Field>
        </div>
      </Card>

      {/* Aparência (separada por tela) */}
      <Card title="Aparência">
        <p className="text-sm text-slate-500 mb-4">
          Personalize cores, modo e fundo. Você pode configurar separadamente a <strong>tela dos profissionais</strong> e a <strong>tela do cliente</strong> (agendamento).
        </p>

        {/* Seletor de escopo */}
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg mb-5">
          <button type="button" onClick={() => setScope('barbeiros')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${scope === 'barbeiros' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
            Tela dos profissionais
          </button>
          <button type="button" onClick={() => setScope('cliente')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${scope === 'cliente' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
            Tela do cliente
          </button>
        </div>

        {/* Modo claro/escuro */}
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg mb-4 ml-0 md:ml-3">
          <button type="button" onClick={() => A.setDark(false)} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${!A.dark ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
            <Sun className="w-4 h-4" /> Claro
          </button>
          <button type="button" onClick={() => A.setDark(true)} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${A.dark ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500'}`}>
            <Moon className="w-4 h-4" /> Escuro
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Swatches */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 self-start">
            {THEMES.map((t) => {
              const selected = A.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => A.setThemeId(t.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${selected ? 'border-blue-500 ring-2 ring-blue-500/20 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'}`}
                >
                  <span className="relative w-8 h-8 rounded-lg shrink-0 overflow-hidden border border-black/5" style={{ background: t.primary }}>
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-tl-lg" style={{ background: t.accent }} />
                  </span>
                  <span className="text-xs font-medium text-slate-700 truncate">{t.name}</span>
                </button>
              );
            })}
          </div>

          {/* Pré-visualização */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Pré-visualização — {scope === 'barbeiros' ? 'profissionais' : 'cliente'}
              </span>
              <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                <button type="button" onClick={() => setPreviewDevice('desktop')} title="Computador" className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${previewDevice === 'desktop' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                  <Monitor className="w-3.5 h-3.5" /> PC
                </button>
                <button type="button" onClick={() => setPreviewDevice('mobile')} title="Telefone" className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${previewDevice === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
                  <Smartphone className="w-3.5 h-3.5" /> Celular
                </button>
              </div>
            </div>
            <ThemePreview device={previewDevice} themeId={A.themeId} dark={A.dark} bgColor={A.bgColor} bgImageUrl={A.bgImage} bgImageOpacity={A.opacity} bgImageBlur={A.blur} />
          </div>
        </div>

        {/* Cor de fundo */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <span className="block text-sm font-medium text-slate-700 mb-2">Cor de fundo da página</span>
          <div className="flex flex-wrap items-center gap-2">
            {BG_PRESETS.map((c) => {
              const selected = (A.bgColor || '') === c.value;
              return (
                <button
                  key={c.value || 'default'}
                  type="button"
                  onClick={() => A.setBgColor(c.value)}
                  title={c.name}
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-shadow ${selected ? 'ring-2 ring-blue-500 border-blue-500' : 'border-slate-200'}`}
                  style={{ background: c.value || 'repeating-linear-gradient(45deg,#fff,#fff 4px,#f1f5f9 4px,#f1f5f9 8px)' }}
                >
                  {!c.value && <span className="text-[9px] text-slate-400 font-medium">auto</span>}
                </button>
              );
            })}
            <label className="flex items-center gap-2 ml-1 cursor-pointer">
              <input type="color" value={A.bgColor || '#f8fafc'} onChange={(e) => A.setBgColor(e.target.value)} className="w-9 h-9 rounded-lg border border-slate-200 bg-white cursor-pointer p-0.5" title="Cor personalizada" />
              <span className="text-xs text-slate-500">Personalizada</span>
            </label>
          </div>
        </div>

        {/* Imagem de fundo */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <span className="block text-sm font-medium text-slate-700 mb-2">Imagem de fundo</span>
          <div className="flex items-center gap-4">
            <div className="w-28 h-16 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
              {A.bgImage ? (
                <img src={A.bgImage} alt="Fundo" className="w-full h-full object-cover" />
              ) : (
                <ImagePlus className="w-6 h-6 text-slate-300" />
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input ref={bgFileRef} type="file" accept="image/*" onChange={handleBgFile} className="hidden" />
              <button type="button" onClick={() => bgFileRef.current?.click()} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg font-medium text-sm transition-colors">
                {A.bgImage ? 'Trocar imagem' : 'Enviar imagem'}
              </button>
              {A.bgImage && (
                <button type="button" onClick={() => A.setBgImage('')} className="flex items-center gap-1.5 text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors">
                  <Trash2 className="w-4 h-4" /> Remover imagem
                </button>
              )}
            </div>
          </div>
          {bgError && <p className="text-xs text-red-600 mt-2">{bgError}</p>}

          {A.bgImage && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-700">Opacidade da imagem</span>
                <span className="text-xs text-slate-500 tabular-nums">{Math.round(A.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(A.opacity * 100)}
                onChange={(e) => A.setOpacity(Number(e.target.value) / 100)}
                className="w-full accent-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">Menos opacidade deixa a imagem mais suave (melhora a leitura do conteúdo).</p>

              <div className="flex items-center justify-between mb-1.5 mt-4">
                <span className="text-sm font-medium text-slate-700">Desfoque (blur)</span>
                <span className="text-xs text-slate-500 tabular-nums">{A.blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={A.blur}
                onChange={(e) => A.setBlur(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">Deixa o fundo desfocado, sem borrar o conteúdo.</p>
            </div>
          )}

          <p className="text-[11px] text-slate-400 mt-2">A imagem de fundo tem prioridade sobre a cor. É reduzida para até 1280px.</p>
        </div>
      </Card>

      {/* Cobrança */}
      <Card title="Plano e cobrança" icon={<CreditCard className="w-4 h-4 text-slate-400" />}>
        <div className="grid sm:grid-cols-2 gap-5">
          <Field label="Mensalidade (R$)">
            <input type="number" min="0" step="0.01" value={monthlyFee} onChange={(e) => setMonthlyFee(e.target.value)} className={inputCls} />
            <span className="text-[11px] text-slate-400 mt-1 block">Padrão: {brl(MONTHLY_FEE)} / mês</span>
          </Field>
          <Field label="Implementação (única vez) (R$)">
            <input type="number" min="0" step="0.01" value={setupFee} onChange={(e) => setSetupFee(e.target.value)} className={inputCls} />
            <span className="text-[11px] text-slate-400 mt-1 block">Padrão: {brl(SETUP_FEE)} (cobrado uma vez)</span>
          </Field>
        </div>

        {/* Desconto */}
        <div className="mt-5 pt-5 border-t border-slate-100">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={discountOn} onChange={(e) => setDiscountOn(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
            <span className="font-medium text-slate-800">Aplicar desconto na mensalidade</span>
          </label>

          {discountOn && (
            <div className="mt-4 grid sm:grid-cols-2 gap-5">
              <Field label="Tipo de desconto">
                <div className="flex gap-2">
                  <SegBtn active={discountKind === 'percent'} onClick={() => setDiscountKind('percent')}>% Percentual</SegBtn>
                  <SegBtn active={discountKind === 'fixed'} onClick={() => setDiscountKind('fixed')}>R$ Valor fixo</SegBtn>
                </div>
              </Field>
              <Field label={discountKind === 'percent' ? 'Percentual (%)' : 'Valor (R$)'}>
                <input type="number" min="0" step={discountKind === 'percent' ? '1' : '0.01'} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder={discountKind === 'percent' ? '10' : '50'} className={inputCls} />
              </Field>

              <Field label="Vigência do desconto">
                <div className="flex gap-2">
                  <SegBtn active={discountScope === 'forever'} onClick={() => setDiscountScope('forever')}>Para sempre</SegBtn>
                  <SegBtn active={discountScope === 'period'} onClick={() => setDiscountScope('period')}>Por período</SegBtn>
                </div>
              </Field>
              {discountScope === 'period' && (
                <Field label="Duração (meses)">
                  <input type="number" min="1" step="1" value={discountMonths} onChange={(e) => setDiscountMonths(e.target.value)} className={inputCls} />
                </Field>
              )}
            </div>
          )}
        </div>

        {/* Resumo do valor a pagar */}
        <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Valor a ser pago</h4>
          <div className="space-y-1.5 text-sm">
            <Row label="Implementação (única vez)" value={brl(previewBilling.setupFee)} />
            <Row label="Mensalidade base" value={brl(previewBilling.monthlyFee)} />
            {paidModules.map((m) => (
              <React.Fragment key={m.key}>
                <Row label={`+ Módulo: ${m.label}`} value={brl(modulePrices[m.key] ?? 0)} />
              </React.Fragment>
            ))}
            {selectedAutomations.map((a) => (
              <React.Fragment key={a.id}>
                <Row label={`+ Automação: ${a.name}`} value={brl(a.price)} />
              </React.Fragment>
            ))}
            {appliedConditions.map((c) => (
              <React.Fragment key={c.id}>
                <Row label={`+ Condição: ${c.label}`} value={brl(c.amount)} />
              </React.Fragment>
            ))}
            {extrasTotal > 0 && <Row label="Mensalidade (base + adicionais)" value={brl(previewBilling.monthlyFee + extrasTotal)} bold />}
            {off > 0 && (
              <Row
                label={`Desconto (${discountScopeLabel(previewBilling.discount)})`}
                value={`- ${brl(off)}`}
                accent="text-emerald-600"
              />
            )}
            {off > 0 && <Row label="Mensalidade com desconto" value={brl(effectiveMonthly(previewBilling, extrasTotal))} bold />}
            <div className="border-t border-slate-200 my-2" />
            <Row label="Total no 1º mês (impl. + mensalidade)" value={brl(firstMonthTotal(previewBilling, extrasTotal))} bold big />
            {previewBilling.discount?.scope === 'period' && off > 0 && (
              <p className="text-[11px] text-slate-400 pt-1">
                Após {previewBilling.discount.months} {previewBilling.discount.months === 1 ? 'mês' : 'meses'}, a mensalidade volta para {brl(previewBilling.monthlyFee)}.
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Automações contratadas */}
      <Card title="Automações" icon={<Zap className="w-4 h-4 text-amber-500" />}>
        {automations.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma automação cadastrada. Crie automações em <strong>Módulos → Automação</strong>.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-500 mb-4">O preço das automações selecionadas é somado à mensalidade.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {automations.map((a) => {
                const checked = automationIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleAutomation(a.id)}
                    className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-colors ${checked ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${checked ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Zap className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-medium text-sm ${checked ? 'text-amber-900' : 'text-slate-700'}`}>{a.name}</span>
                        <span className="text-sm font-bold text-slate-900 shrink-0">{brl(a.price)}</span>
                      </div>
                      {a.description && <p className="text-xs text-slate-500 mt-1">{a.description}</p>}
                    </div>
                  </button>
                );
              })}
            </div>
            {automationsTotal > 0 && (
              <div className="mt-4 text-sm text-slate-600 text-right">
                Total em automações: <strong className="text-slate-900">{brl(automationsTotal)}/mês</strong>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Módulos */}
      <Card title="Módulos liberados" action={
        <button type="button" onClick={() => setModules(allOn ? [] : [...MODULE_KEYS])} className="text-xs font-medium text-blue-600 hover:text-blue-700">
          {allOn ? 'Desmarcar todos' : 'Marcar todos'}
        </button>
      }>
        <div className="grid sm:grid-cols-2 gap-3">
          {MODULES.map((mod) => {
            const enabled = modules.includes(mod.key);
            const Icon = mod.icon;
            return (
              <button key={mod.key} type="button" onClick={() => toggle(mod.key)} className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-colors ${enabled ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${enabled ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-medium text-sm ${enabled ? 'text-blue-900' : 'text-slate-700'}`}>{mod.label}</span>
                    <span className={`w-9 h-5 rounded-full shrink-0 flex items-center transition-colors px-0.5 ${enabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'}`}>
                      <span className="w-4 h-4 bg-white rounded-full shadow" />
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{mod.description}</p>
                  {(modulePrices[mod.key] ?? 0) > 0 && (
                    <span className="inline-block mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      {brl(modulePrices[mod.key] ?? 0)}/mês
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition-colors">Cancelar</button>
        <button type="submit" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
          <Check className="w-4 h-4" />
          {isEditing ? 'Salvar alterações' : 'Criar unidade'}
        </button>
      </div>
    </form>
  );
}

/** Presets de cor de fundo da página ('' = padrão automático conforme o modo). */
const BG_PRESETS: { name: string; value: string }[] = [
  { name: 'Padrão (automático)', value: '' },
  { name: 'Branco', value: '#ffffff' },
  { name: 'Cinza claro', value: '#f1f5f9' },
  { name: 'Areia', value: '#faf7f2' },
  { name: 'Menta', value: '#f0fdf4' },
  { name: 'Azul claro', value: '#eff6ff' },
  { name: 'Rosé', value: '#fdf2f8' },
  { name: 'Grafite', value: '#0f172a' },
];

const rgbaPreview = (hex: string, alpha: number) => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Mini-mockup do sistema que reflete a cor, o modo e o fundo escolhidos. */
function ThemePreview({ themeId, dark, bgColor, bgImageUrl, bgImageOpacity = 1, bgImageBlur = 0, device = 'desktop' }: { themeId: string; dark: boolean; bgColor?: string; bgImageUrl?: string; bgImageOpacity?: number; bgImageBlur?: number; device?: 'desktop' | 'mobile' }) {
  const theme = getTheme(themeId);
  const s = shadeScale(theme.primary, dark);
  const overlay = bgColor || (dark ? '#0f172a' : '#ffffff');
  const dim = Math.min(1, Math.max(0, 1 - bgImageOpacity));
  // blur do preview proporcional (mini-mockup é menor que a tela real)
  const previewBlur = bgImageBlur * 0.35;

  const Bg = () =>
    bgImageUrl ? (
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundImage: `url("${bgImageUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center', filter: previewBlur ? `blur(${previewBlur}px)` : undefined, transform: previewBlur ? 'scale(1.08)' : undefined }} />
        {dim > 0 && <div className="absolute inset-0" style={{ backgroundColor: rgbaPreview(overlay, dim) }} />}
      </div>
    ) : null;

  if (device === 'mobile') {
    return (
      <div style={themeVars(theme, dark)} className="rounded-xl border border-slate-200 bg-slate-100 p-4 flex justify-center select-none">
        <div className="relative w-40 h-72 rounded-[1.6rem] border-4 border-slate-800 overflow-hidden bg-slate-50 shadow-md" style={bgColor && !bgImageUrl ? { backgroundColor: bgColor } : undefined}>
          <Bg />
          <div className="relative z-10 flex flex-col h-full">
            <div className="bg-white border-b border-slate-200 px-2 py-1.5 flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-brand-red" />
              <div className="h-2 w-16 rounded bg-slate-300" />
            </div>
            <div className="flex-1 p-2 space-y-2 overflow-hidden">
              <div className="flex gap-1.5">
                {[600, 500].map((t) => (
                  <div key={t} className="flex-1 bg-white border border-slate-200 rounded-lg p-1.5">
                    <div className="w-3 h-3 rounded" style={{ background: s[t] }} />
                    <div className="h-1 mt-1 rounded bg-slate-200" />
                  </div>
                ))}
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-1.5">
                <div className="h-1 w-10 rounded bg-slate-200 mb-1.5" />
                <div className="flex items-end gap-1 h-8">
                  {[40, 70, 50, 90].map((h, i) => (
                    <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: s[i % 2 === 0 ? 600 : 400] }} />
                  ))}
                </div>
              </div>
              <div className="h-5 rounded-lg bg-brand-blue text-white text-[8px] flex items-center justify-center font-semibold">Botão</div>
            </div>
            <div className="bg-white border-t border-slate-200 flex justify-around items-center py-1.5">
              <div className="w-4 h-4 rounded bg-brand-blue" />
              <div className="w-4 h-4 rounded bg-slate-200" />
              <div className="w-4 h-4 rounded bg-slate-200" />
              <div className="w-4 h-4 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={themeVars(theme, dark)} className="rounded-xl border border-slate-200 overflow-hidden shadow-sm select-none">
      <div className="relative flex h-48 bg-slate-50" style={bgColor && !bgImageUrl ? { backgroundColor: bgColor } : undefined}>
        <Bg />
        <div className="relative z-10 flex w-full">
        {/* mini barra lateral */}
        <div className="w-14 bg-white border-r border-slate-200 p-2 flex flex-col gap-1.5">
          <div className="w-6 h-6 rounded bg-brand-red mb-1" />
          <div className="h-3.5 rounded bg-brand-blue" />
          <div className="h-3.5 rounded bg-slate-100" />
          <div className="h-3.5 rounded bg-slate-100" />
          <div className="h-3.5 rounded bg-slate-100" />
        </div>
        {/* conteúdo */}
        <div className="flex-1 p-3 space-y-2 overflow-hidden">
          <div className="h-3 w-24 rounded bg-slate-300" />
          <div className="flex gap-2">
            {[600, 500, 700].map((tone) => (
              <div key={tone} className="flex-1 bg-white border border-slate-200 rounded-lg p-2">
                <div className="w-4 h-4 rounded" style={{ background: s[tone] }} />
                <div className="h-1.5 mt-1.5 rounded bg-slate-200" />
              </div>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2">
            <div className="h-1.5 w-16 rounded bg-slate-200 mb-2" />
            <div className="flex items-end gap-1 h-10">
              {[40, 70, 50, 90, 60].map((h, i) => (
                <div key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: s[i % 2 === 0 ? 600 : 400] }} />
              ))}
            </div>
          </div>
          <div className="h-6 rounded-lg bg-brand-blue text-white text-[10px] flex items-center justify-center font-semibold">
            Botão de ação
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

/* --- Pequenos helpers de UI --- */
const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600';

function Card({ title, icon, action, children }: { title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">{icon}{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-2">{label}</span>
      {children}
    </label>
  );
}

function SegBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`flex-1 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${active ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
      {children}
    </button>
  );
}

function Row({ label, value, bold, big, accent }: { label: string; value: string; bold?: boolean; big?: boolean; accent?: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`text-slate-600 ${bold ? 'font-medium text-slate-800' : ''}`}>{label}</span>
      <span className={`${accent ?? 'text-slate-900'} ${bold ? 'font-bold' : ''} ${big ? 'text-lg' : ''}`}>{value}</span>
    </div>
  );
}
