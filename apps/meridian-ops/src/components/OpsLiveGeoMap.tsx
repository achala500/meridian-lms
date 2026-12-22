import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { DISTRICTS, INTERNATIONAL_HUBS } from '@meridian/shared';
import { Globe, MapPin, Pause, Play } from 'lucide-react';
import { cn } from '@/components/OpsPrimitives';

const SL_PATH =
  'M108,24 C118,24 128,38 134,54 C144,72 162,92 178,118 C196,144 214,174 232,202 C250,232 262,262 256,298 C250,334 242,368 228,396 C210,420 184,442 156,448 C134,448 112,436 102,414 C92,388 80,356 76,324 C70,292 68,262 72,226 C74,190 78,156 84,126 C90,94 96,64 100,40 Z';

export function OpsLiveGeoMap({ districtCounts = {} }: { districtCounts?: Record<string, number> }) {
  const [mode, setMode] = useState<'WORLD' | 'SL'>('WORLD');
  const [paused, setPaused] = useState(false);
  const [tip, setTip] = useState<{ title: string; detail: string; metric: string } | null>(null);

  const world = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    const geo = feature(topo, topo.objects.countries);
    const projection = geoNaturalEarth1().scale(148).translate([400, 210]);
    const pathGen = geoPath(projection);
    return {
      features: geo.features.map((f, i) => ({ id: String(f.id ?? i), d: pathGen(f) || '', isLk: String(f.id) === '144' })),
      project: (lng: number, lat: number) => projection([lng, lat]) || [400, 210],
    };
  }, []);

  const colombo = world.project(79.8612, 6.9271);

  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            {!paused && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#76FB91] opacity-75" />}
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
          </span>
          <span className="text-sm font-semibold">Global &amp; Sri Lanka Hub Flow</span>
          <span className="ops-caption">{mode === 'WORLD' ? 'Google AI Studio-style geo view' : '25-district heatmap'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 font-mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? 'Paused' : 'Live'}
          </button>
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMode('WORLD')}
              className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium', mode === 'WORLD' ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]')}
            >
              <Globe className="h-3 w-3" /> World
            </button>
            <button
              type="button"
              onClick={() => setMode('SL')}
              className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium', mode === 'SL' ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]')}
            >
              <MapPin className="h-3 w-3" /> Sri Lanka
            </button>
          </div>
        </div>
      </div>

      <div className="relative h-[310px] w-full bg-[#F7F8FA] dark:bg-[#0A0D1A]">
        {mode === 'WORLD' ? (
          <svg viewBox="0 0 800 370" className="h-full w-full">
            {world.features.map((f) => (
              <path
                key={f.id}
                d={f.d}
                className={cn(
                  'stroke-[0.45]',
                  f.isLk
                    ? 'fill-[#76FB91] stroke-[#059669]'
                    : 'fill-slate-200 stroke-slate-300 dark:fill-[#1A2138] dark:stroke-[#2A3352]'
                )}
              />
            ))}
            {INTERNATIONAL_HUBS.map((hub) => {
              const [x, y] = world.project(hub.lng, hub.lat);
              const mx = (colombo[0] + x) / 2;
              const my = Math.min(colombo[1], y) - 42;
              return (
                <g key={hub.id}>
                  {hub.id !== 'sl-colombo' && (
                    <path
                      d={`M ${colombo[0]} ${colombo[1]} Q ${mx} ${my} ${x} ${y}`}
                      fill="none"
                      className={cn('stroke-neutral-900/45 dark:stroke-[#53F2C4]/55', !paused && 'animate-arc-flow')}
                      strokeWidth="1.5"
                    />
                  )}
                  {!paused && (
                    <circle cx={x} cy={y} r={7} className="animate-pulse-ring fill-none stroke-[#10B981] dark:stroke-[#53F2C4]" strokeWidth="1.4" />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={hub.id === 'sl-colombo' ? 6 : 4.2}
                    className="cursor-pointer fill-black stroke-[#76FB91] stroke-[1.7] dark:fill-[#53F2C4] dark:stroke-[#090B16]"
                    onMouseEnter={() => setTip({ title: hub.label, detail: hub.country, metric: `${hub.students.toLocaleString()} students` })}
                    onMouseLeave={() => setTip(null)}
                  />
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="flex h-full items-center justify-center">
            <svg viewBox="0 0 320 480" className="h-[295px] w-auto overflow-visible">
              <path d={SL_PATH} className="fill-white stroke-slate-300 dark:fill-[#171E35] dark:stroke-[#324066]" strokeWidth="2" />
              {DISTRICTS.map((d) => {
                const count = districtCounts[d.id] || 0;
                const fillClass = count >= 10 ? 'fill-[#D98A3C]' : count >= 3 ? 'fill-[#8F5C28]' : count > 0 ? 'fill-[#76FB91]' : 'fill-slate-300 dark:fill-[#334155]';
                return (
                  <g key={d.id}>
                    {!paused && count > 0 && (
                      <circle cx={d.svgX} cy={d.svgY} r={8} className="animate-pulse-ring fill-none stroke-[#D98A3C]" strokeWidth="1.4" />
                    )}
                    <circle
                      cx={d.svgX}
                      cy={d.svgY}
                      r={count >= 10 ? 7.5 : count > 0 ? 6 : 4.2}
                      className={cn('cursor-pointer stroke-white dark:stroke-[#090B16] stroke-[1.4]', fillClass)}
                      onMouseEnter={() => setTip({ title: `${d.name} District`, detail: `${d.provinceId} Province`, metric: `${count} registered students` })}
                      onMouseLeave={() => setTip(null)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {tip && (
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-xl border border-[var(--border)] bg-neutral-950/92 px-3.5 py-2 text-white shadow-xl">
            <div className="text-xs font-semibold">{tip.title}</div>
            <div className="text-[11px] text-neutral-300">{tip.detail}</div>
            <div className="mt-1 font-mono text-[11px] text-[#76FB91]">{tip.metric}</div>
          </div>
        )}
      </div>
    </div>
  );
}
