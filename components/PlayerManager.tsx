import React, { useState, useRef } from 'react';
import { Player, GameSession } from '../types';
import { compressImage } from '../utils/logic';
import { Camera, Trash2, UserPlus, ChevronRight } from 'lucide-react';
import PlayerProfile from './PlayerProfile';

interface PlayerManagerProps {
  players: Player[];
  sessions: GameSession[];
  onAddPlayer: (player: Player) => void;
  onDeletePlayer: (id: string) => void;
  onUpdateStatement: (playerId: string, statement: string) => void;
}

const PlayerManager: React.FC<PlayerManagerProps> = ({ players, sessions, onAddPlayer, onDeletePlayer, onUpdateStatement }) => {
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<string | undefined>(undefined);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const compressed = await compressImage(e.target.files[0]);
        setNewAvatar(compressed);
      } catch (err) {
        console.error("Image processing failed", err);
        alert("Could not process image.");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const newPlayer: Player = {
      id: crypto.randomUUID(),
      name: newName.trim(),
      avatar: newAvatar,
      totalWinnings: 0,
      gamesPlayed: 0
    };

    onAddPlayer(newPlayer);
    setNewName('');
    setNewAvatar(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectedPlayer = selectedPlayerId ? players.find(p => p.id === selectedPlayerId) ?? null : null;

  return (
    <div className="space-y-8 relative z-10 max-w-2xl mx-auto p-4">
      {/* Player Profile Modal */}
      {selectedPlayer && (
        <PlayerProfile
          player={selectedPlayer}
          sessions={sessions}
          onClose={() => setSelectedPlayerId(null)}
          onUpdateStatement={onUpdateStatement}
        />
      )}
      <div className="bg-zinc-900/80 backdrop-blur-md p-6 rounded-2xl border border-zinc-800 shadow-xl">
        <h2 className="text-xl font-bold mb-4 text-amber-400 flex items-center gap-2">
          <UserPlus size={20} /> Add New Player
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="w-full">
            <label className="block text-xs text-zinc-400 mb-1">Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 text-white p-3 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none transition"
              placeholder="e.g. The Shark"
            />
          </div>

          <div className="flex-shrink-0">
             <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-12 h-12 rounded-lg border border-dashed border-zinc-600 flex items-center justify-center hover:bg-zinc-800 transition overflow-hidden relative"
            >
              {newAvatar ? (
                <img src={newAvatar} alt="preview" className="w-full h-full object-cover" />
              ) : (
                <Camera size={20} className="text-zinc-500" />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={!newName}
            className="bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 px-6 py-3 rounded-lg font-black transition shadow-lg shadow-amber-900/20"
          >
            Add
          </button>
        </form>
      </div>

      {players.length === 0 && (
        <div className="text-center py-14">
          <div className="text-4xl text-zinc-800 select-none mb-3 tracking-widest">♠ ♥ ♦ ♣</div>
          <p className="text-zinc-600 font-black uppercase tracking-widest text-xs">No players yet — add one above</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {players.map(player => {
          const isPositive = player.totalWinnings >= 0;
          const avgPerGame = player.gamesPlayed > 0 ? player.totalWinnings / player.gamesPlayed : 0;
          return (
            <div key={player.id} className="group relative">
              {/* Clickable profile area */}
              <button
                onClick={() => setSelectedPlayerId(player.id)}
                className="w-full bg-zinc-900/60 backdrop-blur-sm border border-zinc-800 p-4 rounded-xl flex items-center gap-4 hover:border-zinc-600 hover:bg-zinc-900/80 transition-all duration-200 text-left"
                style={{ boxShadow: 'none' }}
              >
                {/* Avatar */}
                <div
                  className="w-12 h-12 rounded-full flex-shrink-0 overflow-hidden flex items-center justify-center font-black text-base border-2 transition-all duration-300"
                  style={{
                    borderColor: isPositive ? 'rgba(52,211,153,0.4)' : 'rgba(251,113,133,0.35)',
                    background: '#18181b',
                    color: isPositive ? '#34d399' : '#fb7185',
                  }}
                >
                  {player.avatar
                    ? <img src={player.avatar} alt={player.name} className="w-full h-full object-cover" />
                    : player.name[0].toUpperCase()
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-zinc-100 truncate leading-tight">{player.name}</h3>
                    {player.statement && (
                      <span className="text-zinc-600 text-[9px] italic truncate max-w-[80px]">"{player.statement}"</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    <span className={`text-xs font-mono font-black ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {player.totalWinnings > 0 ? '+' : ''}{player.totalWinnings.toFixed(2)}
                    </span>
                    <span className="text-zinc-800 text-xs">·</span>
                    <span className="text-xs text-zinc-600">
                      {player.gamesPlayed}g
                    </span>
                    {player.gamesPlayed > 0 && (
                      <>
                        <span className="text-zinc-800 text-xs">·</span>
                        <span className={`text-xs font-mono ${avgPerGame >= 0 ? 'text-emerald-500/60' : 'text-rose-500/60'}`}>
                          avg {avgPerGame >= 0 ? '+' : ''}{avgPerGame.toFixed(2)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Chevron hint */}
                <ChevronRight size={14} className="text-zinc-700 group-hover:text-amber-400 flex-shrink-0 transition-colors duration-200" />
              </button>

              {/* Delete button — top-right corner on hover */}
              <button
                onClick={(e) => { e.stopPropagation(); onDeletePlayer(player.id); }}
                className="absolute top-2 right-2 p-1.5 text-zinc-700 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all duration-150 hover:bg-rose-950/40 rounded-lg z-10"
                title="Delete Player"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PlayerManager;
