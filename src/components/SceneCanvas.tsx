import React, { useEffect, useRef } from 'react';
import { drawMatrix, getCatSprite, ICON_SPRITES } from '../game/sprites';
import type { CatAnimState, CatId, FishingPhase, ResolvedTime } from '../game/types';

export interface SceneParticle {
  id: number;
  kind: 'heart' | 'sparkle' | 'splash' | 'steam' | 'zzz' | 'coin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface SceneCanvasProps {
  timeOfDay: ResolvedTime;
  ownedDecors: string[];
  rodColor: string;
  fishingPhase: FishingPhase;
  catAnims: Record<CatId, CatAnimState>;
  teaserTarget: CatId | null;
  particleTrigger: { seq: number; kind: SceneParticle['kind']; catId?: CatId; count?: number };
  onCatClick: (catId: CatId) => void;
  onWaterClick: () => void;
}

const LOGICAL_W = 256;
const LOGICAL_H = 176;

const TIME_PALETTES: Record<
  ResolvedTime,
  {
    skyTop: string;
    skyMid: string;
    skyLow: string;
    wallMain: string;
    wallShade: string;
    roof: string;
    roofEdge: string;
    waterTop: string;
    waterDeep: string;
    waterSparkle: string;
    lanternGlow: string;
    sunMoon: string;
    isNight: boolean;
  }
> = {
  morning: {
    skyTop: '#6ec4e8',
    skyMid: '#a7def2',
    skyLow: '#fae6c0',
    wallMain: '#d4d9de',
    wallShade: '#9aa7b5',
    roof: '#3a4659',
    roofEdge: '#54647d',
    waterTop: '#3c9bc2',
    waterDeep: '#226b91',
    waterSparkle: '#c4f2ff',
    lanternGlow: 'rgba(255, 130, 70, 0.16)',
    sunMoon: '#fff4a8',
    isNight: false,
  },
  sunset: {
    skyTop: '#4c386e',
    skyMid: '#c45b68',
    skyLow: '#f7a55e',
    wallMain: '#c9b3a8',
    wallShade: '#8c726d',
    roof: '#33283d',
    roofEdge: '#57405e',
    waterTop: '#a6576c',
    waterDeep: '#4a3052',
    waterSparkle: '#ffd38c',
    lanternGlow: 'rgba(255, 145, 58, 0.3)',
    sunMoon: '#ff8e52',
    isNight: false,
  },
  night: {
    skyTop: '#0d1429',
    skyMid: '#182547',
    skyLow: '#273a61',
    wallMain: '#69758a',
    wallShade: '#434d61',
    roof: '#1b2233',
    roofEdge: '#323e57',
    waterTop: '#183457',
    waterDeep: '#0d1d36',
    waterSparkle: '#ffe184',
    lanternGlow: 'rgba(255, 152, 54, 0.45)',
    sunMoon: '#fff6cc',
    isNight: true,
  },
};

