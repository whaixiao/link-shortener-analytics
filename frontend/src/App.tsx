import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import ShortenerForm from './components/ShortenerForm';

// Recharts solo se carga al abrir las analíticas
const Dashboard = lazy(() => import('./pages/Dashboard'));

function NotFound() {
  return (
    <div className="text-center py-24">
      <p className="text-6xl font-bold text-zinc-700">404</p>
      <p className="mt-4 text-zinc-400">Esta página no existe.</p>
      <Link to="/" className="mt-6 inline-block text-blue-400 hover:underline">Volver al inicio</Link>
    </div>
  );
}

export default function App() {
  return (
    <Router basename={import.meta.env.BASE_URL}>
      <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-50 font-sans selection:bg-blue-500/30">
        <header className="border-b border-zinc-800/50 bg-zinc-950/50 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center">
            <Link to="/" className="text-xl font-bold tracking-tight">
              Link<span className="text-blue-500">Analytics</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 mt-6 sm:mt-10">
          <Suspense
            fallback={
              <div className="flex items-center justify-center gap-2 py-24 text-zinc-400">
                <Activity className="animate-spin" /> Cargando...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<ShortenerForm />} />
              <Route path="/analytics/:shortCode" element={<Dashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="border-t border-zinc-800/50 py-6 text-center text-sm text-zinc-500">
          Hecho con FastAPI, MongoDB y React ·{' '}
          <a href="https://github.com/whaixiao/link-shortener-analytics" className="hover:text-zinc-300 underline">
            Código fuente
          </a>
        </footer>
      </div>
    </Router>
  );
}
