import React, { useRef, useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { useCurrentUnit } from '../context/UnitContext';
import { usePlatform } from '../context/PlatformContext';
import { QrCode, Copy, Check, Trash2, Lock, CheckCircle2, Paperclip, FileText, X } from 'lucide-react';
import { format, startOfToday } from 'date-fns';
import { defaultBilling, effectiveMonthly, brl } from '../data/billing';
import { fileToReceipt } from '../data/image';

const monthRefStr = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

export function PixHistoryPage() {
  const { pix, addPixPayment, removePixPayment } = useBarberState();
  const { isOwner } = useUnitAuth();
  const unit = useCurrentUnit();
  const { automationsTotal, moduleAddonsTotal, conditionsTotal = () => 0 } = usePlatform();

  const [copied, setCopied] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState('');
  const [receiptError, setReceiptError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOwner) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4" /> Apenas o administrador da unidade pode acessar a mensalidade do sistema.
        </div>
      </div>
    );
  }

  const billing = unit?.billing ?? defaultBilling();
  const autoTotal = unit ? automationsTotal(unit) + moduleAddonsTotal(unit) + conditionsTotal(unit) : 0;
  const monthly = effectiveMonthly(billing, autoTotal);

  const pixKey = 'pagamentos@sistemabarbearia.com';
  const today = startOfToday();
  const currentRef = monthRefStr(today);

  const paidThisMonth = pix.some((p) => p.monthRef === currentRef);
  const implementationPaid = pix.some((p) => p.includesImplementation);

  // Itens em aberto que entram no pagamento único.
  const items: { label: string; amount: number }[] = [];
  if (!paidThisMonth) items.push({ label: `Mensalidade ${currentRef}`, amount: monthly });
  if (!implementationPaid) items.push({ label: 'Implementação (única vez)', amount: billing.setupFee });
  const total = items.reduce((s, i) => s + i.amount, 0);
  const allPaid = items.length === 0;

  const history = [...pix].sort((a, b) => (a.date + a.createdAt < b.date + b.createdAt ? 1 : -1));
  const totalPaid = pix.reduce((s, p) => s + p.amount, 0);

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  const handleReceiptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptError('');
    try {
      const url = await fileToReceipt(file);
      setReceipt(url);
      setReceiptName(file.name);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : 'Falha ao anexar.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmPayment = () => {
    if (allPaid) return;
    addPixPayment({
      date: format(today, 'yyyy-MM-dd'),
      amount: total,
      reference: items.map((i) => i.label).join(' + '),
      monthRef: !paidThisMonth ? currentRef : undefined,
      includesImplementation: !implementationPaid,
      receiptUrl: receipt ?? undefined,
    });
    setReceipt(null);
    setReceiptName('');
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
          <QrCode className="w-7 h-7 text-blue-600" />
          Mensalidade do Sistema
        </h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Pague o sistema via PIX em um único pagamento e acompanhe o histórico.</p>
      </header>

      {/* Chave PIX */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 mb-6 flex items-center gap-4">
        <div className="w-16 h-16 bg-white border border-slate-200 rounded-lg flex items-center justify-center shrink-0">
          <QrCode className="w-10 h-10 text-slate-800" />
        </div>
        <div className="min-w-0 flex-1">
          <span className="block text-xs text-slate-500 mb-1">Chave PIX (copia e cola)</span>
          <div className="flex items-center gap-2">
            <code className="text-sm text-slate-700 truncate flex-1">{pixKey}</code>
            <button onClick={copyKey} className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Copiar chave">
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Pagamento único com detalhamento */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-900">Pagamento do sistema</h2>
          {allPaid ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" /> Tudo em dia
            </span>
          ) : (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">Em aberto</span>
          )}
        </div>

        {allPaid ? (
          <p className="text-sm text-slate-500">
            Mensalidade de <strong className="text-slate-700">{currentRef}</strong> e implementação já estão pagas. 🎉
          </p>
        ) : (
          <>
            {/* Detalhes do que está sendo pago */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl divide-y divide-slate-200 mb-4">
              {items.map((i) => (
                <div key={i.label} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-slate-600">{i.label}</span>
                  <span className="font-medium text-slate-900">{brl(i.amount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3">
                <span className="font-semibold text-slate-800">Total a pagar</span>
                <span className="text-2xl font-display font-bold text-slate-900">{brl(total)}</span>
              </div>
            </div>

            {/* Anexar comprovante */}
            <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={handleReceiptFile} className="hidden" />
            {receipt ? (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-sm mb-4">
                <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="flex-1 truncate text-emerald-800">{receiptName || 'Comprovante anexado'}</span>
                <button onClick={() => { setReceipt(null); setReceiptName(''); }} className="p-1 text-emerald-700 hover:bg-emerald-100 rounded" title="Remover anexo">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-blue-400 hover:bg-slate-50 text-slate-600 py-2.5 rounded-lg text-sm font-medium transition-colors mb-4"
              >
                <Paperclip className="w-4 h-4" /> Anexar comprovante (imagem ou PDF)
              </button>
            )}
            {receiptError && <p className="text-xs text-red-600 -mt-2 mb-3">{receiptError}</p>}

            <button
              onClick={confirmPayment}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Confirmar pagamento via PIX · {brl(total)}
            </button>
            <p className="text-[11px] text-slate-400 mt-2 text-center">
              Após pagar pelo app do banco, confirme aqui para registrar no histórico.
            </p>
          </>
        )}
      </div>

      {/* Resumo */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 mb-6">
        <h2 className="font-semibold text-slate-900 mb-4">Resumo</h2>
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div className="flex flex-col">
            <span className="text-slate-500">Total já pago</span>
            <span className="font-bold text-emerald-600 text-lg">{brl(totalPaid)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-500">Implementação</span>
            <span className={`font-bold text-lg ${implementationPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
              {implementationPaid ? 'Paga' : 'Em aberto'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-slate-500">Pagamentos registrados</span>
            <span className="font-bold text-slate-900 text-lg">{pix.length}</span>
          </div>
        </div>
      </div>

      {/* Histórico */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Histórico de pagamentos</h2>
        </div>
        {history.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <QrCode className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            Nenhum pagamento registrado ainda.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {history.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-900 truncate">{p.reference || 'Pagamento'}</div>
                  <div className="text-xs text-slate-500">Pago em {format(new Date(p.date + 'T00:00:00'), 'dd/MM/yyyy')}</div>
                </div>
                {p.receiptUrl && (
                  <a href={p.receiptUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:bg-blue-50 px-2 py-1 rounded-lg transition-colors shrink-0" title="Ver comprovante">
                    <FileText className="w-4 h-4" /> Comprovante
                  </a>
                )}
                <span className="font-bold text-emerald-600 shrink-0">{brl(p.amount)}</span>
                <button onClick={() => removePixPayment(p.id)} className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0" title="Remover">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
