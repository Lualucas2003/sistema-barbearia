import React, { useState } from 'react';
import { Download, Trash2, Database, UploadCloud } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { readUnitData } from '../../data/central';
import { uploadLocalDataToServer } from '../../data/store';

/** Configurações da plataforma: exportar/limpar dados centralizados. */
export function SettingsSection() {
  const { units } = usePlatform();
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const syncToServer = async () => {
    setSyncing(true);
    setSyncMsg('');
    try {
      const n = await uploadLocalDataToServer();
      setSyncMsg(`${n} registro(s) enviados ao servidor.`);
    } catch {
      setSyncMsg('Falha ao enviar. O servidor/API está disponível?');
    } finally {
      setSyncing(false);
    }
  };

  const exportAll = () => {
    const dump = {
      exportedAt: new Date().toISOString(),
      units: units.map((u) => ({ ...u, data: readUnitData(u.id) })),
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'backup-plataforma.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearAll = () => {
    if (!confirm('Apagar TODOS os dados da plataforma (todas as unidades)? Esta ação não pode ser desfeita.')) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith('barbearia:'))
      .forEach((k) => localStorage.removeItem(k));
    location.reload();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <Database className="w-5 h-5 text-slate-500" />
          <h2 className="font-semibold text-slate-900">Armazenamento</h2>
        </div>
        <p className="text-sm text-slate-500 mb-4">
          Os dados deste navegador podem ser enviados para o servidor (PostgreSQL),
          ficando disponíveis em qualquer dispositivo.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={syncToServer}
            disabled={syncing}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
          >
            <UploadCloud className="w-4 h-4" /> {syncing ? 'Enviando...' : 'Enviar dados deste navegador ao servidor'}
          </button>
          <button
            onClick={exportAll}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
          >
            <Download className="w-4 h-4" /> Exportar backup (JSON)
          </button>
        </div>
        {syncMsg && <p className="text-sm text-slate-600 mt-3">{syncMsg}</p>}
      </div>

      <div className="bg-white border border-red-200 rounded-xl p-6 shadow-sm">
        <h2 className="font-semibold text-red-700 mb-2">Zona de perigo</h2>
        <p className="text-sm text-slate-500 mb-4">Remove todas as unidades e seus dados de forma permanente.</p>
        <button
          onClick={clearAll}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
        >
          <Trash2 className="w-4 h-4" /> Apagar todos os dados
        </button>
      </div>
    </div>
  );
}
