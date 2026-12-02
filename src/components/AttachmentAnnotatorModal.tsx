import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Eraser,
  FileText,
  Highlighter,
  Layers,
  PenLine,
  RotateCcw,
  Save,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  AnnotationStroke,
  AnnotationTextPin,
  StudyAttachment,
} from '../types';
import { formatFileSize } from '../utils/attachmentHelper';
import { getAttachmentBlob, saveAttachmentBlob } from '../utils/fileVault';

interface AttachmentAnnotatorModalProps {
  attachment: StudyAttachment;
  onSave: (updated: StudyAttachment) => void;
  onClose: () => void;
  onInsertTextIntoParent?: (fileName: string, text: string) => void;
}

const PEN_COLORS = [
  '#111827',
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#d97706',
  '#ffffff',
];

function drawGridBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  const step = 28;
  for (let x = step; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawAnnotationsOnContext(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokes: AnnotationStroke[],
  pins: AnnotationTextPin[],
  pageFilter?: number
) {
  for (const stroke of strokes) {
    if (pageFilter !== undefined && (stroke.page ?? 1) !== pageFilter) continue;
    if (stroke.points.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.tool === 'highlighter' ? stroke.width * 3.4 : stroke.width;
    ctx.globalAlpha = stroke.tool === 'highlighter' ? 0.34 : 0.96;
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
    }
    ctx.stroke();
    ctx.restore();
  }

  for (const pin of pins) {
    if (pageFilter !== undefined && (pin.page ?? 1) !== pageFilter) continue;
    const px = pin.x * w;
    const py = pin.y * h;
    ctx.save();
    ctx.font = 'bold 13px Arial, sans-serif';
    const paddingX = 8;
    const metrics = ctx.measureText(pin.text);
    const boxW = Math.min(w - 16, metrics.width + paddingX * 2);
    const boxH = 24;
    const drawX = Math.max(6, Math.min(w - boxW - 6, px));
    const drawY = Math.max(6, Math.min(h - boxH - 6, py));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, boxW, boxH, 6);
    ctx.fill();

    ctx.strokeStyle = pin.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(pin.text, drawX + paddingX, drawY + 16, boxW - paddingX * 2);
    ctx.restore();
  }
}

