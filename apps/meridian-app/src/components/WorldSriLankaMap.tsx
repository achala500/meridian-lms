import React, { useMemo, useState } from 'react';
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { DISTRICTS, INTERNATIONAL_HUBS, SRI_LANKA_GEO, type ExamCenter } from '@meridian/shared';
import { cn } from '@/lib/utils';
import { Globe, MapPin, Pause, Play } from 'lucide-react';

const KEY_HUB_LABELS: Record<string, { dx: number; dy: number; align: 'start' | 'end' | 'middle' }> = {
  jaffna: { dx: 10, dy: 4, align: 'start' },
  anuradhapura: { dx: 9, dy: 3, align: 'start' },
  trincomalee: { dx: 9, dy: 3, align: 'start' },
  kandy: { dx: 9, dy: 3, align: 'start' },
  colombo: { dx: -10, dy: 4, align: 'end' },
  batticaloa: { dx: 9, dy: 3, align: 'start' },
  galle: { dx: -9, dy: 12, align: 'end' },
  hambantota: { dx: 8, dy: 11, align: 'start' },
};

export function WorldSriLankaMap({
  centers,
  selectedCenterId,
  onSelectCenter,
  className,
}: {
  centers: ExamCenter[];
  selectedCenterId?: string;
  onSelectCenter?: (center: ExamCenter) => void;
  className?: string;
}) {
  const [mode, setMode] = useState<'SL' | 'WORLD'>('SL');
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState<{ title: string; subtitle: string; stat: string } | null>(null);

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

  const worldPaths = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    const geo = feature(topo, topo.objects.countries);
    const projection = geoNaturalEarth1().scale(148).translate([400, 215]);
    const pathGen = geoPath(projection);
    return {
      countries: geo.features.map((f, i) => ({
        id: String(f.id ?? i),
        d: pathGen(f) || '',
        isLk: String(f.id) === '144',
      })),
      project: (lng: number, lat: number) => projection([lng, lat]) || [400, 215],
    };
  }, []);

  const colomboWorld = worldPaths.project(79.8612, 6.9271);

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2.5 w-2.5 relative">
            {!paused && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#76FB91] opacity-75" />}
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
          </span>
          <span className="text-sm font-semibold">{mode === 'SL' ? 'Sri Lanka Exam Network' : 'Global Student Reach'}</span>
          <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
            {mode === 'SL' ? `${centers.length} centers · 25 districts` : `${INTERNATIONAL_HUBS.length} active hubs`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border)] px-3 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? 'Resume' : 'Live'}
          </button>
          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('SL')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition',
                mode === 'SL' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
              )}
            >
              <MapPin className="h-3 w-3" /> Sri Lanka
            </button>
            <button
              type="button"
              onClick={() => setMode('WORLD')}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition',
                mode === 'WORLD' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
              )}
            >
              <Globe className="h-3 w-3" /> World
            </button>
          </div>
        </div>
      </div>

      <div className="relative h-[380px] w-full bg-[#F1F5F9] dark:bg-[#0B0F1E]">
        {mode === 'SL' ? (
          <div className="flex h-full items-center justify-center px-4">
            <svg viewBox="0 0 320 480" className="h-full max-h-[365px] w-auto overflow-visible" role="img" aria-label="Accurate map of Sri Lanka showing 25 exam districts">
              <defs>
                <radialGradient id="slGlow" cx="50%" cy="52%" r="54%">
                  <stop offset="0%" stopColor="#76FB91" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#76FB91" stopOpacity="0" />
                </radialGradient>
                <pattern id="slGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" className="stroke-slate-300/45 dark:stroke-[#1E2A45]" strokeWidth="0.6" />
                </pattern>
                <filter id="slShadow" x="-15%" y="-10%" width="130%" height="125%">
                  <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0F172A" floodOpacity="0.14" />
                </filter>
              </defs>

              <rect x="-80" y="0" width="480" height="480" fill="url(#slGrid)" />
              <circle cx="160" cy="250" r="165" fill="url(#slGlow)" />

              {/* Real Natural Earth 1:10m Sri Lanka coastline (includes Jaffna Peninsula & islands) */}
              <path
                d={slMap.outlineD}
                filter="url(#slShadow)"
                className="fill-white stroke-[#0F766E]/65 dark:fill-[#152039] dark:stroke-[#53F2C4]/65"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />

              {/* Animated hub arcs radiating from real Colombo coordinate */}
              {['jaffna', 'kandy', 'galle', 'batticaloa', 'anuradhapura', 'trincomalee', 'kurunegala', 'badulla'].map((targetId) => {
                const d = DISTRICTS.find((x) => x.id === targetId);
                if (!d) return null;
                const [tx, ty] = slMap.project(d.lng, d.lat);
                const [cx, cy] = slMap.colombo;
                const mx = (cx + tx) / 2 - (tx > cx ? 12 : -10);
                const my = (cy + ty) / 2 - 14;
                return (
                  <path
                    key={targetId}
                    d={`M ${cx} ${cy} Q ${mx} ${my} ${tx} ${ty}`}
                    fill="none"
                    className={cn('stroke-[#2563EB]/50 dark:stroke-[#53F2C4]/55', !paused && 'animate-arc-flow')}
                    strokeWidth="1.4"
                  />
                );
              })}

              {DISTRICTS.map((district) => {
                const [px, py] = slMap.project(district.lng, district.lat);
                const matching = centers.filter((c) => c.districtId === district.id);
                const count = matching.length;
                const isColombo = district.id === 'colombo';
                const isSelected = matching.some((c) => c.id === selectedCenterId);
                const radius = isColombo ? 6.5 : count >= 3 ? 5.5 : count >= 1 ? 4.4 : 3.2;
                const labelCfg = KEY_HUB_LABELS[district.id];
                return (
                  <g
                    key={district.id}
                    className="cursor-pointer"
                    onMouseEnter={() =>
                      setHovered({
                        title: `${district.name} District`,
                        subtitle: matching[0]?.name || 'Online coverage active',
                        stat: `${count} physical ${count === 1 ? 'center' : 'centers'}`,
                      })
                    }
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => matching[0] && onSelectCenter?.(matching[0])}
                  >
                    {!paused && (isColombo || count >= 3) && (
                      <circle
                        cx={px}
                        cy={py}
                        r={radius + 4}
                        className={cn(
                          'animate-pulse-ring fill-none',
                          isColombo ? 'stroke-[#D97706]' : 'stroke-[#10B981] dark:stroke-[#53F2C4]'
                        )}
                        strokeWidth="1.6"
                      />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={isSelected ? radius + 2 : radius}
                      className={cn(
                        'transition-all',
                        isSelected || isColombo
                          ? 'fill-[#D97706] stroke-white dark:stroke-[#0B0F1E] stroke-[1.8]'
                          : count > 0
                          ? 'fill-neutral-900 stroke-[#76FB91] stroke-[1.6] dark:fill-[#53F2C4] dark:stroke-[#0B0F1E]'
                          : 'fill-slate-400 dark:fill-slate-500'
                      )}
                    />
                    {labelCfg && (
                      <text
                        x={px + labelCfg.dx}
                        y={py + labelCfg.dy}
                        textAnchor={labelCfg.align}
                        className="pointer-events-none fill-slate-700 dark:fill-slate-200 font-mono text-[9px] font-semibold"
                        style={{ paintOrder: 'stroke', strokeWidth: 3 }}
                      >
                        {district.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <svg viewBox="0 0 800 380" className="h-full w-full">
            {worldPaths.countries.map((c) => (
              <path
                key={c.id}
                d={c.d}
                className={cn(
                  'transition-colors stroke-[0.5]',
                  c.isLk
                    ? 'fill-[#76FB91] stroke-[#059669]'
                    : 'fill-slate-200/85 stroke-slate-300 dark:fill-[#1A223A] dark:stroke-[#2A3554]'
                )}
              />
            ))}
            {INTERNATIONAL_HUBS.map((hub) => {
              const [x, y] = worldPaths.project(hub.lng, hub.lat);
              const mx = (colomboWorld[0] + x) / 2;
              const my = Math.min(colomboWorld[1], y) - 42;
              return (
                <g key={hub.id}>
                  {hub.id !== 'sl-colombo' && (
                    <path
                      d={`M ${colomboWorld[0]} ${colomboWorld[1]} Q ${mx} ${my} ${x} ${y}`}
                      fill="none"
                      className={cn('stroke-[#2563EB]/60 dark:stroke-[#53F2C4]/60', !paused && 'animate-arc-flow')}
                      strokeWidth="1.6"
                    />
                  )}
                  {!paused && (
                    <circle
                      cx={x}
                      cy={y}
                      r={7}
                      className="animate-pulse-ring fill-none stroke-[#10B981] dark:stroke-[#53F2C4]"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={hub.id === 'sl-colombo' ? 6 : 4.2}
                    className="cursor-pointer fill-neutral-900 stroke-[#76FB91] stroke-[1.6] dark:fill-[#53F2C4] dark:stroke-[#090B16]"
                    onMouseEnter={() =>
                      setHovered({
                        title: hub.label,
                        subtitle: hub.country,
                        stat: `${hub.students.toLocaleString()} active learners`,
                      })
                    }
                    onMouseLeave={() => setHovered(null)}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {hovered && (
          <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl border border-[var(--border)] bg-neutral-950/92 px-3.5 py-2.5 text-white shadow-lg">
            <div className="text-xs font-semibold">{hovered.title}</div>
            <div className="text-[11px] text-neutral-300">{hovered.subtitle}</div>
            <div className="mt-1 font-mono text-[11px] text-[#76FB91] tabular-nums">{hovered.stat}</div>
          </div>
        )}
      </div>
    </div>
  );
}
