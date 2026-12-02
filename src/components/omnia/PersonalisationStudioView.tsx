import React, { useState } from 'react';
import {
  Accessibility,
  Download,
  Eye,
  Layers,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  Type,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useOmnia } from '../../context/OmniaContext';
import { THEME_PRESETS } from '../../data/seedData';
import {
  InteractiveGlassCard,
  KineticText,
  MagneticButton,
  OmniaLoader,
  ScrollLinkedParallax,
  ScrollReveal,
} from '../MotionPrimitives';
import { BackgroundIllustrationId, ColorModeChoice, FontFamilyChoice, NumberFontFamilyChoice } from '../../types';
import {
  OmniaAmbientScene,
  OmniaColorBlindFilter,
  OmniaCursorEngine,
  OmniaCursorStyle,
  OmniaGlassMaterial,
  OmniaMeshGradient,
  OmniaMotionProfile,
  OmniaPageTransitionKind,
  OmniaParticleMode,
  OmniaVisualizerStyle,
} from '../../types/omnia';

type StudioTab = 'themes' | 'surface' | 'typography' | 'motion' | 'accessibility';

const SEASONAL_PRESETS = {
  spring: { accent: '#10b981', scene: 'fireflies' as OmniaAmbientScene, bg: '#f0fdf4', text: '#064e3b', surface: '#ffffff' },
  summer: { accent: '#0ea5e9', scene: 'ocean' as OmniaAmbientScene, bg: '#f0f9ff', text: '#0c4a6e', surface: '#ffffff' },
  autumn: { accent: '#d97706', scene: 'fireplace' as OmniaAmbientScene, bg: '#fffbeb', text: '#451a03', surface: '#ffffff' },
  winter: { accent: '#6366f1', scene: 'snow' as OmniaAmbientScene, bg: '#f8fafc', text: '#0f172a', surface: '#ffffff' },
};

