import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, MousePointerClick, Activity, RefreshCw, Copy, Check, ExternalLink, CalendarDays, TrendingUp } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import type { AnalyticsResponse, BreakdownItem } from '../interfaces';
import { fillMissingDays } from '../lib/timeline';
import { useCopy } from '../hooks/useCopy';

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 flex items-center gap-4 shadow-lg">
      <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">{icon}</div>
      <div className="min-w-0">
        <p className="text-zinc-400 text-sm">{label}</p>
        <p className="text-2xl font-bold text-white truncate">{value}</p>
      </div>
    </div>
  );
}

function BreakdownCard({ title, items, total }: { title: string; items: BreakdownItem[]; total: number }) {
  return (
    <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 shadow-lg">
      <h3 className="font-semibold mb-4 text-zinc-200">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-zinc-500">Sin datos todavía.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const pct = total ? Math.round((item.count / total) * 100) : 0;
            return (
              <li key={item.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-zinc-300 truncate">{item.name}</span>
                  <span className="text-zinc-500 tabular-nums">{item.count} · {pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800" role="presentation">
                  <div className="h-2 rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const { copiedKey, copy } = useCopy();

  const fetchAnalytics = useCallback(
    () =>
      apiClient.get<AnalyticsResponse>(`/api/analytics/${encodeURIComponent(shortCode ?? '')}`).then(
        (res) => {
          setData(res.data);
          setError('');
        },
        (err) => setError(getErrorMessage(err, 'No se pudieron cargar las analíticas.')),
      ),
    [shortCode],
  );

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const refresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
    setRefreshing(false);
  };

  if (!data && !error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-zinc-400 gap-2">
        <Activity className="animate-spin" /> Cargando métricas...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center">
        <p className="text-red-400">{error}</p>
        <Link to="/" className="text-blue-400 hover:underline">Volver al acortador</Link>
      </div>
    );
  }

  const shortUrl = `${apiClient.defaults.baseURL?.replace(/\/$/, '')}/${data.short_code}`;
  const timeline = fillMissingDays(data.timeline);
  const days = Math.max(1, timeline.length);
  const createdAt = new Date(data.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="w-full max-w-5xl mx-auto animate-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft size={20} /> Volver
        </Link>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      <section className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-2xl font-mono text-emerald-400 truncate">/{data.short_code}</p>
            <a href={data.original_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-200 max-w-full">
              <span className="truncate">{data.original_url}</span> <ExternalLink size={14} className="shrink-0" />
            </a>
          </div>
          <button
            onClick={() => copy(shortUrl, 'dashboard')}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors"
          >
            {copiedKey === 'dashboard' ? <Check size={18} /> : <Copy size={18} />}
            {copiedKey === 'dashboard' ? '¡Copiado!' : 'Copiar enlace'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<MousePointerClick size={28} />} label="Clics totales" value={data.total_clicks} />
        <StatCard icon={<TrendingUp size={28} />} label="Media diaria" value={(data.total_clicks / days).toFixed(1)} />
        <StatCard icon={<CalendarDays size={28} />} label="Creado el" value={createdAt} />
      </div>

      <section className="bg-zinc-900 p-5 sm:p-6 rounded-2xl border border-zinc-800 shadow-lg">
        <h2 className="text-xl font-semibold mb-6">Tráfico a lo largo del tiempo</h2>
        {timeline.length > 0 ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="clicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="date" stroke="#a1a1aa" tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#a1a1aa" tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Area type="monotone" dataKey="clicks" name="Clics" stroke="#3b82f6" strokeWidth={2.5} fill="url(#clicks)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-40 flex flex-col items-center justify-center gap-2 text-zinc-500 text-center">
            Aún no hay clics registrados.
            <span className="text-sm">Comparte el enlace y pulsa «Actualizar» para ver los datos.</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BreakdownCard title="Dispositivos" items={data.devices} total={data.total_clicks} />
        <BreakdownCard title="Navegadores" items={data.browsers} total={data.total_clicks} />
        <BreakdownCard title="Origen del tráfico" items={data.referrers} total={data.total_clicks} />
      </div>
    </div>
  );
}
