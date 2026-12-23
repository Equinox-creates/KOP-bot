import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonitorSample } from '../types';

interface MonitorChartsProps {
  history: MonitorSample[];
  botOnline: boolean;
}

const formatTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const formatShortTime = (ts: number) =>
  new Date(ts).toLocaleTimeString([], {
    minute: '2-digit',
    second: '2-digit',
  });

interface TooltipPayloadItem {
  name?: string;
  value?: number | null;
  color?: string;
  dataKey?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: number;
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg bg-[#111215] border border-[#2c303a] px-3 py-2 shadow-xl text-xs space-y-1.5">
      {label !== undefined && (
        <p className="font-mono text-[#7c838e] tabular-nums">{formatTime(label)}</p>
      )}
      {payload.map((entry) => {
        if (entry.value === null || entry.value === undefined) return null;
        return (
          <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#c5cad3]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || '#5865f2' }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-[#eceef2] tabular-nums">
              {entry.value} {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function MonitorCharts({ history, botOnline }: MonitorChartsProps) {
  const validPings = history
    .map((s) => s.pingMs)
    .filter((v): v is number => typeof v === 'number' && v >= 0);

  const avgPing =
    validPings.length > 0
      ? Math.round(validPings.reduce((acc, v) => acc + v, 0) / validPings.length)
      : null;
  const maxPing = validPings.length > 0 ? Math.max(...validPings) : null;
  const latestPing = validPings.length > 0 ? validPings[validPings.length - 1] : null;
  const latestSample = history.length > 0 ? history[history.length - 1] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Memory Usage Chart */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#eceef2]">Memory usage</h3>
            <p className="text-xs text-[#7c838e] mt-0.5">
              Rolling 5-minute history (MB)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#c5cad3]">
              <span className="w-2 h-2 rounded-full bg-[#5865f2]" aria-hidden="true" />
              RSS {latestSample ? `${latestSample.rssMb.toFixed(1)}` : '—'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#c5cad3]">
              <span className="w-2 h-2 rounded-full bg-[#23a55a]" aria-hidden="true" />
              Heap {latestSample ? `${latestSample.heapUsedMb.toFixed(1)}` : '—'}
            </span>
          </div>
        </div>

        <div className="h-60 w-full">
          {history.length === 0 ? (
            <div className="h-full rounded-xl bg-[#111215] border border-[#25282f] flex items-center justify-center text-xs text-[#7c838e]">
              Collecting runtime samples...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="memRssFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5865f2" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#5865f2" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="memHeapFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#23a55a" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#23a55a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#25282f" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={formatShortTime}
                  stroke="#5c626d"
                  tick={{ fill: '#7c838e', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={36}
                />
                <YAxis
                  stroke="#5c626d"
                  tick={{ fill: '#7c838e', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 'auto']}
                />
                <Tooltip
                  content={<CustomTooltip unit="MB" />}
                  cursor={{ stroke: '#343942', strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="rssMb"
                  name="RSS"
                  stroke="#5865f2"
                  strokeWidth={2}
                  fill="url(#memRssFill)"
                  dot={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="heapUsedMb"
                  name="Heap used"
                  stroke="#23a55a"
                  strokeWidth={2}
                  fill="url(#memHeapFill)"
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Gateway Latency Chart */}
      <section className="rounded-2xl bg-[#16181c] border border-[#25282f] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#eceef2]">Gateway latency</h3>
            <p className="text-xs text-[#7c838e] mt-0.5">
              Discord WebSocket ping (ms)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#c5cad3]">
            <span>Now {latestPing !== null ? `${latestPing}` : '—'}</span>
            <span className="text-[#7c838e]">Avg {avgPing !== null ? `${avgPing}` : '—'}</span>
            <span className="text-[#7c838e]">Peak {maxPing !== null ? `${maxPing}` : '—'}</span>
          </div>
        </div>

        <div className="h-60 w-full">
          {validPings.length === 0 ? (
            <div className="h-full rounded-xl bg-[#111215] border border-[#25282f] flex items-center justify-center text-xs text-[#7c838e]">
              {botOnline ? 'Waiting for first gateway heartbeat...' : 'Bot is offline'}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="pingFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8e9aff" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8e9aff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#25282f" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={formatShortTime}
                  stroke="#5c626d"
                  tick={{ fill: '#7c838e', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={36}
                />
                <YAxis
                  stroke="#5c626d"
                  tick={{ fill: '#7c838e', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 'auto']}
                />
                <Tooltip
                  content={<CustomTooltip unit="ms" />}
                  cursor={{ stroke: '#343942', strokeWidth: 1 }}
                />
                <Area
                  type="monotone"
                  dataKey="pingMs"
                  name="Ping"
                  stroke="#8e9aff"
                  strokeWidth={2}
                  fill="url(#pingFill)"
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
    </div>
  );
}
