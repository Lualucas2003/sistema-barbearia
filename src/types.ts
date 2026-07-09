export type Barber = {
  id: string;
  name: string;
  photoUrl: string;
  /** Login do barbeiro para acessar o sistema da barbearia. */
  email?: string;
  password?: string;
  /** Perfil de acesso (permissões) dentro da unidade. */
  roleId?: string;
};

/** Perfil de acesso DENTRO da unidade (controla o que o barbeiro pode fazer). */
export type UnitRole = {
  id: string;
  name: string;
  /** Módulos que este perfil pode acessar (subconjunto dos módulos da unidade). */
  modules: ModuleKey[];
  /** Vê dados de todos os profissionais (senão, apenas os próprios). */
  viewAll: boolean;
  /** Pode criar/editar serviços. */
  editServices: boolean;
  /** Pode gerenciar a equipe. */
  manageTeam: boolean;
};

export type Service = {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
};

export type Appointment = {
  id: string;
  /** Código curto que identifica o agendamento (ex.: "A3FK"). */
  code?: string;
  barberId: string;
  serviceIds: string[];
  clientName: string;
  phone?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  price: number; // Stored at the time of booking
  status: 'scheduled' | 'completed' | 'cancelled';
};

export type DayConfig = {
  date: string; // YYYY-MM-DD
  isClosed: boolean;
  note?: string;
};

/** Item do controle de estoque. */
export type StockItem = {
  id: string;
  name: string;
  category?: string;
  /** Unidades em estoque. */
  quantity: number;
  /** Estoque mínimo (gera alerta de reposição). */
  minQuantity?: number;
  /** Preço/custo por unidade. */
  unitPrice: number;
  /** Quantas vezes este material pode ser usado por cliente (usos por unidade). */
  usesPerClient?: number;
  /** Durabilidade média. */
  durabilityValue?: number;
  durabilityUnit?: 'dias' | 'semanas' | 'meses';
  /** Periodicidade de manutenção em dias (para equipamentos). */
  maintenanceIntervalDays?: number;
  /** Data da última manutenção (YYYY-MM-DD). */
  lastMaintenance?: string;
  notes?: string;
  createdAt: string; // ISO
};

/** Pagamento da MENSALIDADE do sistema, feito pela unidade (via PIX). */
export type PixPayment = {
  id: string;
  date: string; // YYYY-MM-DD do pagamento
  amount: number;
  /** Descrição do que foi pago (ex.: "Mensalidade 06/2026 + Implementação"). */
  reference?: string;
  /** Mês da mensalidade paga (MM/AAAA), quando incluída. */
  monthRef?: string;
  /** Se este pagamento incluiu a taxa de implementação. */
  includesImplementation?: boolean;
  receiptUrl?: string; // comprovante anexado (data URL: imagem ou PDF)
  createdAt: string; // ISO
};

/** Entrada da agenda em formato LISTA (clientes por dia, sem horário fixo). */
export type QueueEntry = {
  id: string;
  /** Código curto que identifica o cliente na fila (ex.: "A3FK"). */
  code: string;
  date: string; // YYYY-MM-DD
  clientName: string;
  phone?: string;
  barberId?: string;
  serviceIds: string[];
  price: number;
  status: 'waiting' | 'done' | 'cancelled';
};

export type ShopConfig = {
  closedDaysOfWeek: number[]; // 0 = Sunday, 1 = Monday, etc.
};

/** Chave de cada módulo do catálogo (ver src/data/modules.ts). */
export type ModuleKey =
  | 'agendamento'
  | 'barbeiro'
  | 'lista'
  | 'dashboard'
  | 'pix'
  | 'estoque'
  | 'servicos'
  | 'equipe'
  | 'permissoes'
  | 'agenda';

/** Desconto aplicado sobre a mensalidade. */
export type Discount = {
  /** 'percent' = % sobre a mensalidade; 'fixed' = valor em reais. */
  kind: 'percent' | 'fixed';
  value: number;
  /** 'forever' = vale para sempre; 'period' = vale por `months` meses. */
  scope: 'forever' | 'period';
  months?: number;
};

/** Permissões (seções) do sistema pai. */
export type PlatformPermission =
  | 'overview'
  | 'units'
  | 'services'
  | 'payments'
  | 'modules'
  | 'settings'
  | 'users'
  | 'roles';

/** Perfil de acesso do sistema pai: um conjunto reutilizável de permissões. */
export type PlatformRole = {
  id: string;
  name: string;
  permissions: PlatformPermission[];
};