export const AttachmentAnnotatorModal: React.FC<AttachmentAnnotatorModalProps> = ({
  attachment,
  onSave,
  onClose,
  onInsertTextIntoParent,
}) => {
  const [strokes, setStrokes] = useState<AnnotationStroke[]>(attachment.strokes ?? []);
  const [textPins, setTextPins] = useState<AnnotationTextPin[]>(attachment.textPins ?? []);
  const [marginNotes, setMarginNotes] = useState<string>(attachment.marginNotes ?? '');
  const [textContent, setTextContent] = useState<string>(attachment.textContent ?? '');

  const [tool, setTool] = useState<'pen' | 'highlighter' | 'text-pin'>('pen');
  const [color, setColor] = useState<string>('#2563eb');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [pdfOverlayActive, setPdfOverlayActive] = useState<boolean>(false);
  const [pdfPage, setPdfPage] = useState<number>(1);

  const [pendingPinPos, setPendingPinPos] = useState<{ x: number; y: number } | null>(null);
  const [pendingPinText, setPendingPinText] = useState<string>('');

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({ w: 860, h: 560 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingStrokeRef = useRef<AnnotationStroke | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setObjectUrl(null);
    setLoadedImage(null);

    const load = async () => {
      const blob = await getAttachmentBlob(attachment.id);
      if (!active) return;
      if (blob) {
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        if (attachment.kind === 'image') {
          const img = new Image();
          img.onload = () => {
            if (!active) return;
            setLoadedImage(img);
            const maxW = 900;
            const scale = img.width > maxW ? maxW / img.width : 1;
            setCanvasDims({
              w: Math.max(360, Math.round(img.width * scale)),
              h: Math.max(240, Math.round(img.height * scale)),
            });
          };
          img.src = createdUrl;
        }
      } else if (attachment.kind === 'image' && attachment.previewDataUrl) {
        const img = new Image();
        img.onload = () => {
          if (!active) return;
          setLoadedImage(img);
          setCanvasDims({ w: Math.max(480, img.width), h: Math.max(320, img.height) });
        };
        img.src = attachment.previewDataUrl;
      }
    };

    void load();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [attachment.id, attachment.kind, attachment.previewDataUrl]);

  const redrawCanvas = useCallback(
    (activeStroke?: AnnotationStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = canvasDims;
      ctx.clearRect(0, 0, w, h);

      if (attachment.kind === 'sketch') {
        drawGridBackground(ctx, w, h);
      } else if (attachment.kind === 'image' && loadedImage) {
        ctx.drawImage(loadedImage, 0, 0, w, h);
      }

      const list = activeStroke ? [...strokes, activeStroke] : strokes;
      const pageFilter = attachment.kind === 'pdf' ? pdfPage : undefined;
      drawAnnotationsOnContext(ctx, w, h, list, textPins, pageFilter);
    },
    [attachment.kind, canvasDims, loadedImage, pdfPage, strokes, textPins]
  );

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas, pdfOverlayActive]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);
    if (tool === 'text-pin') {
      setPendingPinPos(pt);
      setPendingPinText('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const nextStroke: AnnotationStroke = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tool,
      color,
      width: strokeWidth,
      points: [pt],
      ...(attachment.kind === 'pdf' ? { page: pdfPage } : {}),
    };
    drawingStrokeRef.current = nextStroke;
    redrawCanvas(nextStroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const activeStroke = drawingStrokeRef.current;
    if (!activeStroke) return;
    const pt = getNormalizedPoint(e);
    activeStroke.points.push(pt);
    redrawCanvas(activeStroke);
  };

  const handlePointerUp = () => {
    const activeStroke = drawingStrokeRef.current;
    if (!activeStroke) return;
    drawingStrokeRef.current = null;
    if (activeStroke.points.length >= 2) {
      setStrokes((prev) => [...prev, activeStroke]);
    } else {
      redrawCanvas();
    }
  };

  const handleCommitPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPinPos || !pendingPinText.trim()) {
      setPendingPinPos(null);
      return;
    }
    const pin: AnnotationTextPin = {
      id: `pin-${Date.now()}`,
      x: pendingPinPos.x,
      y: pendingPinPos.y,
      text: pendingPinText.trim(),
      color,
      ...(attachment.kind === 'pdf' ? { page: pdfPage } : {}),
    };
    setTextPins((prev) => [...prev, pin]);
    setPendingPinPos(null);
    setPendingPinText('');
  };

  const handleUndo = () => {
    if (strokes.length > 0) {
      setStrokes((prev) => prev.slice(0, -1));
    } else if (textPins.length > 0) {
      setTextPins((prev) => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (attachment.kind === 'pdf') {
      setStrokes((prev) => prev.filter((s) => (s.page ?? 1) !== pdfPage));
      setTextPins((prev) => prev.filter((p) => (p.page ?? 1) !== pdfPage));
    } else {
      setStrokes([]);
      setTextPins([]);
    }
  };

  const handleSave = async () => {
    let previewDataUrl = attachment.previewDataUrl;

    if (attachment.kind === 'image' || attachment.kind === 'sketch') {
      const out = document.createElement('canvas');
      const targetW = Math.min(720, canvasDims.w);
      const targetH = Math.round((targetW / canvasDims.w) * canvasDims.h);
      out.width = targetW;
      out.height = targetH;
      const ctx = out.getContext('2d');
      if (ctx) {
        if (attachment.kind === 'sketch') {
          drawGridBackground(ctx, targetW, targetH);
        } else if (loadedImage) {
          ctx.drawImage(loadedImage, 0, 0, targetW, targetH);
        }
        drawAnnotationsOnContext(ctx, targetW, targetH, strokes, textPins);
        previewDataUrl = out.toDataURL('image/jpeg', 0.84);

        if (attachment.kind === 'sketch') {
          const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
          if (blob) {
            await saveAttachmentBlob(attachment.id, blob);
          }
        }
      }
    }

    onSave({
      ...attachment,
      strokes,
      textPins,
      marginNotes,
      textContent: attachment.kind === 'notes-file' ? textContent : attachment.textContent,
      previewDataUrl,
    });
    onClose();
  };

  const visiblePins =
    attachment.kind === 'pdf'
      ? textPins.filter((p) => (p.page ?? 1) === pdfPage)
      : textPins;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Annotate ${attachment.name}`}
    >
      <div className="glass-panel w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden bg-[var(--cadence-surface-solid)]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold truncate">
              {attachment.name}
            </h3>
            <p className="text-[11px] text-[var(--cadence-text-muted)]">
              {attachment.kind === 'pdf'
                ? 'PDF Viewer & Overlay Note Studio'
                : attachment.kind === 'notes-file'
                  ? 'Notes File Editor & Margin Annotations'
                  : 'Write, draw, and pin notes directly on top'}
              {attachment.sizeBytes > 0 ? ` · ${formatFileSize(attachment.sizeBytes)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {objectUrl && (
              <a
                href={objectUrl}
                download={attachment.name}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </a>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <Save className="w-3.5 h-3.5" /> Save Annotations
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close annotation studio"
              className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawing / PDF Overlay Toolbar */}
        {(attachment.kind === 'image' ||
          attachment.kind === 'sketch' ||
          attachment.kind === 'pdf') && (
          <div className="px-5 py-2.5 border-b border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {attachment.kind === 'pdf' && (
                <>
                  <button
                    type="button"
                    onClick={() => setPdfOverlayActive((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1.5 ${
                      pdfOverlayActive
                        ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                        : 'border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {pdfOverlayActive ? 'Drawing Over PDF (Active)' : 'Annotate Over PDF'}
                  </button>
                  <div className="flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]">
                    <span className="text-[11px] text-[var(--cadence-text-muted)]">Page</span>
                    <button
                      type="button"
                      onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                      className="px-1.5 font-bold hover:text-[var(--cadence-accent)]"
                    >
                      −
                    </button>
                    <span className="font-mono-tabular font-bold w-5 text-center">{pdfPage}</span>
                    <button
                      type="button"
                      onClick={() => setPdfPage((p) => p + 1)}
                      className="px-1.5 font-bold hover:text-[var(--cadence-accent)]"
                    >
                      +
                    </button>
                  </div>
                </>
              )}

              {(attachment.kind !== 'pdf' || pdfOverlayActive) && (
                <>
                  <button
                    type="button"
                    onClick={() => setTool('pen')}
                    className={`px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 font-bold ${
                      tool === 'pen'
                        ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
                        : 'border-[var(--cadence-border)]'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" /> Pen
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('highlighter')}
                    className={`px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 font-bold ${
                      tool === 'highlighter'
                        ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
                        : 'border-[var(--cadence-border)]'
                    }`}
                  >
                    <Highlighter className="w-3.5 h-3.5" /> Highlight
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('text-pin')}
                    className={`px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 font-bold ${
                      tool === 'text-pin'
                        ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] text-[var(--cadence-accent)]'
                        : 'border-[var(--cadence-border)]'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" /> Pin Text Note
                  </button>

                  <div className="flex items-center gap-1 ml-1">
                    {PEN_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        aria-label={`Select color ${c}`}
                        className={`w-5 h-5 rounded-full border ${
                          color === c
                            ? 'ring-2 ring-[var(--cadence-accent)] ring-offset-1'
                            : 'border-slate-400/50'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <select
                    aria-label="Pen width"
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    className="px-2 py-1 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-solid)]"
                  >
                    <option value={2}>Thin (2px)</option>
                    <option value={4}>Medium (4px)</option>
                    <option value={7}>Bold (7px)</option>
                  </select>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                className="px-2.5 py-1 rounded-lg border border-[var(--cadence-border)] inline-flex items-center gap-1 hover:bg-[var(--cadence-surface-solid)]"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Undo
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1 rounded-lg border border-red-500/30 text-red-500 inline-flex items-center gap-1 hover:bg-red-500/10"
              >
                <Eraser className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          </div>
        )}

        {/* Main Studio Body */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Stage */}
          <div className="lg:col-span-8 space-y-3">
            {attachment.kind === 'notes-file' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <FileText className="w-4 h-4 text-[var(--cadence-accent)]" />
                    <span>Notes File Content</span>
                  </div>
                  {onInsertTextIntoParent && (
                    <button
                      type="button"
                      onClick={() => {
                        onInsertTextIntoParent(attachment.name, textContent);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-bold"
                    >
                      Append into Note
                    </button>
                  )}
                </div>
                <textarea
                  rows={16}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="w-full p-4 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs font-mono-tabular leading-relaxed"
                />
              </div>
            ) : attachment.kind === 'pdf' ? (
              <div className="relative rounded-xl border border-[var(--cadence-border)] overflow-hidden bg-slate-900/10 min-h-[480px]">
                {objectUrl ? (
                  <iframe
                    src={`${objectUrl}#page=${pdfPage}`}
                    title={attachment.name}
                    className="w-full h-[520px] bg-white"
                  />
                ) : (
                  <div className="h-[480px] flex flex-col items-center justify-center gap-2 text-xs text-[var(--cadence-text-muted)]">
                    <FileText className="w-8 h-8 opacity-60" />
                    <span>Loading PDF document...</span>
                  </div>
                )}

                {pdfOverlayActive && (
                  <canvas
                    ref={canvasRef}
                    width={canvasDims.w}
                    height={canvasDims.h}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="absolute inset-0 w-full h-full cursor-crosshair touch-none bg-transparent"
                  />
                )}
              </div>
            ) : (
              <div className="relative rounded-xl border border-[var(--cadence-border)] overflow-hidden bg-white shadow-inner flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  width={canvasDims.w}
                  height={canvasDims.h}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  className="w-full h-auto max-h-[540px] object-contain cursor-crosshair touch-none block"
                />
              </div>
            )}

            {pendingPinPos && (
              <form
                onSubmit={handleCommitPin}
                className="p-3 rounded-xl border border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] flex flex-wrap items-center gap-2 text-xs"
              >
                <span className="font-bold">Pinned Note Text:</span>
                <input
                  type="text"
                  autoFocus
                  value={pendingPinText}
                  onChange={(e) => setPendingPinText(e.target.value)}
                  placeholder="Write callout note at selected spot..."
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-solid)] border border-[var(--cadence-border)]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-bold"
                >
                  Place Note
                </button>
                <button
                  type="button"
                  onClick={() => setPendingPinPos(null)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>

          {/* Right Margin Notes & Pinned Callouts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold">
                Written Notes / Key Takeaways
              </label>
              <textarea
                rows={8}
                value={marginNotes}
                onChange={(e) => setMarginNotes(e.target.value)}
                placeholder="Write explanations, formula reminders, or why this problem mattered..."
                className="w-full p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs leading-relaxed"
              />
            </div>

            {attachment.kind !== 'notes-file' && (
              <div className="space-y-2">
                <div className="text-xs font-bold">
                  Pinned Callouts ({visiblePins.length})
                  {attachment.kind === 'pdf' ? ` · Page ${pdfPage}` : ''}
                </div>
                {visiblePins.length === 0 ? (
                  <p className="text-[11px] text-[var(--cadence-text-muted)]">
                    Select &ldquo;Pin Text Note&rdquo; above and click anywhere on the sheet to place a label.
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                    {visiblePins.map((pin) => (
                      <li
                        key={pin.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] text-xs"
                      >
                        <span className="truncate font-bold">{pin.text}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setTextPins((prev) => prev.filter((p) => p.id !== pin.id))
                          }
                          aria-label={`Remove pin ${pin.text}`}
                          className="text-red-500 hover:opacity-80 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
