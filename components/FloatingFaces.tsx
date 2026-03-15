import React, { useMemo } from 'react';
import { Player } from '../types';

interface FloatingFacesProps {
  players: Player[];
}

// Deterministic pseudo-random number seeded from a string, returns 0..1
function seededRand(seed: string, index: number): number {
  let hash = index * 2654435761;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = (hash * 1664525 + 1013904223) & 0xffffffff;
  }
  return (hash >>> 0) / 0xffffffff;
}

const FloatingFaces: React.FC<FloatingFacesProps> = ({ players }) => {
  const faces = useMemo(() => {
    const activePlayers = players.filter(p => p.avatar);
    if (activePlayers.length === 0) return [];

    // Use player IDs as seeds so positions are stable between renders
    const seedKey = activePlayers.map(p => p.id).join(',');

    return Array.from({ length: 12 }).map((_, i) => {
      const player = activePlayers[i % activePlayers.length];
      const r = (offset: number) => seededRand(seedKey, i * 10 + offset);

      const isLeft = r(0) > 0.5;
      // Strict margins: Left (0-15%) or Right (85-100%)
      const xPos = isLeft ? r(1) * 15 : 85 + r(2) * 15;
      const yPos = r(3) * 100;
      const size = 60 + r(4) * 40; // 60px to 100px

      return {
        id: `face-${i}`,
        src: player.avatar,
        style: {
          left: `${xPos}%`,
          top: `${yPos}%`,
          width: `${size}px`,
          height: `${size}px`,
          transform: `rotate(${r(5) * 30 - 15}deg)`,
          opacity: 0.15,
          animationDelay: `${r(6) * 5}s`,
          animationDuration: `${5 + r(7) * 5}s`
        }
      };
    });
  }, [players]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {faces.map((face) => (
        <img
          key={face.id}
          src={face.src}
          alt=""
          className="absolute rounded-full object-cover border-2 border-zinc-800 grayscale hover:grayscale-0 transition-all duration-1000 animate-float"
          style={face.style}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/90 via-zinc-950/80 to-zinc-950/90" />
    </div>
  );
};

export default FloatingFaces;
