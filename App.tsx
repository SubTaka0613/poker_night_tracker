import React, { useState, useEffect, useRef } from 'react';
import { HashRouter } from 'react-router-dom';
import { Player, GameSession, ViewState, PlayerSessionInput, Settlement } from './types';
import { STORAGE_KEY, NAV_ITEMS } from './constants';
import { recalculatePlayerStats } from './utils/logic';
import FloatingFaces from './components/FloatingFaces';
import PlayerManager from './components/PlayerManager';
import ActiveGame from './components/ActiveGame';
import WinningsChart from './components/WinningsChart';
import { Edit, Trash2, Download, Upload, Settings } from 'lucide-react';

function usePokerData() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [sessions, setSessions] = useState<GameSession[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPlayers(parsed.players || []);
        setSessions(parsed.sessions || []);
      } catch (e) {
        console.error("Failed to load local data", e);
      }
    } else {
      fetch('/poker-data.json')
        .then(res => res.ok ? res.json() : null)
        .then(parsed => {
          if (parsed && Array.isArray(parsed.players) && Array.isArray(parsed.sessions)) {
            if (parsed.players.length > 0 || parsed.sessions.length > 0) {
              setPlayers(parsed.players);
              setSessions(parsed.sessions);
              localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            }
          }
        })
        .catch(e => console.error("Failed to fetch seed data", e));
    }
  }, []);

  const saveAndRecalculate = (currentPlayers: Player[], currentSessions: GameSession[]) => {
    const recalculatedPlayers = recalculatePlayerStats(currentPlayers, currentSessions);
    setPlayers(recalculatedPlayers);
    setSessions(currentSessions);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ players: recalculatedPlayers, sessions: currentSessions }));
  };

  const importData = (jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (Array.isArray(parsed.players) && Array.isArray(parsed.sessions)) {
        saveAndRecalculate(parsed.players, parsed.sessions);
        alert("Data imported successfully!");
      } else {
        alert("Invalid file format.");
      }
    } catch (e) {
      alert("Failed to parse JSON file.");
    }
  };

  return { players, sessions, saveAndRecalculate, importData };
}

