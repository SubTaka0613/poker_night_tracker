import React, { useMemo, useState } from 'react';
import { Player, GameSession } from '../types';
import { generateChartData, getPlayerColor } from '../utils/logic';
import { Maximize2, Minimize2 } from 'lucide-react';

interface WinningsChartProps {
  players: Player[];
  sessions: GameSession[];
}

const WinningsChart: React.FC<WinningsChartProps> = ({ players, sessions }) => {
  const [expanded, setExpanded] = useState(false);

  const { data, minVal, maxVal, activePlayers } = useMemo(() => {
    if (sessions.length === 0) return { data: [], minVal: 0, maxVal: 0, activePlayers: [] };

    const data = generateChartData(players, sessions);
    let min = 0;
    let max = 0;
    const activeIds = new Set<string>();

    data.forEach(d => {
      Object.entries(d.scores).forEach(([pid, score]) => {
        if (score !== 0) activeIds.add(pid);
        if (score < min) min = score;
        if (score > max) max = score;
      });
    });

    const padding = Math.max(Math.abs(max - min) * 0.15, 15);
    return {
      data,
      minVal: min - padding,
      maxVal: max + padding,
      activePlayers: players.filter(p => activeIds.has(p.id))
    };
  }, [players, sessions]);

  // Empty state
  if (sessions.length === 0) {
    return (
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 h-[180px]">
        <div className="text-3xl text-zinc-800 select-none tracking-widest">♠ ♥ ♦ ♣</div>
        <p className="text-zinc-700 text-xs font-black uppercase tracking-widest">Play a session to see performance</p>
      </div>
    );
  }

  const width = 1000;
  const height = expanded ? 600 : 300;
  const paddingX = 70;
  const paddingY = 30;

  const getX = (index: number) => paddingX + (index / Math.max(data.length - 1, 1)) * (width - paddingX * 2);
  const getY = (value: number) => height - (paddingY + ((value - minVal) / (maxVal - minVal)) * (height - paddingY * 2));

  // Y-axis grid lines
  const gridCount = 4;
  const gridLines = Array.from({ length: gridCount + 1 }, (_, i) => {
    const val = minVal + (i / gridCount) * (maxVal - minVal);
    return { val, y: getY(val) };
  });

  return (
    <div
      className={`bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 transition-all duration-500 overflow-hidden ${expanded ? 'h-[680px]' : 'h-[340px]'}`}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2">
          <span className="text-amber-400/60 text-sm select-none">♦</span>
          <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.25em]">Performance</h3>
        </div>
        <div className="flex items-center gap-3">
          {/* Player legend */}
          <div className="flex items-center gap-2 overflow-x-auto">
            {activePlayers.map(p => (
              <div key={p.id} className="flex items-center gap-1.5 flex-shrink-0">
                <div className="w-2 h-2 rounded-full" style={{ background: getPlayerColor(p.id) }} />
                <span className="text-[10px] text-zinc-500 font-bold">{p.name}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-zinc-600 hover:text-amber-400 transition flex-shrink-0"
          >
            {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      <div className="w-full" style={{ height: `calc(100% - 36px)` }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
          <defs>
            {activePlayers.map(player => (
              <linearGradient key={player.id} id={`fade-${player.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={getPlayerColor(player.id)} stopOpacity="0.15" />
                <stop offset="100%" stopColor={getPlayerColor(player.id)} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {/* Grid lines */}
          {gridLines.map(({ val, y }, i) => (
            <g key={i}>
              <line
                x1={paddingX} y1={y}
                x2={width - paddingX} y2={y}
                stroke={val === 0 ? '#52525b' : '#27272a'}
                strokeWidth={val === 0 ? 1.5 : 1}
                strokeDasharray={val === 0 ? '6 4' : '3 6'}
              />
              <text
                x={paddingX - 8}
                y={y + 4}
                textAnchor="end"
                fill={val === 0 ? '#71717a' : '#3f3f46'}
                fontSize={val === 0 ? 22 : 20}
                fontFamily="monospace"
                fontWeight={val === 0 ? 'bold' : 'normal'}
              >
                {val >= 0 ? '+' : ''}{Math.round(val)}
              </text>
            </g>
          ))}

          {/* X-axis session labels */}
          {data.map((d, i) => (
            <text
              key={i}
              x={getX(i)}
              y={height - 4}
              textAnchor="middle"
              fill="#3f3f46"
              fontSize={18}
              fontFamily="monospace"
              fontWeight="bold"
            >
              {d.label}
            </text>
          ))}

          {/* Area fill + lines per player */}
          {activePlayers.map(player => {
            const pts = data.map((d, i) => ({ x: getX(i), y: getY(d.scores[player.id] ?? 0) }));
            const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
            const areaPath = [
              `M ${pts[0].x},${getY(0)}`,
              ...pts.map(p => `L ${p.x},${p.y}`),
              `L ${pts[pts.length - 1].x},${getY(0)}`,
              'Z'
            ].join(' ');

            const color = getPlayerColor(player.id);
            const lastPt = pts[pts.length - 1];
            const lastScore = data[data.length - 1]?.scores[player.id] ?? 0;

            return (
              <g key={player.id} className="group">
                {/* Area */}
                <path d={areaPath} fill={`url(#fade-${player.id})`} className="opacity-50" />

                {/* Line */}
                <path
                  d={linePath}
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-60 group-hover:opacity-100 transition-all duration-300"
                  style={{ filter: `drop-shadow(0 0 4px ${color}40)` }}
                />

                {/* Dots at each game */}
                {pts.map((pt, i) => (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    fill={color}
                    className="opacity-0 group-hover:opacity-80 transition-all duration-300"
                  />
                ))}

                {/* Avatar at end of line */}
                <foreignObject
                  x={lastPt.x + 6}
                  y={lastPt.y - 13}
                  width="26"
                  height="26"
                  className="overflow-visible"
                >
                  <div
                    className="w-[26px] h-[26px] rounded-full overflow-hidden bg-zinc-900 transition-transform duration-200 group-hover:scale-125 flex items-center justify-center font-black text-[8px]"
                    style={{ border: `2px solid ${color}`, boxShadow: `0 0 8px ${color}60` }}
                    title={`${player.name}: $${lastScore.toFixed(2)}`}
                  >
                    {player.avatar
                      ? <img src={player.avatar} alt={player.name} className="w-full h-full object-cover" />
                      : <span style={{ color }}>{player.name[0]}</span>
                    }
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default WinningsChart;