/** Usuário do sistema pai (Administração Geral). */
export type PlatformUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  /** Super admin tem acesso total (todas as permissões + gestão de usuários). */
  isSuperAdmin: boolean;
  /** Perfil atribuído. Se definido, as permissões vêm do perfil. */
  roleId?: string;
  /** Permissões personalizadas (usadas quando não há perfil). */
  permissions: PlatformPermission[];
};

/** Uma automação contratável (catálogo gerenciado pelo Admin Geral). */
export type Automation = {
  id: string;
  name: string;
  description: string;
  /** Preço mensal somado à mensalidade da unidade que a contratar. */
  price: number;
};

/** Métrica de uma unidade que uma condição de cobrança avalia. */
export type ConditionMetric = 'barbers' | 'services';

/**
 * Condição de cobrança (regra) gerenciada pelo Admin Geral.
 * Cobra `pricePerExtra` por cada item da `metric` que exceder `freeUpTo`.
 * Ex.: métrica "barbers", freeUpTo 2, pricePerExtra 5 = R$5 por barbeiro acima de 2.
 */
export type Condition = {
  id: string;
  name: string;
  /** O que é contado na unidade (nº de barbeiros, nº de serviços, etc.). */
  metric: ConditionMetric;
  /** Quantidade inclusa sem custo. */
  freeUpTo: number;
  /** Valor mensal cobrado por cada unidade excedente. */
  pricePerExtra: number;
  /** Só aplica se a unidade tiver ALGUM destes módulos ativos (vazio = sempre). */
  requiresModules?: ModuleKey[];
};

/** Plano de cobrança da unidade. */
export type Billing = {
  /** Mensalidade recorrente (padrão R$ 350). */
  monthlyFee: number;
  /** Taxa de implementação, cobrada uma única vez (padrão R$ 700). */
  setupFee: number;
  discount?: Discount;
};

/** Localização geográfica da unidade. */
export type GeoLocation = {
  address?: string;
  latitude?: number;
  longitude?: number;
};

/** Uma unidade/filial = um "subsistema" criado pelo Admin Geral. */
export type Unit = {
  id: string;
  name: string;
  /** Subtítulo exibido na barra lateral. */
  tagline?: string;
  /** Segmento/tipo de negócio (barbearia, salão, estética, etc.). */
  segment?: string;
  /** Logo da barbearia (data URL). */
  logoUrl?: string;
  /** Tema de cores (ver src/data/themes.ts). */
  themeId?: string;
  /** Modo escuro ativo para esta unidade. */
  themeDark?: boolean;
  /** Cor de fundo da página (sobrescreve o fundo padrão) — tela dos barbeiros. */
  bgColor?: string;
  /** Imagem de fundo (data URL) — tela dos barbeiros. */
  bgImageUrl?: string;
  /** Opacidade da imagem de fundo (0–1) — tela dos barbeiros. */
  bgImageOpacity?: number;
  /** Desfoque (px) da imagem de fundo — tela dos barbeiros. */
  bgImageBlur?: number;
  /** Aparência separada da tela do cliente (agendamento). Cai na dos barbeiros se vazio. */
  clientThemeId?: string;
  clientThemeDark?: boolean;
  clientBgColor?: string;
  clientBgImageUrl?: string;
  clientBgImageOpacity?: number;
  clientBgImageBlur?: number;
  /** Login do dono/gerente para acessar o sistema da barbearia. */
  ownerEmail?: string;
  ownerPassword?: string;
  /** Módulos liberados para esta unidade. */
  modules: ModuleKey[];
  /** Endereço + coordenadas. */
  location?: GeoLocation;
  /** @ do Instagram (sem o arroba). */
  instagram?: string;
  /** Automações contratadas por esta unidade (ids do catálogo). */
  automationIds?: string[];
  /** Plano de cobrança. */
  billing: Billing;
  /** Unidade de demonstração: a tela de login já vem preenchida. */
  demo?: boolean;
  createdAt: string; // ISO
};

/** Todo o estado operacional isolado de UMA unidade. */
export type UnitData = {
  barbers: Barber[];
  services: Service[];
  appointments: Appointment[];
  queue: QueueEntry[];
  pix: PixPayment[];
  stock: StockItem[];
  roles: UnitRole[];
  dayConfigs: DayConfig[];
  shopConfig: ShopConfig;
};

