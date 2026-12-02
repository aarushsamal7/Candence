import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  GitBranch,
  Maximize2,
  Minimize2,
  PenTool,
  Plus,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import { useOmnia } from '../../context/OmniaContext';
import { findConceptPath, queryDatabaseRows } from '../../utils/omniaKnowledge';

type KnowledgeTab = 'graph' | 'whiteboard' | 'database' | 'bookmarks';

export const KnowledgeHubView: React.FC = () => {
  const { omnia, setOmniaState, logActivity } = useOmnia();
  const [tab, setTab] = useState<KnowledgeTab>('graph');

  // --- Knowledge Graph ---
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [newNodeCat, setNewNodeCat] = useState('Mathematics');
  const [pathStart, setPathStart] = useState(omnia.knowledgeNodes[0]?.id ?? '');
  const [pathEnd, setPathEnd] = useState(omnia.knowledgeNodes[omnia.knowledgeNodes.length - 1]?.id ?? '');
  const [linkFrom, setLinkFrom] = useState(omnia.knowledgeNodes[0]?.id ?? '');
  const [linkTo, setLinkTo] = useState(omnia.knowledgeNodes[1]?.id ?? '');
  const [linkLabel, setLinkLabel] = useState('relates to');
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const shortestPath = useMemo(
    () => findConceptPath(omnia.knowledgeEdges, pathStart, pathEnd),
    [omnia.knowledgeEdges, pathStart, pathEnd]
  );

  // --- Whiteboard ---
  const [wbTool, setWbTool] = useState<'select' | 'draw'>('select');
  const [wbColor, setWbColor] = useState('#2563eb');
  const [wbPresentation, setWbPresentation] = useState(false);
  const [wbSlideIdx, setWbSlideIdx] = useState(0);
  const [draggingWbId, setDraggingWbId] = useState<string | null>(null);
  const activeStrokeId = useRef<string | null>(null);

  // --- Custom Database Table Builder ---
  const activeTable = omnia.databaseTables[0];
  const [dbSearch, setDbSearch] = useState('');
  const [dbSortCol, setDbSortCol] = useState<string>('');
  const [dbSortDir, setDbSortDir] = useState<'asc' | 'desc'>('asc');
  const [newColName, setNewColName] = useState('');

  const queriedRows = useMemo(() => {
    if (!activeTable) return [];
    return queryDatabaseRows(activeTable.rows, dbSearch, undefined, undefined, dbSortCol || undefined, dbSortDir);
  }, [activeTable, dbSearch, dbSortCol, dbSortDir]);

  // --- Bookmarks & Research Trails ---
  const [bmTitle, setBmTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');
  const [bmFolder, setBmFolder] = useState('Mathematics');
  const [bmSearch, setBmSearch] = useState('');

  const filteredBookmarks = useMemo(() => {
    const q = bmSearch.trim().toLowerCase();
    return omnia.bookmarks.filter(
      (b) =>
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.folder.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [omnia.bookmarks, bmSearch]);

  const addWhiteboardShape = (kind: 'sticky' | 'rect' | 'diamond' | 'ellipse') => {
    const colors = { sticky: '#fef08a', rect: '#bfdbfe', diamond: '#bbf7d0', ellipse: '#fbcfe8' };
    const id = `wb-${Date.now()}`;
    setOmniaState(
      (p) => ({
        ...p,
        whiteboardItems: [
          ...p.whiteboardItems,
          {
            id,
            kind,
            x: 80 + ((p.whiteboardItems.length * 45) % 420),
            y: 70 + ((p.whiteboardItems.length * 35) % 200),
            w: 170,
            h: 95,
            text: kind === 'sticky' ? 'New Idea' : `${kind} node`,
            color: colors[kind],
          },
        ],
      }),
      true
    );
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Knowledge &amp; Discovery Workspace</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Visual concept graph, infinite whiteboard &amp; flowchart studio, custom database tables, and curated research trails.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['graph', 'Knowledge Graph', GitBranch],
              ['whiteboard', 'Infinite Whiteboard', PenTool],
              ['database', 'Database Builder', Table2],
              ['bookmarks', 'Bookmarks & Trails', Bookmark],
            ] as Array<[KnowledgeTab, string, React.FC<{ className?: string }>]>
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border ${
                tab === id
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                  : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'graph' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">Interactive Concept Network (Drag nodes to rearrange)</span>
              <span className="font-mono-tabular text-[var(--cadence-text-muted)]">
                {omnia.knowledgeNodes.length} concepts · {omnia.knowledgeEdges.length} connections
              </span>
            </div>
            <svg
              viewBox="0 0 760 360"
              className="w-full h-80 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] select-none"
              onPointerMove={(e) => {
                if (!draggingNodeId) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.max(50, Math.min(710, ((e.clientX - rect.left) / rect.width) * 760));
                const y = Math.max(35, Math.min(325, ((e.clientY - rect.top) / rect.height) * 360));
                setOmniaState((p) => ({
                  ...p,
                  knowledgeNodes: p.knowledgeNodes.map((n) => (n.id === draggingNodeId ? { ...n, x, y } : n)),
                }));
              }}
              onPointerUp={() => setDraggingNodeId(null)}
            >
              {omnia.knowledgeEdges.map((edge) => {
                const a = omnia.knowledgeNodes.find((n) => n.id === edge.from);
                const b = omnia.knowledgeNodes.find((n) => n.id === edge.to);
                if (!a || !b) return null;
                const inPath =
                  shortestPath &&
                  shortestPath.includes(a.id) &&
                  shortestPath.includes(b.id) &&
                  Math.abs(shortestPath.indexOf(a.id) - shortestPath.indexOf(b.id)) === 1;
                return (
                  <g key={edge.id}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={inPath ? '#f59e0b' : 'rgba(100, 116, 139, 0.45)'}
                      strokeWidth={inPath ? 3.5 : 1.6}
                    />
                    <text
                      x={(a.x + b.x) / 2}
                      y={(a.y + b.y) / 2 - 6}
                      textAnchor="middle"
                      fontSize="10"
                      fill="currentColor"
                      opacity="0.65"
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {omnia.knowledgeNodes.map((node) => {
                const highlighted = shortestPath?.includes(node.id);
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={() => setDraggingNodeId(node.id)}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect
                      x={-72}
                      y={-22}
                      width={144}
                      height={44}
                      rx={12}
                      fill={highlighted ? '#2563eb' : 'var(--cadence-surface-solid)'}
                      stroke={highlighted ? '#f59e0b' : 'rgba(37, 99, 235, 0.45)'}
                      strokeWidth={highlighted ? 2.5 : 1.4}
                    />
                    <text
                      textAnchor="middle"
                      y={-2}
                      fontSize="11.5"
                      fontWeight="600"
                      fill={highlighted ? '#ffffff' : 'var(--cadence-text)'}
                    >
                      {node.label.slice(0, 20)}
                    </text>
                    <text
                      textAnchor="middle"
                      y={13}
                      fontSize="9.5"
                      fill={highlighted ? '#dbeafe' : 'var(--cadence-text-muted)'}
                    >
                      {node.category}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="glass-panel p-5 space-y-4 text-xs">
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Add Concept Node</h3>
              <input
                placeholder="Concept label (e.g. Fourier Transform)"
                value={newNodeLabel}
                onChange={(e) => setNewNodeLabel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <div className="flex gap-2">
                <input
                  placeholder="Subject"
                  value={newNodeCat}
                  onChange={(e) => setNewNodeCat(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newNodeLabel.trim()) return;
                    const id = `kn-${Date.now()}`;
                    setOmniaState((p) => ({
                      ...p,
                      knowledgeNodes: [
                        ...p.knowledgeNodes,
                        {
                          id,
                          label: newNodeLabel.trim(),
                          category: newNodeCat.trim() || 'General',
                          x: 160 + Math.random() * 440,
                          y: 70 + Math.random() * 210,
                          notes: '',
                        },
                      ],
                    }), true);
                    setNewNodeLabel('');
                    logActivity('Concept Node Added', newNodeLabel.trim(), 'Knowledge');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--cadence-border)]">
              <h3 className="font-semibold text-sm">Link Concepts</h3>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={linkFrom}
                  onChange={(e) => setLinkFrom(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {omnia.knowledgeNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
                <select
                  value={linkTo}
                  onChange={(e) => setLinkTo(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {omnia.knowledgeNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="Relationship"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!linkFrom || !linkTo || linkFrom === linkTo) return;
                    setOmniaState((p) => ({
                      ...p,
                      knowledgeEdges: [
                        ...p.knowledgeEdges,
                        { id: `ke-${Date.now()}`, from: linkFrom, to: linkTo, label: linkLabel || 'connects' },
                      ],
                    }), true);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                >
                  Connect
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[var(--cadence-border)]">
              <h3 className="font-semibold text-sm">Shortest Connection Path Finder</h3>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={pathStart}
                  onChange={(e) => setPathStart(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {omnia.knowledgeNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
                <select
                  value={pathEnd}
                  onChange={(e) => setPathEnd(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {omnia.knowledgeNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] text-[11px]">
                {shortestPath
                  ? shortestPath
                      .map((id) => omnia.knowledgeNodes.find((n) => n.id === id)?.label ?? id)
                      .join(' → ')
                  : 'No connected path yet between these nodes.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'whiteboard' && (
        <div className="glass-panel p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWbTool('select')}
                className={`px-2.5 py-1.5 rounded-lg border ${wbTool === 'select' ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'}`}
              >
                Move Cards
              </button>
              <button
                type="button"
                onClick={() => setWbTool('draw')}
                className={`px-2.5 py-1.5 rounded-lg border ${wbTool === 'draw' ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'}`}
              >
                Freehand Pen
              </button>
              <input
                type="color"
                value={wbColor}
                onChange={(e) => setWbColor(e.target.value)}
                aria-label="Pen color"
                className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer"
              />
              <button type="button" onClick={() => addWhiteboardShape('sticky')} className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]">+ Sticky</button>
              <button type="button" onClick={() => addWhiteboardShape('rect')} className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]">+ Box</button>
              <button type="button" onClick={() => addWhiteboardShape('diamond')} className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]">+ Decision</button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setWbSlideIdx(0);
                  setWbPresentation(true);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Present Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setOmniaState((p) => ({ ...p, whiteboardStrokes: [] }), true)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
              >
                Clear Ink
              </button>
            </div>
          </div>

          <div
            className="relative h-[420px] rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(rgba(148,163,184,0.3) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
            onPointerDown={(e) => {
              if (wbTool !== 'draw') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
              const id = `stroke-${Date.now()}`;
              activeStrokeId.current = id;
              setOmniaState((p) => ({
                ...p,
                whiteboardStrokes: [...p.whiteboardStrokes, { id, color: wbColor, width: 2.5, points: [pt] }],
              }));
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const mx = e.clientX - rect.left;
              const my = e.clientY - rect.top;
              if (wbTool === 'draw' && activeStrokeId.current) {
                const sid = activeStrokeId.current;
                setOmniaState((p) => ({
                  ...p,
                  whiteboardStrokes: p.whiteboardStrokes.map((st) =>
                    st.id === sid ? { ...st, points: [...st.points, { x: mx, y: my }] } : st
                  ),
                }));
              } else if (draggingWbId) {
                setOmniaState((p) => ({
                  ...p,
                  whiteboardItems: p.whiteboardItems.map((it) =>
                    it.id === draggingWbId ? { ...it, x: Math.max(8, mx - it.w / 2), y: Math.max(8, my - 18) } : it
                  ),
                }));
              }
            }}
            onPointerUp={() => {
              activeStrokeId.current = null;
              setDraggingWbId(null);
            }}
          >
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {omnia.whiteboardConnectors.map((conn) => {
                const a = omnia.whiteboardItems.find((i) => i.id === conn.fromId);
                const b = omnia.whiteboardItems.find((i) => i.id === conn.toId);
                if (!a || !b) return null;
                return (
                  <line
                    key={conn.id}
                    x1={a.x + a.w / 2}
                    y1={a.y + a.h / 2}
                    x2={b.x + b.w / 2}
                    y2={b.y + b.h / 2}
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                );
              })}
              {omnia.whiteboardStrokes.map((st) => (
                <polyline
                  key={st.id}
                  fill="none"
                  stroke={st.color}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
                />
              ))}
            </svg>

            {omnia.whiteboardItems.map((item) => (
              <div
                key={item.id}
                onPointerDown={(e) => {
                  if (wbTool === 'select') {
                    e.stopPropagation();
                    setDraggingWbId(item.id);
                  }
                }}
                style={{
                  left: item.x,
                  top: item.y,
                  width: item.w,
                  height: item.h,
                  background: item.color,
                  borderRadius: item.kind === 'diamond' ? '22px' : '12px',
                }}
                className="absolute p-2.5 text-slate-900 shadow-md border border-black/10 flex flex-col justify-between cursor-move"
              >
                <textarea
                  value={item.text}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setOmniaState((p) => ({
                      ...p,
                      whiteboardItems: p.whiteboardItems.map((it) =>
                        it.id === item.id ? { ...it, text: e.target.value } : it
                      ),
                    }))
                  }
                  className="w-full h-full bg-transparent text-xs font-medium resize-none focus:outline-none"
                />
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() =>
                    setOmniaState((p) => ({
                      ...p,
                      whiteboardItems: p.whiteboardItems.filter((it) => it.id !== item.id),
                    }))
                  }
                  aria-label="Remove whiteboard card"
                  className="self-end text-[10px] opacity-60 hover:opacity-100"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {wbPresentation && omnia.whiteboardItems.length > 0 && (
            <div className="fixed inset-0 z-50 bg-slate-950/90 text-white flex flex-col items-center justify-center p-6">
              <button
                type="button"
                onClick={() => setWbPresentation(false)}
                className="absolute top-6 right-6 px-3 py-1.5 rounded-lg border border-white/20 text-xs flex items-center gap-1"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Presentation</span>
              </button>
              <div className="max-w-xl w-full p-8 rounded-2xl bg-white/10 border border-white/15 text-center space-y-4">
                <div className="text-xs uppercase tracking-widest text-sky-300">
                  Card {wbSlideIdx + 1} of {omnia.whiteboardItems.length}
                </div>
                <div className="text-2xl font-bold whitespace-pre-wrap">
                  {omnia.whiteboardItems[wbSlideIdx % omnia.whiteboardItems.length].text}
                </div>
                <div className="flex justify-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setWbSlideIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-1.5 rounded-lg border border-white/25 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setWbSlideIdx((i) => (i + 1) % omnia.whiteboardItems.length)
                    }
                    className="px-4 py-1.5 rounded-lg bg-sky-500 text-xs font-medium"
                  >
                    Next Card
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'database' && activeTable && (
        <div className="glass-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">{activeTable.name}</h3>
              <p className="text-xs text-[var(--cadence-text-muted)]">
                Custom structured tracker with live filtering, column sorting, and inline editing.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]">
                <Search className="w-3.5 h-3.5 text-[var(--cadence-text-muted)]" />
                <input
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  placeholder="Filter rows..."
                  className="bg-transparent focus:outline-none w-32"
                />
              </div>
              <input
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="New column"
                className="w-28 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newColName.trim()) return;
                  const colId = newColName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
                  setOmniaState((p) => ({
                    ...p,
                    databaseTables: p.databaseTables.map((t, idx) =>
                      idx === 0
                        ? { ...t, columns: [...t.columns, { id: colId, name: newColName.trim(), type: 'text' }] }
                        : t
                    ),
                  }), true);
                  setNewColName('');
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
              >
                + Col
              </button>
              <button
                type="button"
                onClick={() => {
                  setOmniaState((p) => ({
                    ...p,
                    databaseTables: p.databaseTables.map((t, idx) =>
                      idx === 0
                        ? {
                            ...t,
                            rows: [
                              ...t.rows,
                              {
                                id: `row-${Date.now()}`,
                                cells: { topic: 'New Topic', subject: 'Mathematics', confidence: 50, revised: false },
                              },
                            ],
                          }
                        : t
                    ),
                  }), true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--cadence-border)] text-left text-[var(--cadence-text-muted)]">
                  {activeTable.columns.map((col) => (
                    <th key={col.id} className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (dbSortCol === col.id) {
                            setDbSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                          } else {
                            setDbSortCol(col.id);
                            setDbSortDir('asc');
                          }
                        }}
                        className="font-semibold hover:text-[var(--cadence-text)]"
                      >
                        {col.name} {dbSortCol === col.id ? (dbSortDir === 'asc' ? '↑' : '↓') : ''}
                      </button>
                    </th>
                  ))}
                  <th className="py-2 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {queriedRows.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--cadence-border)]/60">
                    {activeTable.columns.map((col) => (
                      <td key={col.id} className="py-2 px-2">
                        {col.type === 'checkbox' ? (
                          <input
                            type="checkbox"
                            checked={Boolean(row.cells[col.id])}
                            onChange={(e) =>
                              setOmniaState((p) => ({
                                ...p,
                                databaseTables: p.databaseTables.map((t, idx) =>
                                  idx === 0
                                    ? {
                                        ...t,
                                        rows: t.rows.map((r) =>
                                          r.id === row.id
                                            ? { ...r, cells: { ...r.cells, [col.id]: e.target.checked } }
                                            : r
                                        ),
                                      }
                                    : t
                                ),
                              }))
                            }
                            className="accent-[var(--cadence-accent)]"
                          />
                        ) : (
                          <input
                            type={col.type === 'number' ? 'number' : 'text'}
                            value={String(row.cells[col.id] ?? '')}
                            onChange={(e) =>
                              setOmniaState((p) => ({
                                ...p,
                                databaseTables: p.databaseTables.map((t, idx) =>
                                  idx === 0
                                    ? {
                                        ...t,
                                        rows: t.rows.map((r) =>
                                          r.id === row.id
                                            ? {
                                                ...r,
                                                cells: {
                                                  ...r.cells,
                                                  [col.id]:
                                                    col.type === 'number' ? Number(e.target.value) : e.target.value,
                                                },
                                              }
                                            : r
                                        ),
                                      }
                                    : t
                                ),
                              }))
                            }
                            className="w-full bg-transparent px-1.5 py-1 rounded hover:bg-[var(--cadence-surface-muted)] focus:bg-[var(--cadence-surface-muted)] focus:outline-none font-mono-tabular"
                          />
                        )}
                      </td>
                    ))}
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setOmniaState((p) => ({
                            ...p,
                            databaseTables: p.databaseTables.map((t, idx) =>
                              idx === 0 ? { ...t, rows: t.rows.filter((r) => r.id !== row.id) } : t
                            ),
                          }))
                        }
                        aria-label="Delete row"
                        className="p-1 text-[var(--cadence-text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'bookmarks' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="glass-panel p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold">Add Research Bookmark</h3>
            <input
              placeholder="Title"
              value={bmTitle}
              onChange={(e) => setBmTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <input
              placeholder="https://..."
              value={bmUrl}
              onChange={(e) => setBmUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <input
              placeholder="Folder"
              value={bmFolder}
              onChange={(e) => setBmFolder(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <button
              type="button"
              onClick={() => {
                if (!bmTitle.trim() || !bmUrl.trim()) return;
                setOmniaState((p) => ({
                  ...p,
                  bookmarks: [
                    {
                      id: `bm-${Date.now()}`,
                      title: bmTitle.trim(),
                      url: bmUrl.trim().startsWith('http') ? bmUrl.trim() : `https://${bmUrl.trim()}`,
                      folder: bmFolder.trim() || 'General',
                      tags: ['research'],
                      credibility: 'community',
                      readingList: true,
                      completed: false,
                      trailOrder: p.bookmarks.length + 1,
                      notes: '',
                      createdAt: new Date().toISOString(),
                    },
                    ...p.bookmarks,
                  ],
                }), true);
                setBmTitle('');
                setBmUrl('');
              }}
              className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
            >
              Save to Reading Trail
            </button>
          </div>

          <div className="lg:col-span-2 glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Reading Trails &amp; Source Credibility</h3>
              <input
                value={bmSearch}
                onChange={(e) => setBmSearch(e.target.value)}
                placeholder="Search bookmarks..."
                className="text-xs px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>

            <div className="space-y-2">
              {filteredBookmarks.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={b.completed}
                      onChange={() =>
                        setOmniaState((p) => ({
                          ...p,
                          bookmarks: p.bookmarks.map((x) =>
                            x.id === b.id ? { ...x, completed: !x.completed } : x
                          ),
                        }))
                      }
                      className="mt-1 accent-[var(--cadence-accent)]"
                    />
                    <div className="min-w-0">
                      <div className={`font-semibold truncate ${b.completed ? 'line-through opacity-60' : ''}`}>
                        #{b.trailOrder} · {b.title}
                      </div>
                      <div className="text-[11px] text-[var(--cadence-text-muted)]">
                        {b.folder} · Source: {b.credibility}
                      </div>
                      {b.notes && <p className="text-[11px] text-[var(--cadence-text-muted)] mt-1">{b.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface)]"
                      aria-label={`Open ${b.title}`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setOmniaState((p) => ({
                          ...p,
                          bookmarks: p.bookmarks.filter((x) => x.id !== b.id),
                        }))
                      }
                      aria-label="Delete bookmark"
                      className="p-1.5 rounded-lg text-[var(--cadence-text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
