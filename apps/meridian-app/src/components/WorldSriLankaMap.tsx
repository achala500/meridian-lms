import React, { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas from 'world-atlas/countries-110m.json';
import { DISTRICTS, INTERNATIONAL_HUBS, type ExamCenter } from '@meridian/shared';
import { cn } from '@/lib/utils';
import { Globe, MapPin, Pause, Play } from 'lucide-react';

// Accurate simplified coastline polygon of Sri Lanka in our 320x480 SVG coordinate space
const SRI_LANKA_PATH =
  'M108,24 C118,24 128,38 134,54 C144,72 162,92 178,118 C196,144 214,174 232,202 C250,232 262,262 256,298 C250,334 242,368 228,396 C210,420 184,442 156,448 C134,448 112,436 102,414 C92,388 80,356 76,324 C70,292 68,262 72,226 C74,190 78,156 84,126 C90,94 96,64 100,40 Z';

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

      <div className="relative h-[340px] w-full bg-[#F8FAFC] dark:bg-[#0B0F1E]">
        {mode === 'SL' ? (
          <div className="flex h-full items-center justify-center px-4">
            <svg viewBox="0 0 320 480" className="h-full max-h-[325px] w-auto overflow-visible">
              <defs>
                <radialGradient id="slGlow" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#76FB91" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#76FB91" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="155" cy="250" r="145" fill="url(#slGlow)" />
              <path
                d={SRI_LANKA_PATH}
                className="fill-white stroke-slate-300 dark:fill-[#161D33] dark:stroke-[#2D3A5C]"
                strokeWidth="2"
              />
              {/* Animated hub arcs radiating from Colombo */}
              {['jaffna', 'kandy', 'galle', 'batticaloa', 'anuradhapura', 'kurunegala', 'badulla'].map((targetId) => {
                const d = DISTRICTS.find((x) => x.id === targetId);
                if (!d) return null;
                return (
                  <path
                    key={targetId}
                    d={`M 84 338 Q ${(84 + d.svgX) / 2 - 14} ${(338 + d.svgY) / 2 - 18} ${d.svgX} ${d.svgY}`}
                    fill="none"
                    className={cn('stroke-[#2563EB]/45 dark:stroke-[#53F2C4]/50', !paused && 'animate-arc-flow')}
                    strokeWidth="1.5"
                  />
                );
              })}

              {DISTRICTS.map((district) => {
                const matching = centers.filter((c) => c.districtId === district.id);
                const count = matching.length;
                const isSelected = matching.some((c) => c.id === selectedCenterId);
                const radius = count >= 4 ? 7 : count >= 2 ? 5.5 : 4;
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
                    {!paused && count >= 2 && (
                      <circle
                        cx={district.svgX}
                        cy={district.svgY}
                        r={radius + 3}
                        className="animate-pulse-ring fill-none stroke-[#10B981] dark:stroke-[#53F2C4]"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={district.svgX}
                      cy={district.svgY}
                      r={isSelected ? radius + 2.5 : radius}
                      className={cn(
                        'transition-all',
                        isSelected
                          ? 'fill-[#D97706] stroke-white stroke-2'
                          : count > 0
                          ? 'fill-neutral-900 stroke-[#76FB91] stroke-[1.8] dark:fill-[#53F2C4] dark:stroke-[#090B16]'
                          : 'fill-slate-300 dark:fill-slate-600'
                      )}
                    />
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
