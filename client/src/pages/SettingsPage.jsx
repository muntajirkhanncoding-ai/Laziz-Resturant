import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MapPin, Store } from 'lucide-react';
import api from '../api/client';
import Field from '../components/ui/Field';
import Spinner from '../components/ui/Spinner';

export default function SettingsPage() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/settings')
      .then((response) => setForm(response.settings))
      .catch((error) => toast.error(error.message));
  }, []);

  if (!form) return <Spinner label="Loading settings…" />;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await api.put('/settings', form);
      setForm(response.settings);
      toast.success('Settings saved');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <form onSubmit={save} className="card space-y-4 p-6 lg:col-span-2">
        <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
          <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
            <Store size={20} />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Restaurant profile</h2>
            <p className="text-xs text-stone-400">
              Used across the dashboard, receipts and guest communication.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Restaurant name">
            <input className="input" required value={form.restaurant_name || ''} onChange={set('restaurant_name')} />
          </Field>
          <Field label="Tagline">
            <input className="input" value={form.tagline || ''} onChange={set('tagline')} />
          </Field>
          <Field label="Phone">
            <input className="input" value={form.phone || ''} onChange={set('phone')} />
          </Field>
          <Field label="Email">
            <input type="email" className="input" value={form.email || ''} onChange={set('email')} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <input className="input" value={form.address || ''} onChange={set('address')} />
          </Field>
          <Field label="Opening hours">
            <input className="input" value={form.opening_hours || ''} onChange={set('opening_hours')} />
          </Field>
          <Field label="Instagram">
            <input className="input" value={form.instagram || ''} onChange={set('instagram')} />
          </Field>
          <Field label="Tax rate (%)" hint="Applied to every new order at creation.">
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              className="input"
              value={form.tax_rate || '5'}
              onChange={set('tax_rate')}
            />
          </Field>
          <Field label="Currency symbol">
            <input className="input" maxLength="3" value={form.currency || '₹'} onChange={set('currency')} />
          </Field>
        </div>

        <div className="flex justify-end border-t border-stone-100 pt-4">
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MapPin size={16} className="text-emerald-700" /> Demo logins
          </div>
          <div className="mt-3 space-y-2 text-xs text-stone-500">
            {[
              ['Admin', 'admin@laziz.com', 'admin123'],
              ['Manager', 'manager@laziz.com', 'manager123'],
              ['Waiter', 'waiter@laziz.com', 'waiter123'],
            ].map(([role, email, password]) => (
              <div key={role} className="rounded-xl bg-stone-50 px-3 py-2">
                <p className="font-semibold text-stone-700">{role}</p>
                <p className="font-mono">{email}</p>
                <p className="font-mono text-stone-400">{password}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-stone-400">
            Roles are enforced on the API too — waiters can&apos;t open reports, settings or staff
            management.
          </p>
        </div>

        <div className="card p-5">
          <p className="text-sm font-semibold text-ink">Tech stack</p>
          <ul className="mt-2 space-y-1 text-xs text-stone-500">
            <li>· React 18 + Vite + Tailwind CSS</li>
            <li>· Recharts for analytics</li>
            <li>· Node.js + Express REST API</li>
            <li>· Zero-config JSON database (auto-seeded)</li>
            <li>· Token auth with role-based access</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
