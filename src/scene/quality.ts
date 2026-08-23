export type QualityPreset = 'low' | 'medium' | 'high';

export interface QualitySettings {
  dpr: number | [number, number];
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  vegetationDetail: number;
  contactShadows: boolean;
  pointLights: boolean;
}

export const QUALITY_SETTINGS: Readonly<Record<QualityPreset, QualitySettings>> = {
  low: {
    dpr: 1,
    antialias: false,
    shadows: false,
    shadowMapSize: 512,
    vegetationDetail: 0.45,
    contactShadows: false,
    pointLights: false,
  },
  medium: {
    dpr: [1, 1.5],
    antialias: true,
    shadows: true,
    shadowMapSize: 1024,
    vegetationDetail: 0.7,
    contactShadows: true,
    pointLights: false,
  },
  high: {
    dpr: [1, 2],
    antialias: true,
    shadows: true,
    shadowMapSize: 2048,
    vegetationDetail: 1,
    contactShadows: true,
    pointLights: true,
  },
};

export class FrameBudgetMonitor {
  private samples: number[] = [];

  public constructor(private readonly maximumSamples = 240) {}

  public add(frameMilliseconds: number): void {
    this.samples.push(frameMilliseconds);
    if (this.samples.length > this.maximumSamples) this.samples.shift();
  }

  public snapshot(): { average: number; p95: number; fps: number; samples: number } {
    if (!this.samples.length) return { average: 0, p95: 0, fps: 0, samples: 0 };
    const sorted = [...this.samples].sort((a, b) => a - b);
    const average = this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
    const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    return {
      average,
      p95: sorted[p95Index] ?? 0,
      fps: average > 0 ? 1000 / average : 0,
      samples: this.samples.length,
    };
  }
}
