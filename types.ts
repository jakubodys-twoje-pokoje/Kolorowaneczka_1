
export interface ColorInfo {
  id: number;
  hex: string;
  rgb: [number, number, number];
  label: string;
}

export interface Region {
  colorId: number;
  centroid: { x: number; y: number };
  points: number; // Size of region to filter out noise
}

export type ProcessingState = 'IDLE' | 'STYLIZING' | 'QUANTIZING' | 'EXTRACTING_REGIONS' | 'COMPLETED' | 'ERROR';
