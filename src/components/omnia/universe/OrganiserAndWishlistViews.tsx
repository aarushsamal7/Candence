import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CalendarDays,
  Check,
  CheckSquare,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  Heart,
  Package,
  Phone,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import {
  CollectionKind,
  EmergencyRecord,
  LifeAppointment,
  LifeChecklist,
  LifeContact,
  LifeOccasion,
  SubscriptionRecord,
  WarrantyPurchaseRecord,
  WishlistCollectionItem,
} from '../../../types/omniaUniverse';
import { computeUpcomingReminders } from '../../../utils/omniaUniverse';

type OrganiserTab = 'overview' | 'appointments' | 'occasions' | 'checklists' | 'contacts' | 'finance';

export const LifeOrganiserView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [tab, setTab] = useState<OrganiserTab>('overview');
  const [revealEmergency, setRevealEmergency] = useState(false);

  // Forms state
  const [aptTitle, setAptTitle] = useState('');
  const [aptDate, setAptDate] = useState(new Date().toISOString().slice(0, 10));
  const [aptTime, setAptTime] = useState('10:00');
  const [aptLocation, setAptLocation] = useState('');
  const [aptCategory, setAptCategory] = useState('Health');

  const [occTitle, setOccTitle] = useState('');
  const [occKind, setOccKind] = useState<LifeOccasion['kind']>('Birthday');
  const [occDate, setOccDate] = useState(new Date().toISOString().slice(0, 10));
  const [occPerson, setOccPerson] = useState('');
  const [occAnnual, setOccAnnual] = useState(true);

  const [newListTitle, setNewListTitle] = useState('');
  const [newListKind, setNewListKind] = useState<LifeChecklist['kind']>('Shopping');
  const [checklistDrafts, setChecklistDrafts] = useState<Record<string, string>>({});

  const [conName, setConName] = useState('');
  const [conRel, setConRel] = useState('');
  const [conPhone, setConPhone] = useState('');
  const [conEmail, setConEmail] = useState('');

  const [emgLabel, setEmgLabel] = useState('');
  const [emgVal, setEmgVal] = useState('');

  const [subName, setSubName] = useState('');
  const [subAmt, setSubAmt] = useState('9.99');
  const [subCycle, setSubCycle] = useState<SubscriptionRecord['billingCycle']>('monthly');
  const [subRenewal, setSubRenewal] = useState(new Date().toISOString().slice(0, 10));

  const [warItem, setWarItem] = useState('');
  const [warStore, setWarStore] = useState('');
  const [warPrice, setWarPrice] = useState('120');
  const [warReturnBy, setWarReturnBy] = useState('');
  const [warUntil, setWarUntil] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);

  const upcomingReminders = useMemo(
    () => computeUpcomingReminders(universe.occasions, universe.warranties, todayIso, 60),
    [universe.occasions, universe.warranties, todayIso]
  );

  const monthlySubTotal = useMemo(() => {
    return universe.subscriptions
      .filter((s) => s.active)
      .reduce((acc, s) => {
        if (s.billingCycle === 'monthly') return acc + s.amount;
        if (s.billingCycle === 'yearly') return acc + s.amount / 12;
        return acc + s.amount * 4.33;
      }, 0);
  }, [universe.subscriptions]);

  const addAppointment = () => {
    if (!aptTitle.trim()) return;
    const next: LifeAppointment = {
      id: `apt-${Date.now()}`,
      title: aptTitle.trim(),
      date: aptDate,
      time: aptTime,
      location: aptLocation.trim(),
      category: aptCategory,
      notes: '',
      completed: false,
    };
    setUniverse((prev) => ({ ...prev, appointments: [next, ...prev.appointments] }));
    setAptTitle('');
    setAptLocation('');
  };

  const addOccasion = () => {
    if (!occTitle.trim()) return;
    const next: LifeOccasion = {
      id: `occ-${Date.now()}`,
      title: occTitle.trim(),
      kind: occKind,
      date: occDate,
      annualRecurring: occAnnual,
      person: occPerson.trim(),
      notes: '',
    };
    setUniverse((prev) => ({ ...prev, occasions: [next, ...prev.occasions] }));
    setOccTitle('');
    setOccPerson('');
  };

  const addChecklist = () => {
    if (!newListTitle.trim()) return;
    const next: LifeChecklist = {
      id: `chk-${Date.now()}`,
      title: newListTitle.trim(),
      kind: newListKind,
      items: [],
    };
    setUniverse((prev) => ({ ...prev, checklists: [next, ...prev.checklists] }));
    setNewListTitle('');
  };

  const addChecklistItem = (listId: string) => {
    const txt = (checklistDrafts[listId] || '').trim();
    if (!txt) return;
    setUniverse((prev) => ({
      ...prev,
      checklists: prev.checklists.map((l) =>
        l.id === listId ? { ...l, items: [...l.items, { id: `ci-${Date.now()}`, text: txt, done: false }] } : l
      ),
    }));
    setChecklistDrafts((prev) => ({ ...prev, [listId]: '' }));
  };

  const addContact = () => {
    if (!conName.trim()) return;
    const next: LifeContact = {
      id: `con-${Date.now()}`,
      name: conName.trim(),
      relation: conRel.trim() || 'Contact',
      phone: conPhone.trim(),
      email: conEmail.trim(),
      birthday: '',
      notes: '',
    };
    setUniverse((prev) => ({ ...prev, contacts: [next, ...prev.contacts] }));
    setConName('');
    setConRel('');
    setConPhone('');
    setConEmail('');
  };

  const addEmergency = () => {
    if (!emgLabel.trim() || !emgVal.trim()) return;
    const next: EmergencyRecord = {
      id: `emg-${Date.now()}`,
      label: emgLabel.trim(),
      contactOrValue: emgVal.trim(),
      notes: 'Keep ultra-sensitive originals inside Private Vault.',
      isPrivate: true,
    };
    setUniverse((prev) => ({ ...prev, emergencyRecords: [next, ...prev.emergencyRecords] }));
    setEmgLabel('');
    setEmgVal('');
  };

  const addSubscription = () => {
    if (!subName.trim()) return;
    const next: SubscriptionRecord = {
      id: `sub-${Date.now()}`,
      name: subName.trim(),
      amount: Math.max(0, Number(subAmt) || 0),
      currency: 'USD',
      billingCycle: subCycle,
      renewalDate: subRenewal,
      category: 'Personal',
      active: true,
    };
    setUniverse((prev) => ({ ...prev, subscriptions: [next, ...prev.subscriptions] }));
    setSubName('');
  };

  const addWarranty = () => {
    if (!warItem.trim()) return;
    const next: WarrantyPurchaseRecord = {
      id: `war-${Date.now()}`,
      item: warItem.trim(),
      store: warStore.trim() || 'Store',
      purchaseDate: todayIso,
      price: Math.max(0, Number(warPrice) || 0),
      warrantyUntil: warUntil || '2027-12-01',
      returnBy: warReturnBy,
      notes: '',
    };
    setUniverse((prev) => ({ ...prev, warranties: [next, ...prev.warranties] }));
    setWarItem('');
    setWarStore('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Life Organiser</h1>
          <p className="text-sm opacity-75">
            Appointments, special dates, everyday checklists, personal contacts, subscriptions, and warranty deadlines.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-500/10 p-1">
          {(
            [
              ['overview', 'Countdown & Summary'],
              ['appointments', 'Appointments'],
              ['occasions', 'Special Dates'],
              ['checklists', 'Checklists'],
              ['contacts', 'Contacts & Safety'],
              ['finance', 'Subscriptions & Warranties'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === id ? 'bg-blue-600 text-white shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-medium opacity-70">
            <BellRing className="h-3.5 w-3.5 text-amber-500" />
            Upcoming (60d)
          </div>
          <div className="mt-1 text-2xl font-bold">{upcomingReminders.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-medium opacity-70">
            <CalendarDays className="h-3.5 w-3.5 text-blue-500" />
            Open Appointments
          </div>
          <div className="mt-1 text-2xl font-bold">
            {universe.appointments.filter((a) => !a.completed).length}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-medium opacity-70">
            <CreditCard className="h-3.5 w-3.5 text-emerald-500" />
            Monthly Subscriptions
          </div>
          <div className="mt-1 text-2xl font-bold">${monthlySubTotal.toFixed(2)}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-medium opacity-70">
            <CheckSquare className="h-3.5 w-3.5 text-indigo-500" />
            Active Checklists
          </div>
          <div className="mt-1 text-2xl font-bold">{universe.checklists.length}</div>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <BellRing className="h-4 w-4 text-amber-500" />
              Upcoming Reminders & Countdowns
            </h2>
            <div className="mt-3 space-y-2.5">
              {upcomingReminders.length === 0 ? (
                <p className="text-sm opacity-70">No birthdays, renewals, or warranty deadlines in the next 60 days.</p>
              ) : (
                upcomingReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-semibold">{rem.title}</div>
                      <div className="text-xs opacity-70">
                        {rem.kind} · {rem.date} · {rem.detail}
                      </div>
                    </div>
                    <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                      {rem.daysUntil === 0 ? 'Today' : `${rem.daysUntil}d`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <CheckSquare className="h-4 w-4 text-blue-500" />
              Quick Checklist Progress
            </h2>
            <div className="mt-3 space-y-3">
              {universe.checklists.map((chk) => {
                const done = chk.items.filter((i) => i.done).length;
                const total = Math.max(1, chk.items.length);
                return (
                  <div key={chk.id} className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>{chk.title}</span>
                      <span className="text-xs opacity-70">
                        {done}/{chk.items.length}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-500/20">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${Math.round((done / total) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'appointments' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3">
            <h2 className="text-base font-bold">New Appointment</h2>
            <input
              value={aptTitle}
              onChange={(e) => setAptTitle(e.target.value)}
              placeholder="Title (e.g., Dentist Visit)"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={aptDate}
                onChange={(e) => setAptDate(e.target.value)}
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                type="time"
                value={aptTime}
                onChange={(e) => setAptTime(e.target.value)}
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <input
              value={aptLocation}
              onChange={(e) => setAptLocation(e.target.value)}
              placeholder="Location"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={aptCategory}
              onChange={(e) => setAptCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              <option value="Health">Health</option>
              <option value="Personal">Personal</option>
              <option value="Documents">Documents</option>
              <option value="Academic">Academic</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <button
              onClick={addAppointment}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Appointment
            </button>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            {universe.appointments.map((apt) => (
              <div
                key={apt.id}
                className="flex items-center justify-between rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl"
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        appointments: prev.appointments.map((x) =>
                          x.id === apt.id ? { ...x, completed: !x.completed } : x
                        ),
                      }))
                    }
                    className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-md border ${
                      apt.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-400'
                    }`}
                  >
                    {apt.completed && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div>
                    <div className={`text-sm font-bold ${apt.completed ? 'line-through opacity-55' : ''}`}>
                      {apt.title}
                    </div>
                    <div className="text-xs opacity-70">
                      {apt.date} at {apt.time} · {apt.category} {apt.location ? `· ${apt.location}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() =>
                    setUniverse((prev) => ({
                      ...prev,
                      appointments: prev.appointments.filter((x) => x.id !== apt.id),
                    }))
                  }
                  className="rounded-lg p-1.5 opacity-60 hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                  aria-label="Delete appointment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'occasions' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3">
            <h2 className="text-base font-bold">Add Special Date or Expiry</h2>
            <input
              value={occTitle}
              onChange={(e) => setOccTitle(e.target.value)}
              placeholder="Title (e.g., Mom's Birthday / Passport)"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={occKind}
              onChange={(e) => setOccKind(e.target.value as LifeOccasion['kind'])}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              <option value="Birthday">Birthday</option>
              <option value="Anniversary">Anniversary</option>
              <option value="Family Occasion">Family Occasion</option>
              <option value="Special Date">Special Date</option>
              <option value="Document Expiry">Document Expiry</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Return Deadline">Return Deadline</option>
            </select>
            <input
              type="date"
              value={occDate}
              onChange={(e) => setOccDate(e.target.value)}
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={occPerson}
              onChange={(e) => setOccPerson(e.target.value)}
              placeholder="Person / Note"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={occAnnual} onChange={(e) => setOccAnnual(e.target.checked)} />
              Repeat countdown every year
            </label>
            <button
              onClick={addOccasion}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Save Special Date
            </button>
          </div>
          <div className="lg:col-span-2 grid gap-3 sm:grid-cols-2">
            {universe.occasions.map((occ) => (
              <div key={occ.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-blue-500">{occ.kind}</div>
                    <div className="mt-0.5 text-sm font-bold">{occ.title}</div>
                    <div className="text-xs opacity-70">
                      {occ.date} {occ.annualRecurring ? '· Annual' : ''} {occ.person ? `· ${occ.person}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        occasions: prev.occasions.filter((o) => o.id !== occ.id),
                      }))
                    }
                    className="rounded-lg p-1.5 opacity-60 hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'checklists' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
            <input
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="New checklist name (e.g., Holiday Gifts)"
              className="min-w-[220px] flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={newListKind}
              onChange={(e) => setNewListKind(e.target.value as LifeChecklist['kind'])}
              className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              <option value="Shopping">Shopping</option>
              <option value="Gift">Gift</option>
              <option value="Errands">Errands</option>
              <option value="Household">Household</option>
              <option value="Travel Prep">Travel Prep</option>
              <option value="Personal Project">Personal Project</option>
              <option value="Event Planning">Event Planning</option>
            </select>
            <button
              onClick={addChecklist}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create Checklist
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {universe.checklists.map((list) => (
              <div key={list.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">{list.kind}</div>
                    <h3 className="text-base font-bold">{list.title}</h3>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        checklists: prev.checklists.filter((l) => l.id !== list.id),
                      }))
                    }
                    className="rounded-lg p-1.5 opacity-60 hover:bg-rose-500/15 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  {list.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
                      <label className="flex flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            setUniverse((prev) => ({
                              ...prev,
                              checklists: prev.checklists.map((l) =>
                                l.id === list.id
                                  ? {
                                      ...l,
                                      items: l.items.map((it) =>
                                        it.id === item.id ? { ...it, done: !it.done } : it
                                      ),
                                    }
                                  : l
                              ),
                            }))
                          }
                        />
                        <span className={item.done ? 'line-through opacity-55' : ''}>{item.text}</span>
                      </label>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    value={checklistDrafts[list.id] || ''}
                    onChange={(e) => setChecklistDrafts((prev) => ({ ...prev, [list.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && addChecklistItem(list.id)}
                    placeholder="Add item..."
                    className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
                  />
                  <button
                    onClick={() => addChecklistItem(list.id)}
                    className="rounded-xl bg-slate-500/15 px-3 py-1.5 text-xs font-semibold hover:bg-slate-500/25"
                  >
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Users className="h-4 w-4 text-blue-500" /> Personal Contacts Directory
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={conName}
                onChange={(e) => setConName(e.target.value)}
                placeholder="Full name"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={conRel}
                onChange={(e) => setConRel(e.target.value)}
                placeholder="Relation (e.g., Mentor)"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={conPhone}
                onChange={(e) => setConPhone(e.target.value)}
                placeholder="Phone"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={conEmail}
                onChange={(e) => setConEmail(e.target.value)}
                placeholder="Email"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={addContact}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Add Contact
            </button>
            <div className="space-y-2">
              {universe.contacts.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                  <div>
                    <div className="text-sm font-bold">
                      {c.name} <span className="text-xs font-normal opacity-70">· {c.relation}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs opacity-75">
                      {c.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {c.phone}
                        </span>
                      )}
                      {c.email && <span>{c.email}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        contacts: prev.contacts.filter((x) => x.id !== c.id),
                      }))
                    }
                    className="rounded-lg p-1.5 opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ShieldAlert className="h-4 w-4 text-rose-500" /> Private Emergency Info
              </h2>
              <button
                onClick={() => setRevealEmergency((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg bg-slate-500/15 px-2.5 py-1 text-xs font-semibold"
              >
                {revealEmergency ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {revealEmergency ? 'Hide' : 'Reveal'}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={emgLabel}
                onChange={(e) => setEmgLabel(e.target.value)}
                placeholder="Label (e.g., Blood Type / ICE)"
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={emgVal}
                onChange={(e) => setEmgVal(e.target.value)}
                placeholder="Details"
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <button
                onClick={addEmergency}
                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
            <div className="space-y-2">
              {universe.emergencyRecords.map((rec) => (
                <div key={rec.id} className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide opacity-70">{rec.label}</span>
                    <button
                      onClick={() =>
                        setUniverse((prev) => ({
                          ...prev,
                          emergencyRecords: prev.emergencyRecords.filter((e) => e.id !== rec.id),
                        }))
                      }
                      className="text-xs opacity-60 hover:text-rose-500"
                    >
                      Remove
                    </button>
                  </div>
                  <div className={`mt-1 text-sm font-semibold ${!revealEmergency && rec.isPrivate ? 'blur-sm select-none' : ''}`}>
                    {rec.contactOrValue}
                  </div>
                  <div className="mt-0.5 text-xs opacity-65">{rec.notes}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <CreditCard className="h-4 w-4 text-emerald-500" /> Personal Subscriptions Tracker
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Service name"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={subAmt}
                onChange={(e) => setSubAmt(e.target.value)}
                placeholder="Amount"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <select
                value={subCycle}
                onChange={(e) => setSubCycle(e.target.value as SubscriptionRecord['billingCycle'])}
                className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
                <option value="weekly">Weekly</option>
              </select>
              <input
                type="date"
                value={subRenewal}
                onChange={(e) => setSubRenewal(e.target.value)}
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={addSubscription}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Add Subscription
            </button>
            <div className="space-y-2">
              {universe.subscriptions.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                  <div>
                    <div className="text-sm font-bold">{sub.name}</div>
                    <div className="text-xs opacity-70">
                      ${sub.amount.toFixed(2)} / {sub.billingCycle} · Next: {sub.renewalDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setUniverse((prev) => ({
                          ...prev,
                          subscriptions: prev.subscriptions.map((s) =>
                            s.id === sub.id ? { ...s, active: !s.active } : s
                          ),
                        }))
                      }
                      className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                        sub.active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/15 opacity-60'
                      }`}
                    >
                      {sub.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      onClick={() =>
                        setUniverse((prev) => ({
                          ...prev,
                          subscriptions: prev.subscriptions.filter((s) => s.id !== sub.id),
                        }))
                      }
                      className="rounded-lg p-1 opacity-60 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Package className="h-4 w-4 text-amber-500" /> Important Purchases & Warranties
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={warItem}
                onChange={(e) => setWarItem(e.target.value)}
                placeholder="Item name"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={warStore}
                onChange={(e) => setWarStore(e.target.value)}
                placeholder="Store"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={warPrice}
                onChange={(e) => setWarPrice(e.target.value)}
                placeholder="Price ($)"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={warReturnBy}
                onChange={(e) => setWarReturnBy(e.target.value)}
                title="Return deadline"
                className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <div className="col-span-2 flex items-center gap-2">
                <span className="text-xs opacity-70">Warranty until:</span>
                <input
                  type="date"
                  value={warUntil}
                  onChange={(e) => setWarUntil(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              onClick={addWarranty}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Log Purchase & Warranty
            </button>
            <div className="space-y-2">
              {universe.warranties.map((w) => (
                <div key={w.id} className="flex items-center justify-between rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                  <div>
                    <div className="text-sm font-bold">
                      {w.item} · ${w.price}
                    </div>
                    <div className="text-xs opacity-70">
                      {w.store} · Warranty until {w.warrantyUntil}
                      {w.returnBy ? ` · Return by ${w.returnBy}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        warranties: prev.warranties.filter((x) => x.id !== w.id),
                      }))
                    }
                    className="rounded-lg p-1 opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const COLLECTION_KINDS: CollectionKind[] = [
  'Wishlist',
  'Books',
  'Tech',
  'Games',
  'Travel Wishlist',
  'Clothing',
  'Personal Goals',
  'Gifts',
  'Websites',
  'Products',
  'Places',
  'Films & Series',
  'Music',
  'Creators',
  'Educational Resources',
];

export const WishlistCollectionsView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedKind, setSelectedKind] = useState<'ALL' | CollectionKind>('ALL');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [showPrivate, setShowPrivate] = useState(true);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CollectionKind>('Wishlist');
  const [customCategory, setCustomCategory] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [rating, setRating] = useState(5);
  const [priceNote, setPriceNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return universe.wishlistItems
      .filter((i) => (selectedKind === 'ALL' ? true : i.collectionKind === selectedKind))
      .filter((i) => (showPrivate ? true : !i.isPrivate))
      .filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.customCategory.toLowerCase().includes(q) ||
          i.notes.toLowerCase().includes(q)
      );
  }, [universe.wishlistItems, selectedKind, showPrivate, search]);

  const addItem = () => {
    if (!title.trim()) return;
    const next: WishlistCollectionItem = {
      id: `wli-${Date.now()}`,
      title: title.trim(),
      collectionKind: kind,
      customCategory: customCategory.trim() || kind,
      coverUrl: coverUrl.trim(),
      rating,
      priority,
      priceNote: priceNote.trim(),
      sourceUrl: sourceUrl.trim(),
      notes: notes.trim(),
      purchased: false,
      isPrivate,
      shareable: !isPrivate,
    };
    setUniverse((prev) => ({ ...prev, wishlistItems: [next, ...prev.wishlistItems] }));
    setTitle('');
    setPriceNote('');
    setSourceUrl('');
    setCoverUrl('');
    setNotes('');
  };

  const copyShareSummary = async () => {
    const publicItems = filtered.filter((i) => !i.isPrivate && i.shareable);
    const lines = publicItems.map(
      (i) => `• [${i.collectionKind}] ${i.title}${i.priceNote ? ` (${i.priceNote})` : ''} — ${i.notes}`
    );
    try {
      await navigator.clipboard.writeText(lines.join('\n') || 'No shareable items in current filter.');
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Wishlist & Collections</h1>
          <p className="text-sm opacity-75">
            Organize books, tech, films, creators, educational resources, gifts, and custom collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPrivate((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            {showPrivate ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showPrivate ? 'Showing Private' : 'Private Hidden'}
          </button>
          <button
            onClick={() => setLayout((l) => (l === 'grid' ? 'list' : 'grid'))}
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            Layout: {layout === 'grid' ? 'Cards' : 'Compact List'}
          </button>
          <button
            onClick={copyShareSummary}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copiedNotice ? 'Copied Summary!' : 'Copy Shareable List'}
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search collections..."
            className="w-full rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] py-2 pl-9 pr-3 text-sm backdrop-blur-xl"
          />
        </div>
        <select
          value={selectedKind}
          onChange={(e) => setSelectedKind(e.target.value as 'ALL' | CollectionKind)}
          className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-sm backdrop-blur-xl"
        >
          <option value="ALL">All 15 Collection Types ({universe.wishlistItems.length})</option>
          {COLLECTION_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Create Item */}
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Heart className="h-4 w-4 text-rose-500" /> Add to Collection
          </h2>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Item or recommendation title"
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as CollectionKind)}
              className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-sm"
            >
              {COLLECTION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="Sub-tag (optional)"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-2.5 py-2 text-xs"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-2.5 py-2 text-xs"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} ★ Rating
                </option>
              ))}
            </select>
            <input
              value={priceNote}
              onChange={(e) => setPriceNote(e.target.value)}
              placeholder="Price / Est."
              className="rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-2 text-xs"
            />
          </div>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Reference link URL (optional)"
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <input
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="Cover image URL (optional)"
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes, edition, or why you saved this..."
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            Mark as private collection item
          </label>
          <button
            onClick={addItem}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Save Item
          </button>
        </div>

        {/* Items Display */}
        <div
          className={`lg:col-span-2 ${
            layout === 'grid' ? 'grid gap-3.5 sm:grid-cols-2' : 'space-y-2.5'
          }`}
        >
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl"
            >
              <div>
                {item.coverUrl && layout === 'grid' && (
                  <img
                    src={item.coverUrl}
                    alt={item.title}
                    className="mb-3 h-32 w-full rounded-xl object-cover"
                  />
                )}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-500">
                      {item.collectionKind} {item.customCategory && item.customCategory !== item.collectionKind ? `· ${item.customCategory}` : ''}
                    </div>
                    <h3 className={`mt-0.5 text-sm font-bold ${item.purchased ? 'line-through opacity-60' : ''}`}>
                      {item.title}
                    </h3>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        wishlistItems: prev.wishlistItems.filter((w) => w.id !== item.id),
                      }))
                    }
                    className="rounded-lg p-1 opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {item.notes && <p className="mt-1.5 text-xs opacity-75">{item.notes}</p>}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-500/15 pt-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-current" /> {item.rating}
                  </span>
                  {item.priceNote && <span className="font-semibold opacity-80">{item.priceNote}</span>}
                  <span className="rounded-md bg-slate-500/15 px-2 py-0.5 capitalize">{item.priority}</span>
                </div>

                <div className="flex items-center gap-2">
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-500 hover:underline"
                    >
                      Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        wishlistItems: prev.wishlistItems.map((w) =>
                          w.id === item.id ? { ...w, purchased: !w.purchased } : w
                        ),
                      }))
                    }
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      item.purchased ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/15'
                    }`}
                  >
                    {item.purchased ? 'Acquired ✓' : 'Mark Done'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
