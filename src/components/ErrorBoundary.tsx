// @ts-nocheck — o projeto não inclui @types/react, então a classe Component
// não tem tipos. O runtime (esbuild) ignora tipos; este boundary funciona normal.
import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Captura erros de render das páginas para que uma exceção em UMA tela não
 * derrube o app inteiro (tela branca). Mostra a mensagem do erro para diagnóstico.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log para aparecer no console do navegador.
    console.error('[ErrorBoundary] Erro ao renderizar a página:', error, info);
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-red-200 rounded-2xl shadow-sm p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 mb-1">Algo deu errado nesta tela</h2>
          <p className="text-sm text-slate-500 mb-4">
            O restante do sistema continua funcionando. Detalhe técnico do erro:
          </p>
          <pre className="text-left text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 mb-4 overflow-auto max-h-48 text-red-700 whitespace-pre-wrap break-words">
            {error.message}
          </pre>
          <button
            onClick={this.reset}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </button>
        </div>
      </div>
    );
  }
}