export const SceneCanvas: React.FC<SceneCanvasProps> = ({
  timeOfDay,
  ownedDecors,
  rodColor,
  fishingPhase,
  catAnims,
  teaserTarget,
  particleTrigger,
  onCatClick,
  onWaterClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SceneParticle[]>([]);
  const catPosRef = useRef<Record<CatId, { x: number; y: number; flip: boolean }>>({
    huizong: { x: 112, y: 103, flip: false },
    jiaojiao: { x: 48, y: 78, flip: false },
    yuanbao: { x: 76, y: 106, flip: false },
  });

  const propsRef = useRef({
    timeOfDay,
    ownedDecors,
    rodColor,
    fishingPhase,
    catAnims,
    teaserTarget,
  });
  propsRef.current = {
    timeOfDay,
    ownedDecors,
    rodColor,
    fishingPhase,
    catAnims,
    teaserTarget,
  };

  // Spawn requested burst particles (hearts, coins, sparkles, splashes)
  useEffect(() => {
    if (particleTrigger.seq === 0) return;
    const count = particleTrigger.count || 5;
    let ox = 185;
    let oy = 142;
    if (particleTrigger.catId) {
      const p = catPosRef.current[particleTrigger.catId];
      ox = p.x + 12;
      oy = p.y + 4;
    }
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random(),
        kind: particleTrigger.kind,
        x: ox + (Math.random() - 0.5) * 18,
        y: oy + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 14,
        vy: -14 - Math.random() * 14,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
      });
    }
  }, [particleTrigger]);

  useEffect(() => {
    let raf = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let steamTimer = 0;

    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;
      steamTimer += dt;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) {
        raf = requestAnimationFrame(render);
        return;
      }

      const {
        timeOfDay: tod,
        ownedDecors: decors,
        rodColor: rColor,
        fishingPhase: fPhase,
        catAnims: anims,
        teaserTarget: tTarget,
      } = propsRef.current;

      const pal = TIME_PALETTES[tod];
      const frame = Math.floor(elapsed * 4);
      ctx.imageSmoothingEnabled = false;

      // 1. SKY BANDS (16-bit stepped gradient)
      ctx.fillStyle = pal.skyTop;
      ctx.fillRect(0, 0, LOGICAL_W, 28);
      ctx.fillStyle = pal.skyMid;
      ctx.fillRect(0, 28, LOGICAL_W, 26);
      ctx.fillStyle = pal.skyLow;
      ctx.fillRect(0, 54, LOGICAL_W, 28);

      // Sun / Moon & Stars / Clouds
      if (pal.isNight) {
        // Twinkling pixel stars
        const stars = [
          [18, 12], [44, 8], [76, 18], [134, 9], [166, 15], [202, 10], [236, 20], [186, 28],
        ];
        stars.forEach(([sx, sy], idx) => {
          const bright = (frame + idx) % 6 !== 0;
          ctx.fillStyle = bright ? '#fff6cc' : '#6c82b8';
          ctx.fillRect(sx, sy, 2, 2);
        });
        // Crescent moon
        ctx.fillStyle = pal.sunMoon;
        ctx.fillRect(216, 14, 12, 12);
        ctx.fillStyle = pal.skyTop;
        ctx.fillRect(220, 14, 8, 8);
      } else {
        // Sun
        ctx.fillStyle = pal.sunMoon;
        ctx.fillRect(214, tod === 'sunset' ? 42 : 14, 14, 14);
        // Drifting pixel clouds
        const cloudX = Math.floor((elapsed * 3) % (LOGICAL_W + 40)) - 20;
        ctx.fillStyle = tod === 'sunset' ? '#ffd0a6' : '#ffffff';
        ctx.fillRect(cloudX, 16, 22, 5);
        ctx.fillRect(cloudX + 4, 13, 14, 4);
        const cloudX2 = Math.floor(((elapsed * 2 + 120) % (LOGICAL_W + 40))) - 20;
        ctx.fillRect(cloudX2, 26, 18, 4);
        ctx.fillRect(cloudX2 + 3, 23, 10, 3);
      }

      // 2. DISTANT JIANGNAN SILHOUETTE (Horse-head white walls & grey tiled roofs across river)
      ctx.fillStyle = pal.wallShade;
      ctx.fillRect(150, 52, 106, 28);
      ctx.fillStyle = pal.wallMain;
      ctx.fillRect(156, 56, 36, 24);
      ctx.fillRect(202, 50, 44, 30);
      // Horse-head gables (马头墙)
      ctx.fillStyle = pal.roof;
      ctx.fillRect(154, 52, 40, 4);
      ctx.fillRect(160, 48, 28, 4);
      ctx.fillRect(200, 46, 48, 4);
      ctx.fillRect(208, 42, 32, 4);
      // Warm distant windows at night/sunset
      if (tod !== 'morning') {
        ctx.fillStyle = '#ffcb66';
        ctx.fillRect(164, 62, 5, 6);
        ctx.fillRect(178, 62, 5, 6);
        ctx.fillRect(214, 58, 6, 7);
        ctx.fillRect(228, 58, 6, 7);
      }
      // Stone arch bridge far right
      ctx.fillStyle = pal.wallShade;
      ctx.fillRect(210, 74, 46, 10);
      ctx.fillStyle = pal.waterTop;
      ctx.fillRect(222, 78, 16, 6);

      // 3. LEFT JIANGNAN OLD STREET BUILDING (Qingzhuan bricks & grey curved tiles)
      ctx.fillStyle = pal.wallMain;
      ctx.fillRect(0, 36, 120, 76);
      // Qingzhuan (blue-grey brick) texture accents
      ctx.fillStyle = pal.wallShade;
      for (let by = 40; by < 108; by += 8) {
        for (let bx = (by % 16 === 0 ? 4 : 10); bx < 116; bx += 16) {
          ctx.fillRect(bx, by, 7, 2);
        }
      }
      // Curved Jiangnan grey tiled eaves (青砖灰瓦)
      ctx.fillStyle = pal.roof;
      ctx.fillRect(0, 26, 126, 12);
      ctx.fillStyle = pal.roofEdge;
      for (let rx = 2; rx < 124; rx += 6) {
        ctx.fillRect(rx, 28, 4, 8);
      }
      // Upturned eave tip
      ctx.fillStyle = pal.roof;
      ctx.fillRect(124, 24, 6, 6);
      ctx.fillRect(128, 22, 4, 4);

      // Signboard: "三猫鱼饼" wooden plaque
      ctx.fillStyle = '#3b2112';
      ctx.fillRect(24, 42, 66, 16);
      ctx.fillStyle = '#e8b64d';
      ctx.fillRect(26, 44, 62, 12);
      ctx.fillStyle = '#5c2214';
      ctx.fillRect(27, 45, 60, 10);
      // Pixel calligraphy dots on signboard
      ctx.fillStyle = '#ffe285';
      for (let sx = 32; sx <= 76; sx += 14) {
        ctx.fillRect(sx, 47, 8, 2);
        ctx.fillRect(sx + 1, 50, 6, 2);
        ctx.fillRect(sx + 2, 53, 5, 1);
      }

      // 4. WOODEN FISH CAKE STALL (木质鱼饼摊)
      // Support pillars
      ctx.fillStyle = '#5c3318';
      ctx.fillRect(12, 58, 6, 52);
      ctx.fillRect(102, 58, 6, 52);
      // Awning stripes
      for (let ax = 8; ax < 114; ax += 8) {
        ctx.fillStyle = (ax / 8) % 2 === 0 ? '#b8322a' : '#f2d9b1';
        ctx.fillRect(ax, 58, 8, 9);
      }
      ctx.fillStyle = '#6e1e19';
      ctx.fillRect(8, 67, 106, 2);

      // Counter base
      ctx.fillStyle = '#7d4924';
      ctx.fillRect(14, 92, 92, 20);
      ctx.fillStyle = '#a86938';
      ctx.fillRect(12, 89, 96, 4);
      ctx.fillStyle = '#4f2c14';
      for (let cx = 20; cx < 102; cx += 12) {
        ctx.fillRect(cx, 94, 2, 16);
      }

      // Sizzling fish-cake griddle on counter
      ctx.fillStyle = '#252a33';
      ctx.fillRect(20, 86, 26, 5);
      // Golden pixel fish cakes sizzling!
      ctx.fillStyle = '#f2b138';
      ctx.fillRect(23, 84, 5, 3);
      ctx.fillRect(30, 84, 5, 3);
      ctx.fillRect(37, 84, 5, 3);
      ctx.fillStyle = '#fff0a6';
      ctx.fillRect(24, 84, 2, 1);
      ctx.fillRect(31, 84, 2, 1);
      ctx.fillRect(38, 84, 2, 1);

      // Periodic griddle steam
      if (steamTimer > 0.7) {
        steamTimer = 0;
        particlesRef.current.push({
          id: Math.random(),
          kind: 'steam',
          x: 26 + Math.random() * 14,
          y: 83,
          vx: (Math.random() - 0.5) * 3,
          vy: -7,
          life: 0,
          maxLife: 1.1,
        });
      }

      // 5. PIXEL RIVER WATER (波光粼粼的像素水面)
      ctx.fillStyle = pal.waterTop;
      ctx.fillRect(0, 112, LOGICAL_W, 64);
      ctx.fillStyle = pal.waterDeep;
      ctx.fillRect(0, 134, LOGICAL_W, 42);

      // Animated pixel water ripples & sparkles
      ctx.fillStyle = pal.waterSparkle;
      for (let row = 0; row < 6; row++) {
        const wy = 117 + row * 9;
        const speed = row % 2 === 0 ? 7 : -5;
        for (let i = 0; i < 6; i++) {
          const wx = Math.floor(((i * 46 + elapsed * speed + row * 17) % (LOGICAL_W + 20) + LOGICAL_W + 20) % (LOGICAL_W + 20)) - 10;
          const len = 5 + ((i + row) % 3) * 3;
          ctx.fillRect(wx, wy, len, 1);
        }
      }

      // Warm red lantern reflection on water!
      ctx.fillStyle = pal.isNight ? 'rgba(255, 118, 66, 0.35)' : 'rgba(255, 140, 82, 0.16)';
      const sway = Math.round(Math.sin(elapsed * 2.5) * 2);
      ctx.fillRect(14 + sway, 136, 10, 4);
      ctx.fillRect(102 - sway, 138, 12, 4);

      // 6. WOODEN RIVERSIDE PIER (水边木栈道)
      // Pier pilings in water
      ctx.fillStyle = '#472814';
      ctx.fillRect(14, 126, 6, 18);
      ctx.fillRect(62, 126, 6, 18);
      ctx.fillRect(114, 126, 6, 18);
      ctx.fillRect(138, 126, 6, 18);
      // Main wooden deck
      ctx.fillStyle = '#8c562c';
      ctx.fillRect(0, 110, 148, 18);
      ctx.fillStyle = '#ad6f3e';
      ctx.fillRect(0, 110, 148, 3);
      ctx.fillStyle = '#5c3518';
      for (let px = 0; px < 148; px += 10) {
        ctx.fillRect(px, 112, 1, 16);
      }
      ctx.fillRect(0, 126, 148, 2);

      // 7. DEFAULT WARM RED LANTERNS (暖红像素灯笼)
      const drawLantern = (lx: number, ly: number) => {
        const lSway = Math.round(Math.sin(elapsed * 2 + lx * 0.1) * 1);
        const x = lx + lSway;
        // Glow halo
        ctx.fillStyle = pal.lanternGlow;
        ctx.fillRect(x - 5, ly - 3, 18, 18);
        // String
        ctx.fillStyle = '#241a15';
        ctx.fillRect(x + 3, ly - 4, 2, 4);
        // Caps
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x + 1, ly, 6, 2);
        ctx.fillRect(x + 1, ly + 9, 6, 2);
        // Red body
        ctx.fillStyle = '#e03c31';
        ctx.fillRect(x, ly + 2, 8, 7);
        ctx.fillStyle = '#ff8b52';
        ctx.fillRect(x + 2, ly + 3, 4, 5);
        // Tassel
        ctx.fillStyle = '#ff6047';
        ctx.fillRect(x + 3, ly + 11, 2, 4);
      };

      drawLantern(12, 36);
      drawLantern(106, 36);

      // 8. PURCHASED PIXEL DECORATIONS (rendered live in the scene!)
      // (a) Red Lantern String
      if (decors.includes('lanterns')) {
        ctx.fillStyle = '#261a14';
        ctx.fillRect(16, 34, 132, 1);
        drawLantern(42, 35);
        drawLantern(74, 35);
        drawLantern(134, 40);
      }
      // (b) Koi Wind Chime under awning
      if (decors.includes('windchime')) {
        const chimeX = 116 + Math.round(Math.sin(elapsed * 3.5) * 1);
        ctx.fillStyle = '#2b2420';
        ctx.fillRect(116, 38, 1, 6);
        ctx.fillStyle = '#ff6b4a';
        ctx.fillRect(chimeX - 2, 44, 6, 4);
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(chimeX, 45, 2, 2);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(chimeX, 49, 2, 6);
      }
      // (c) Lucky Maneki-neko on Jiaojiao's counter
      if (decors.includes('luckycat')) {
        const wave = frame % 2 === 0;
        ctx.fillStyle = '#14171f';
        ctx.fillRect(88, 77, 10, 12);
        ctx.fillStyle = '#ffd64f';
        ctx.fillRect(89, 78, 8, 10);
        ctx.fillStyle = '#e03c31';
        ctx.fillRect(89, 83, 8, 2); // red collar
        // Waving paw
        ctx.fillStyle = '#ffd64f';
        ctx.fillRect(96, wave ? 76 : 79, 3, 4);
      }
      // (d) Yuanbao's Dried-Fish Pillow on the pier
      if (decors.includes('pillow')) {
        ctx.fillStyle = '#14171f';
        ctx.fillRect(46, 114, 24, 10);
        ctx.fillStyle = '#f2c179';
        ctx.fillRect(47, 115, 22, 8);
        ctx.fillStyle = '#d99543';
        ctx.fillRect(52, 117, 12, 4);
        ctx.fillStyle = '#fff1cc';
        ctx.fillRect(49, 116, 5, 2);
      }
      // (e) Jiangnan Celadon Tea Table on the pier
      if (decors.includes('teaset')) {
        ctx.fillStyle = '#472814';
        ctx.fillRect(14, 112, 22, 12);
        ctx.fillStyle = '#6e4122';
        ctx.fillRect(12, 110, 26, 4);
        // Celadon teapot & cups
        ctx.fillStyle = '#73bfa8';
        ctx.fillRect(19, 106, 7, 5);
        ctx.fillStyle = '#a8e6cf';
        ctx.fillRect(20, 107, 4, 2);
        ctx.fillRect(29, 108, 3, 2);
      }

      // 9. THREE PIXEL CATS (with gentle idle/walk patrol & expressive states)
      // Jiaojiao stands behind the fish-cake counter
      const jx = 56 + (anims.jiaojiao === 'walk' ? Math.round(Math.sin(elapsed * 2) * 8) : 0);
      const jy = 66 + (anims.jiaojiao === 'play' ? -Math.abs(Math.round(Math.sin(elapsed * 10) * 4)) : 0);
      catPosRef.current.jiaojiao = { x: jx, y: jy, flip: false };
      drawMatrix(ctx, getCatSprite('jiaojiao', anims.jiaojiao, frame), jx, jy, 1);

      // Yuanbao hangs out on the wooden pier (near fish pillow if owned, patrolling happily)
      const yuanbaoPatrol =
        anims.yuanbao === 'idle' || anims.yuanbao === 'walk'
          ? Math.round(Math.sin(elapsed * 0.7) * 14)
          : 0;
      const yx = (decors.includes('pillow') ? 54 : 68) + yuanbaoPatrol;
      const yy = 95 + (anims.yuanbao === 'play' ? -Math.abs(Math.round(Math.sin(elapsed * 9) * 5)) : 0);
      const yFlip = Math.cos(elapsed * 0.7) < 0 && anims.yuanbao === 'walk';
      catPosRef.current.yuanbao = { x: yx, y: yy, flip: yFlip };
      drawMatrix(
        ctx,
        getCatSprite('yuanbao', Math.abs(Math.cos(elapsed * 0.7)) > 0.45 && anims.yuanbao === 'idle' ? 'walk' : anims.yuanbao, frame),
        yx,
        yy,
        1,
        yFlip
      );

      // Huizong stands proudly at the edge of the wooden pier with his fishing rod!
      const hx = 114;
      const hy = 94 + (anims.huizong === 'play' ? -Math.abs(Math.round(Math.sin(elapsed * 9) * 4)) : 0);
      catPosRef.current.huizong = { x: hx, y: hy, flip: false };
      drawMatrix(ctx, getCatSprite('huizong', anims.huizong, frame), hx, hy, 1);

      // Teaser wand animation if actively teasing a cat
      if (tTarget) {
        const tp = catPosRef.current[tTarget];
        const wandWave = Math.round(Math.sin(elapsed * 12) * 5);
        ctx.fillStyle = '#e0b05c';
        ctx.fillRect(tp.x + 18, tp.y - 12, 2, 16);
        ctx.fillStyle = '#ff668a';
        ctx.fillRect(tp.x + 14 + wandWave, tp.y - 10, 6, 4);
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(tp.x + 15 + wandWave, tp.y - 9, 3, 2);
      }

      // 10. FISHING ROD, LINE, BOBBER & RIPPLES
      const rodBaseX = hx + 20;
      const rodBaseY = hy + 12;
      const rodTipX = fPhase === 'casting' ? hx + 34 : fPhase === 'reeling' ? hx + 44 : hx + 40;
      const rodTipY = fPhase === 'casting' ? hy - 14 : fPhase === 'reeling' ? hy - 6 + (frame % 2) * 2 : hy - 8;

      // Pixel Bresenham-ish rod line
      ctx.strokeStyle = rColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rodBaseX, rodBaseY);
      ctx.lineTo(rodTipX, rodTipY);
      ctx.stroke();

      if (fPhase === 'casting' || fPhase === 'waiting' || fPhase === 'bite' || fPhase === 'reeling') {
        const bobberX = 194 + (fPhase === 'reeling' ? Math.round(Math.sin(elapsed * 18) * 4) : 0);
        const bobberBaseY = 144;
        const bobberY =
          fPhase === 'bite'
            ? bobberBaseY + 4
            : fPhase === 'reeling'
              ? bobberBaseY + Math.round(Math.cos(elapsed * 14) * 3)
              : bobberBaseY + Math.round(Math.sin(elapsed * 3.5) * 1.5);

        // Fishing string
        ctx.strokeStyle = 'rgba(240, 248, 255, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rodTipX, rodTipY);
        ctx.lineTo(bobberX, bobberY);
        ctx.stroke();

        // Expanding pixel water ripples around bobber
        const rippleR = Math.floor((elapsed * 14) % 14) + 3;
        ctx.strokeStyle = pal.waterSparkle;
        ctx.lineWidth = 1;
        ctx.strokeRect(
          Math.round(bobberX - rippleR),
          Math.round(bobberY - Math.floor(rippleR * 0.35)),
          rippleR * 2,
          Math.max(2, Math.floor(rippleR * 0.7))
        );

        // Red-white pixel bobber
        ctx.fillStyle = '#14171f';
        ctx.fillRect(bobberX - 3, bobberY - 4, 6, 7);
        ctx.fillStyle = '#ff4238';
        ctx.fillRect(bobberX - 2, bobberY - 3, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bobberX - 2, bobberY, 4, 2);

        // Bouncing "!" alert on bite!
        if (fPhase === 'bite') {
          const bounceY = Math.round(Math.abs(Math.sin(elapsed * 16)) * 5);
          drawMatrix(ctx, ICON_SPRITES.alert, bobberX - 4, bobberY - 22 - bounceY, 2);
          // Splash dots
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bobberX - 8, bobberY - 4, 2, 2);
          ctx.fillRect(bobberX + 7, bobberY - 5, 2, 2);
          ctx.fillRect(bobberX - 5, bobberY - 9, 2, 2);
          ctx.fillRect(bobberX + 5, bobberY - 8, 2, 2);
        }
      }

      // 11. AMBIENT FIREFLIES AT NIGHT
      if (pal.isNight) {
        for (let i = 0; i < 5; i++) {
          const fx = Math.round(145 + Math.sin(elapsed * 0.8 + i * 1.9) * 50 + i * 16);
          const fy = Math.round(88 + Math.cos(elapsed * 1.1 + i * 2.1) * 18);
          ctx.fillStyle = (frame + i) % 2 === 0 ? '#ffe97d' : '#b8e05a';
          ctx.fillRect(fx, fy, 2, 2);
        }
      }

      // 12. ACTIVE PARTICLES (hearts, coins, steam, splashes, sparkles)
      const alive: SceneParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'heart') {
          drawMatrix(ctx, ICON_SPRITES.heart, Math.round(p.x), Math.round(p.y), 1);
        } else if (p.kind === 'coin') {
          drawMatrix(ctx, ICON_SPRITES.coin, Math.round(p.x), Math.round(p.y), 1);
        } else if (p.kind === 'steam') {
          ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        } else if (p.kind === 'sparkle') {
          ctx.fillStyle = '#ffe566';
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        } else {
          ctx.fillStyle = '#d9f6ff';
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
        alive.push(p);
      }
      particlesRef.current = alive;

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
    const y = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;

    // Hit-test each pixel cat (generous 28x28 hitbox for mobile taps)
    const cats: CatId[] = ['yuanbao', 'huizong', 'jiaojiao'];
    for (const cid of cats) {
      const pos = catPosRef.current[cid];
      if (x >= pos.x - 4 && x <= pos.x + 28 && y >= pos.y - 4 && y <= pos.y + 28) {
        onCatClick(cid);
        return;
      }
    }

    // Clicking the river area triggers cast / hook!
    if (x > 135 && y > 105) {
      onWaterClick();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_W}
      height={LOGICAL_H}
      className="scene-canvas"
      onClick={handleCanvasClick}
    />
  );
};
