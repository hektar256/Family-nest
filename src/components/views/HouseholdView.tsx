import React, { useMemo, useState } from 'react';
import {
  Check,
  Package,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useFamilyNest } from '../../context/FamilyNestContext';
import {
  BottomSheet,
  EmptyState,
  PrimaryButton,
  SafeImage,
  SegmentedControl,
} from '../ui/Primitives';

export const HouseholdView: React.FC = () => {
  const {
    familyMeta,
    maintenance,
    inventory,
    members,
    currentUser,
    addMaintenance,
    toggleMaintenanceCompleted,
    deleteMaintenance,
    addInventoryItem,
    deleteInventoryItem,
  } = useFamilyNest();

  const [tab, setTab] = useState<'maintenance' | 'inventory'>('maintenance');
  const [search, setSearch] = useState('');
  const [maintOpen, setMaintOpen] = useState(false);
  const [invOpen, setInvOpen] = useState(false);

  // Maintenance form
  const [mItem, setMItem] = useState('');
  const [mCat, setMCat] = useState('Climate');
  const [mNext, setMNext] = useState(new Date().toISOString().slice(0, 10));
  const [mAssignee, setMAssignee] = useState(currentUser.id);
  const [mNotes, setMNotes] = useState('');

  // Inventory form
  const [iName, setIName] = useState('');
  const [iCat, setICat] = useState('Kitchen');
  const [iQty, setIQty] = useState('1');
  const [iLoc, setILoc] = useState('');
  const [iWarranty, setIWarranty] = useState('');
  const [iNotes, setINotes] = useState('');

  const memberById = (id: string) => members.find((m) => m.id === id);

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((i) => !q || `${i.name} ${i.category} ${i.location}`.toLowerCase().includes(q));
  }, [inventory, search]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-[var(--fn-text)]">
            Home Management
          </h1>
          <p className="text-sm text-[var(--fn-text-muted)] mt-1">
            {familyMeta?.homeAddress || 'Family Home'} · Maintenance log and household inventory.
          </p>
        </div>
        <PrimaryButton onClick={() => (tab === 'maintenance' ? setMaintOpen(true) : setInvOpen(true))}>
          <Plus className="w-4 h-4" />
          {tab === 'maintenance' ? 'Add Reminder' : 'Add Item'}
        </PrimaryButton>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { id: 'maintenance', label: 'Maintenance', count: maintenance.length },
            { id: 'inventory', label: 'Inventory', count: inventory.length },
          ]}
        />
        {tab === 'inventory' && (
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fn-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items or location…"
              className="w-full min-h-[40px] pl-9 pr-4 rounded-full fn-glass-control text-xs"
            />
          </div>
        )}
      </div>

      {tab === 'maintenance' ? (
        maintenance.length === 0 ? (
          <EmptyState
            icon={<Wrench className="w-6 h-6" />}
            title="No maintenance items"
            description="Track servicing dates for AC, plumbing, electrical, and vehicles."
          />
        ) : (
          <div className="fn-card rounded-2xl divide-y divide-[var(--fn-border)] overflow-hidden">
            {maintenance.map((item) => {
              const assignee = memberById(item.assignedTo);
              return (
                <div key={item.id} className="p-4 flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleMaintenanceCompleted(item.id)}
                    aria-label={`Mark ${item.item} complete`}
                    className={`w-6 h-6 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      item.completed
                        ? 'bg-[var(--fn-accent)] border-[var(--fn-accent)] text-[var(--fn-accent-fg)]'
                        : 'border-[var(--fn-border-strong)] hover:border-[var(--fn-accent)]'
                    }`}
                  >
                    {item.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-medium ${item.completed ? 'line-through text-[var(--fn-text-muted)]' : 'text-[var(--fn-text)]'}`}>
                      {item.item}
                    </div>
                    <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                      {item.category} · Next due {item.nextDue} · {assignee?.firstName ?? 'Family'}
                    </div>
                    {item.notes && (
                      <div className="text-xs text-[var(--fn-text-secondary)] mt-1">{item.notes}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMaintenance(item.id)}
                    aria-label="Delete maintenance item"
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--fn-text-muted)] hover:text-[#b33a2b]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : filteredInventory.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title="No inventory items found"
          description="Keep records of appliances, warranties, locations, and purchase dates."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredInventory.map((item) => (
            <div key={item.id} className="fn-card rounded-2xl p-4 flex gap-4">
              {item.imageSrc ? (
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0">
                  <SafeImage src={item.imageSrc} alt={item.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[var(--fn-surface-2)] flex items-center justify-center text-[var(--fn-text-muted)] shrink-0">
                  <Package className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-[var(--fn-text)] truncate">{item.name}</div>
                  <button
                    type="button"
                    onClick={() => deleteInventoryItem(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="text-[var(--fn-text-muted)] hover:text-[#b33a2b]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs text-[var(--fn-text-muted)] mt-0.5 tabular-nums">
                  {item.category} · Qty {item.quantity} · {item.location}
                </div>
                <div className="text-xs text-[var(--fn-text-secondary)] mt-1 tabular-nums">
                  Purchased {item.purchaseDate}
                  {item.warrantyUntil ? ` · Warranty until ${item.warrantyUntil}` : ''}
                </div>
                {item.notes && <p className="text-xs text-[var(--fn-text-muted)] mt-1">{item.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Maintenance Sheet */}
      <BottomSheet open={maintOpen} onClose={() => setMaintOpen(false)} title="Add Maintenance Reminder">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!mItem.trim()) return;
            addMaintenance({
              item: mItem.trim(),
              category: mCat,
              description: mNotes.trim(),
              lastCompleted: new Date().toISOString().slice(0, 10),
              nextDue: mNext,
              assignedTo: mAssignee,
              notes: mNotes.trim(),
              completed: false,
            });
            setMItem('');
            setMNotes('');
            setMaintOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Item</label>
            <input type="text" value={mItem} onChange={(e) => setMItem(e.target.value)} placeholder="e.g. Solar water heater check" className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Category</label>
              <select value={mCat} onChange={(e) => setMCat(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm">
                <option>Climate</option><option>Plumbing</option><option>Electrical</option><option>Vehicle</option><option>General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Next Due</label>
              <input type="date" value={mNext} onChange={(e) => setMNext(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Assigned Person</label>
            <select value={mAssignee} onChange={(e) => setMAssignee(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm">
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Notes</label>
            <textarea rows={2} value={mNotes} onChange={(e) => setMNotes(e.target.value)} className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setMaintOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Save Reminder</PrimaryButton>
          </div>
        </form>
      </BottomSheet>

      {/* Inventory Sheet */}
      <BottomSheet open={invOpen} onClose={() => setInvOpen(false)} title="Add Inventory Item">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!iName.trim()) return;
            addInventoryItem({
              name: iName.trim(),
              category: iCat,
              quantity: Math.max(1, Number(iQty) || 1),
              location: iLoc.trim() || 'Main Home',
              purchaseDate: new Date().toISOString().slice(0, 10),
              warrantyUntil: iWarranty || undefined,
              notes: iNotes.trim(),
            });
            setIName('');
            setILoc('');
            setINotes('');
            setInvOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Item Name</label>
            <input type="text" value={iName} onChange={(e) => setIName(e.target.value)} placeholder="e.g. Air Purifier" className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Category</label>
              <input type="text" value={iCat} onChange={(e) => setICat(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Qty</label>
              <input type="number" value={iQty} onChange={(e) => setIQty(e.target.value)} className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Location</label>
              <input type="text" value={iLoc} onChange={(e) => setILoc(e.target.value)} placeholder="Study" className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Warranty Until (optional)</label>
            <input type="date" value={iWarranty} onChange={(e) => setIWarranty(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--fn-text-secondary)] mb-1.5">Notes</label>
            <textarea rows={2} value={iNotes} onChange={(e) => setINotes(e.target.value)} className="w-full p-3.5 rounded-xl bg-[var(--fn-surface-2)] border border-[var(--fn-border)] text-sm" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <PrimaryButton variant="secondary" onClick={() => setInvOpen(false)}>Cancel</PrimaryButton>
            <PrimaryButton type="submit">Add Item</PrimaryButton>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
};