export const PersonalisationStudioView: React.FC = () => {
  const { settings, updateSettings } = useApp();
  const { omnia, updateStudio, resetStudio, logActivity } = useOmnia();
  const [tab, setTab] = useState<StudioTab>('themes');
  const [themeJsonInput, setThemeJsonInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const s = omnia.studio;

  const generateRandomTheme = () => {
    const hue = Math.floor(Math.random() * 360);
    const dark = Math.random() > 0.5;
    const bg = dark ? `hsl(${hue}, 26%, 8%)` : `hsl(${hue}, 40%, 96%)`;
    const surface = dark ? `hsl(${hue}, 24%, 13%)` : '#ffffff';
    const text = dark ? '#f1f5f9' : '#0f172a';
    const accent = `hsl(${(hue + 25) % 360}, 78%, ${dark ? 60 : 48}%)`;
    updateSettings({
      colorModeChoice: 'theme',
      themeId: 'custom',
      colorMode: dark ? 'dark' : 'light',
      customTheme: { ...settings.customTheme, bg, surface, text, accent },
    });
    logActivity('Random Theme Generated', `Hue ${hue}° (${dark ? 'Dark' : 'Light'})`, 'Studio');
    setStatusMsg('Generated balanced custom theme palette.');
  };

  const applySeason = (season: 'spring' | 'summer' | 'autumn' | 'winter') => {
    const p = SEASONAL_PRESETS[season];
    updateSettings({
      colorModeChoice: 'theme',
      themeId: 'custom',
      colorMode: 'light',
      customTheme: { ...settings.customTheme, bg: p.bg, surface: p.surface, text: p.text, accent: p.accent },
    });
    updateStudio({ seasonalTheme: season, ambientScene: p.scene });
    setStatusMsg(`Applied ${season} seasonal collection.`);
  };

  const exportStudioConfig = () => {
    const payload = JSON.stringify({ appSettings: settings, omniaStudio: s }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omnia-theme-profile.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported theme profile JSON.');
  };

  const importStudioConfig = () => {
    try {
      const parsed = JSON.parse(themeJsonInput) as {
        appSettings?: Partial<typeof settings>;
        omniaStudio?: Partial<typeof s>;
      };
      if (parsed.appSettings) updateSettings(parsed.appSettings);
      if (parsed.omniaStudio) updateStudio(parsed.omniaStudio);
      setThemeJsonInput('');
      setStatusMsg('Imported theme configuration.');
    } catch {
      setStatusMsg('Invalid JSON configuration.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Personalisation Studio</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Fine-tune themes, custom wallpapers, liquid glass depth, typography, ambient environments, and accessibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={generateRandomTheme}
            className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Random Theme</span>
          </button>
          <button
            type="button"
            onClick={exportStudioConfig}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Theme</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetStudio();
              setStatusMsg('Studio settings restored to defaults.');
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Studio</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['themes', 'Themes & Wallpapers', Palette],
            ['surface', 'Glass, Borders & Depth', Layers],
            ['typography', 'Typography & Scaling', Type],
            ['motion', 'Scenes, Motion & Cursor', Sparkles],
            ['accessibility', 'Accessibility & Comfort', Accessibility],
          ] as Array<[StudioTab, string, React.FC<{ className?: string }>]>
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-colors ${
              tab === id
                ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                : 'glass-panel border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'themes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Color Mode &amp; Curated Collections</h3>
              <div className="flex items-center gap-1.5">
                {(['white', 'dark', 'theme'] as ColorModeChoice[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ colorModeChoice: mode })}
                    className={`px-2.5 py-1 rounded-lg text-xs capitalize border ${
                      settings.colorModeChoice === mode
                        ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                        : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = settings.themeId === preset.id && settings.colorModeChoice === 'theme';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateSettings({ themeId: preset.id, colorModeChoice: 'theme' })}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[var(--cadence-accent)] ring-2 ring-[var(--cadence-accent)]/30'
                        : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="w-3.5 h-3.5 rounded-full border border-black/15" style={{ background: preset.bg }} />
                      <span className="w-3.5 h-3.5 rounded-full" style={{ background: preset.accent }} />
                    </div>
                    <div className="text-xs font-medium truncate">{preset.name}</div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--cadence-border)] space-y-3">
              <h4 className="text-xs font-semibold text-[var(--cadence-text-muted)]">Seasonal Collections</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['spring', 'summer', 'autumn', 'winter'] as const).map((season) => (
                  <button
                    key={season}
                    type="button"
                    onClick={() => applySeason(season)}
                    className={`px-3 py-2 rounded-xl border text-xs capitalize flex items-center justify-between ${
                      s.seasonalTheme === season
                        ? 'border-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)] font-medium'
                        : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                    }`}
                  >
                    <span>{season}</span>
                    <span className="w-3 h-3 rounded-full" style={{ background: SEASONAL_PRESETS[season].accent }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--cadence-border)] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Custom Wallpaper Image URL</label>
                <input
                  type="url"
                  value={s.wallpaperUrl}
                  onChange={(e) => updateStudio({ wallpaperUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Ambient Background Video URL (.mp4)</label>
                <input
                  type="url"
                  value={s.videoUrl}
                  onChange={(e) => updateStudio({ videoUrl: e.target.value })}
                  placeholder="https://.../loop.mp4"
                  className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Illustrative Parallax Scenery
                </label>
                <select
                  value={settings.backgroundIllustration}
                  onChange={(e) =>
                    updateSettings({ backgroundIllustration: e.target.value as BackgroundIllustrationId })
                  }
                  className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  <option value="alpine-mountains">Alpine Mountains</option>
                  <option value="misty-forest">Misty Forest</option>
                  <option value="aurora-peaks">Aurora Peaks</option>
                  <option value="coastal-horizon">Coastal Horizon</option>
                  <option value="none">Clean Solid Backdrop</option>
                </select>
              </div>
              <div>
                <label className="flex justify-between text-xs font-medium mb-1">
                  <span>Wallpaper / Video Opacity</span>
                  <span className="font-mono-tabular">{s.wallpaperOpacity}%</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={80}
                  value={s.wallpaperOpacity}
                  onChange={(e) => updateStudio({ wallpaperOpacity: Number(e.target.value) })}
                  className="w-full accent-[var(--cadence-accent)]"
                />
              </div>
            </div>
          </div>

          <div className="glass-panel p-5 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Eye className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>Live Theme Preview &amp; Import</span>
            </h3>
            <div className="p-4 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Sample Study Block</span>
                <span className="font-mono-tabular text-xs text-[var(--cadence-accent)]">09:00 – 10:30</span>
              </div>
              <p className="text-xs text-[var(--cadence-text-muted)]">
                Glass blur, border thickness, typography weight, and spacing update instantaneously across every panel.
              </p>
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
              >
                Primary Accent Action
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
              <label className="block text-xs font-medium">Custom Palette Colors</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(
                  [
                    ['bg', 'Background'],
                    ['surface', 'Surface'],
                    ['text', 'Text'],
                    ['accent', 'Accent'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between p-2 rounded-lg border border-[var(--cadence-border)]">
                    <span>{label}</span>
                    <input
                      type="color"
                      value={settings.customTheme[key]}
                      onChange={(e) =>
                        updateSettings({
                          colorModeChoice: 'theme',
                          themeId: 'custom',
                          customTheme: { ...settings.customTheme, [key]: e.target.value },
                        })
                      }
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
              <label className="block text-xs font-medium">Import Theme JSON</label>
              <textarea
                rows={3}
                value={themeJsonInput}
                onChange={(e) => setThemeJsonInput(e.target.value)}
                placeholder="Paste exported theme JSON..."
                className="w-full text-xs p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <button
                type="button"
                onClick={importStudioConfig}
                className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Apply Theme JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'surface' && (
        <div className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Glass Opacity</span>
              <span className="font-mono-tabular">{settings.transparency}%</span>
            </label>
            <input
              type="range"
              min={40}
              max={100}
              value={settings.transparency}
              onChange={(e) => updateSettings({ transparency: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Backdrop Blur</span>
              <span className="font-mono-tabular">{settings.blurIntensity}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={32}
              value={settings.blurIntensity}
              onChange={(e) => updateSettings({ blurIntensity: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Corner Radius</span>
              <span className="font-mono-tabular">{settings.borderRadius}px</span>
            </label>
            <input
              type="range"
              min={6}
              max={26}
              value={settings.borderRadius}
              onChange={(e) => updateSettings({ borderRadius: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Border Thickness</span>
              <span className="font-mono-tabular">{s.borderThickness}px</span>
            </label>
            <input
              type="range"
              min={0}
              max={3}
              step={0.5}
              value={s.borderThickness}
              onChange={(e) => updateStudio({ borderThickness: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Shadow Depth</label>
            <div className="flex gap-1.5">
              {(['flat', 'soft', 'deep'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateStudio({ shadowDepth: d })}
                  className={`flex-1 py-2 rounded-lg border capitalize ${
                    s.shadowDepth === d
                      ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                      : 'border-[var(--cadence-border)]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Interface Density</label>
            <div className="flex gap-1.5">
              {(['compact', 'comfortable', 'spacious'] as const).map((den) => (
                <button
                  key={den}
                  type="button"
                  onClick={() => updateSettings({ density: den })}
                  className={`flex-1 py-2 rounded-lg border capitalize ${
                    settings.density === den
                      ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                      : 'border-[var(--cadence-border)]'
                  }`}
                >
                  {den}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Liquid Glass Material</label>
            <select
              value={s.glassMaterial}
              onChange={(e) => updateStudio({ glassMaterial: e.target.value as OmniaGlassMaterial })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="liquid">Liquid Glass (Balanced)</option>
              <option value="frosted">Deep Frosted Glass</option>
              <option value="crystal">Crystal Edge Specular</option>
              <option value="smoked">Smoked Translucent</option>
              <option value="iridescent">Iridescent Tint Glass</option>
              <option value="metallic">Brushed Metallic Glass</option>
              <option value="diffused">Soft Diffused Glass</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Dynamic Mesh Gradient</label>
            <select
              value={s.meshGradient}
              onChange={(e) => updateStudio({ meshGradient: e.target.value as OmniaMeshGradient })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="aurora">Aurora Mesh</option>
              <option value="ocean">Ocean Mesh</option>
              <option value="sunset">Sunset Mesh</option>
              <option value="midnight">Midnight Mesh</option>
              <option value="iridescent">Iridescent Mesh</option>
              <option value="pastel">Soft Pastel Mesh</option>
              <option value="metallic">Metallic Sheen Mesh</option>
              <option value="none">None (Theme Solid)</option>
            </select>
          </div>
        </div>
      )}

      {tab === 'typography' && (
        <div className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          <div>
            <label className="block font-medium mb-1">Interface Font</label>
            <select
              value={settings.fontFamily}
              onChange={(e) => updateSettings({ fontFamily: e.target.value as FontFamilyChoice })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="arial">Arial / Clean Sans</option>
              <option value="dm-sans">DM Sans</option>
              <option value="plus-jakarta">Plus Jakarta Sans</option>
              <option value="fraunces">Fraunces Serif</option>
              <option value="jetbrains-mono">JetBrains Mono</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Numbers &amp; Clocks Font</label>
            <select
              value={settings.numberFontFamily}
              onChange={(e) => updateSettings({ numberFontFamily: e.target.value as NumberFontFamilyChoice })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="match">Match Body Font</option>
              <option value="arial">Arial</option>
              <option value="jetbrains-mono">JetBrains Mono</option>
              <option value="dm-sans">DM Sans</option>
              <option value="plus-jakarta">Plus Jakarta Sans</option>
              <option value="fraunces">Fraunces</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Font Weight</label>
            <select
              value={s.fontWeight}
              onChange={(e) => updateStudio({ fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700 })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value={400}>400 Regular</option>
              <option value={500}>500 Medium</option>
              <option value={600}>600 Semibold</option>
              <option value={700}>700 Bold</option>
            </select>
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Base Font Size</span>
              <span className="font-mono-tabular">{settings.fontSize}px</span>
            </label>
            <input
              type="range"
              min={13}
              max={19}
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Letter Spacing</span>
              <span className="font-mono-tabular">{s.letterSpacingEm.toFixed(2)}em</span>
            </label>
            <input
              type="range"
              min={-0.02}
              max={0.1}
              step={0.01}
              value={s.letterSpacingEm}
              onChange={(e) => updateStudio({ letterSpacingEm: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
          <div>
            <label className="flex justify-between font-medium mb-1">
              <span>Line Height</span>
              <span className="font-mono-tabular">{s.lineHeight.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={1.25}
              max={1.9}
              step={0.05}
              value={s.lineHeight}
              onChange={(e) => updateStudio({ lineHeight: Number(e.target.value) })}
              className="w-full accent-[var(--cadence-accent)]"
            />
          </div>
        </div>
      )}

      {tab === 'motion' && (
        <div className="space-y-5">
          <div className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
            <div>
              <label className="block font-medium mb-1">Ambient Canvas &amp; 3D Scene</label>
              <select
                value={s.ambientScene}
                onChange={(e) => updateStudio({ ambientScene: e.target.value as OmniaAmbientScene })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="none">None</option>
                <option value="rain">Rain on Window</option>
                <option value="snow">Snowfall</option>
                <option value="fireflies">Forest Fireflies</option>
                <option value="ocean">Ocean Shimmer</option>
                <option value="fireplace">Fireplace Embers</option>
                <option value="starfield">Night Starfield</option>
                <option value="liquid-glass-orb">3D Liquid Glass Sculpture (WebGL)</option>
                <option value="aurora-3d">3D Translucent Aurora Knot (WebGL)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Background Particles</label>
              <select
                value={s.particleMode}
                onChange={(e) => updateStudio({ particleMode: e.target.value as OmniaParticleMode })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="none">Off</option>
                <option value="drift">Soft Drift</option>
                <option value="constellation">Constellation Attraction Mesh</option>
                <option value="bubbles">Atmospheric Orbs</option>
                <option value="repulsion">Cursor Repulsion Field</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Custom Cursor Style</label>
              <select
                value={s.cursorStyle}
                onChange={(e) => updateStudio({ cursorStyle: e.target.value as OmniaCursorStyle })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="default">Default Pointer</option>
                <option value="spotlight">Reactive Spotlight Glow</option>
                <option value="crosshair">Diagram Crosshair</option>
                <option value="precision">Precision Grid Cell</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Scrollbar Appearance</label>
              <select
                value={s.scrollbarStyle}
                onChange={(e) => updateStudio({ scrollbarStyle: e.target.value as 'subtle' | 'bold' | 'hidden' })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="subtle">Subtle Translucent</option>
                <option value="bold">High-Visibility Accent</option>
                <option value="hidden">Minimal Hidden</option>
              </select>
            </div>
            <div>
              <label className="flex justify-between font-medium mb-1">
                <span>Transition Speed</span>
                <span className="font-mono-tabular">{s.transitionMs}ms</span>
              </label>
              <input
                type="range"
                min={60}
                max={450}
                step={20}
                value={s.transitionMs}
                onChange={(e) => updateStudio({ transitionMs: Number(e.target.value) })}
                className="w-full accent-[var(--cadence-accent)]"
              />
            </div>
            <div className="space-y-2 pt-2">
              {(
                [
                  ['spotlightEnabled', 'Cursor-Reactive Glass Sheen'],
                  ['card3DTilt', '3D Perspective Card Tilt'],
                  ['magneticButtons', 'Tactile Magnetic Buttons'],
                  ['kineticTypography', 'Kinetic Typography Reveals'],
                  ['smoothScroll', 'Smooth Scroll Behavior'],
                  ['soundReactive', 'Opt-In Audio Frequency Visualizer'],
                  ['backgroundPaused', 'Pause Ambient Canvas Loop'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s[key]}
                    onChange={(e) => updateStudio({ [key]: e.target.checked })}
                    className="accent-[var(--cadence-accent)]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block font-medium mb-1">Spring &amp; Motion Physics</label>
              <select
                value={s.motionProfile}
                onChange={(e) => updateStudio({ motionProfile: e.target.value as OmniaMotionProfile })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="liquid-spring">Liquid Spring (Natural Settle)</option>
                <option value="snappy">Snappy Precision</option>
                <option value="editorial">Editorial Ease</option>
                <option value="elastic">Elastic Overshoot</option>
                <option value="minimal">Minimal Direct</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Page Transition Style</label>
              <select
                value={s.pageTransition}
                onChange={(e) => updateStudio({ pageTransition: e.target.value as OmniaPageTransitionKind })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="fade-slide">Fade &amp; Depth Rise</option>
                <option value="scale-blur">Scale &amp; Soft Blur</option>
                <option value="wipe">Horizontal Liquid Wipe</option>
                <option value="perspective-3d">3D Perspective Entrance</option>
                <option value="circular">Circular Mask Reveal</option>
                <option value="diagonal">Diagonal Mask Reveal</option>
                <option value="liquid-morph">Liquid Radius Morph</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Desktop Cursor Ring / Trail</label>
              <select
                value={s.cursorEngine}
                onChange={(e) => updateStudio({ cursorEngine: e.target.value as OmniaCursorEngine })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="off">Off (Standard OS Cursor)</option>
                <option value="ring">Soft Focus Ring</option>
                <option value="glow-trail">Ambient Glow Aura</option>
                <option value="magnetic-dot">Precision Micro-Dot</option>
                <option value="contextual">Context-Aware Label &amp; Morph</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Audio Visualizer Mode</label>
              <select
                value={s.visualizerStyle}
                onChange={(e) => updateStudio({ visualizerStyle: e.target.value as OmniaVisualizerStyle })}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="bars">Spectrum Bars</option>
                <option value="wave">Smooth Frequency Wave</option>
                <option value="circular">Radial Halo</option>
              </select>
            </div>
            <div>
              <label className="flex justify-between font-medium mb-1">
                <span>Motion Intensity</span>
                <span className="font-mono-tabular">{s.motionIntensity}%</span>
              </label>
              <input
                type="range"
                min={15}
                max={100}
                step={5}
                value={s.motionIntensity}
                onChange={(e) => updateStudio({ motionIntensity: Number(e.target.value) })}
                className="w-full accent-[var(--cadence-accent)]"
              />
            </div>
            <div>
              <label className="flex justify-between font-medium mb-1">
                <span>3D Parallax Strength</span>
                <span className="font-mono-tabular">{s.parallaxStrength}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={s.parallaxStrength}
                onChange={(e) => updateStudio({ parallaxStrength: Number(e.target.value) })}
                className="w-full accent-[var(--cadence-accent)]"
              />
            </div>
            <div>
              <label className="flex justify-between font-medium mb-1">
                <span>Magnetic Radius</span>
                <span className="font-mono-tabular">{s.magneticRadiusPx}px</span>
              </label>
              <input
                type="range"
                min={24}
                max={140}
                step={4}
                value={s.magneticRadiusPx}
                onChange={(e) => updateStudio({ magneticRadiusPx: Number(e.target.value) })}
                className="w-full accent-[var(--cadence-accent)]"
              />
            </div>
            <div>
              <label className="flex justify-between font-medium mb-1">
                <span>Audio Sensitivity</span>
                <span className="font-mono-tabular">{s.soundSensitivity}%</span>
              </label>
              <input
                type="range"
                min={30}
                max={200}
                step={10}
                value={s.soundSensitivity}
                onChange={(e) => updateStudio({ soundSensitivity: Number(e.target.value) })}
                className="w-full accent-[var(--cadence-accent)]"
              />
            </div>
          </div>

          {/* Interactive Motion, Typography & Scroll Showcase */}
          <ScrollLinkedParallax className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cadence-border)] pb-3">
              <div>
                <h3 className="font-display text-base font-bold">
                  <KineticText text="Interactive Motion & Liquid Glass Sandbox" mode="gradient-sweep" />
                </h3>
                <p className="text-xs text-[var(--cadence-text-muted)]">
                  Test cursor-tracking 3D tilt, specular glass sheen, kinetic typography, magnetic pull, and scroll-reveal physics live.
                </p>
              </div>
              <MagneticButton
                type="button"
                data-cursor-label="Test Pull"
                onClick={() => setStatusMsg(`Tested ${s.motionProfile} magnetic impulse (${s.magneticRadiusPx}px radius).`)}
                className="px-4 py-2 rounded-xl bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-semibold"
              >
                Test Magnetic Impulse
              </MagneticButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <ScrollReveal variant="blur-focus" delay={0}>
                <InteractiveGlassCard className="p-4 h-full space-y-1.5" data-cursor-label="3D Tilt">
                  <div className="font-semibold">Blur-to-Focus + 3D Tilt</div>
                  <p className="text-[var(--cadence-text-muted)]">
                    Move pointer across this card to feel dynamic pitch, yaw, and specular glass glare.
                  </p>
                </InteractiveGlassCard>
              </ScrollReveal>
              <ScrollReveal variant="flip-3d" delay={0.08}>
                <InteractiveGlassCard className="p-4 h-full space-y-1.5">
                  <div className="font-semibold">
                    <KineticText text="Character Hover Weight" mode="weight-hover" />
                  </div>
                  <p className="text-[var(--cadence-text-muted)]">
                    Hover the headline characters above to inspect kinetic typography spacing &amp; lift.
                  </p>
                </InteractiveGlassCard>
              </ScrollReveal>
              <ScrollReveal variant="clip-wipe" delay={0.14}>
                <InteractiveGlassCard className="p-4 h-full space-y-2">
                  <div className="font-semibold">Custom SVG &amp; Liquid Loaders</div>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <OmniaLoader variant="morph-logo" />
                    <OmniaLoader variant="liquid" />
                    <OmniaLoader variant="wave" />
                  </div>
                </InteractiveGlassCard>
              </ScrollReveal>
            </div>
          </ScrollLinkedParallax>
        </div>
      )}

      {tab === 'accessibility' && (
        <div className="glass-panel p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          <div className="space-y-2.5">
            <h3 className="font-semibold text-sm">Vision &amp; Readability</h3>
            {(
              [
                ['dyslexiaFont', 'Dyslexia-Friendly Typeface (Atkinson)'],
                ['reducedTransparency', 'Solid Surfaces (Reduced Transparency)'],
                ['readingMode', 'Distraction-Free Reading Mode'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={s[key]}
                  onChange={(e) => updateStudio({ [key]: e.target.checked })}
                  className="accent-[var(--cadence-accent)]"
                />
                <span>{label}</span>
              </label>
            ))}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                className="accent-[var(--cadence-accent)]"
              />
              <span>High-Contrast Borders</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="accent-[var(--cadence-accent)]"
              />
              <span>Reduced Motion (No Animations)</span>
            </label>
          </div>

          <div>
            <label className="block font-semibold text-sm mb-2">Color-Blindness Filter</label>
            <select
              value={s.colorBlindFilter}
              onChange={(e) => updateStudio({ colorBlindFilter: e.target.value as OmniaColorBlindFilter })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              <option value="none">None (Standard Spectrum)</option>
              <option value="protanopia">Protanopia Assist</option>
              <option value="deuteranopia">Deuteranopia Assist</option>
              <option value="tritanopia">Tritanopia Assist</option>
              <option value="achromatopsia">Monochrome (Achromatopsia)</option>
            </select>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-sm mb-2">Device Performance Mode</label>
              <select
                value={s.performanceMode}
                onChange={(e) =>
                  updateStudio({ performanceMode: e.target.value as 'balanced' | 'ultra' | 'battery' })
                }
                className="w-full px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="balanced">Balanced</option>
                <option value="ultra">Ultra High-DPI Canvas</option>
                <option value="battery">Battery Saver (Disable Ambient Canvas)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={s.lowBandwidthMode}
                onChange={(e) => updateStudio({ lowBandwidthMode: e.target.checked })}
                className="accent-[var(--cadence-accent)]"
              />
              <span>Low-Bandwidth Mode (Skip External Media)</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