export default function App() {
  const { players, sessions, saveAndRecalculate, importData } = usePokerData();
  const [view, setView] = useState<ViewState>('DASHBOARD');
  const [editingSession, setEditingSession] = useState<GameSession | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setShowSettings(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addPlayer = (player: Player) => saveAndRecalculate([...players, player], sessions);

  const deletePlayer = (id: string) => {
    if (confirm("Are you sure? This won't delete their history records.")) {
      saveAndRecalculate(players.filter(p => p.id !== id), sessions);
    }
  };

  const updatePlayerStatement = (playerId: string, statement: string) => {
    const updated = players.map(p => p.id === playerId ? { ...p, statement } : p);
    saveAndRecalculate(updated, sessions);
  };

  const deleteSession = (sessionId: string) => {
    if (confirm("Delete this game record? Player stats will be updated.")) {
      saveAndRecalculate(players, sessions.filter(s => s.id !== sessionId));
    }
  };

  const handleFinishGame = (settlements: Settlement[], inputs: PlayerSessionInput[]) => {
    if (editingSession) {
      const updatedSessions = sessions.map(s =>
        s.id === editingSession.id ? { ...s, players: inputs, settlements } : s
      );
      saveAndRecalculate(players, updatedSessions);
      setEditingSession(null);
    } else {
      const newSession: GameSession = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        players: inputs,
        settlements
      };
      saveAndRecalculate(players, [newSession, ...sessions]);
    }
    setView('DASHBOARD');
  };

  const startEdit = (session: GameSession) => { setEditingSession(session); setView('NEW_GAME'); };
  const cancelEdit = () => { setEditingSession(null); if (view === 'NEW_GAME') setView('HISTORY'); };

  const handleExport = () => {
    const dataStr = JSON.stringify({ players, sessions }, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `poker-club-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    setShowSettings(false);
  };

  const handleImportClick = () => { fileInputRef.current?.click(); setShowSettings(false); };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => importData(event.target?.result as string);
      reader.readAsText(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isEditing = editingSession !== null;

  const renderContent = () => {
    if (view === 'NEW_GAME') {
      return (
        <ActiveGame
          allPlayers={players}
          onFinishGame={handleFinishGame}
          initialSession={editingSession}
          onCancel={isEditing ? cancelEdit : undefined}
        />
      );
    }

    switch (view) {
      case 'PLAYERS':
        return (
          <PlayerManager
            players={players}
            sessions={sessions}
            onAddPlayer={addPlayer}
            onDeletePlayer={deletePlayer}
            onUpdateStatement={updatePlayerStatement}
          />
        );

      case 'HISTORY': {
        return (
          <div className="max-w-2xl mx-auto p-4 space-y-3">
            <h2 className="text-2xl font-black mb-6 text-white flex items-center gap-3 uppercase tracking-widest">
              <span className="text-amber-400 text-xl">♦</span> Hand History
            </h2>

            {sessions.length === 0 && (
              <div className="text-center py-20">
                <div className="text-5xl mb-4 text-zinc-800 select-none">♠ ♥ ♦ ♣</div>
                <p className="text-zinc-600 font-black uppercase tracking-widest text-sm">No hands recorded yet</p>
              </div>
            )}

            {sessions.map((s, idx) => {
              const pot = s.players.reduce((sum, p) => sum + p.buyIn, 0);
              return (
                <div key={s.id} className="bg-zinc-900/80 border border-zinc-800 rounded-xl overflow-hidden group hover:border-zinc-700 transition-all duration-200">
                  {/* Session header */}
                  <div className="flex justify-between items-center px-4 py-3 border-b border-zinc-800/80">
                    <div className="flex items-center gap-3">
                      <span
                        className="text-xs font-black font-mono text-zinc-600 bg-zinc-800/60 px-2 py-0.5 rounded"
                      >
                        #{sessions.length - idx}
                      </span>
                      <div>
                        <div className="text-zinc-200 text-sm font-bold">
                          {new Date(s.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-zinc-600 text-xs">
                            {new Date(s.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className="text-[10px] font-black bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded-full uppercase tracking-wide">
                            {s.players.length}p
                          </span>
                          {pot > 0 && (
                            <span className="text-[10px] font-black bg-amber-900/30 text-amber-400/80 px-2 py-0.5 rounded-full font-mono">
                              ${pot} pot
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition">
                      <button
                        onClick={() => startEdit(s)}
                        className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-lg transition"
                        title="Edit"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => deleteSession(s.id)}
                        className="p-2 bg-zinc-800 hover:bg-rose-950 text-zinc-400 hover:text-rose-400 rounded-lg transition"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Settlements */}
                  <div className="px-4 py-3 space-y-2">
                    {s.settlements.map((settle, i) => {
                      const fromName = players.find(p => p.id === settle.fromId)?.name || 'Unknown';
                      const toName = players.find(p => p.id === settle.toId)?.name || 'Unknown';
                      return (
                        <div key={i} className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-rose-400 font-semibold">{fromName}</span>
                            <span className="text-zinc-700 text-xs">→</span>
                            <span className="text-emerald-400 font-semibold">{toName}</span>
                          </div>
                          <span className="text-amber-400 font-mono font-black">${settle.amount.toFixed(2)}</span>
                        </div>
                      );
                    })}
                    {s.settlements.length === 0 && (
                      <p className="text-zinc-600 text-sm italic text-center py-1">Everyone broke even ♠</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case 'DASHBOARD':
      default: {
        const sortedByWinnings = [...players].sort((a, b) => b.totalWinnings - a.totalWinnings);
        const biggestWinner = sortedByWinnings[0];
        const biggestLoser = sortedByWinnings[sortedByWinnings.length - 1];
        const totalVolume = sessions.reduce((sum, s) => sum + s.players.reduce((ps, p) => ps + p.buyIn, 0), 0);
        const MEDALS = ['🥇', '🥈', '🥉'];

        return (
          <div className="max-w-4xl mx-auto p-4 space-y-5 pb-8">

            {/* Hero Title */}
            <div className="text-center pt-2 pb-1 relative">
              <div className="flex justify-center gap-8 text-zinc-800 text-2xl select-none mb-2 tracking-widest">
                <span>♠</span><span className="text-rose-900/60">♥</span><span className="text-rose-900/60">♦</span><span>♣</span>
              </div>
              <h1
                className="text-5xl md:text-7xl font-black tracking-tighter text-white uppercase italic leading-none"
                style={{ textShadow: '0 0 80px rgba(251,191,36,0.2), 0 2px 4px rgba(0,0,0,0.8)' }}
              >
                Poker<span className="text-amber-400">Ledger</span>
              </h1>
              <p className="text-zinc-600 uppercase tracking-[0.35em] text-[10px] font-black mt-2">
                University Club Tracker
              </p>
            </div>

            {/* Stats Bar */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Sessions', value: String(sessions.length), color: 'text-white' },
                { label: 'Total Pot', value: `$${totalVolume.toFixed(0)}`, color: 'text-amber-400', glow: true },
                { label: 'Players', value: String(players.length), color: 'text-white' },
              ].map(stat => (
                <div
                  key={stat.label}
                  className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 text-center"
                  style={stat.glow ? { boxShadow: '0 0 20px rgba(251,191,36,0.05)' } : {}}
                >
                  <div
                    className={`text-2xl font-black font-mono ${stat.color}`}
                    style={stat.glow ? { textShadow: '0 0 20px rgba(251,191,36,0.4)' } : {}}
                  >
                    {stat.value}
                  </div>
                  <div className="text-zinc-700 text-[9px] uppercase font-black tracking-widest mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Chart */}
            <WinningsChart players={players} sessions={sessions} />

            {/* Winner / Loser Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Semester King */}
              <div
                className="bg-gradient-to-br from-amber-900/20 via-zinc-900/80 to-zinc-950 border border-amber-700/25 p-5 rounded-2xl relative overflow-hidden group"
                style={{ boxShadow: '0 0 40px rgba(251,191,36,0.06), inset 0 1px 0 rgba(251,191,36,0.06)' }}
              >
                <div className="absolute -top-3 -right-3 text-[110px] leading-none opacity-[0.04] group-hover:opacity-[0.08] transition-all duration-700 select-none text-amber-400 font-serif">
                  ♛
                </div>
                <p className="text-amber-500/70 font-black uppercase tracking-[0.2em] text-[10px] mb-3 flex items-center gap-2">
                  <span>♠</span> Semester King
                </p>
                {biggestWinner && biggestWinner.totalWinnings > 0 ? (
                  <div className="flex items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-full overflow-hidden bg-zinc-900 flex-shrink-0 flex items-center justify-center font-black text-2xl text-amber-400 border-2 border-amber-600/40"
                      style={{ boxShadow: '0 0 25px rgba(251,191,36,0.25)' }}
                    >
                      {biggestWinner.avatar
                        ? <img src={biggestWinner.avatar} className="w-full h-full object-cover" />
                        : biggestWinner.name[0]
                      }
                    </div>
                    <div>
                      <div className="text-2xl font-black text-white leading-tight">{biggestWinner.name}</div>
                      <div
                        className="text-emerald-400 font-mono text-2xl font-black"
                        style={{ textShadow: '0 0 25px rgba(52,211,153,0.5)' }}
                      >
                        +${biggestWinner.totalWinnings.toFixed(2)}
                      </div>
                      <div className="text-zinc-600 text-[10px] uppercase tracking-wide mt-0.5">
                        {biggestWinner.gamesPlayed} games
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-zinc-700 italic text-sm">No champion crowned yet...</div>
                )}
              </div>

              {/* Biggest Loser */}
              <div className="bg-gradient-to-br from-rose-950/25 via-zinc-900/80 to-zinc-950 border border-rose-900/20 p-5 rounded-2xl relative overflow-hidden group">
                <div className="absolute -top-3 -right-3 text-[110px] leading-none opacity-[0.04] group-hover:opacity-[0.08] transition-all duration-700 select-none text-rose-500 font-serif">
                  ☠
                </div>
                <p className="text-rose-600/70 font-black uppercase tracking-[0.2em] text-[10px] mb-3 flex items-center gap-2">
                  <span>♦</span> Needs Improvement
                </p>
                {biggestLoser && biggestLoser.totalWinnings < 0 ? (
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-900 flex-shrink-0 flex items-center justify-center font-black text-2xl text-rose-500 border-2 border-rose-900/50 grayscale group-hover:grayscale-0 transition-all duration-500">
                      {biggestLoser.avatar
                        ? <img src={biggestLoser.avatar} className="w-full h-full object-cover" />
                        : biggestLoser.name[0]
                      }
                    </div>
                    <div>
                      <div className="text-2xl font-black text-zinc-300 leading-tight">{biggestLoser.name}</div>
                      <div
                        className="text-rose-400 font-mono text-2xl font-black"
                        style={{ textShadow: '0 0 20px rgba(251,113,133,0.35)' }}
                      >
                        ${biggestLoser.totalWinnings.toFixed(2)}
                      </div>
                      <div className="text-zinc-600 text-[10px] uppercase tracking-wide mt-0.5">
                        {biggestLoser.gamesPlayed} games
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-zinc-700 italic text-sm">Nobody's in the red yet...</div>
                )}
              </div>
            </div>

            {/* Leaderboard */}
            <div
              className="bg-zinc-900/50 backdrop-blur-md rounded-2xl border border-zinc-800 overflow-hidden"
              style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)' }}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80">
                <h3 className="font-black text-white uppercase tracking-[0.2em] text-sm flex items-center gap-2">
                  <span className="text-amber-400">♠</span> Leaderboard
                </h3>
                <span className="text-zinc-700 text-[10px] font-black uppercase tracking-widest">{players.length} players</span>
              </div>

              <div className="divide-y divide-zinc-800/40">
                {sortedByWinnings.map((p, i) => {
                  const isFirst = i === 0;
                  const isTop3 = i < 3;
                  const borderColors = ['border-l-amber-400', 'border-l-zinc-500', 'border-l-amber-700/60'];
                  const bgColors = ['bg-amber-900/10', 'bg-zinc-800/10', 'bg-amber-950/10'];

                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between px-4 py-3 transition-colors hover:bg-zinc-800/20 border-l-2 ${isTop3 ? `${borderColors[i]} ${bgColors[i]}` : 'border-l-transparent'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 text-center text-base leading-none select-none">
                          {i < 3
                            ? MEDALS[i]
                            : <span className="text-zinc-700 font-mono text-xs">#{i + 1}</span>
                          }
                        </div>
                        <div
                          className={`w-9 h-9 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center font-black text-sm ${isTop3 ? 'border-2 border-zinc-700' : 'bg-zinc-800'}`}
                        >
                          {p.avatar
                            ? <img src={p.avatar} className="w-full h-full object-cover" />
                            : <span className="text-zinc-500">{p.name[0]}</span>
                          }
                        </div>
                        <div>
                          <div className={`font-bold leading-tight ${isFirst ? 'text-white' : 'text-zinc-300'}`}>
                            {p.name}
                          </div>
                          <div className="text-zinc-700 text-[10px] uppercase tracking-wide">
                            {p.gamesPlayed} {p.gamesPlayed === 1 ? 'game' : 'games'}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`font-mono font-black text-lg ${p.totalWinnings > 0 ? 'text-emerald-400' : p.totalWinnings < 0 ? 'text-rose-400' : 'text-zinc-600'}`}
                        style={isFirst && p.totalWinnings > 0 ? { textShadow: '0 0 20px rgba(52,211,153,0.45)' } : {}}
                      >
                        {p.totalWinnings > 0 ? '+' : ''}{p.totalWinnings.toFixed(2)}
                      </div>
                    </div>
                  );
                })}

                {sortedByWinnings.length === 0 && (
                  <div className="text-center py-12">
                    <div className="text-4xl text-zinc-800 select-none mb-3">♠♥♦♣</div>
                    <p className="text-zinc-700 text-xs font-black uppercase tracking-widest">Add players to start tracking</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <HashRouter>
      <div className="h-[100vh] flex flex-col bg-zinc-950 text-white font-sans selection:bg-amber-500/20 overflow-hidden relative">
        <FloatingFaces players={players} />

        {/* Header */}
        <header
          className="flex justify-between items-center px-4 py-3 bg-zinc-950/85 backdrop-blur-md z-40 border-b border-zinc-800/80 shrink-0"
          style={{ boxShadow: '0 1px 0 rgba(251,191,36,0.05)' }}
        >
          <div className="flex items-center gap-2">
            <span className="text-zinc-700 text-sm select-none">♠</span>
            <span className="font-black text-amber-400 tracking-tight text-lg">PokerLedger</span>
            <span className="text-zinc-700 text-sm select-none">♠</span>
          </div>
          <div className="relative" ref={settingsRef}>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 text-zinc-500 hover:text-amber-400 transition rounded-lg hover:bg-zinc-900"
            >
              <Settings size={18} />
            </button>
            {showSettings && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-zinc-900 border border-zinc-700/80 rounded-xl shadow-2xl p-1.5 flex flex-col gap-0.5 z-50">
                <button onClick={handleExport} className="flex items-center gap-2.5 px-3 py-2 hover:bg-zinc-800 rounded-lg text-sm text-zinc-300 hover:text-white transition text-left w-full">
                  <Download size={14} className="text-amber-400/70" /> Export JSON
                </button>
                <button onClick={handleImportClick} className="flex items-center gap-2.5 px-3 py-2 hover:bg-zinc-800 rounded-lg text-sm text-zinc-300 hover:text-white transition text-left w-full">
                  <Upload size={14} className="text-amber-400/70" /> Import JSON
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto relative z-10 pb-24 scrollbar-hide">
          {renderContent()}
        </main>

        {/* Nav */}
        <nav className="shrink-0 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-800/80 z-50">
          <div className="flex justify-around items-center p-1.5 max-w-2xl mx-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = (view === item.id) && !editingSession;
              const isNewGame = item.id === 'NEW_GAME';
              const handleClick = () => {
                if (editingSession) {
                  if (confirm("Discard unsaved changes?")) {
                    setEditingSession(null);
                    setView(item.id as ViewState);
                  }
                } else {
                  setView(item.id as ViewState);
                }
              };
              const Icon = item.icon;

              if (isNewGame) {
                return (
                  <button
                    key={item.id}
                    onClick={handleClick}
                    className={`flex flex-col items-center gap-1 px-5 py-2.5 rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-amber-500 text-zinc-950 shadow-lg'
                        : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20'
                    }`}
                    style={isActive ? { boxShadow: '0 0 20px rgba(251,191,36,0.4)' } : {}}
                  >
                    <Icon size={20} />
                    <span className="text-[9px] uppercase font-black tracking-widest">{item.label}</span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={handleClick}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all duration-200 w-full ${
                    isActive ? 'text-amber-400' : 'text-zinc-600 hover:text-zinc-400'
                  }`}
                >
                  <Icon
                    size={22}
                    className={isActive ? 'fill-amber-400/15' : ''}
                    style={isActive ? { filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.4))' } : {}}
                  />
                  <span className="text-[9px] uppercase font-black tracking-widest">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </HashRouter>
  );
}
