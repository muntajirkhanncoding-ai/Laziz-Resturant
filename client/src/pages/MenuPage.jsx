import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Field from '../components/ui/Field';
import Modal from '../components/ui/Modal';
import Spinner from '../components/ui/Spinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { currency } from '../lib/format';

function ItemModal({ open, item, categories, onClose, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      item
        ? { ...item }
        : {
            name: '',
            category_id: categories[0]?.id || '',
            price: '',
            description: '',
            emoji: '🍽️',
            prep_time: 15,
            is_veg: true,
            is_spicy: false,
            is_available: true,
          }
    );
  }, [open, item, categories]);

  if (!open || !form) return null;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const toggle = (key) => () => setForm((prev) => ({ ...prev, [key]: !prev[key] }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        prep_time: Number(form.prep_time),
      };
      if (item) await api.put(`/menu/items/${item.id}`, payload);
      else await api.post('/menu/items', payload);
      toast.success(item ? 'Dish updated' : 'Dish added');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit dish' : 'New dish'} wide>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Dish name">
          <input className="input" required value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Category">
          <select className="input" value={form.category_id} onChange={set('category_id')}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (₹)">
          <input
            type="number"
            min="1"
            step="1"
            className="input"
            required
            value={form.price}
            onChange={set('price')}
          />
        </Field>
        <Field label="Prep time (minutes)">
          <input
            type="number"
            min="1"
            className="input"
            value={form.prep_time}
            onChange={set('prep_time')}
          />
        </Field>
        <Field label="Emoji">
          <input className="input" maxLength="4" value={form.emoji} onChange={set('emoji')} />
        </Field>
        <Field label="Description">
          <input className="input" value={form.description} onChange={set('description')} />
        </Field>

        <div className="flex flex-wrap gap-4 sm:col-span-2">
          {[
            { key: 'is_veg', label: 'Vegetarian' },
            { key: 'is_spicy', label: 'Spicy' },
            { key: 'is_available', label: 'Available on menu' },
          ].map((option) => (
            <label key={option.key} className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                checked={Boolean(form[option.key])}
                onChange={toggle(option.key)}
                className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
              />
              {option.label}
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : item ? 'Save changes' : 'Add dish'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CategoryModal({ open, category, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ name: category?.name || '', description: category?.description || '' });
  }, [open, category]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (category) await api.put(`/menu/categories/${category.id}`, form);
      else await api.post('/menu/categories', form);
      toast.success(category ? 'Category updated' : 'Category added');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={category ? 'Edit category' : 'New category'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Category name">
          <input
            className="input"
            required
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
        </Field>
        <Field label="Description">
          <input
            className="input"
            value={form.description}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : category ? 'Save changes' : 'Add category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function MenuPage() {
  const user = useAuthStore((state) => state.user);
  const canEdit = user?.role !== 'waiter';

  const [categories, setCategories] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [itemModal, setItemModal] = useState({ open: false, item: null });
  const [categoryModal, setCategoryModal] = useState({ open: false, category: null });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/menu');
      setCategories(response.categories);
      setActiveId((prev) => prev ?? response.categories[0]?.id ?? null);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeCategory = categories.find((category) => category.id === activeId) || categories[0];
  const items = (activeCategory?.items || []).filter(
    (item) => !search || item.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggleAvailability = async (item) => {
    try {
      await api.put(`/menu/items/${item.id}`, { ...item, is_available: !item.is_available });
      load();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const remove = async () => {
    try {
      if (confirmDelete.type === 'item') {
        await api.delete(`/menu/items/${confirmDelete.id}`);
      } else {
        await api.delete(`/menu/categories/${confirmDelete.id}`);
      }
      toast.success('Deleted');
      setConfirmDelete(null);
      load();
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading && categories.length === 0) return <Spinner label="Loading menu…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            className="input w-full pl-9 sm:w-72"
            placeholder="Search dishes…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {canEdit && (
          <button
            className="btn-primary"
            onClick={() => setItemModal({ open: true, item: null })}
          >
            <Plus size={16} /> New dish
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <aside className="card h-fit p-3 lg:sticky lg:top-24">
          <div className="flex items-center justify-between px-2 pb-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">
              Categories
            </p>
            {canEdit && (
              <button
                onClick={() => setCategoryModal({ open: true, category: null })}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-emerald-700"
                title="Add category"
              >
                <Plus size={15} />
              </button>
            )}
          </div>
          <div className="space-y-1">
            {categories.map((category) => (
              <div
                key={category.id}
                className={`group flex items-center gap-2 rounded-xl px-3 py-2 transition ${
                  category.id === activeCategory?.id
                    ? 'bg-emerald-700 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <button
                  className="flex-1 truncate text-left text-sm font-medium"
                  onClick={() => setActiveId(category.id)}
                >
                  {category.name}
                  <span
                    className={`ml-1.5 text-xs ${
                      category.id === activeCategory?.id ? 'text-emerald-200' : 'text-stone-400'
                    }`}
                  >
                    {category.items.length}
                  </span>
                </button>
                {canEdit && (
                  <span className="hidden items-center gap-0.5 group-hover:flex">
                    <button
                      onClick={() => setCategoryModal({ open: true, category })}
                      className={`rounded p-1 ${
                        category.id === activeCategory?.id
                          ? 'hover:bg-white/20'
                          : 'hover:bg-stone-200'
                      }`}
                      title="Edit category"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={() =>
                        setConfirmDelete({ type: 'category', id: category.id, name: category.name })
                      }
                      className={`rounded p-1 ${
                        category.id === activeCategory?.id
                          ? 'hover:bg-white/20'
                          : 'hover:bg-rose-100 hover:text-rose-600'
                      }`}
                      title="Delete category"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                )}
              </div>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-3">
          {activeCategory && (
            <div className="mb-3 flex items-baseline justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {activeCategory.name}
                </h2>
                <p className="text-xs text-stone-400">{activeCategory.description}</p>
              </div>
              <p className="text-xs text-stone-400">{items.length} dishes</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <div key={item.id} className={`card p-4 ${!item.is_available ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="text-2xl">{item.emoji}</span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{item.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-stone-400">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex shrink-0 gap-0.5">
                      <button
                        onClick={() => setItemModal({ open: true, item })}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-emerald-700"
                        title="Edit dish"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() =>
                          setConfirmDelete({ type: 'item', id: item.id, name: item.name })
                        }
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete dish"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <Badge status={item.is_veg ? 'available' : 'occupied'}>
                    {item.is_veg ? 'Veg' : 'Non-veg'}
                  </Badge>
                  {item.is_spicy && (
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-600">
                      🌶️ Spicy
                    </span>
                  )}
                  {!item.is_available && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-500">
                      Unavailable
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="font-display text-lg font-semibold text-ink">
                    {currency(item.price)}
                  </span>
                  {canEdit ? (
                    <button
                      onClick={() => toggleAvailability(item)}
                      className={`relative h-5 w-9 rounded-full transition ${
                        item.is_available ? 'bg-emerald-500' : 'bg-stone-300'
                      }`}
                      title={item.is_available ? 'Mark unavailable' : 'Mark available'}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                          item.is_available ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="text-xs text-stone-400">~{item.prep_time} min</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {items.length === 0 && (
            <div className="card">
              <EmptyState
                title="No dishes here"
                hint={
                  canEdit
                    ? 'Add the first dish to this category.'
                    : 'The manager has not added dishes to this category yet.'
                }
              />
            </div>
          )}
        </div>
      </div>

      <ItemModal
        open={itemModal.open}
        item={itemModal.item}
        categories={categories}
        onClose={() => setItemModal({ open: false, item: null })}
        onSaved={load}
      />
      <CategoryModal
        open={categoryModal.open}
        category={categoryModal.category}
        onClose={() => setCategoryModal({ open: false, category: null })}
        onSaved={load}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title={`Delete ${confirmDelete?.type === 'item' ? 'dish' : 'category'}?`}
        message={
          confirmDelete
            ? `"${confirmDelete.name}" will be removed. ${
                confirmDelete.type === 'item'
                  ? 'Dishes used in past orders cannot be deleted — mark them unavailable instead.'
                  : 'Categories with dishes cannot be deleted.'
              }`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}
