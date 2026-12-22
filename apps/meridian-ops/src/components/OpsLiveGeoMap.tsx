import React, { useMemo, useState } from 'react';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { DISTRICTS, INTERNATIONAL_HUBS, SRI_LANKA_GEO } from '@meridian/shared';
import { Globe, MapPin, Pause, Play } from 'lucide-react';
import { cn } from '@/components/OpsPrimitives';

const KEY_HUB_LABELS: Record<string, { dx: number; dy: number; align: 'start' | 'end' }> = {
  jaffna: { dx: 10, dy: 4, align: 'start' },
  anuradhapura: { dx: 9, dy: 3, align: 'start' },
  trincomalee: { dx: 9, dy: 3, align: 'start' },
  kandy: { dx: 9, dy: 3, align: 'start' },
  colombo: { dx: -10, dy: 4, align: 'end' },
  batticaloa: { dx: 9, dy: 3, align: 'start' },
  galle: { dx: -9, dy: 12, align: 'end' },
  hambantota: { dx: 8, dy: 11, align: 'start' },
};

export function OpsLiveGeoMap({ districtCounts = {} }: { districtCounts?: Record<string, number> }) {
  const [mode, setMode] = useState<'SL' | 'WORLD'>('SL');
  const [paused, setPaused] = useState(false);
  const [tip, setTip] = useState<{ title: string; detail: string; metric: string } | null>(null);

  const slMap = useMemo(() => {
    const projection = geoMercator().fitExtent([[34, 24], [286, 456]], SRI_LANKA_GEO);
    const pathGen = geoPath(projection);
    const project = (lng: number, lat: number): [number, number] => projection([lng, lat]) || [160, 240];
    return {
      outlineD: pathGen(SRI_LANKA_GEO) || '',
      project,
      colombo: project(79.8612, 6.9271),
    };
  }, []);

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
          <span className="ops-caption">{mode === 'WORLD' ? 'Global learner hubs' : '25-district heatmap'}</span>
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
              onClick={() => setMode('SL')}
              className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium', mode === 'SL' ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]')}
            >
              <MapPin className="h-3 w-3" /> Sri Lanka
            </button>
            <button
              type="button"
              onClick={() => setMode('WORLD')}
              className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium', mode === 'WORLD' ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]')}
            >
              <Globe className="h-3 w-3" /> World
            </button>
          </div>
        </div>
      </div>

      <div className="relative h-[340px] w-full bg-[#F1F5F9] dark:bg-[#0A0D1A]">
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
          <div className="flex h-full items-center justify-center px-4">
            <svg viewBox="0 0 320 480" className="h-[325px] w-auto overflow-visible" role="img" aria-label="Accurate Sri Lanka 25-district heatmap">
              <defs>
                <radialGradient id="opsSlGlow" cx="50%" cy="52%" r="54%">
                  <stop offset="0%" stopColor="#53F2C4" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#53F2C4" stopOpacity="0" />
                </radialGradient>
                <pattern id="opsSlGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" className="stroke-slate-300/40 dark:stroke-[#1E2A45]" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect x="-80" y="0" width="480" height="480" fill="url(#opsSlGrid)" />
              <circle cx="160" cy="250" r="165" fill="url(#opsSlGlow)" />
              <path
                d={slMap.outlineD}
                className="fill-white stroke-[#0F766E]/65 dark:fill-[#162038] dark:stroke-[#53F2C4]/70"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {['jaffna', 'kandy', 'galle', 'batticaloa', 'anuradhapura', 'trincomalee'].map((targetId) => {
                const d = DISTRICTS.find((x) => x.id === targetId);
                if (!d) return null;
                const [tx, ty] = slMap.project(d.lng, d.lat);
                const [cx, cy] = slMap.colombo;
                return (
                  <path
                    key={targetId}
                    d={`M ${cx} ${cy} Q ${(cx + tx) / 2 - 12} ${(cy + ty) / 2 - 12} ${tx} ${ty}`}
                    fill="none"
                    className={cn('stroke-neutral-900/35 dark:stroke-[#53F2C4]/45', !paused && 'animate-arc-flow')}
                    strokeWidth="1.3"
                  />
                );
              })}
              {DISTRICTS.map((d) => {
                const [px, py] = slMap.project(d.lng, d.lat);
                const count = districtCounts[d.id] || 0;
                const isColombo = d.id === 'colombo';
                const fillClass = isColombo
                  ? 'fill-[#D98A3C]'
                  : count >= 10
                  ? 'fill-[#D98A3C]'
                  : count >= 3
                  ? 'fill-[#8F5C28]'
                  : count > 0
                  ? 'fill-[#76FB91] dark:fill-[#53F2C4]'
                  : 'fill-slate-400 dark:fill-slate-500';
                const labelCfg = KEY_HUB_LABELS[d.id];
                return (
                  <g key={d.id}>
                    {!paused && (isColombo || count > 0) && (
                      <circle cx={px} cy={py} r={8.5} className="animate-pulse-ring fill-none stroke-[#D98A3C]" strokeWidth="1.4" />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={isColombo ? 6.8 : count >= 10 ? 6.5 : count > 0 ? 5.5 : 3.8}
                      className={cn('cursor-pointer stroke-white dark:stroke-[#090B16] stroke-[1.5]', fillClass)}
                      onMouseEnter={() => setTip({ title: `${d.name} District`, detail: `${d.provinceId} Province`, metric: `${count} registered students` })}
                      onMouseLeave={() => setTip(null)}
                    />
                    {labelCfg && (
                      <text
                        x={px + labelCfg.dx}
                        y={py + labelCfg.dy}
                        textAnchor={labelCfg.align}
                        className="pointer-events-none fill-slate-700 dark:fill-slate-200 font-mono text-[9px] font-semibold"
                      >
                        {d.name}
                      </text>
                    )}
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
