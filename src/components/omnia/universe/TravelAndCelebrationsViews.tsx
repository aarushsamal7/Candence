import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Compass,
  CreditCard,
  Gift,
  Globe,
  Hotel,
  Lock,
  Luggage,
  Mail,
  MapPin,
  Plane,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { PersonalCelebration, TravelTrip } from '../../../types/omniaUniverse';
import { computeTravelStats } from '../../../utils/omniaUniverse';

// Project geographic lon/lat onto our interactive 800x400 equirectangular SVG map
function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const clampedLat = Math.max(-85, Math.min(85, lat));
  return {
    x: ((clampedLon + 180) / 360) * 800,
    y: ((90 - clampedLat) / 180) * 400,
  };
}

export const TravelJournalView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedTripId, setSelectedTripId] = useState<string>(universe.trips[0]?.id || '');
  const [showPrivate, setShowPrivate] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'visited' | 'wishlist'>('all');

  // New trip fields
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCountry, setNewCountry] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newStart, setNewStart] = useState('2026-12-10');
  const [newEnd, setNewEnd] = useState('2026-12-14');
  const [newLat, setNewLat] = useState('48.8566');
  const [newLon, setNewLon] = useState('2.3522');
  const [newWishlist, setNewWishlist] = useState(false);

  // Detail sub-forms
  const [itDay, setItDay] = useState('Day 1');
  const [itTime, setItTime] = useState('09:00');
  const [itAct, setItAct] = useState('');
  const [packItem, setPackItem] = useState('');
  const [resKind, setResKind] = useState<'Flight' | 'Hotel' | 'Transit'>('Flight');
  const [resCode, setResCode] = useState('');
  const [resDetail, setResDetail] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmt, setExpAmt] = useState('');

  const visibleTrips = useMemo(() => {
    return universe.trips
      .filter((t) => (showPrivate ? true : !t.isPrivate))
      .filter((t) =>
        filterMode === 'all' ? true : filterMode === 'visited' ? !t.isWishlistDestination : t.isWishlistDestination
      );
  }, [universe.trips, showPrivate, filterMode]);

  const activeTrip = visibleTrips.find((t) => t.id === selectedTripId) || visibleTrips[0] || null;
  const stats = useMemo(() => computeTravelStats(universe.trips), [universe.trips]);

  const createTrip = () => {
    if (!newTitle.trim() || !newCountry.trim()) return;
    const trip: TravelTrip = {
      id: `trp-${Date.now()}`,
      title: newTitle.trim(),
      country: newCountry.trim(),
      city: newCity.trim() || newCountry.trim(),
      startDate: newStart,
      endDate: newEnd,
      lat: Number(newLat) || 0,
      lon: Number(newLon) || 0,
      isWishlistDestination: newWishlist,
      isPrivate: false,
      coverEmojiOrColor: newWishlist ? '#6366f1' : '#0284c7',
      journalNotes: '',
      itinerary: [],
      packingList: [],
      reservations: [],
      expenses: [],
      mediaNames: [],
    };
    setUniverse((prev) => ({ ...prev, trips: [trip, ...prev.trips] }));
    setSelectedTripId(trip.id);
    setShowCreate(false);
    setNewTitle('');
    setNewCountry('');
    setNewCity('');
  };

  const updateActiveTrip = (fn: (trip: TravelTrip) => TravelTrip) => {
    if (!activeTrip) return;
    setUniverse((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === activeTrip.id ? fn(t) : t)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Travel Memory & Trip Journal</h1>
          <p className="text-sm opacity-75">
            Interactive world map markers, trip itineraries, packing checklists, reservations, expenses, and printable travel journals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPrivate((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            {showPrivate ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {showPrivate ? 'Showing Private' : 'Private Hidden'}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" /> Export / Print Trip
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" /> New Trip
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Visited Trips</div>
          <div className="mt-1 text-xl font-bold">{stats.visitedTripsCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Countries</div>
          <div className="mt-1 text-xl font-bold">{stats.countriesCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Cities</div>
          <div className="mt-1 text-xl font-bold">{stats.citiesCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Days Traveled</div>
          <div className="mt-1 text-xl font-bold">{stats.totalDaysTraveled}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Trip Expenses</div>
          <div className="mt-1 text-xl font-bold">${stats.totalExpenses.toFixed(0)}</div>
        </div>
      </div>

      {showCreate && (
        <div className="rounded-2xl border border-blue-500/30 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3">
          <h2 className="text-base font-bold">Plan or Log a Journey</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Trip title (e.g., Swiss Alps Rail)"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              placeholder="Country"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder="City"
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                value={newLat}
                onChange={(e) => setNewLat(e.target.value)}
                placeholder="Lat"
                className="w-1/2 rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-2 text-sm"
              />
              <input
                value={newLon}
                onChange={(e) => setNewLon(e.target.value)}
                placeholder="Lon"
                className="w-1/2 rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={newWishlist} onChange={(e) => setNewWishlist(e.target.checked)} />
              Add as future Wishlist Destination
            </label>
            <button
              onClick={createTrip}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Save Trip
            </button>
          </div>
        </div>
      )}

      {/* Interactive World Map Visualization */}
      <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold">
            <Globe className="h-4 w-4 text-blue-500" /> Interactive Travel Map (Click any pin to open trip journal)
          </span>
          <div className="flex gap-1.5">
            {(['all', 'visited', 'wishlist'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setFilterMode(m)}
                className={`rounded-lg px-2.5 py-1 capitalize ${
                  filterMode === m ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-500/20 bg-gradient-to-b from-sky-950/85 via-slate-900/90 to-slate-950">
          <svg viewBox="0 0 800 380" className="h-56 w-full select-none sm:h-64">
            {/* Latitude/Longitude graticule */}
            {[-60, -30, 0, 30, 60].map((lat) => {
              const { y } = projectLonLat(0, lat);
              return <line key={lat} x1={0} y1={y} x2={800} y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="4 4" />;
            })}
            {[-120, -60, 0, 60, 120].map((lon) => {
              const { x } = projectLonLat(lon, 0);
              return <line key={lon} x1={x} y1={0} x2={x} y2={380} stroke="rgba(148,163,184,0.14)" strokeDasharray="4 4" />;
            })}

            {/* Stylized world landmass silhouettes */}
            <g fill="rgba(56,189,248,0.16)" stroke="rgba(125,211,252,0.35)" strokeWidth="1">
              {/* North America */}
              <path d="M90,65 L195,50 L240,85 L220,145 L175,180 L145,175 L110,130 Z" />
              {/* South America */}
              <path d="M210,195 L260,210 L280,265 L240,340 L215,330 L205,250 Z" />
              {/* Europe */}
              <path d="M365,65 L445,58 L465,105 L410,122 L370,115 Z" />
              {/* Africa */}
              <path d="M375,140 L450,135 L480,195 L455,285 L410,295 L380,220 Z" />
              {/* Asia */}
              <path d="M455,55 L645,60 L685,120 L635,175 L540,185 L475,145 Z" />
              {/* Australia */}
              <path d="M620,245 L695,245 L710,305 L640,310 Z" />
            </g>

            {/* Connecting arc between trips */}
            {visibleTrips.length > 1 &&
              visibleTrips.slice(0, -1).map((t, idx) => {
                const p1 = projectLonLat(t.lon, t.lat);
                const p2 = projectLonLat(visibleTrips[idx + 1].lon, visibleTrips[idx + 1].lat);
                return (
                  <line
                    key={`${t.id}-arc`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="rgba(56,189,248,0.35)"
                    strokeWidth="1.2"
                    strokeDasharray="3 5"
                  />
                );
              })}

            {/* Pins */}
            {visibleTrips.map((trip) => {
              const { x, y } = projectLonLat(trip.lon, trip.lat);
              const isSelected = activeTrip?.id === trip.id;
              return (
                <g
                  key={trip.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedTripId(trip.id)}
                >
                  {isSelected && (
                    <circle cx={x} cy={y} r={14} fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="1.5" />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 7 : 5}
                    fill={trip.isWishlistDestination ? '#a855f7' : '#38bdf8'}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text x={x + 9} y={y + 4} fill="#e2e8f0" fontSize="11" fontWeight="600">
                    {trip.city}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Trip Selector + Workspace */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-2.5">
          {visibleTrips.map((trip) => (
            <button
              key={trip.id}
              onClick={() => setSelectedTripId(trip.id)}
              className={`w-full rounded-2xl border p-4 text-left backdrop-blur-xl transition ${
                activeTrip?.id === trip.id
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-slate-500/20 bg-[var(--omnia-card)] hover:border-blue-500/40'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-blue-500">
                  {trip.isWishlistDestination ? 'Wishlist Destination' : 'Visited Journey'}
                </span>
                <span className="opacity-65">{trip.startDate}</span>
              </div>
              <div className="mt-1 text-sm font-bold">{trip.title}</div>
              <div className="mt-0.5 flex items-center gap-1 text-xs opacity-70">
                <MapPin className="h-3.5 w-3.5" /> {trip.city}, {trip.country}
              </div>
            </button>
          ))}
        </div>

        {activeTrip && (
          <div className="lg:col-span-2 space-y-4 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold">{activeTrip.title}</h2>
                <p className="text-xs opacity-75">
                  {activeTrip.city}, {activeTrip.country} · {activeTrip.startDate} → {activeTrip.endDate} · Coordinates (
                  {activeTrip.lat.toFixed(2)}, {activeTrip.lon.toFixed(2)})
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    updateActiveTrip((t) => ({ ...t, isWishlistDestination: !t.isWishlistDestination }))
                  }
                  className="rounded-lg bg-slate-500/15 px-2.5 py-1 text-xs font-semibold"
                >
                  {activeTrip.isWishlistDestination ? 'Mark Visited' : 'Move to Wishlist'}
                </button>
                <button
                  onClick={() => updateActiveTrip((t) => ({ ...t, isPrivate: !t.isPrivate }))}
                  className="rounded-lg bg-slate-500/15 px-2.5 py-1 text-xs font-semibold"
                >
                  {activeTrip.isPrivate ? 'Private' : 'Make Private'}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wide opacity-70">Trip Stories & Journal</label>
              <textarea
                rows={3}
                value={activeTrip.journalNotes}
                onChange={(e) => updateActiveTrip((t) => ({ ...t, journalNotes: e.target.value }))}
                placeholder="Write travel highlights, favorite cafes, routes, or memories..."
                className="mt-1 w-full rounded-xl border border-slate-500/25 bg-transparent p-3 text-sm"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Itinerary */}
              <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Compass className="h-3.5 w-3.5 text-blue-500" /> Day-by-Day Itinerary
                </div>
                <div className="space-y-1.5">
                  {activeTrip.itinerary.map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs">
                      <span>
                        <strong>{it.dayLabel}</strong> ({it.time}) — {it.activity}
                      </span>
                      <button
                        onClick={() =>
                          updateActiveTrip((t) => ({ ...t, itinerary: t.itinerary.filter((x) => x.id !== it.id) }))
                        }
                        className="opacity-60 hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <input
                    value={itDay}
                    onChange={(e) => setItDay(e.target.value)}
                    placeholder="Day 1"
                    className="rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <input
                    value={itTime}
                    onChange={(e) => setItTime(e.target.value)}
                    placeholder="09:00"
                    className="rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!itAct.trim()) return;
                      updateActiveTrip((t) => ({
                        ...t,
                        itinerary: [...t.itinerary, { id: `it-${Date.now()}`, dayLabel: itDay, time: itTime, activity: itAct.trim() }],
                      }));
                      setItAct('');
                    }}
                    className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-semibold text-white"
                  >
                    Add Stop
                  </button>
                  <input
                    value={itAct}
                    onChange={(e) => setItAct(e.target.value)}
                    placeholder="Activity..."
                    className="col-span-3 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                </div>
              </div>

              {/* Packing List */}
              <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Luggage className="h-3.5 w-3.5 text-emerald-500" /> Packing Checklist
                </div>
                <div className="space-y-1.5">
                  {activeTrip.packingList.map((pk) => (
                    <label key={pk.id} className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={pk.packed}
                        onChange={() =>
                          updateActiveTrip((t) => ({
                            ...t,
                            packingList: t.packingList.map((p) => (p.id === pk.id ? { ...p, packed: !p.packed } : p)),
                          }))
                        }
                      />
                      <span className={pk.packed ? 'line-through opacity-55' : ''}>{pk.item}</span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={packItem}
                    onChange={(e) => setPackItem(e.target.value)}
                    placeholder="Add gear..."
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!packItem.trim()) return;
                      updateActiveTrip((t) => ({
                        ...t,
                        packingList: [...t.packingList, { id: `pk-${Date.now()}`, item: packItem.trim(), packed: false }],
                      }));
                      setPackItem('');
                    }}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Reservations */}
              <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Plane className="h-3.5 w-3.5 text-indigo-500" /> Flights, Hotels & Transit
                </div>
                <div className="space-y-1 text-xs">
                  {activeTrip.reservations.map((r) => (
                    <div key={r.id} className="flex items-center justify-between">
                      <span>
                        [{r.kind}] <strong>{r.code}</strong> · {r.detail}
                      </span>
                      <Hotel className="h-3 w-3 opacity-50" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <select
                    value={resKind}
                    onChange={(e) => setResKind(e.target.value as 'Flight' | 'Hotel' | 'Transit')}
                    className="rounded-lg border border-slate-500/25 bg-[var(--omnia-card)] px-2 py-1 text-xs"
                  >
                    <option value="Flight">Flight</option>
                    <option value="Hotel">Hotel</option>
                    <option value="Transit">Transit</option>
                  </select>
                  <input
                    value={resCode}
                    onChange={(e) => setResCode(e.target.value)}
                    placeholder="Ref / Code"
                    className="rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <input
                    value={resDetail}
                    onChange={(e) => setResDetail(e.target.value)}
                    placeholder="Airline / Hotel name"
                    className="col-span-2 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!resDetail.trim()) return;
                      updateActiveTrip((t) => ({
                        ...t,
                        reservations: [
                          ...t.reservations,
                          { id: `rs-${Date.now()}`, kind: resKind, code: resCode.trim() || 'CONF', detail: resDetail.trim(), date: activeTrip.startDate },
                        ],
                      }));
                      setResCode('');
                      setResDetail('');
                    }}
                    className="col-span-2 rounded-lg bg-indigo-600 px-2 py-1 text-xs font-semibold text-white"
                  >
                    Save Reservation
                  </button>
                </div>
              </div>

              {/* Expenses */}
              <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-amber-500" /> Trip Expenses
                  </span>
                  <span>
                    Total: $
                    {activeTrip.expenses.reduce((a, b) => a + b.amount, 0).toFixed(2)}
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  {activeTrip.expenses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between">
                      <span>{ex.title}</span>
                      <span className="font-semibold">${ex.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Expense..."
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    value={expAmt}
                    onChange={(e) => setExpAmt(e.target.value)}
                    placeholder="$"
                    className="w-16 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!expTitle.trim()) return;
                      updateActiveTrip((t) => ({
                        ...t,
                        expenses: [
                          ...t.expenses,
                          { id: `ex-${Date.now()}`, title: expTitle.trim(), amount: Math.max(0, Number(expAmt) || 0), category: 'General' },
                        ],
                      }));
                      setExpTitle('');
                      setExpAmt('');
                    }}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CelebrationStudioView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedId, setSelectedId] = useState(universe.celebrations[0]?.id || '');
  const [showArchived, setShowArchived] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-31');
  const [guestName, setGuestName] = useState('');
  const [giftItem, setGiftItem] = useState('');
  const [giftFor, setGiftFor] = useState('');
  const [taskText, setTaskText] = useState('');

  const visibleEvents = universe.celebrations.filter((c) => (showArchived ? c.archived : !c.archived));
  const active = visibleEvents.find((c) => c.id === selectedId) || visibleEvents[0] || null;

  const updateActive = (fn: (ev: PersonalCelebration) => PersonalCelebration) => {
    if (!active) return;
    setUniverse((prev) => ({
      ...prev,
      celebrations: prev.celebrations.map((c) => (c.id === active.id ? fn(c) : c)),
    }));
  };

  const createCelebration = () => {
    if (!newTitle.trim()) return;
    const next: PersonalCelebration = {
      id: `cel-${Date.now()}`,
      title: newTitle.trim(),
      date: newDate,
      themeColor: '#7c3aed',
      themeStyle: 'Minimal Glass',
      venue: 'Home / Garden',
      invitationHeadline: 'Celebrate With Us!',
      invitationMessage: 'Looking forward to sharing good food, stories, and warm memories together.',
      guests: [],
      gifts: [],
      checklist: [],
      decorationNotes: '',
      archived: false,
    };
    setUniverse((prev) => ({ ...prev, celebrations: [next, ...prev.celebrations] }));
    setSelectedId(next.id);
    setNewTitle('');
  };

  const daysUntil = (iso: string): number => {
    const ms = new Date(`${iso}T00:00:00Z`).getTime() - new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime();
    return Math.round(ms / 86_400_000);
  };

  const cardThemeClass = (style: PersonalCelebration['themeStyle']): string => {
    switch (style) {
      case 'Warm Botanical':
        return 'from-emerald-900/90 via-teal-800/85 to-amber-900/75 text-emerald-50 border-emerald-300/30';
      case 'Midnight Gold':
        return 'from-slate-950 via-zinc-900 to-amber-950/80 text-amber-100 border-amber-400/40';
      case 'Festive Confetti':
        return 'from-rose-600 via-fuchsia-600 to-indigo-700 text-white border-pink-300/40';
      default:
        return 'from-sky-900/80 via-indigo-900/80 to-slate-900 text-white border-sky-300/30';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Event & Celebration Studio</h1>
          <p className="text-sm opacity-75">
            Plan celebrations, design digital invitations & greeting cards, track guest RSVPs, gifts, and event countdowns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowArchived((v) => !v)}
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            {showArchived ? 'Show Active Events' : 'Show Archived'}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Printer className="h-3.5 w-3.5" /> Print Card / Plan
          </button>
        </div>
      </div>

      {/* Create Quick Event */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="New celebration title (e.g., Birthday Dinner, Graduation Tea)"
          className="min-w-[220px] flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
          className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
        />
        <button
          onClick={createCelebration}
          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Create Celebration
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Sidebar list */}
        <div className="space-y-2.5">
          {visibleEvents.map((ev) => {
            const d = daysUntil(ev.date);
            return (
              <button
                key={ev.id}
                onClick={() => setSelectedId(ev.id)}
                className={`w-full rounded-2xl border p-4 text-left backdrop-blur-xl transition ${
                  active?.id === ev.id ? 'border-blue-500 bg-blue-500/10' : 'border-slate-500/20 bg-[var(--omnia-card)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 font-semibold text-blue-500">
                    <Calendar className="h-3.5 w-3.5" /> {ev.date}
                  </span>
                  <span className="rounded-md bg-slate-500/15 px-2 py-0.5 font-semibold">
                    {d === 0 ? 'Today' : d > 0 ? `In ${d}d` : `${Math.abs(d)}d ago`}
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold">{ev.title}</div>
                <div className="text-xs opacity-70">{ev.guests.length} guests · {ev.venue}</div>
              </button>
            );
          })}
        </div>

        {active && (
          <div className="lg:col-span-2 space-y-5">
            {/* Live Digital Invitation & Card Studio */}
            <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Mail className="h-4 w-4 text-blue-500" /> Digital Invitation & Thank-You Card Studio
                </h2>
                <div className="flex items-center gap-2">
                  <select
                    value={active.themeStyle}
                    onChange={(e) =>
                      updateActive((ev) => ({ ...ev, themeStyle: e.target.value as PersonalCelebration['themeStyle'] }))
                    }
                    className="rounded-lg border border-slate-500/25 bg-[var(--omnia-card)] px-2.5 py-1 text-xs"
                  >
                    <option value="Warm Botanical">Warm Botanical</option>
                    <option value="Minimal Glass">Minimal Glass</option>
                    <option value="Midnight Gold">Midnight Gold</option>
                    <option value="Festive Confetti">Festive Confetti</option>
                  </select>
                  <button
                    onClick={() => updateActive((ev) => ({ ...ev, archived: !ev.archived }))}
                    className="rounded-lg bg-slate-500/15 px-2.5 py-1 text-xs font-semibold"
                  >
                    {active.archived ? 'Restore' : 'Archive Event'}
                  </button>
                </div>
              </div>

              <div className={`rounded-2xl border bg-gradient-to-br p-7 text-center shadow-lg ${cardThemeClass(active.themeStyle)}`}>
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] opacity-85">
                  <Sparkles className="h-3.5 w-3.5" /> {active.themeStyle} Invitation
                </div>
                <h3 className="mt-2 text-2xl font-bold tracking-tight">{active.invitationHeadline}</h3>
                <p className="mt-1 text-sm font-medium opacity-90">{active.title}</p>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed opacity-85">{active.invitationMessage}</p>
                <div className="mt-4 text-xs font-semibold opacity-90">
                  {active.date} · {active.venue}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  value={active.invitationHeadline}
                  onChange={(e) => updateActive((ev) => ({ ...ev, invitationHeadline: e.target.value }))}
                  placeholder="Card Headline"
                  className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
                />
                <input
                  value={active.venue}
                  onChange={(e) => updateActive((ev) => ({ ...ev, venue: e.target.value }))}
                  placeholder="Venue"
                  className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
                />
                <input
                  value={active.decorationNotes}
                  onChange={(e) => updateActive((ev) => ({ ...ev, decorationNotes: e.target.value }))}
                  placeholder="Decoration mood & colors"
                  className="rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={active.invitationMessage}
                  onChange={(e) => updateActive((ev) => ({ ...ev, invitationMessage: e.target.value }))}
                  className="sm:col-span-3 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Guest List */}
              <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Users className="h-3.5 w-3.5 text-blue-500" /> Guests & RSVPs
                </div>
                <div className="space-y-1.5">
                  {active.guests.map((g) => (
                    <div key={g.id} className="flex items-center justify-between text-xs">
                      <span>{g.name}</span>
                      <button
                        onClick={() =>
                          updateActive((ev) => ({
                            ...ev,
                            guests: ev.guests.map((x) =>
                              x.id === g.id
                                ? {
                                    ...x,
                                    rsvp:
                                      x.rsvp === 'Invited'
                                        ? 'Attending'
                                        : x.rsvp === 'Attending'
                                          ? 'Declined'
                                          : 'Invited',
                                  }
                                : x
                            ),
                          }))
                        }
                        className="rounded-md bg-slate-500/15 px-2 py-0.5 font-semibold"
                      >
                        {g.rsvp}
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Guest name"
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!guestName.trim()) return;
                      updateActive((ev) => ({
                        ...ev,
                        guests: [...ev.guests, { id: `g-${Date.now()}`, name: guestName.trim(), rsvp: 'Invited' }],
                      }));
                      setGuestName('');
                    }}
                    className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Gifts */}
              <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Gift className="h-3.5 w-3.5 text-rose-500" /> Gift Ideas & Keepsakes
                </div>
                <div className="space-y-1.5">
                  {active.gifts.map((gf) => (
                    <label key={gf.id} className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={gf.purchased}
                        onChange={() =>
                          updateActive((ev) => ({
                            ...ev,
                            gifts: ev.gifts.map((x) => (x.id === gf.id ? { ...x, purchased: !x.purchased } : x)),
                          }))
                        }
                      />
                      <span className={gf.purchased ? 'line-through opacity-55' : ''}>
                        {gf.item} ({gf.forOrFrom})
                      </span>
                    </label>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <input
                    value={giftItem}
                    onChange={(e) => setGiftItem(e.target.value)}
                    placeholder="Gift idea"
                    className="w-full rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <input
                      value={giftFor}
                      onChange={(e) => setGiftFor(e.target.value)}
                      placeholder="For / From"
                      className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                    />
                    <button
                      onClick={() => {
                        if (!giftItem.trim()) return;
                        updateActive((ev) => ({
                          ...ev,
                          gifts: [
                            ...ev.gifts,
                            { id: `gf-${Date.now()}`, item: giftItem.trim(), forOrFrom: giftFor.trim() || 'Guest', purchased: false },
                          ],
                        }));
                        setGiftItem('');
                        setGiftFor('');
                      }}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Event Checklist */}
              <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
                <div className="text-xs font-bold">Event Prep Checklist</div>
                <div className="space-y-1.5">
                  {active.checklist.map((ck) => (
                    <label key={ck.id} className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={ck.done}
                        onChange={() =>
                          updateActive((ev) => ({
                            ...ev,
                            checklist: ev.checklist.map((x) => (x.id === ck.id ? { ...x, done: !x.done } : x)),
                          }))
                        }
                      />
                      <span className={ck.done ? 'line-through opacity-55' : ''}>{ck.task}</span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={taskText}
                    onChange={(e) => setTaskText(e.target.value)}
                    placeholder="Prep task..."
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!taskText.trim()) return;
                      updateActive((ev) => ({
                        ...ev,
                        checklist: [...ev.checklist, { id: `cc-${Date.now()}`, task: taskText.trim(), done: false }],
                      }));
                      setTaskText('');
                    }}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
