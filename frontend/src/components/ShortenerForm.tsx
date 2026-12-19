import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Link2, Copy, Check, BarChart2, Clock, Trash2, Settings2 } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import type { URLResponse } from '../interfaces';
import { useCopy } from '../hooks/useCopy';

const HISTORY_KEY = 'shortener_history';
const HISTORY_LIMIT = 10;

function loadHistory(): URLResponse[] {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export default function ShortenerForm() {
  const [url, setUrl] = useState('');
  const [alias, setAlias] = useState('');
  const [showAlias, setShowAlias] = useState(false);
  const [result, setResult] = useState<URLResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<URLResponse[]>(loadHistory);
  const { copiedKey, copy } = useCopy();

  const updateHistory = (next: URLResponse[]) => {
    setHistory(next);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data } = await apiClient.post<URLResponse>('/api/shorten', {
        original_url: url.trim(),
        custom_code: alias.trim() || undefined,
      });
      setResult(data);
      updateHistory([data, ...history.filter((h) => h.short_code !== data.short_code)].slice(0, HISTORY_LIMIT));
      setUrl('');
      setAlias('');
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo acortar la URL. Comprueba que tenga un formato válido (ej. https://...).'));
    } finally {
      setLoading(false);
    }
  };

  const removeFromHistory = (code: string) => updateHistory(history.filter((h) => h.short_code !== code));

  return (
    <div className="w-full max-w-2xl mx-auto space-y-8">
      <section className="bg-zinc-900 p-6 sm:p-8 rounded-2xl border border-zinc-800 shadow-xl">
        <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
          Acorta tus enlaces
        </h1>
        <p className="text-center text-zinc-400 mb-6">Crea enlaces cortos y descubre quién, cuándo y desde dónde hace clic.</p>

        <form onSubmit={handleSubmit} className="space-y-3 mb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-grow">
              <label htmlFor="url" className="sr-only">URL a acortar</label>
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-500 pointer-events-none" />
              <input
                id="url"
                type="url"
                required
                placeholder="https://tu-enlace-super-largo.com"
                className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-white placeholder-zinc-500"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 transition-colors text-white font-semibold rounded-lg disabled:opacity-50 min-w-[120px]"
            >
              {loading ? 'Procesando...' : 'Acortar'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAlias((s) => !s)}
            aria-expanded={showAlias}
            className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <Settings2 size={16} /> Personalizar alias
          </button>
          {showAlias && (
            <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-950 focus-within:ring-2 focus-within:ring-blue-500">
              <span className="pl-4 text-zinc-500 select-none">/</span>
              <label htmlFor="alias" className="sr-only">Alias personalizado</label>
              <input
                id="alias"
                type="text"
                pattern="[A-Za-z0-9_\-]{3,32}"
                title="3-32 caracteres: letras, números, guiones o guiones bajos"
                placeholder="mi-enlace (opcional)"
                className="w-full px-1 py-2.5 bg-transparent outline-none text-white placeholder-zinc-500"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
            </div>
          )}
        </form>

        <div aria-live="polite">
          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          {result && (
            <div className="bg-zinc-950 p-5 rounded-lg border border-emerald-500/30 animate-in">
              <p className="text-zinc-400 text-sm mb-1">Tu enlace está listo:</p>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <a href={result.short_url} target="_blank" rel="noopener noreferrer" className="text-emerald-400 text-xl font-medium truncate max-w-full hover:underline">
                  {result.short_url}
                </a>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => copy(result.short_url, result.short_code)}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors"
                  >
                    {copiedKey === result.short_code ? <Check size={18} /> : <Copy size={18} />}
                    {copiedKey === result.short_code ? '¡Copiado!' : 'Copiar'}
                  </button>
                  <Link
                    to={`/analytics/${result.short_code}`}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors text-white"
                  >
                    <BarChart2 size={18} /> Analíticas
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800/50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-zinc-300">
              <Clock size={20} className="text-blue-400" /> Enlaces recientes
            </h2>
            <button
              onClick={() => window.confirm('¿Borrar todo el historial?') && updateHistory([])}
              className="text-zinc-500 hover:text-red-400 transition-colors flex items-center gap-1 text-sm"
            >
              <Trash2 size={16} /> Limpiar
            </button>
          </div>

          <ul className="space-y-3">
            {history.map((item) => (
              <li key={item.short_code} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-zinc-950/50 rounded-lg border border-zinc-800/50 hover:border-zinc-700 transition-colors gap-4">
                <div className="overflow-hidden w-full sm:w-1/2">
                  <a href={item.short_url} target="_blank" rel="noopener noreferrer" className="text-blue-400 font-medium hover:underline block truncate">
                    {item.short_url}
                  </a>
                  <p className="text-xs text-zinc-500 truncate mt-1" title={item.original_url}>
                    {item.original_url}
                  </p>
                </div>

                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => copy(item.short_url, item.short_code)}
                    className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md transition-colors"
                    aria-label={`Copiar ${item.short_url}`}
                    title="Copiar enlace"
                  >
                    {copiedKey === item.short_code ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                  <Link
                    to={`/analytics/${item.short_code}`}
                    className="p-2 bg-zinc-800 hover:bg-indigo-600 hover:text-white text-zinc-300 rounded-md transition-colors flex items-center gap-2 text-sm"
                    aria-label={`Ver analíticas de ${item.short_code}`}
                  >
                    <BarChart2 size={16} /> <span className="sm:hidden">Ver datos</span>
                  </Link>
                  <button
                    onClick={() => removeFromHistory(item.short_code)}
                    className="p-2 bg-zinc-800 hover:bg-red-600/80 hover:text-white text-zinc-300 rounded-md transition-colors"
                    aria-label={`Quitar ${item.short_code} del historial`}
                    title="Quitar del historial"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
