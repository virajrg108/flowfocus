import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import type { FocusSession } from '../types';
import {
  formatDurationSummary,
  formatShortDate,
  startOfDay,
  startOfMonth,
  startOfWeekSunday,
  toDateKey,
} from '../utils/time';

type PeriodMode = 'day' | 'week' | 'month';

interface StatisticsViewProps {
  sessions: FocusSession[];
}

interface DayFloatingSegment {
  hour: number;
  startMin: number;
  endMin: number;
  taskName: string;
  durationSeconds: number;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({ sessions }) => {
  const [period, setPeriod] = useState<PeriodMode>('day');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  const navigatePeriod = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (period === 'day') next.setDate(next.getDate() + dir);
    else if (period === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCursorDate(next);
  };

  const jumpToToday = () => setCursorDate(new Date());

  // Compute period range [rangeStart, rangeEnd)
  const { rangeStart, rangeEnd, rangeLabel } = useMemo(() => {
    if (period === 'day') {
      const s = startOfDay(cursorDate);
      const e = new Date(s);
      e.setDate(e.getDate() + 1);
      return { rangeStart: s, rangeEnd: e, rangeLabel: formatShortDate(s) };
    }
    if (period === 'week') {
      const s = startOfWeekSunday(cursorDate);
      const e = new Date(s);
      e.setDate(e.getDate() + 7);
      const displayEnd = new Date(e);
      displayEnd.setDate(displayEnd.getDate() - 1);
      return {
        rangeStart: s,
        rangeEnd: e,
        rangeLabel: `${formatShortDate(s)} - ${formatShortDate(displayEnd)}`,
      };
    }
    const s = startOfMonth(cursorDate);
    const e = new Date(s.getFullYear(), s.getMonth() + 1, 1);
    const label = s.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    return { rangeStart: s, rangeEnd: e, rangeLabel: label };
  }, [period, cursorDate]);

  // Filter sessions overlapping [rangeStart, rangeEnd)
  const periodSessions = useMemo(() => {
    const sMs = rangeStart.getTime();
    const eMs = rangeEnd.getTime();
    return sessions.filter((sess) => sess.endTime > sMs && sess.startTime < eMs);
  }, [sessions, rangeStart, rangeEnd]);

  // Summary metrics
  const { totalSeconds, longestSeconds, taskBreakdown } = useMemo(() => {
    let total = 0;
    let longest = 0;
    const byTask = new Map<string, number>();

    for (const s of periodSessions) {
      total += s.durationSeconds;
      if (s.durationSeconds > longest) longest = s.durationSeconds;
      const name = s.taskName || 'General Focus';
      byTask.set(name, (byTask.get(name) ?? 0) + s.durationSeconds);
    }

    const breakdown = Array.from(byTask.entries())
      .map(([taskName, seconds]) => ({ taskName, seconds }))
      .sort((a, b) => b.seconds - a.seconds);

    return { totalSeconds: total, longestSeconds: longest, taskBreakdown: breakdown };
  }, [periodSessions]);

  // Day view hourly floating segments
  const daySegments = useMemo<DayFloatingSegment[]>(() => {
    if (period !== 'day') return [];
    const dayStartMs = rangeStart.getTime();
    const dayEndMs = rangeEnd.getTime();
    const segments: DayFloatingSegment[] = [];

    for (const s of periodSessions) {
      const clampedStart = Math.max(s.startTime, dayStartMs);
      const clampedEnd = Math.min(s.endTime, dayEndMs);
      let cursor = clampedStart;

      while (cursor < clampedEnd) {
        const d = new Date(cursor);
        const hour = d.getHours();
        const nextHour = new Date(d);
        nextHour.setHours(hour + 1, 0, 0, 0);
        const segEnd = Math.min(clampedEnd, nextHour.getTime());

        const startMin = (cursor - new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).getTime()) / 60000;
        const endMin = (segEnd - new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).getTime()) / 60000;

        if (endMin > startMin) {
          segments.push({
            hour,
            startMin,
            endMin: Math.min(60, endMin),
            taskName: s.taskName || 'General Focus',
            durationSeconds: Math.round((segEnd - cursor) / 1000),
          });
        }
        cursor = segEnd;
      }
    }
    return segments;
  }, [period, periodSessions, rangeStart, rangeEnd]);

  // Week / Month daily bars
  const dailyBars = useMemo(() => {
    if (period === 'day') return [];
    const daysCount =
      period === 'week'
        ? 7
        : Math.round((rangeEnd.getTime() - rangeStart.getTime()) / 86400000);

    const totals = new Array<number>(daysCount).fill(0);
    const labels: string[] = [];
    const weekNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < daysCount; i++) {
      const d = new Date(rangeStart);
      d.setDate(d.getDate() + i);
      labels.push(period === 'week' ? weekNames[d.getDay()] : String(d.getDate()));
    }

    for (const s of periodSessions) {
      const sDate = startOfDay(new Date(s.startTime));
      const idx = Math.round((sDate.getTime() - rangeStart.getTime()) / 86400000);
      if (idx >= 0 && idx < daysCount) {
        totals[idx] += s.durationSeconds / 3600; // hours
      }
    }

    const maxHours = Math.max(3, Math.ceil(Math.max(...totals, 0)));
    return { totals, labels, maxHours };
  }, [period, periodSessions, rangeStart, rangeEnd]);

  // Yearly Heatmap & Streaks
  const { heatmapWeeks, monthMarkers, longestStreak, currentStreak } = useMemo(() => {
    const dailySeconds = new Map<string, number>();
    for (const s of sessions) {
      const key = toDateKey(new Date(s.startTime));
      dailySeconds.set(key, (dailySeconds.get(key) ?? 0) + s.durationSeconds);
    }

    // Streaks
    const activeKeys = Array.from(dailySeconds.entries())
      .filter(([, sec]) => sec > 0)
      .map(([k]) => k)
      .sort();

    let longest = 0;
    let run = 0;
    let prevDate: Date | null = null;
    for (const k of activeKeys) {
      const d = new Date(`${k}T00:00:00`);
      if (prevDate && Math.round((d.getTime() - prevDate.getTime()) / 86400000) === 1) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longest) longest = run;
      prevDate = d;
    }

    let current = 0;
    const today = startOfDay(new Date());
    const checkDate = new Date(today);
    if ((dailySeconds.get(toDateKey(checkDate)) ?? 0) === 0) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while ((dailySeconds.get(toDateKey(checkDate)) ?? 0) > 0) {
      current += 1;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Build 53-week grid ending on today's week
    const endSunday = startOfWeekSunday(today);
    const startGrid = new Date(endSunday);
    startGrid.setDate(startGrid.getDate() - 52 * 7);

    const weeks: { date: Date; key: string; seconds: number }[][] = [];
    const markers: { weekIdx: number; label: string }[] = [];
    let lastMonth = -1;

    for (let w = 0; w < 53; w++) {
      const col: { date: Date; key: string; seconds: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(startGrid);
        cellDate.setDate(cellDate.getDate() + w * 7 + d);
        const key = toDateKey(cellDate);
        col.push({
          date: cellDate,
          key,
          seconds: dailySeconds.get(key) ?? 0,
        });
        if (d === 0 && cellDate.getMonth() !== lastMonth) {
          lastMonth = cellDate.getMonth();
          markers.push({
            weekIdx: w,
            label: cellDate.toLocaleDateString('en-US', { month: 'short' }),
          });
        }
      }
      weeks.push(col);
    }

    return {
      heatmapWeeks: weeks,
      monthMarkers: markers,
      longestStreak: longest,
      currentStreak: current,
    };
  }, [sessions]);

  const totalSummary = formatDurationSummary(totalSeconds);
  const longestSummary = formatDurationSummary(longestSeconds);

  const getHeatColor = (seconds: number): string => {
    if (seconds <= 0) return 'var(--heatmap-empty)';
    if (seconds < 1800) return 'color-mix(in srgb, var(--accent-soft) 45%, transparent)';
    if (seconds < 5400) return 'color-mix(in srgb, var(--accent-soft) 75%, transparent)';
    return 'var(--accent-soft)';
  };

  return (
    <div className="w-full max-w-[1320px] mx-auto px-4 md:px-6 py-5 space-y-4">
      {/* Top 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4">
        {/* Left Chart Card */}
        <div
          className="rounded-xl p-5 border flex flex-col justify-between min-h-[450px]"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {/* Chart Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="relative">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as PeriodMode)}
                aria-label="Statistics period"
                className="appearance-none pl-4 pr-9 py-2 rounded-lg text-sm font-medium outline-none cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="day">Day</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
              </select>
              <ChevronDown
                className="w-4 h-4 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigatePeriod(-1)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold min-w-[115px] text-center">
                {rangeLabel}
              </span>
              <button
                onClick={() => navigatePeriod(1)}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={jumpToToday}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer hover:bg-[var(--bg-surface-hover)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              Today
            </button>
          </div>

          {/* Chart Canvas */}
          <div className="relative flex-1 flex flex-col justify-end">
            {hoverInfo && (
              <div
                className="absolute top-0 right-2 z-10 px-3 py-1.5 rounded-lg text-xs font-medium shadow-md border pointer-events-none"
                style={{
                  backgroundColor: 'var(--bg-sidebar)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                {hoverInfo}
              </div>
            )}

            {period === 'day' ? (
              <div className="flex h-[320px]">
                {/* Y Axis Minutes 60..0 */}
                <div className="flex flex-col justify-between pr-3 pb-7 text-xs items-end w-10 shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {[60, 50, 40, 30, 20, 10, 0].map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>

                {/* Plot Area */}
                <div className="flex-1 flex flex-col">
                  <div
                    className="relative flex-1 grid grid-cols-24 border-l border-b"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    {/* Horizontal grid lines */}
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <div
                        key={idx}
                        className="absolute left-0 right-0 border-t pointer-events-none"
                        style={{
                          top: `${(idx / 6) * 100}%`,
                          borderColor: 'var(--border-subtle)',
                        }}
                      />
                    ))}

                    {Array.from({ length: 24 }, (_, hour) => {
                      const segs = daySegments.filter((s) => s.hour === hour);
                      return (
                        <div
                          key={hour}
                          className="relative h-full border-r"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          {segs.map((seg, i) => {
                            const bottomPct = (seg.startMin / 60) * 100;
                            const heightPct = Math.max(2, ((seg.endMin - seg.startMin) / 60) * 100);
                            return (
                              <div
                                key={i}
                                onMouseEnter={() =>
                                  setHoverInfo(
                                    `${String(hour).padStart(2, '0')}:${String(Math.floor(seg.startMin)).padStart(2, '0')} – ${seg.taskName} (${formatDurationSummary(seg.durationSeconds).text})`
                                  )
                                }
                                onMouseLeave={() => setHoverInfo(null)}
                                className="absolute left-[14%] right-[14%] rounded-sm transition-opacity hover:opacity-85 cursor-pointer"
                                style={{
                                  bottom: `${bottomPct}%`,
                                  height: `${heightPct}%`,
                                  backgroundColor: 'var(--accent-soft)',
                                }}
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>

                  {/* X Axis 0..23 */}
                  <div className="grid grid-cols-24 pt-2 text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
                    {Array.from({ length: 24 }, (_, h) => (
                      <span key={h}>{h}</span>
                    ))}
                  </div>
                  <div className="text-center text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Hours
                  </div>
                </div>
              </div>
            ) : (
              // Week or Month View
              !Array.isArray(dailyBars) && (
                <div className="flex h-[320px]">
                  {/* Y Axis Hours */}
                  <div className="flex flex-col justify-between pr-3 pb-7 text-xs items-end w-10 shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {Array.from({ length: dailyBars.maxHours + 1 }, (_, i) => dailyBars.maxHours - i).map((h) => (
                      <span key={h}>{h}</span>
                    ))}
                  </div>

                  {/* Plot Area */}
                  <div className="flex-1 flex flex-col">
                    <div
                      className="relative flex-1 flex items-end border-l border-b"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      {Array.from({ length: dailyBars.maxHours }, (_, idx) => (
                        <div
                          key={idx}
                          className="absolute left-0 right-0 border-t pointer-events-none"
                          style={{
                            top: `${(idx / dailyBars.maxHours) * 100}%`,
                            borderColor: 'var(--border-subtle)',
                          }}
                        />
                      ))}

                      {dailyBars.totals.map((hrs, idx) => {
                        const heightPct = (hrs / dailyBars.maxHours) * 100;
                        return (
                          <div
                            key={idx}
                            className="flex-1 h-full flex items-end justify-center border-r px-1"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          >
                            {hrs > 0 && (
                              <div
                                onMouseEnter={() =>
                                  setHoverInfo(
                                    `${dailyBars.labels[idx]}: ${formatDurationSummary(hrs * 3600).text}`
                                  )
                                }
                                onMouseLeave={() => setHoverInfo(null)}
                                className="w-full max-w-[56px] rounded-t-md transition-all hover:opacity-85 cursor-pointer"
                                style={{
                                  height: `${Math.max(2, heightPct)}%`,
                                  backgroundColor: 'var(--accent-soft)',
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* X Axis Labels */}
                    <div className="flex pt-2 text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                      {dailyBars.labels.map((lbl, idx) => (
                        <span key={idx} className="flex-1 truncate">
                          {lbl}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Right Summary & Task Breakdown Card */}
        <div
          className="rounded-xl p-5 border flex flex-col"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="grid grid-cols-2 gap-4 text-center mb-6 pt-1">
            <div>
              <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Total Focus
              </div>
              <div className="text-2xl font-bold tabular-nums">
                {totalSummary.hours > 0 && (
                  <>
                    {totalSummary.hours}{' '}
                    <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      hr
                    </span>{' '}
                  </>
                )}
                {totalSummary.minutes}{' '}
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  min
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Longest Focus
              </div>
              <div className="text-2xl font-bold tabular-nums">
                {longestSummary.hours > 0 && (
                  <>
                    {longestSummary.hours}{' '}
                    <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      hr
                    </span>{' '}
                  </>
                )}
                {longestSummary.minutes}{' '}
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  min
                </span>
              </div>
            </div>
          </div>

          {/* Task Breakdown Table */}
          <div
            className="grid grid-cols-[1fr_auto] px-4 py-2.5 rounded-lg text-xs font-medium mb-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-muted)',
            }}
          >
            <span>Task</span>
            <span>Time</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {taskBreakdown.length === 0 ? (
              <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No focus sessions in this period.
              </div>
            ) : (
              taskBreakdown.map((row) => (
                <div
                  key={row.taskName}
                  className="grid grid-cols-[1fr_auto] gap-3 px-4 py-3 text-sm"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span className="truncate font-medium">{row.taskName}</span>
                  <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {formatDurationSummary(row.seconds).text}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Streak & Yearly Heatmap Card */}
      <div
        className="rounded-xl p-5 border flex flex-col md:flex-row items-center gap-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex md:flex-col gap-8 md:gap-5 shrink-0 text-center md:w-36">
          <div>
            <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Longest Streak
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {longestStreak}{' '}
              <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                days
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Current Streak
            </div>
            <div className="text-2xl font-bold tabular-nums">
              {currentStreak}{' '}
              <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                days
              </span>
            </div>
          </div>
        </div>

        {/* Yearly Heatmap */}
        <div className="flex-1 w-full overflow-x-auto">
          <div className="min-w-[740px]">
            {/* Month Labels */}
            <div className="relative h-5 mb-1 ml-9 text-xs" style={{ color: 'var(--text-muted)' }}>
              {monthMarkers.map((m, idx) => (
                <span
                  key={`${m.label}-${idx}`}
                  className="absolute"
                  style={{ left: `${(m.weekIdx / 53) * 100}%` }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              {/* Weekday Labels */}
              <div
                className="flex flex-col justify-between py-1 text-[11px] w-7 shrink-0 text-right pr-1"
                style={{ color: 'var(--text-muted)' }}
              >
                <span></span>
                <span>Mon</span>
                <span></span>
                <span>Wed</span>
                <span></span>
                <span>Fri</span>
                <span></span>
              </div>

              {/* 53x7 Grid */}
              <div className="flex-1 grid grid-cols-53 gap-[3px] p-0.5">
                {heatmapWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                    {week.map((cell) => (
                      <div
                        key={cell.key}
                        title={`${cell.key}: ${formatDurationSummary(cell.seconds).text}`}
                        className="w-full aspect-square rounded-[3px] transition-[filter,box-shadow] hover:brightness-125 hover:ring-1 hover:ring-[var(--text-muted)]"
                        style={{ backgroundColor: getHeatColor(cell.seconds) }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
