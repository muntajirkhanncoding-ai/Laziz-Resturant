import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import Badge from '../components/ui/Badge';
import Field from '../components/ui/Field';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { roleLabel } from '../lib/format';

function StaffModal({ open, member, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      member
        ? {
            name: member.name,
            email: member.email,
            role: member.role,
            phone: member.phone || '',
            password: '',
            is_active: true,
          }
        : { name: '', email: '', role: 'waiter', phone: '', password: '', is_active: true }
    );
  }, [open, member]);

  if (!open || !form) return null;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        role: form.role,
        phone: form.phone,
        is_active: form.is_active,
      };
      if (form.password) payload.password = form.password;

      if (member) {
        await api.put(`/staff/${member.id}`, payload);
      } else {
        await api.post('/staff', { ...payload, email: form.email, password: form.password });
      }
      toast.success(member ? 'Staff member updated' : 'Staff member added');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={member ? 'Edit staff member' : 'Add staff member'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name">
          <input className="input" required value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Email" hint={member ? 'Email cannot be changed after creation.' : 'Used to sign in.'}>
          <input
            type="email"
            className="input disabled:bg-stone-50 disabled:text-stone-400"
            required
            disabled={!!member}
            value={form.email}
            onChange={set('email')}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role">
            <select className="input" value={form.role} onChange={set('role')}>
              <option value="waiter">Waiter</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <Field label="Phone">
            <input className="input" value={form.phone} onChange={set('phone')} />
          </Field>
        </div>
        <Field
          label={member ? 'New password (optional)' : 'Password'}
          hint="Minimum 6 characters. Leave blank to keep the current password."
        >
          <input
            type="password"
            className="input"
            required={!member}
            value={form.password}
            onChange={set('password')}
            placeholder={member ? '••••••••' : 'At least 6 characters'}
          />
        </Field>
        {member && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, is_active: event.target.checked }))
              }
              className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
            />
            Account active
          </label>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : member ? 'Save changes' : 'Add staff'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Staff() {
  const currentUser = useAuthStore((state) => state.user);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, member: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/staff');
      setStaff(response.staff);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/staff/${confirmDelete.id}`);
      toast.success('Staff member removed');
      setConfirmDelete(null);
      load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck size={14} /> Admin-only area
        </div>
        <button className="btn-primary" onClick={() => setModal({ open: true, member: null })}>
          <Plus size={16} /> Add staff
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="table-th">Name</th>
                <th className="table-th">Email</th>
                <th className="table-th">Role</th>
                <th className="table-th">Phone</th>
                <th className="table-th">Status</th>
                <th className="table-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-stone-50/60">
                  <td className="table-td font-semibold text-ink">
                    {member.name}
                    {member.id === currentUser?.id && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        YOU
                      </span>
                    )}
                  </td>
                  <td className="table-td text-stone-600">{member.email}</td>
                  <td className="table-td">
                    <Badge
                      status={
                        member.role === 'admin'
                          ? 'seated'
                          : member.role === 'manager'
                            ? 'confirmed'
                            : 'pending'
                      }
                    >
                      {roleLabel(member.role)}
                    </Badge>
                  </td>
                  <td className="table-td text-stone-600">{member.phone || '—'}</td>
                  <td className="table-td">
                    <Badge status={member.is_active ? 'available' : 'cancelled'}>
                      {member.is_active ? 'Active' : 'Disabled'}
                    </Badge>
                  </td>
                  <td className="table-td">
                    <div className="flex justify-end gap-1.5">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => setModal({ open: true, member })}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        className="btn-danger btn-sm"
                        disabled={member.id === currentUser?.id}
                        title={
                          member.id === currentUser?.id
                            ? 'You cannot delete your own account'
                            : 'Delete staff member'
                        }
                        onClick={() => setConfirmDelete(member)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && staff.length === 0 && <Spinner label="Loading staff…" />}
      </div>

      <StaffModal
        open={modal.open}
        member={modal.member}
        onClose={() => setModal({ open: false, member: null })}
        onSaved={load}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Remove staff member?"
        message={
          confirmDelete
            ? `${confirmDelete.name} (${confirmDelete.email}) will lose access immediately. This cannot be undone.`
            : ''
        }
        confirmLabel="Remove staff"
        onConfirm={remove}
        loading={deleting}
      />
    </div>
  );
}
