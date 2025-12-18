
import { ColorInfo, Region } from '../types';

/**
 * Basic color distance (Euclidean)
 */
const colorDist = (c1: [number, number, number], c2: [number, number, number]) => {
  return Math.sqrt(
    Math.pow(c1[0] - c2[0], 2) +
    Math.pow(c1[1] - c2[1], 2) +
    Math.pow(c1[2] - c2[2], 2)
  );
};

/**
 * Simple K-means like quantization
 */
export const quantizeColors = (ctx: CanvasRenderingContext2D, width: number, height: number, maxColors: number = 16): { imageData: ImageData, colors: ColorInfo[] } => {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  
  // 1. Sample pixels to find initial centroids
  const pixels: [number, number, number][] = [];
  const step = Math.max(1, Math.floor((width * height) / 2000));
  for (let i = 0; i < data.length; i += 4 * step) {
    pixels.push([data[i], data[i+1], data[i+2]]);
  }

  // Extract palette
  const colorCounts: Record<string, number> = {};
  pixels.forEach(p => {
    const key = `${Math.floor(p[0]/16)},${Math.floor(p[1]/16)},${Math.floor(p[2]/16)}`;
    colorCounts[key] = (colorCounts[key] || 0) + 1;
  });

  const sortedKeys = Object.keys(colorCounts).sort((a, b) => colorCounts[b] - colorCounts[a]);
  const centroids = sortedKeys.slice(0, maxColors).map(key => {
    const [r, g, b] = key.split(',').map(v => parseInt(v) * 16 + 8);
    return [r, g, b] as [number, number, number];
  });

  const colors: ColorInfo[] = centroids.map((rgb, i) => ({
    id: i + 1,
    hex: `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`,
    rgb,
    label: (i + 1).toString()
  }));

  // 2. Reassign every pixel to nearest centroid
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i+1];
    const b = data[i+2];
    
    let minDist = Infinity;
    let bestColor = colors[0];
    
    for (const color of colors) {
      const d = colorDist([r, g, b], color.rgb);
      if (d < minDist) {
        minDist = d;
        bestColor = color;
      }
    }
    
    data[i] = bestColor.rgb[0];
    data[i+1] = bestColor.rgb[1];
    data[i+2] = bestColor.rgb[2];
  }

  return { imageData: imgData, colors };
};

/**
 * Extract regions for labeling with higher density for better "pro" look
 */
export const extractRegions = (imageData: ImageData, colors: ColorInfo[]): Region[] => {
  const { width, height, data } = imageData;
  const regions: Region[] = [];

  const getIdx = (x: number, y: number) => (y * width + x) * 4;

  // We sample a grid to place labels.
  // Smaller step means more labels (better for complex pictures)
  const step = 30; 

  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      const idx = getIdx(Math.floor(x), Math.floor(y));
      const r = data[idx];
      const g = data[idx+1];
      const b = data[idx+2];
      
      const color = colors.find(c => colorDist(c.rgb, [r, g, b]) < 10);
      if (color) {
        regions.push({
          colorId: color.id,
          centroid: { x: Math.floor(x), y: Math.floor(y) },
          points: 1
        });
      }
    }
  }

  return regions;
};
