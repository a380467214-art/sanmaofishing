import React, { useEffect, useRef } from 'react';
import { drawMatrix, type PixelMatrix } from '../game/sprites';

interface PixelSpriteProps {
  matrix: PixelMatrix;
  scale?: number;
  silhouette?: boolean;
  className?: string;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  matrix,
  scale = 2,
  silhouette = false,
  className,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rows = matrix.grid.length;
  const cols = matrix.grid[0]?.length || 16;
  const width = cols * scale;
  const height = rows * scale;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    drawMatrix(ctx, matrix, 0, 0, scale, false, silhouette ? '#121824' : undefined);
  }, [matrix, scale, silhouette, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        imageRendering: 'pixelated',
        display: 'block',
      }}
    />
  );
};
