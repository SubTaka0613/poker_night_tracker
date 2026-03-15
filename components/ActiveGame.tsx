import React, { useState, useEffect } from 'react';
import { Player, PlayerSessionInput, Settlement, GameSession } from '../types';
import { calculateSettlements } from '../utils/logic';
import { DollarSign, ArrowRight, UserCheck, AlertTriangle, Save, Calculator, X, Users } from 'lucide-react';

interface ActiveGameProps {
  allPlayers: Player[];
  onFinishGame: (settlements: Settlement[], inputs: PlayerSessionInput[]) => void;
  initialSession?: GameSession | null;
  onCancel?: () => void;
}

type Step = 'SELECT' | 'INPUT' | 'RESULTS';

const ActiveGame: React.FC<ActiveGameProps> = ({ allPlayers, onFinishGame, initialSession, onCancel }) => {
  const [step, setStep] = useState<Step>('SELECT');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inputs, setInputs] = useState<PlayerSessionInput[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [settlements, setSettlements] = useState<Settlement[]>([]);

  useEffect(() => {
    if (initialSession) {
      const ids = new Set(initialSession.players.map(p => p.playerId));
      setSelectedIds(ids);
      setInputs(initialSession.players);
      setStep('INPUT');
    }
  }, [initialSession]);

  const togglePlayer = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };

  const startInput = () => {
    if (selectedIds.size < 2) return;
    setInputs(Array.from(selectedIds).map(id => ({ playerId: id, buyIn: 0, cashOut: 0 })));
    setStep('INPUT');
  };

  const handleInputChange = (idx: number, field: 'buyIn' | 'cashOut', val: string) => {
    const num = parseFloat(val);
    const newInputs = [...inputs];
    newInputs[idx] = { ...newInputs[idx], [field]: isNaN(num) ? 0 : num };
    setInputs(newInputs);
  };

  const calculate = () => {
    const result = calculateSettlements(inputs);
    if (result.error) {
      setError(result.error);
      setSettlements([]);
    } else {
      setError(null);
      setSettlements(result.settlements);
      setStep('RESULTS');
    }
  };

  const confirmFinish = () => onFinishGame(settlements, inputs);

  const totalBuyIn = inputs.reduce((acc, curr) => acc + (curr.buyIn || 0), 0);
  const totalCashOut = inputs.reduce((acc, curr) => acc + (curr.cashOut || 0), 0);
  const diff = totalCashOut - totalBuyIn;
  const isBalanced = Math.abs(diff) < 0.01;

  const getP = (id: string) => allPlayers.find(p => p.id === id);

  // ── SELECT ──────────────────────────────────────────────────────────────────
  if (step === 'SELECT') {
    if (allPlayers.length === 0) {
      return (
        <div className="max-w-2xl mx-auto p-4 flex flex-col items-center justify-center min-h-[55vh] gap-4 text-center">
          <Users size={56} className="text-zinc-800" />
          <h2 className="text-2xl font-black text-zinc-400 uppercase tracking-wide">No Players Yet</h2>
          <p className="text-zinc-600 max-w-xs text-sm">
            Head to the <span className="text-amber-400 font-black">Players</span> tab to add your club members first.
          </p>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto p-4 relative z-10">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black text-white uppercase tracking-wide">Who's In?</h2>
            <p className="text-zinc-600 text-xs uppercase tracking-widest font-bold mt-0.5">Select players for this session</p>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="p-2 text-zinc-600 hover:text-zinc-300 transition rounded-lg hover:bg-zinc-900">
              <X size={20} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          {allPlayers.map(p => {
            const isSelected = selectedIds.has(p.id);
            return (
              <button
                key={p.id}
                onClick={() => togglePlayer(p.id)}
                className={`p-4 rounded-xl border-2 transition-all duration-150 flex flex-col items-center gap-2 relative overflow-hidden ${
                  isSelected
                    ? 'bg-amber-900/20 border-amber-500/60 ring-1 ring-amber-500/40'
                    : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                }`}
                style={isSelected ? { boxShadow: '0 0 20px rgba(251,191,36,0.1)' } : {}}
              >
                <div className={`w-16 h-16 rounded-full overflow-hidden border-2 flex items-center justify-center font-black text-xl transition-all ${
                  isSelected ? 'border-amber-500/60' : 'border-zinc-700 bg-zinc-800'
                }`}>
                  {p.avatar
                    ? <img src={p.avatar} alt={p.name} className="w-full h-full object-cover" />
                    : <span className={isSelected ? 'text-amber-400' : 'text-zinc-500'}>{p.name[0]}</span>
                  }
                </div>
                <span className={`font-bold text-sm truncate w-full text-center ${isSelected ? 'text-white' : 'text-zinc-400'}`}>
                  {p.name}
                </span>
                {isSelected && (
                  <div className="absolute top-2 right-2">
                    <UserCheck size={14} className="text-amber-400" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className="text-zinc-600 text-xs font-black uppercase tracking-widest">
            {selectedIds.size} selected {selectedIds.size < 2 && '— need at least 2'}
          </span>
        </div>
        <button
          onClick={startInput}
          disabled={selectedIds.size < 2}
          className="w-full py-4 font-black text-base uppercase tracking-widest rounded-xl transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
          style={selectedIds.size >= 2 ? {
            background: 'linear-gradient(135deg, #d97706, #f59e0b)',
            color: '#000',
            boxShadow: '0 0 30px rgba(251,191,36,0.3)'
          } : { background: '#27272a', color: '#71717a' }}
        >
          Deal Cards →
        </button>
      </div>
    );
  }

  // ── INPUT ───────────────────────────────────────────────────────────────────
  if (step === 'INPUT') {
    return (
      <div className="max-w-3xl mx-auto p-4 relative z-10 pb-44">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-black text-white uppercase tracking-wide">
              {initialSession ? 'Edit Stacks' : 'Record Stacks'}
            </h2>
            <p className="text-zinc-600 text-xs uppercase tracking-widest font-bold mt-0.5">
              Enter buy-in and final stack
            </p>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="p-2 text-zinc-600 hover:text-zinc-300 transition rounded-lg hover:bg-zinc-900">
              <X size={20} />
            </button>
          )}
        </div>

        {error && (
          <div className="bg-rose-950/40 border border-rose-800/60 text-rose-300 p-4 rounded-xl mb-5 flex items-start gap-3">
            <AlertTriangle size={18} className="flex-shrink-0 mt-0.5 text-rose-400" />
            <p className="text-sm font-semibold">{error}</p>
          </div>
        )}

        <div className="space-y-3 mb-4">
          {inputs.map((inp, idx) => {
            const player = getP(inp.playerId);
            const net = inp.cashOut - inp.buyIn;
            return (
              <div
                key={inp.playerId}
                className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center gap-4 hover:border-zinc-700 transition"
              >
                <div className="flex items-center gap-3 sm:w-36">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center font-black text-sm text-zinc-500">
                    {player?.avatar
                      ? <img src={player.avatar} alt="" className="w-full h-full object-cover" />
                      : player?.name[0]
                    }
                  </div>
                  <span className="font-bold text-zinc-200 truncate">{player?.name}</span>
                </div>

                <div className="flex-1 grid grid-cols-2 gap-3">
                  {(['buyIn', 'cashOut'] as const).map(field => (
                    <div key={field}>
                      <label className="text-[10px] text-zinc-600 uppercase font-black tracking-widest block mb-1.5">
                        {field === 'buyIn' ? 'Buy In' : 'Cash Out'}
                      </label>
                      <div className="relative">
                        <DollarSign size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
                        <input
                          type="number"
                          min="0"
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-lg py-2.5 pl-8 pr-3 text-white focus:ring-1 focus:ring-amber-500/60 outline-none font-mono text-sm transition"
                          value={inp[field] === 0 ? '' : inp[field]}
                          placeholder="0"
                          onChange={(e) => handleInputChange(idx, field, e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className={`sm:w-24 text-right font-mono font-black text-lg ${net > 0 ? 'text-emerald-400' : net < 0 ? 'text-rose-400' : 'text-zinc-600'}`}
                  style={net > 0 ? { textShadow: '0 0 12px rgba(52,211,153,0.4)' } : net < 0 ? { textShadow: '0 0 12px rgba(251,113,133,0.3)' } : {}}>
                  {net > 0 ? '+' : ''}{net.toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Flow hint */}
        <p className="text-center text-zinc-700 text-[10px] uppercase font-black tracking-widest mb-2">
          Enter stacks → Review settlements → Lock it in
        </p>

        {/* Sticky Footer */}
        <div className={`fixed bottom-[76px] left-0 right-0 border-t backdrop-blur-xl z-40 transition-colors duration-300 ${
          isBalanced ? 'bg-zinc-950/95 border-zinc-800' : 'bg-rose-950/80 border-rose-800/80'
        }`}>
          <div className="max-w-3xl mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="flex gap-5 text-sm">
              {[
                { label: 'Buy-In', val: `$${totalBuyIn.toFixed(2)}` },
                { label: 'Cash-Out', val: `$${totalCashOut.toFixed(2)}` },
                { label: 'Diff', val: `${diff > 0 ? '+' : ''}${diff.toFixed(2)}`, highlight: !isBalanced },
              ].map(item => (
                <div key={item.label} className="flex flex-col">
                  <span className={`text-[9px] uppercase font-black tracking-widest ${item.highlight ? 'text-rose-400' : 'text-zinc-600'}`}>
                    {item.label}
                  </span>
                  <span className={`font-mono font-black ${item.highlight ? 'text-rose-400' : isBalanced && item.label === 'Diff' ? 'text-emerald-400' : 'text-zinc-300'}`}>
                    {item.val}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                onClick={() => initialSession ? onCancel?.() : setStep('SELECT')}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white font-black rounded-xl transition text-sm uppercase tracking-wide"
              >
                Back
              </button>
              <button
                onClick={calculate}
                className="flex-1 sm:flex-none px-7 py-2.5 font-black rounded-xl transition flex items-center justify-center gap-2 text-sm uppercase tracking-wide"
                style={{
                  background: 'linear-gradient(135deg, #d97706, #f59e0b)',
                  color: '#000',
                  boxShadow: '0 0 20px rgba(251,191,36,0.25)'
                }}
              >
                <Calculator size={16} /> Review & Save →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── RESULTS ─────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-xl mx-auto p-4 relative z-10">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="text-3xl select-none text-zinc-800 mb-1">♠ ♥ ♦ ♣</div>
        <h2
          className="text-3xl font-black text-white uppercase tracking-widest"
          style={{ textShadow: '0 0 30px rgba(251,191,36,0.2)' }}
        >
          Settlement
        </h2>
        <p className="text-zinc-600 text-xs uppercase tracking-[0.3em] font-black mt-1">
          {settlements.length > 0 ? `${settlements.length} transfer${settlements.length > 1 ? 's' : ''} needed` : 'Everyone is square'}
        </p>
      </div>

      {/* Settlement cards */}
      <div
        className="bg-zinc-900/90 border border-zinc-800 rounded-2xl overflow-hidden mb-5"
        style={{ boxShadow: '0 0 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)' }}
      >
        {settlements.length > 0 ? settlements.map((s, i) => {
          const from = getP(s.fromId);
          const to = getP(s.toId);
          return (
            <div
              key={i}
              className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/60 last:border-0 hover:bg-zinc-800/20 transition group"
            >
              {/* From */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center font-black text-sm text-rose-400 border border-rose-900/40">
                  {from?.avatar
                    ? <img src={from.avatar} alt={from?.name} className="w-full h-full object-cover" />
                    : from?.name?.[0]?.toUpperCase() ?? '?'
                  }
                </div>
                <div className="min-w-0">
                  <div className="font-black text-rose-300 truncate">{from?.name}</div>
                  <div className="text-rose-600/60 text-[10px] uppercase font-bold tracking-wide">owes</div>
                </div>
              </div>

              {/* Amount */}
              <div className="flex flex-col items-center px-3 flex-shrink-0">
                <ArrowRight size={14} className="text-amber-500/50 mb-0.5" />
                <div
                  className="font-black font-mono text-xl text-amber-400"
                  style={{ textShadow: '0 0 20px rgba(251,191,36,0.5)' }}
                >
                  ${s.amount.toFixed(2)}
                </div>
              </div>

              {/* To */}
              <div className="flex items-center gap-3 min-w-0 flex-1 flex-row-reverse">
                <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center font-black text-sm text-emerald-400 border border-emerald-900/40">
                  {to?.avatar
                    ? <img src={to.avatar} alt={to?.name} className="w-full h-full object-cover" />
                    : to?.name?.[0]?.toUpperCase() ?? '?'
                  }
                </div>
                <div className="min-w-0 text-right">
                  <div className="font-black text-emerald-300 truncate">{to?.name}</div>
                  <div className="text-emerald-600/60 text-[10px] uppercase font-bold tracking-wide">collects</div>
                </div>
              </div>
            </div>
          );
        }) : (
          <div className="text-center py-12">
            <div className="text-4xl mb-3 select-none">🤝</div>
            <div className="text-white font-black text-lg uppercase tracking-widest">All Square</div>
            <div className="text-zinc-600 text-xs uppercase font-bold tracking-widest mt-1">No transfers needed</div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={() => setStep('INPUT')}
          className="flex-1 py-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white font-black rounded-xl transition text-sm uppercase tracking-widest"
        >
          Back
        </button>
        <button
          onClick={confirmFinish}
          className="flex-1 py-3.5 font-black rounded-xl transition flex items-center justify-center gap-2 text-sm uppercase tracking-widest"
          style={{
            background: 'linear-gradient(135deg, #d97706, #f59e0b)',
            color: '#000',
            boxShadow: '0 0 25px rgba(251,191,36,0.3)'
          }}
        >
          <Save size={16} /> {initialSession ? 'Update' : 'Lock It In'}
        </button>
      </div>
    </div>
  );
};

export default ActiveGame;
