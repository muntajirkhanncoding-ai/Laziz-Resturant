import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, ChefHat, Lock, Mail, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import Field from '../components/ui/Field';

const demoAccounts = [
  { label: 'Admin', email: 'admin@laziz.com', password: 'admin123' },
  { label: 'Manager', email: 'manager@laziz.com', password: 'manager123' },
  { label: 'Waiter', email: 'waiter@laziz.com', password: 'waiter123' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const token = useAuthStore((state) => state.token);
  const setAuth = useAuthStore((state) => state.setAuth);

  if (token) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const data = await api.post('/auth/login', { email, password });
      setAuth(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      navigate('/');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 lg:flex lg:w-[46%]">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute right-10 top-16 text-amber-400/20">
          <Sparkles size={120} strokeWidth={0.6} />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 font-display text-xl font-bold text-ink">
            L
          </div>
          <div>
            <p className="font-display text-xl font-semibold text-white">Laziz</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-400/80">
              Restaurant
            </p>
          </div>
        </div>

        <div className="relative">
          <h1 className="font-display text-5xl font-semibold leading-tight text-white">
            Laziz
            <br />
            <span className="text-amber-400">Command Suite</span>
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-400">
            One calm place for the whole service — live floor plan, smart reservations, POS,
            customer CRM and revenue analytics.
          </p>
          <ul className="mt-10 space-y-3.5 text-sm text-stone-300">
            {[
              'Live floor plan across 3 dining zones',
              'Smart table assignment & conflict checks',
              'POS orders with kitchen & checkout flow',
              'Customer CRM with loyalty points',
              'Daily sales, payments & popular dishes',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                {line}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-stone-500">
          © {new Date().getFullYear()} Laziz Restaurant · Lucknow
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink font-display text-lg font-bold text-amber-400">
              L
            </div>
            <p className="font-display text-xl font-semibold text-ink">Laziz Restaurant</p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ChefHat size={14} />
            Staff access
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold text-ink">Welcome back</h2>
          <p className="mt-1 text-sm text-stone-500">Sign in to manage today&apos;s service.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <Field label="Email">
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="email"
                  required
                  className="input pl-10"
                  placeholder="you@laziz.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </Field>
            <Field label="Password">
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="password"
                  required
                  className="input pl-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            </Field>
            <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
              {loading ? 'Signing in…' : (
                <>
                  Sign in <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 rounded-2xl border border-stone-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Demo accounts
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.label}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                  className="rounded-xl border border-stone-200 bg-white px-2 py-2.5 text-xs font-semibold text-stone-600 transition hover:border-emerald-300 hover:text-emerald-700"
                >
                  {account.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-stone-400">
              Tap a role to autofill its credentials, then press Sign in. Admin sees everything;
              manager runs operations & reports; waiter handles the floor.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
