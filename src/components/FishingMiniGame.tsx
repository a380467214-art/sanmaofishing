import React, { useEffect, useRef, useState } from 'react';
import { pixelAudio } from '../game/audio';
import { FISH_SPRITES } from '../game/sprites';
import type { FishSpecies, Lang } from '../game/types';
import { PixelSprite } from './PixelSprite';

interface FishingMiniGameProps {
  fish: FishSpecies;
  barHeightRatio: number; // e.g. 0.28..0.44
  progressSpeedBonus: number;
  isHolding: boolean;
  lang: Lang;
  onSuccess: () => void;
  onEscape: () => void;
}

export const FishingMiniGame: React.FC<FishingMiniGameProps> = ({
  fish,
  barHeightRatio,
  progressSpeedBonus,
  isHolding,
  lang,
  onSuccess,
  onEscape,
}) => {
  const holdingRef = useRef(isHolding);
  holdingRef.current = isHolding;

  const [barTop, setBarTop] = useState(0.55); // 0 (top) to 1 - barHeightRatio (bottom)
  const [fishPos, setFishPos] = useState(0.5); // 0.08..0.92
  const [progress, setProgress] = useState(28); // 0..100
  const [inZone, setInZone] = useState(true);

  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();
    let tickAccum = 0;
    let done = false;

    let bTop = 0.55;
    let bVel = 0;
    let fPos = 0.52;
    let fTarget = 0.3 + Math.random() * 0.4;
    let fTimer = 0.7;
    let prog = 28;

    const maxTop = 1 - barHeightRatio;
    const agility = 0.45 + fish.difficulty * 0.14;

    const step = (ts: number) => {
      if (done) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // Stardew-lite responsive bobber bar physics
      const accel = holdingRef.current ? -2.85 : 2.55;
      bVel += accel * dt;
      bVel *= Math.pow(0.18, dt);
      bTop += bVel * dt;

      if (bTop < 0) {
        bTop = 0;
        bVel = Math.max(0, bVel * -0.25);
      } else if (bTop > maxTop) {
        bTop = maxTop;
        bVel = Math.min(0, bVel * -0.25);
      }

      // Fish AI darting movement
      fTimer -= dt;
      if (fTimer <= 0) {
        fTarget = 0.09 + Math.random() * 0.82;
        fTimer = Math.max(0.32, 1.35 - fish.difficulty * 0.08 + Math.random() * 0.45);
      }
      const diff = fTarget - fPos;
      fPos += Math.sign(diff) * Math.min(Math.abs(diff), agility * dt);
      fPos = Math.max(0.07, Math.min(0.93, fPos));

      // Overlap check (generous slight forgiveness for joyful feel)
      const hit = fPos >= bTop - 0.03 && fPos <= bTop + barHeightRatio + 0.03;
      if (hit) {
        const gainRate = (27 + progressSpeedBonus * 35) * dt;
        prog = Math.min(100, prog + gainRate);
        tickAccum += dt;
        if (tickAccum > 0.16) {
          tickAccum = 0;
          pixelAudio.reelTick(prog > 72);
        }
      } else {
        const drainRate = (14 + fish.difficulty * 0.85) * dt;
        prog = Math.max(0, prog - drainRate);
      }

      setBarTop(bTop);
      setFishPos(fPos);
      setProgress(prog);
      setInZone(hit);

      if (prog >= 100) {
        done = true;
        onSuccess();
        return;
      }
      if (prog <= 0) {
        done = true;
        onEscape();
        return;
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      done = true;
      cancelAnimationFrame(raf);
    };
  }, [fish, barHeightRatio, progressSpeedBonus, onSuccess, onEscape]);

  const fishSprite = FISH_SPRITES[fish.id] || FISH_SPRITES.crucian_carp;

  return (
    <div className="reel-overlay">
      <div className="reel-panel">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: inZone ? '#8ff7a3' : '#ff9080' }}>
            {inZone ? (lang === 'zh' ? '咬紧了!' : 'LOCKED!') : (lang === 'zh' ? '快跟住!' : 'FOLLOW!')}
          </div>
          <div className="reel-track">
            <div
              className="reel-green-zone"
              style={{
                top: `${barTop * 100}%`,
                height: `${barHeightRatio * 100}%`,
                background: inZone ? 'rgba(82, 224, 108, 0.72)' : 'rgba(245, 165, 66, 0.48)',
                borderColor: inZone ? '#b8ffc4' : '#ffd166',
              }}
            />
            <div
              className="reel-fish-marker"
              style={{ top: `${fishPos * 100}%` }}
            >
              <PixelSprite matrix={fishSprite} scale={1.5} />
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#ffe082' }}>
            {Math.round(progress)}%
          </div>
          <div className="reel-progress-track">
            <div
              className="reel-progress-fill"
              style={{ height: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
