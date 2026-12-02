import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calculator,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Flower2,
  FolderArchive,
  HardDrive,
  Heart,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { DigitalPetState, MiniAppDefinition, MiniAppTemplateKind, OmniaUniverseState } from '../../../types/omniaUniverse';
import { evaluateMathExpression } from '../../../utils/omniaMath';
import { buildVerifiedArchiveManifest, verifyArchiveManifestChecksum } from '../../../utils/omniaUniverse';
import { estimateBrowserStorageUsage } from '../../../utils/universeVault';

const PET_SPECIES_COLORS: Record<DigitalPetState['species'], { primary: string; belly: string }> = {
  Fox: { primary: '#ea580c', belly: '#ffedd5' },
  Owl: { primary: '#64748b', belly: '#f1f5f9' },
  Cat: { primary: '#334155', belly: '#e2e8f0' },
  'Red Panda': { primary: '#b91c1c', belly: '#fef3c7' },
  Axolotl: { primary: '#ec4899', belly: '#fce7f3' },
};

export const PetCompanionView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const pet = universe.pet;
  const [newPlantName, setNewPlantName] = useState('');
  const [newJournal, setNewJournal] = useState('');

  const updatePet = (fn: (p: DigitalPetState) => DigitalPetState) => {
    setUniverse((prev) => ({ ...prev, pet: fn(prev.pet) }));
  };

  const palette = PET_SPECIES_COLORS[pet.species];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Digital Pet & Companion Corner</h1>
          <p className="text-sm opacity-75">
            Calm study companion, cozy environments, virtual botanical garden, accessories, and optional visibility toggle.
          </p>
        </div>

        <button
          onClick={() => updatePet((p) => ({ ...p, enabled: !p.enabled }))}
          className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3.5 py-2 text-xs font-semibold"
        >
          {pet.enabled ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5" />}
          {pet.enabled ? 'Companion Active' : 'Companion Hidden (Click to Enable)'}
        </button>
      </div>

      {!pet.enabled ? (
        <div className="rounded-2xl border border-dashed border-slate-500/30 bg-[var(--omnia-card)] p-10 text-center backdrop-blur-xl">
          <p className="text-sm opacity-80">Digital Companion Corner is currently tucked away quietly.</p>
          <button
            onClick={() => updatePet((p) => ({ ...p, enabled: true }))}
            className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Bring {pet.name} Back
          </button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Interactive Companion Sanctuary */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-6 backdrop-blur-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-blue-500">
                  {pet.species} · {pet.environment} · XP {pet.xp}
                </div>
                <input
                  value={pet.name}
                  onChange={(e) => updatePet((p) => ({ ...p, name: e.target.value }))}
                  className="bg-transparent text-2xl font-bold outline-none focus:underline"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={pet.species}
                  onChange={(e) => updatePet((p) => ({ ...p, species: e.target.value as DigitalPetState['species'] }))}
                  className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Fox">Fox</option>
                  <option value="Owl">Owl</option>
                  <option value="Cat">Cat</option>
                  <option value="Red Panda">Red Panda</option>
                  <option value="Axolotl">Axolotl</option>
                </select>
                <select
                  value={pet.environment}
                  onChange={(e) =>
                    updatePet((p) => ({ ...p, environment: e.target.value as DigitalPetState['environment'] }))
                  }
                  className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="Sunlit Desk">Sunlit Desk</option>
                  <option value="Alpine Cabin">Alpine Cabin</option>
                  <option value="Starry Observatory">Starry Observatory</option>
                  <option value="Botanical Greenhouse">Botanical Greenhouse</option>
                </select>
              </div>
            </div>

            {/* Expressive Vector Companion Scene */}
            <div
              className={`flex flex-col items-center justify-center rounded-2xl border border-slate-500/20 p-6 ${
                pet.environment === 'Starry Observatory'
                  ? 'bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-white'
                  : pet.environment === 'Botanical Greenhouse'
                    ? 'bg-gradient-to-b from-emerald-900/40 via-teal-900/25 to-emerald-950/30'
                    : 'bg-gradient-to-b from-amber-500/15 via-sky-500/10 to-transparent'
              }`}
            >
              <svg viewBox="0 0 220 170" className="h-44 w-56">
                {/* Shadow */}
                <ellipse cx="110" cy="146" rx="52" ry="10" fill="rgba(0,0,0,0.22)" />
                {/* Ears */}
                <polygon points="62,65 76,25 96,55" fill={palette.primary} />
                <polygon points="158,65 144,25 124,55" fill={palette.primary} />
                {/* Body & Head */}
                <ellipse cx="110" cy="112" rx="44" ry="34" fill={palette.primary} />
                <ellipse cx="110" cy="118" rx="26" ry="22" fill={palette.belly} />
                <circle cx="110" cy="70" r="34" fill={palette.primary} />
                <ellipse cx="110" cy="78" rx="24" ry="18" fill={palette.belly} />
                {/* Eyes */}
                <circle cx="97" cy="68" r="4" fill="#0f172a" />
                <circle cx="123" cy="68" r="4" fill="#0f172a" />
                <circle cx="96" cy="66.5" r="1.3" fill="#ffffff" />
                <circle cx="122" cy="66.5" r="1.3" fill="#ffffff" />
                {/* Smile */}
                <path d="M104,80 Q110,86 116,80" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
                {/* Accessory */}
                {pet.equippedAccessory === 'Reading Glasses' && (
                  <g fill="none" stroke="#0284c7" strokeWidth="2.5">
                    <circle cx="97" cy="68" r="8" />
                    <circle cx="123" cy="68" r="8" />
                    <line x1="105" y1="68" x2="115" y2="68" />
                  </g>
                )}
                {pet.equippedAccessory === 'Cozy Scarf' && (
                  <rect x="82" y="95" width="56" height="12" rx="6" fill="#2563eb" />
                )}
                {pet.equippedAccessory === 'Star Pin' && (
                  <circle cx="132" cy="108" r="6" fill="#facc15" />
                )}
              </svg>

              <div className="mt-4 grid w-full max-w-md grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex justify-between font-semibold">
                    <span>Happiness</span>
                    <span>{pet.happiness}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-500/25">
                    <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${pet.happiness}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold">
                    <span>Energy</span>
                    <span>{pet.energy}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-500/25">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pet.energy}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    updatePet((p) => ({
                      ...p,
                      happiness: Math.min(100, p.happiness + 8),
                      energy: Math.min(100, p.energy + 12),
                      xp: p.xp + 10,
                    }))
                  }
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950"
                >
                  Offer Warm Treat (+Energy)
                </button>
                <button
                  onClick={() =>
                    updatePet((p) => ({
                      ...p,
                      happiness: Math.min(100, p.happiness + 14),
                      xp: p.xp + 15,
                    }))
                  }
                  className="rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Gentle Pat (+Happiness)
                </button>
                <button
                  onClick={() =>
                    updatePet((p) => ({
                      ...p,
                      xp: p.xp + 25,
                      energy: Math.max(10, p.energy - 8),
                      journal: [
                        {
                          id: `pj-${Date.now()}`,
                          date: new Date().toISOString().slice(0, 10),
                          note: `${p.name} kept calm watch during a quiet focus session (+25 XP).`,
                        },
                        ...p.journal,
                      ],
                    }))
                  }
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Study Together (+25 XP)
                </button>
              </div>
            </div>

            {/* Accessories */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold opacity-75">Equipped Accessory:</span>
              {pet.unlockedAccessories.map((acc) => (
                <button
                  key={acc}
                  onClick={() => updatePet((p) => ({ ...p, equippedAccessory: acc }))}
                  className={`rounded-xl px-3 py-1.5 font-semibold ${
                    pet.equippedAccessory === acc ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                  }`}
                >
                  {acc}
                </button>
              ))}
            </div>
          </div>

          {/* Virtual Botanical Garden & Pet Journal */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Flower2 className="h-4 w-4 text-emerald-500" /> Virtual Botanical Garden
              </h2>
              <div className="space-y-2">
                {pet.gardenPlants.map((pl) => (
                  <div key={pl.id} className="flex items-center justify-between rounded-xl bg-slate-500/10 p-2.5 text-xs">
                    <div>
                      <div className="font-bold">{pl.name}</div>
                      <div className="opacity-70">
                        Stage: {pl.stage} · Watered {pl.wateredAt}
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        updatePet((p) => ({
                          ...p,
                          gardenPlants: p.gardenPlants.map((x) =>
                            x.id === pl.id
                              ? {
                                  ...x,
                                  stage: x.stage === 'Sprout' ? 'Blooming' : 'Radiant',
                                  wateredAt: new Date().toISOString().slice(0, 10),
                                }
                              : x
                          ),
                        }))
                      }
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                    >
                      Water
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={newPlantName}
                  onChange={(e) => setNewPlantName(e.target.value)}
                  placeholder="Plant seed name..."
                  className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1 text-xs"
                />
                <button
                  onClick={() => {
                    if (!newPlantName.trim()) return;
                    updatePet((p) => ({
                      ...p,
                      gardenPlants: [
                        ...p.gardenPlants,
                        { id: `gp-${Date.now()}`, name: newPlantName.trim(), stage: 'Sprout', wateredAt: new Date().toISOString().slice(0, 10) },
                      ],
                    }));
                    setNewPlantName('');
                  }}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Plant
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Heart className="h-4 w-4 text-rose-500" /> Companion Journal
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto text-xs">
                {pet.journal.map((j) => (
                  <div key={j.id} className="rounded-lg bg-slate-500/10 p-2">
                    <span className="opacity-60">{j.date}:</span> {j.note}
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  value={newJournal}
                  onChange={(e) => setNewJournal(e.target.value)}
                  placeholder="Add companion memory..."
                  className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1 text-xs"
                />
                <button
                  onClick={() => {
                    if (!newJournal.trim()) return;
                    updatePet((p) => ({
                      ...p,
                      journal: [{ id: `pj-${Date.now()}`, date: new Date().toISOString().slice(0, 10), note: newJournal.trim() }, ...p.journal],
                    }));
                    setNewJournal('');
                  }}
                  className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  Log
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MiniAppsView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedId, setSelectedId] = useState(universe.miniApps[0]?.id || '');
  const [showHidden, setShowHidden] = useState(false);

  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<MiniAppTemplateKind>('Custom List');
  const [newDesc, setNewDesc] = useState('');
  const [newFormula, setNewFormula] = useState('a + b');
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'number' | 'checkbox'>('text');

  const visibleApps = universe.miniApps.filter((a) => (showHidden ? true : !a.hidden));
  const active = visibleApps.find((a) => a.id === selectedId) || visibleApps[0] || null;

  const updateActive = (fn: (m: MiniAppDefinition) => MiniAppDefinition) => {
    if (!active) return;
    setUniverse((prev) => ({
      ...prev,
      miniApps: prev.miniApps.map((m) => (m.id === active.id ? fn(m) : m)),
    }));
  };

  const createMiniApp = () => {
    if (!newName.trim()) return;
    const isCalc = newKind === 'Calculator';
    const next: MiniAppDefinition = {
      id: `ma-${Date.now()}`,
      name: newName.trim(),
      kind: newKind,
      description: newDesc.trim() || 'Custom personal micro-tool',
      accentColor: '#2563eb',
      hidden: false,
      isPrivate: false,
      formulaExpr: isCalc ? newFormula : undefined,
      fields: isCalc
        ? [
            { id: 'a', name: 'Input A', type: 'number' },
            { id: 'b', name: 'Input B', type: 'number' },
          ]
        : [
            { id: 'title', name: 'Title / Entry', type: 'text' },
            { id: 'done', name: 'Checked', type: 'checkbox' },
          ],
      records: [
        {
          id: `mr-${Date.now()}`,
          values: isCalc ? { a: 10, b: 5 } : { title: 'Sample entry', done: false },
        },
      ],
    };
    setUniverse((prev) => ({ ...prev, miniApps: [next, ...prev.miniApps] }));
    setSelectedId(next.id);
    setNewName('');
    setNewDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Custom Personal Mini-Applications</h1>
          <p className="text-sm opacity-75">
            Build, customize, run, hide, duplicate, and export lightweight personal trackers, safe formula calculators, lists, and forms.
          </p>
        </div>

        <button
          onClick={() => setShowHidden((v) => !v)}
          className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
        >
          {showHidden ? 'Hide Hidden Apps' : 'Show Hidden Apps'}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Builder & App List */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Wrench className="h-3.5 w-3.5 text-blue-500" /> Create Mini-App
            </div>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Mini-app name"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
            />
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as MiniAppTemplateKind)}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-1.5 text-xs font-semibold"
            >
              <option value="Custom List">Custom List</option>
              <option value="Tracker">Tracker</option>
              <option value="Calculator">Safe Formula Calculator</option>
              <option value="Mini-Database">Mini-Database</option>
              <option value="Gallery">Gallery</option>
              <option value="Journal">Journal</option>
              <option value="Form">Form</option>
              <option value="Widget">Widget</option>
            </select>
            {newKind === 'Calculator' && (
              <input
                value={newFormula}
                onChange={(e) => setNewFormula(e.target.value)}
                placeholder="Safe formula (e.g., a * 0.4 + b * 0.6)"
                className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-xs font-mono"
              />
            )}
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-xs"
            />
            <button
              onClick={createMiniApp}
              className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white"
            >
              Build Mini-App
            </button>
          </div>

          <div className="space-y-2">
            {visibleApps.map((ma) => (
              <button
                key={ma.id}
                onClick={() => setSelectedId(ma.id)}
                className={`w-full rounded-2xl border p-3.5 text-left backdrop-blur-xl transition ${
                  active?.id === ma.id ? 'border-blue-500 bg-blue-500/10' : 'border-slate-500/20 bg-[var(--omnia-card)]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-blue-500">
                  <span>{ma.kind}</span>
                  <span>{ma.records.length} records</span>
                </div>
                <div className="mt-0.5 text-sm font-bold">{ma.name}</div>
                <div className="text-xs opacity-70">{ma.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Live Runner */}
        {active && (
          <div className="lg:col-span-2 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-blue-500">{active.kind}</div>
                <h2 className="text-xl font-bold">{active.name}</h2>
                <p className="text-xs opacity-75">{active.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  onClick={() => updateActive((m) => ({ ...m, hidden: !m.hidden }))}
                  className="rounded-lg bg-slate-500/15 px-2.5 py-1 font-semibold"
                >
                  {active.hidden ? 'Unhide' : 'Hide'}
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(active, null, 2)], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `${active.name.toLowerCase().replace(/\s+/g, '-')}.json`;
                    a.click();
                  }}
                  className="rounded-lg bg-slate-500/15 px-2.5 py-1 font-semibold"
                >
                  Export JSON
                </button>
                <button
                  onClick={() =>
                    setUniverse((prev) => ({ ...prev, miniApps: prev.miniApps.filter((m) => m.id !== active.id) }))
                  }
                  className="rounded-lg p-1.5 opacity-60 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {active.kind === 'Calculator' && (
              <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Calculator className="h-4 w-4 text-blue-500" /> Safe Recursive-Descent Formula
                </div>
                <input
                  value={active.formulaExpr || ''}
                  onChange={(e) => updateActive((m) => ({ ...m, formulaExpr: e.target.value }))}
                  className="w-full rounded-lg border border-slate-500/25 bg-transparent px-3 py-1.5 text-xs font-mono"
                />
              </div>
            )}

            {/* Add Column / Field */}
            <div className="flex flex-wrap gap-2 border-b border-slate-500/15 pb-3 text-xs">
              <input
                value={newFieldName}
                onChange={(e) => setNewFieldName(e.target.value)}
                placeholder="Add custom field / variable"
                className="rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1.5"
              />
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as 'text' | 'number' | 'checkbox')}
                className="rounded-lg border border-slate-500/25 bg-[var(--omnia-card)] px-2 py-1.5"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="checkbox">Checkbox</option>
              </select>
              <button
                onClick={() => {
                  if (!newFieldName.trim()) return;
                  const fid = newFieldName
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, '_')
                    .slice(0, 16) || `f_${Date.now()}`;
                  updateActive((m) => ({
                    ...m,
                    fields: [...m.fields, { id: fid, name: newFieldName.trim(), type: newFieldType }],
                  }));
                  setNewFieldName('');
                }}
                className="rounded-lg bg-slate-500/15 px-3 py-1.5 font-semibold"
              >
                Add Field
              </button>
              <button
                onClick={() => {
                  const blank: Record<string, string | number | boolean> = {};
                  active.fields.forEach((f) => {
                    blank[f.id] = f.type === 'number' ? 0 : f.type === 'checkbox' ? false : '';
                  });
                  updateActive((m) => ({ ...m, records: [...m.records, { id: `mr-${Date.now()}`, values: blank }] }));
                }}
                className="ml-auto rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white"
              >
                <Plus className="inline h-3.5 w-3.5" /> New Record
              </button>
            </div>

            {/* Interactive Records */}
            <div className="space-y-3">
              {active.records.map((rec) => {
                const vars: Record<string, number> = {};
                active.fields.forEach((f) => {
                  if (f.type === 'number') vars[f.id.toLowerCase()] = Number(rec.values[f.id]) || 0;
                });
                const calcRes =
                  active.kind === 'Calculator' && active.formulaExpr
                    ? evaluateMathExpression(active.formulaExpr, vars)
                    : null;

                return (
                  <div key={rec.id} className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3.5">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      {active.fields.map((f) => (
                        <div key={f.id}>
                          <label className="text-[11px] font-semibold opacity-70">{f.name}</label>
                          {f.type === 'checkbox' ? (
                            <div className="mt-1">
                              <input
                                type="checkbox"
                                checked={Boolean(rec.values[f.id])}
                                onChange={(e) =>
                                  updateActive((m) => ({
                                    ...m,
                                    records: m.records.map((r) =>
                                      r.id === rec.id
                                        ? { ...r, values: { ...r.values, [f.id]: e.target.checked } }
                                        : r
                                    ),
                                  }))
                                }
                              />
                            </div>
                          ) : (
                            <input
                              type={f.type}
                              value={String(rec.values[f.id] ?? '')}
                              onChange={(e) =>
                                updateActive((m) => ({
                                  ...m,
                                  records: m.records.map((r) =>
                                    r.id === rec.id
                                      ? {
                                          ...r,
                                          values: {
                                            ...r.values,
                                            [f.id]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                                          },
                                        }
                                      : r
                                  ),
                                }))
                              }
                              className="mt-0.5 w-full rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1 text-xs"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    {calcRes && (
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-500/15 pt-2 text-xs">
                        <span className="opacity-70">Computed Result:</span>
                        <span className="font-mono text-sm font-bold text-blue-500">
                          {calcRes.ok ? calcRes.formatted : calcRes.error}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const DigitalArchiveView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [search, setSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [newFolder, setNewFolder] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [storageInfo, setStorageInfo] = useState<{ usageBytes: number | null; quotaBytes: number | null; localStorageBytes: number } | null>(null);

  useEffect(() => {
    estimateBrowserStorageUsage().then(setStorageInfo);
  }, [universe]);

  const records = useMemo(() => {
    const out: Array<{ id: string; category: string; year: string; title: string; detail: string; isPrivate: boolean }> = [];
    universe.diaryEntries.forEach((e) =>
      out.push({
        id: e.id,
        category: 'Diary Entries',
        year: e.date.slice(0, 4),
        title: e.title,
        detail: `${e.date} · ${e.mood}`,
        isPrivate: e.locked || Boolean(e.hiddenFolder),
      })
    );
    universe.memoryItems
      .filter((m) => !m.deletedAt)
      .forEach((m) =>
        out.push({
          id: m.id,
          category: 'Memory Photos & Videos',
          year: m.date.slice(0, 4),
          title: m.title,
          detail: `${m.date} · ${m.location || 'Library'}`,
          isPrivate: false,
        })
      );
    universe.books.forEach((b) =>
      out.push({
        id: b.id,
        category: 'Books & PDFs',
        year: (b.lastReadAt || '2026').slice(0, 4),
        title: b.title,
        detail: `${b.author} · ${b.highlights.length} highlights`,
        isPrivate: false,
      })
    );
    universe.trips.forEach((t) =>
      out.push({
        id: t.id,
        category: 'Travel Journals',
        year: t.startDate.slice(0, 4),
        title: t.title,
        detail: `${t.city}, ${t.country}`,
        isPrivate: t.isPrivate,
      })
    );
    universe.artworks.forEach((a) =>
      out.push({
        id: a.id,
        category: 'Creative Artworks',
        year: a.createdAt.slice(0, 4),
        title: a.title,
        detail: `${a.kind} · ${a.createdAt}`,
        isPrivate: false,
      })
    );
    universe.timelineEvents.forEach((ev) =>
      out.push({
        id: ev.id,
        category: 'Life Certificates & Milestones',
        year: ev.year || ev.date.slice(0, 4),
        title: ev.title,
        detail: `${ev.category} · ${ev.date}`,
        isPrivate: ev.isPrivate,
      })
    );
    universe.reflections.forEach((r) =>
      out.push({
        id: r.id,
        category: 'Reflections',
        year: r.date.slice(0, 4),
        title: r.title,
        detail: `${r.kind} · ${r.date}`,
        isPrivate: r.isPrivate,
      })
    );
    universe.celebrations.forEach((c) =>
      out.push({
        id: c.id,
        category: 'Celebrations',
        year: c.date.slice(0, 4),
        title: c.title,
        detail: `${c.date} · ${c.venue}`,
        isPrivate: false,
      })
    );
    return out.sort((a, b) => b.year.localeCompare(a.year));
  }, [universe]);

  const years = useMemo(() => ['ALL', ...Array.from(new Set(records.map((r) => r.year))).sort().reverse()], [records]);
  const categories = useMemo(() => ['ALL', ...Array.from(new Set(records.map((r) => r.category)))], [records]);

  const filtered = records.filter((r) => {
    const q = search.trim().toLowerCase();
    return (
      (selectedYear === 'ALL' || r.year === selectedYear) &&
      (categoryFilter === 'ALL' || r.category === categoryFilter) &&
      (!q || r.title.toLowerCase().includes(q) || r.detail.toLowerCase().includes(q))
    );
  });

  const exportVerifiedArchive = async () => {
    const manifest = await buildVerifiedArchiveManifest(universe);
    setUniverse((prev) => ({
      ...prev,
      lastBackupChecksum: manifest.sha256,
      lastBackupAt: manifest.createdAt,
    }));
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `omnia-verified-universe-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setStatusMessage(`Exported SHA-256 verified archive (${manifest.sha256.slice(0, 14)}…).`);
  };

  const restoreVerifiedArchive = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    const raw = await files[0].text();
    const res = await verifyArchiveManifestChecksum(raw);
    if (!res.valid || !res.payload || typeof res.payload !== 'object') {
      setStatusMessage(res.reason || 'Archive verification failed.');
      return;
    }
    const incoming = res.payload as Partial<OmniaUniverseState>;
    setUniverse((prev) => ({ ...prev, ...incoming }));
    setStatusMessage('SHA-256 checksum verified! Personal Universe archive restored cleanly.');
  };

  const formatKb = (bytes: number | null | undefined) => {
    if (bytes == null) return '—';
    if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Digital Archive</h1>
          <p className="text-sm opacity-75">
            Unified lifelong index across diaries, memories, books, artworks, trips, certificates, SHA-256 verified backups, and local storage usage.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportVerifiedArchive}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" /> Export Verified Archive
          </button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3.5 py-2 text-xs font-semibold">
            <Upload className="h-3.5 w-3.5" /> Verify & Restore Backup
            <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => restoreVerifiedArchive(e.target.files)} />
          </label>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4" /> {statusMessage}
        </div>
      )}

      {/* Storage Breakdown */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-1.5 text-xs opacity-70">
            <Archive className="h-3.5 w-3.5 text-blue-500" /> Indexed Records
          </div>
          <div className="mt-1 text-2xl font-bold">{records.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="flex items-center gap-1.5 text-xs opacity-70">
            <HardDrive className="h-3.5 w-3.5 text-emerald-500" /> Browser Origin Quota
          </div>
          <div className="mt-1 text-xl font-bold">{formatKb(storageInfo?.usageBytes)}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="text-xs opacity-70">LocalStorage Metadata</div>
          <div className="mt-1 text-xl font-bold">{formatKb(storageInfo?.localStorageBytes)}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
          <div className="text-xs opacity-70">Last Verified Backup</div>
          <div className="mt-1 truncate text-xs font-mono font-bold">
            {universe.lastBackupChecksum ? `${universe.lastBackupChecksum.slice(0, 12)}…` : 'Not exported yet'}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Custom Archive Folders */}
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-3 h-fit">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <FolderArchive className="h-4 w-4 text-amber-500" /> Archive Folders
          </h2>
          <div className="flex gap-1.5">
            <input
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="New folder label"
              className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-xs"
            />
            <button
              onClick={() => {
                if (!newFolder.trim()) return;
                setUniverse((prev) => ({
                  ...prev,
                  archiveCustomFolders: [...prev.archiveCustomFolders, newFolder.trim()],
                }));
                setNewFolder('');
              }}
              className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Add
            </button>
          </div>
          <div className="space-y-1.5">
            {universe.archiveCustomFolders.map((f, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-500/10 px-3 py-2 text-xs font-semibold">
                <span>{f}</span>
                <button
                  onClick={() =>
                    setUniverse((prev) => ({
                      ...prev,
                      archiveCustomFolders: prev.archiveCustomFolders.filter((_, i) => i !== idx),
                    }))
                  }
                  className="opacity-60 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3 text-[11px] opacity-75">
            Storage transparency: Media files & encrypted Vault items live locally in browser IndexedDB (`omnia_private_vault_v1`). Export a verified backup JSON regularly.
          </div>
        </div>

        {/* Searchable Master Archive Table */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entire archive..."
              className="min-w-[200px] flex-1 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-sm backdrop-blur-xl"
            />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y === 'ALL' ? 'All Years' : y}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {filtered.map((rec) => (
              <div
                key={`${rec.category}-${rec.id}`}
                className="flex items-center justify-between rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] px-4 py-3 backdrop-blur-xl"
              >
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-500">
                    <span>{rec.category}</span>
                    <span>· {rec.year}</span>
                    {rec.isPrivate && <Lock className="h-3 w-3 text-amber-500" />}
                  </div>
                  <div className="text-sm font-bold">{rec.title}</div>
                  <div className="text-xs opacity-70">{rec.detail}</div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-emerald-500 opacity-75" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
