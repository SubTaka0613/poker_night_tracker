import React, { useState, useEffect, useRef } from 'react';
import { Player, GameSession } from '../types';
import { X, Pencil, Check, TrendingUp, TrendingDown, Trophy, Target, Flame, Skull } from 'lucide-react';

interface PlayerProfileProps {
  player: Player;
  sessions: GameSession[];
  onClose: () => void;
  onUpdateStatement: (playerId: string, statement: string) => void;
}

const PlayerProfile: React.FC<PlayerProfileProps> = ({ player, sessions, onClose, onUpdateStatement }) => {
  const [editingStatement, setEditingStatement] = useState(false);
  const [statementDraft, setStatementDraft] = useState(player.statement ?? '');
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Slide-up animation on mount
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  useEffect(() => {
    if (editingStatement) inputRef.current?.focus();
  }, [editingStatement]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 280);
  };

  const saveStatement = () => {
    onUpdateStatement(player.id, statementDraft.trim());
    setEditingStatement(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') saveStatement();
    if (e.key === 'Escape') { setStatementDraft(player.statement ?? ''); setEditingStatement(false); }
  };

  // ── Compute per-player stats from session history ──
  const playerSessions = sessions
    .flatMap(s => s.players
      .filter(p => p.playerId === player.id)
      .map(p => ({ date: s.date, net: p.cashOut - p.buyIn, buyIn: p.buyIn, cashOut: p.cashOut }))
    )
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const totalBuyIn   = playerSessions.reduce((sum, s) => sum + s.buyIn, 0);
  const wins         = playerSessions.filter(s => s.net > 0.01).length;
  const losses       = playerSessions.filter(s => s.net < -0.01).length;
  const winRate      = playerSessions.length > 0 ? Math.round((wins / playerSessions.length) * 100) : 0;
  const bestSession  = playerSessions.length > 0 ? Math.max(...playerSessions.map(s => s.net)) : 0;
  const worstSession = playerSessions.length > 0 ? Math.min(...playerSessions.map(s => s.net)) : 0;
  const avgPerGame   = player.gamesPlayed > 0 ? player.totalWinnings / player.gamesPlayed : 0;

  // Current streak
  let streak = 0;
  let streakType: 'win' | 'loss' | null = null;
  for (let i = playerSessions.length - 1; i >= 0; i--) {
    const isWin = playerSessions[i].net > 0.01;
    const isLoss = playerSessions[i].net < -0.01;
    if (i === playerSessions.length - 1) {
      if (isWin) { streakType = 'win'; streak = 1; }
      else if (isLoss) { streakType = 'loss'; streak = 1; }
      else break;
    } else {
      if (streakType === 'win' && isWin) streak++;
      else if (streakType === 'loss' && isLoss) streak++;
      else break;
    }
  }

  const isPositive = player.totalWinnings >= 0;

  const statBlocks = [
    {
      label: 'Games',
      value: String(player.gamesPlayed),
      sub: `${wins}W – ${losses}L`,
      color: 'text-white',
      icon: <Target size={14} />,
    },
    {
      label: 'Total P/L',
      value: `${player.totalWinnings >= 0 ? '+' : ''}$${player.totalWinnings.toFixed(2)}`,
      sub: `${totalBuyIn > 0 ? `$${totalBuyIn.toFixed(0)} in` : '—'}`,
      color: player.totalWinnings > 0 ? 'text-emerald-400' : player.totalWinnings < 0 ? 'text-rose-400' : 'text-zinc-400',
      glow: player.totalWinnings > 0 ? '0 0 20px rgba(52,211,153,0.35)' : player.totalWinnings < 0 ? '0 0 20px rgba(251,113,133,0.25)' : undefined,
      icon: player.totalWinnings >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />,
    },
    {
      label: 'Avg / Game',
      value: `${avgPerGame >= 0 ? '+' : ''}$${avgPerGame.toFixed(2)}`,
      sub: 'per session',
      color: avgPerGame > 0 ? 'text-emerald-400' : avgPerGame < 0 ? 'text-rose-400' : 'text-zinc-400',
      icon: <Trophy size={14} />,
    },
    {
      label: 'Best Session',
      value: bestSession > 0 ? `+$${bestSession.toFixed(2)}` : bestSession === 0 && playerSessions.length === 0 ? '—' : `$${bestSession.toFixed(2)}`,
      sub: 'single game',
      color: bestSession > 0 ? 'text-emerald-400' : 'text-zinc-500',
      icon: <Flame size={14} className="text-amber-400" />,
    },
    {
      label: 'Worst Session',
      value: worstSession < 0 ? `$${worstSession.toFixed(2)}` : worstSession === 0 && playerSessions.length === 0 ? '—' : `+$${worstSession.toFixed(2)}`,
      sub: 'single game',
      color: worstSession < 0 ? 'text-rose-400' : 'text-zinc-500',
      icon: <Skull size={14} className="text-rose-500" />,
    },
    {
      label: 'Win Rate',
      value: `${winRate}%`,
      sub: playerSessions.length > 0 ? `${wins} of ${playerSessions.length}` : 'no games yet',
      color: winRate >= 50 ? 'text-emerald-400' : winRate > 0 ? 'text-amber-400' : 'text-zinc-500',
      icon: <Target size={14} />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm transition-opacity duration-300"
        style={{ opacity: visible ? 1 : 0 }}
      />

      {/* Panel */}
      <div
        className="relative bg-zinc-950 border-t border-zinc-800 rounded-t-3xl max-h-[92vh] overflow-y-auto transition-transform duration-300 ease-out"
        style={{
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          boxShadow: '0 -20px 60px rgba(0,0,0,0.6)',
        }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-zinc-700 rounded-full" />
        </div>

        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-zinc-600 hover:text-white transition rounded-lg hover:bg-zinc-800"
        >
          <X size={18} />
        </button>

        <div className="px-5 pb-10 pt-2">
          {/* Avatar + name + statement */}
          <div className="flex flex-col items-center text-center mb-8">
            <div
              className="w-24 h-24 rounded-full overflow-hidden flex items-center justify-center font-black text-3xl mb-4 border-2"
              style={{
                borderColor: isPositive ? 'rgba(52,211,153,0.5)' : 'rgba(251,113,133,0.4)',
                boxShadow: isPositive
                  ? '0 0 30px rgba(52,211,153,0.2)'
                  : '0 0 30px rgba(251,113,133,0.15)',
                background: '#18181b',
                color: isPositive ? '#34d399' : '#fb7185',
              }}
            >
              {player.avatar
                ? <img src={player.avatar} alt={player.name} className="w-full h-full object-cover" />
                : player.name[0].toUpperCase()
              }
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight">{player.name}</h2>

            {/* Streak badge */}
            {streak >= 2 && (
              <div className={`mt-1.5 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                streakType === 'win'
                  ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-800/50'
                  : 'bg-rose-950/40 text-rose-400 border border-rose-900/50'
              }`}>
                {streakType === 'win' ? '🔥' : '💀'} {streak}-game {streakType} streak
              </div>
            )}

            {/* Statement */}
            <div className="mt-4 w-full max-w-xs">
              {editingStatement ? (
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    value={statementDraft}
                    onChange={e => setStatementDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={80}
                    placeholder="Add a quote or nickname..."
                    className="flex-1 bg-zinc-900 border border-amber-500/40 text-white text-sm text-center rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-amber-500/60 placeholder:text-zinc-600"
                  />
                  <button
                    onClick={saveStatement}
                    className="p-2 bg-amber-500/20 text-amber-400 rounded-lg hover:bg-amber-500/30 transition"
                  >
                    <Check size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditingStatement(true)}
                  className="group flex items-center justify-center gap-2 w-full"
                >
                  {player.statement ? (
                    <p className="text-zinc-400 text-sm italic">"{player.statement}"</p>
                  ) : (
                    <p className="text-zinc-700 text-xs uppercase font-black tracking-widest">+ Add a quote</p>
                  )}
                  <Pencil size={12} className="text-zinc-700 group-hover:text-amber-400 transition flex-shrink-0" />
                </button>
              )}
            </div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-2">
            {statBlocks.map(stat => (
              <div
                key={stat.label}
                className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 text-center"
                style={stat.glow ? { boxShadow: stat.glow } : {}}
              >
                <div className="flex items-center justify-center gap-1 text-zinc-600 mb-1.5">
                  {stat.icon}
                  <span className="text-[9px] uppercase font-black tracking-widest">{stat.label}</span>
                </div>
                <div
                  className={`font-black font-mono text-base leading-tight ${stat.color}`}
                  style={stat.glow ? { textShadow: stat.glow } : {}}
                >
                  {stat.value}
                </div>
                <div className="text-zinc-700 text-[9px] mt-0.5 font-bold">{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* Session history mini-list */}
          {playerSessions.length > 0 && (
            <div className="mt-6">
              <h3 className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="text-amber-400/50">♦</span> Session History
              </h3>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {[...playerSessions].reverse().map((s, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center px-3 py-2 rounded-lg bg-zinc-900/50 border border-zinc-800/60"
                  >
                    <span className="text-zinc-500 text-xs">
                      {new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-zinc-700 text-xs font-mono">${s.buyIn.toFixed(0)} in</span>
                      <span className={`font-mono font-black text-sm ${s.net > 0 ? 'text-emerald-400' : s.net < 0 ? 'text-rose-400' : 'text-zinc-500'}`}>
                        {s.net > 0 ? '+' : ''}{s.net.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayerProfile;
