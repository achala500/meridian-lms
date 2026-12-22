import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  IdCard,
  MapPin,
  Moon,
  Phone,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sun,
  XCircle,
} from 'lucide-react';
import {
  CURRICULA,
  PROVINCES,
  SUBJECTS,
  TODAY_DAY_CODE,
  t,
  type CurriculumId,
  type DayCode,
  type ExamCenter,
} from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { WorldSriLankaMap } from '@/components/WorldSriLankaMap';
import { MeridianLogo } from '@/components/AppShell';
import { cn, formatLkr } from '@/lib/utils';

const DAY_CODES: DayCode[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function LandingPage() {
  const { bootstrap, locale, setLocale, theme, toggleTheme, login, user, authFallbackUrl } = useApp();
  const [curriculum, setCurriculum] = useState<CurriculumId>('SL_AL');
  const [selectedCenter, setSelectedCenter] = useState<ExamCenter | null>(bootstrap.centers[0] || null);

  // Demo 5-choice MCQ state
  const [demoAnswers, setDemoAnswers] = useState<Record<string, number>>({});
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  // papercentres.ap.lk-style directory filters
  const [centerQuery, setCenterQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [dayFilter, setDayFilter] = useState<'ALL' | DayCode>('ALL');

  const visibleDemoMcqs = useMemo(() => bootstrap.demoMcqs.slice(0, 3), [bootstrap.demoMcqs]);

  const demoScore = useMemo(() => {
    let correct = 0;
    for (const q of visibleDemoMcqs) {
      if (demoAnswers[q.id] === q.correctIndex) correct += 1;
    }
    return correct;
  }, [visibleDemoMcqs, demoAnswers]);

  const filteredCenters = useMemo(() => {
    const q = centerQuery.trim().toLowerCase();
    return bootstrap.centers.filter((c) => {
      if (provinceFilter !== 'ALL' && c.provinceId !== provinceFilter) return false;
      if (dayFilter !== 'ALL' && !c.openDays.includes(dayFilter)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.districtId.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [bootstrap.centers, centerQuery, provinceFilter, dayFilter]);

  const subjectsForCurriculum = useMemo(
    () => SUBJECTS.filter((s) => s.curriculum === curriculum),
    [curriculum]
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Floating pill top navbar (Apple + eWings + Synetica style) */}
      <header className="sticky top-0 z-40 px-4 pt-3 pb-2">
        <div className="mx-auto max-w-[1280px] rounded-full border border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md shadow-soft px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <MeridianLogo />
          <nav className="hidden md:flex items-center gap-1 text-xs font-medium">
            <a href="#demo-paper" className="rounded-full px-3 py-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]">Sample Paper</a>
            <a href="#courses" className="rounded-full px-3 py-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]">Subjects</a>
            <a href="#centers" className="rounded-full px-3 py-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]">Centers</a>
            <Link to="/forms" className="rounded-full px-3 py-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]">Forms</Link>
            <Link to="/dashboard" className="rounded-full px-3 py-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]">Dashboard</Link>
          </nav>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={cn('rounded-full px-2.5 py-1 font-medium', locale === 'en' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]')}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('si')}
                className={cn('rounded-full px-2.5 py-1 font-medium', locale === 'si' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]')}
              >
                සිං
              </button>
            </div>
            <Button variant="outline" size="icon" onClick={toggleTheme} aria-label="Toggle theme" className="h-8 w-8">
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>
            {user ? (
              <Link to="/dashboard">
                <Button variant="dark" size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <Button variant="dark" size="sm" onClick={login}>{t(locale, 'nav_sign_in')}</Button>
            )}
          </div>
        </div>
      </header>

      {authFallbackUrl && (
        <div className="mx-auto max-w-[1280px] px-4 mt-2">
          <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/15 px-4 py-2 text-xs text-center">
            Popup blocked inside preview.{' '}
            <a href={authFallbackUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              Open in Browser to Sign In
            </a>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="mx-auto max-w-[1280px] px-4 pt-10 pb-14 lg:pt-14">
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 synetica-aurora rounded-3xl border border-[var(--border)] p-8 sm:p-11 flex flex-col justify-between shadow-soft"
          >
            <div>
              <Badge tone="mint" className="mb-5">
                <Clock className="h-3 w-3" /> {t(locale, 'hero_badge')}
              </Badge>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.06] tracking-[-0.03em]">
                {t(locale, 'hero_title')}
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg text-[var(--ink-muted)] leading-relaxed">
                {t(locale, 'hero_sub')}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/dashboard">
                <Button variant="dark" size="lg">
                  {t(locale, 'cta_start')} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#demo-paper">
                <Button variant="outline" size="lg">
                  <FileText className="h-4 w-4" /> {t(locale, 'cta_try_demo')}
                </Button>
              </a>
              <a
                href="/docs/Meridian_Academy_Documentation.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] px-2"
              >
                PDF Guide <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>

          {/* Right Quick Summary Bento */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1"
          >
            <Card className="p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Island-Wide Network</span>
                <MapPin className="h-4 w-4 text-[#2563EB] dark:text-[#53F2C4]" />
              </div>
              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-display text-4xl font-semibold tabular-nums">{bootstrap.centers.length}</span>
                <span className="text-sm text-[var(--ink-muted)]">exam centers across 25 districts</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border)] text-xs">
                <div>
                  <div className="font-mono font-semibold tabular-nums">9</div>
                  <div className="text-[var(--ink-muted)]">Provinces</div>
                </div>
                <div>
                  <div className="font-mono font-semibold tabular-nums">4</div>
                  <div className="text-[var(--ink-muted)]">Paper modes</div>
                </div>
                <div>
                  <div className="font-mono font-semibold tabular-nums">100%</div>
                  <div className="text-[var(--ink-muted)]">Human-marked</div>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Card className="p-5 flex flex-col justify-between">
                <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-[#53F2C4]" />
                <div className="mt-4">
                  <div className="text-sm font-semibold">NIC-Locked Papers</div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">Stamped with your Student ID on every page.</p>
                </div>
              </Card>
              <Card className="p-5 flex flex-col justify-between">
                <IdCard className="h-5 w-5 text-[#2563EB] dark:text-[#D98A3C]" />
                <div className="mt-4">
                  <div className="text-sm font-semibold">Signed QR Pass</div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">Works offline at every exam hall door.</p>
                </div>
              </Card>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Interactive 5-Choice Demo MCQ Paper (eWings-style interactive proof) */}
      <section id="demo-paper" className="mx-auto max-w-[1280px] px-4 py-10">
        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border)]">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Interactive Preview</span>
              <h2 className="mt-1 font-display text-2xl font-semibold">{t(locale, 'demo_title')}</h2>
              <p className="text-sm text-[var(--ink-muted)]">Pick options 1 to 5 just like a real Sri Lankan A/L Part I sheet.</p>
            </div>
            <div className="flex items-center gap-3">
              {demoSubmitted && (
                <Badge tone={demoScore === visibleDemoMcqs.length ? 'mint' : demoScore >= 2 ? 'amber' : 'red'} className="text-sm px-3.5 py-1">
                  Score: {demoScore} / {visibleDemoMcqs.length}
                </Badge>
              )}
              {demoSubmitted ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDemoAnswers({});
                    setDemoSubmitted(false);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {t(locale, 'demo_retry')}
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={() => setDemoSubmitted(true)}>
                  {t(locale, 'demo_submit')}
                </Button>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleDemoMcqs.map((q) => {
              const picked = demoAnswers[q.id];
              const isRight = demoSubmitted && picked === q.correctIndex;
              return (
                <div key={q.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">Q{q.number}</span>
                      {demoSubmitted &&
                        (isRight ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        ))}
                    </div>
                    <p className="text-sm font-medium leading-snug">
                      {locale === 'si' && q.promptSi ? q.promptSi : q.prompt}
                    </p>
                    <div className="mt-4 space-y-2">
                      {q.options.map((opt, idx) => {
                        const selected = picked === idx;
                        const correctChoice = demoSubmitted && q.correctIndex === idx;
                        const wrongPicked = demoSubmitted && selected && idx !== q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={demoSubmitted}
                            onClick={() => setDemoAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                            className={cn(
                              'w-full flex items-center gap-3 rounded-xl border px-3 py-2 text-left text-xs transition',
                              correctChoice
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 font-semibold'
                                : wrongPicked
                                ? 'border-red-500 bg-red-50 dark:bg-red-500/15'
                                : selected
                                ? 'border-black bg-black text-white dark:border-[#53F2C4] dark:bg-[#53F2C4] dark:text-[#071916]'
                                : 'border-[var(--border)] bg-[var(--surface)] hover:border-slate-400'
                            )}
                          >
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[10px]">
                              {idx + 1}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {demoSubmitted && q.explanation && (
                    <p className="mt-3 pt-3 border-t border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      {/* Curriculum & Subjects Switcher */}
      <section id="courses" className="mx-auto max-w-[1280px] px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Curricula</span>
            <h2 className="mt-1 font-display text-3xl font-semibold">Pick your track</h2>
          </div>
          <div className="inline-flex flex-wrap rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 gap-1">
            {CURRICULA.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCurriculum(c.id)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-xs font-medium transition',
                  curriculum === c.id ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                )}
              >
                {c.short}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {subjectsForCurriculum.map((sub) => (
            <Link key={sub.id} to={`/courses?subject=${sub.id}`}>
              <Card className="p-5 h-full hover:border-slate-400 dark:hover:border-[#53F2C4]/60 transition group">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-muted)]">
                    {sub.code}
                  </span>
                  <BookOpen className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--ink)]" />
                </div>
                <div className="mt-4 font-display text-lg font-semibold">
                  {locale === 'si' ? sub.nameSi : sub.name}
                </div>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">Theory, revision, papers &amp; full rankings</p>
              </Card>
            </Link>
          ))}
        </div>

        {bootstrap.courses.length > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {bootstrap.courses.slice(0, 3).map((crs) => (
              <Link key={crs.id} to={`/courses/${crs.id}`}>
                <Card className="p-5 h-full hover:border-[#2563EB] transition">
                  <div className="flex items-center justify-between">
                    <Badge tone={crs.isFree ? 'mint' : 'blue'}>{crs.classType}</Badge>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">{crs.batchYear}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-base">{locale === 'si' && crs.titleSi ? crs.titleSi : crs.title}</h3>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] line-clamp-2">{crs.summary}</p>
                  <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                    <span className="font-medium">{crs.teacherName}</span>
                    <span className="font-mono font-semibold">{crs.isFree ? 'Free' : `${formatLkr(crs.monthlyFeeLkr)}/mo`}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Animated Map + papercentres.ap.lk-style Exam Centers Directory */}
      <section id="centers" className="mx-auto max-w-[1280px] px-4 py-10">
        <div className="mb-6">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">All 9 Provinces · 25 Districts</span>
          <h2 className="mt-1 font-display text-3xl font-semibold">{t(locale, 'centers_title')}</h2>
          <p className="text-sm text-[var(--ink-muted)]">{t(locale, 'centers_sub')}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <WorldSriLankaMap
              centers={bootstrap.centers}
              selectedCenterId={selectedCenter?.id}
              onSelectCenter={(c) => setSelectedCenter(c)}
            />
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            <Card className="p-4 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[var(--ink-muted)] absolute left-3.5 top-3" />
                  <Input
                    placeholder="Search center, city, or code (e.g. Kandy, c001)..."
                    value={centerQuery}
                    onChange={(e) => setCenterQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs font-medium"
                >
                  <option value="ALL">All Provinces</option>
                  {PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDayFilter('ALL')}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium border transition',
                    dayFilter === 'ALL' ? 'bg-black text-white border-black dark:bg-[#53F2C4] dark:text-[#071916]' : 'border-[var(--border)] text-[var(--ink-muted)]'
                  )}
                >
                  {t(locale, 'centers_all_days')}
                </button>
                {DAY_CODES.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setDayFilter(day)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-medium border transition inline-flex items-center gap-1',
                      dayFilter === day ? 'bg-black text-white border-black dark:bg-[#53F2C4] dark:text-[#071916]' : 'border-[var(--border)] text-[var(--ink-muted)]'
                    )}
                  >
                    {day}
                    {day === TODAY_DAY_CODE && <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />}
                  </button>
                ))}
                <span className="ml-auto font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {filteredCenters.length} shown
                </span>
              </div>
            </Card>

            <div className="grid gap-3 sm:grid-cols-2 max-h-[360px] overflow-y-auto pr-1">
              {filteredCenters.slice(0, 12).map((c) => {
                const openToday = c.openDays.includes(TODAY_DAY_CODE);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCenter(c)}
                    className={cn(
                      'text-left rounded-2xl border p-4 bg-[var(--surface)] transition',
                      selectedCenter?.id === c.id ? 'border-[#2563EB] dark:border-[#53F2C4]' : 'border-[var(--border)] hover:border-slate-400'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">{c.id} · {c.city}</span>
                        <div className="text-sm font-semibold mt-0.5">{c.name}</div>
                      </div>
                      {openToday && <Badge tone="amber">{t(locale, 'centers_today')}</Badge>}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {c.slots.slice(0, 2).map((s) => (
                        <span key={s} className="font-mono text-[10px] rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[var(--ink-muted)]">{s}</span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>
                      <a
                        href={c.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="ml-auto inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-[#53F2C4] hover:underline"
                      >
                        Maps <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="mt-14 border-t border-[var(--border)] bg-[var(--surface)] py-10 px-4">
        <div className="mx-auto max-w-[1280px] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
          <div className="flex items-center gap-3">
            <GraduationCap className="h-4 w-4 text-[var(--ink)]" />
            <span className="font-semibold text-[var(--ink)]">Meridian Academy</span>
            <span>Island-wide classes, exam halls &amp; verified passes.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/public-papers" className="hover:text-[var(--ink)]">Free Public Papers</Link>
            <Link to="/forms" className="hover:text-[var(--ink)]">Forms</Link>
            <Link to="/id-card" className="hover:text-[var(--ink)]">Verification Center</Link>
            <a href="https://t.me" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">
              <Send className="h-3 w-3" /> Telegram
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
