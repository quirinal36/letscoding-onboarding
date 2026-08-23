import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

import {
  readBrowserHeapBytes,
  summarizePerformanceWindow,
  type PerformanceSample,
} from './performanceMetrics';

export function PerformanceMonitor({
  onSample,
}: {
  onSample: (sample: PerformanceSample) => void;
}) {
  const windowStartedAt = useRef<number | undefined>(undefined);
  const frames = useRef<number[]>([]);
  const peakCalls = useRef(0);
  const peakTriangles = useRef(0);

  useFrame((state, delta) => {
    const now = state.clock.elapsedTime * 1000;
    windowStartedAt.current ??= now;
    frames.current.push(delta * 1000);
    peakCalls.current = Math.max(peakCalls.current, state.gl.info.render.calls);
    peakTriangles.current = Math.max(peakTriangles.current, state.gl.info.render.triangles);
    const elapsed = now - windowStartedAt.current;
    if (elapsed < 1000) return;

    onSample(
      summarizePerformanceWindow(
        frames.current,
        elapsed,
        peakCalls.current,
        peakTriangles.current,
        {
          // Three exposes a texture count, not allocation bytes. Reporting null
          // is intentional until the scene has a defensible byte estimator.
          textureMemoryBytes: null,
          heapBytes: readBrowserHeapBytes(),
        },
      ),
    );
    frames.current = [];
    peakCalls.current = 0;
    peakTriangles.current = 0;
    windowStartedAt.current = now;
  });

  return null;
}
