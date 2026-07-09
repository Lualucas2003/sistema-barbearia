import React, { useState } from 'react';
import { LayoutGrid, LogIn, Lock, Mail } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

/** Tela de login do sistema pai (Administração Geral). */
export function PlatformLogin() {
  const { loginPlatform } = usePlatform();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPlatform(email, password)) {
      setError('');
    } else {
      setError('E-mail ou senha inválidos.');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-100 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-2xl shadow-sm w-full max-w-sm p-8">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-14 h-14 bg-slate-900 rounded-xl flex items-center justify-center text-white mb-3">
            <LayoutGrid className="w-7 h-7" />
          </div>
          <h1 className="font-display text-xl font-bold uppercase tracking-wide text-slate-900">Administração Geral</h1>
          <p className="text-sm text-slate-500">Acesso ao sistema pai</p>
        </div>

        <label className="block mb-3">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">E-mail</span>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <Mail className="w-4 h-4 text-slate-400" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none" required />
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

        <button type="submit" className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-lg transition-colors">
          <LogIn className="w-4 h-4" /> Entrar
        </button>
      </form>
    </div>
  );
}
