import { useEffect, useState } from 'react';

import { ParkAudioEngine } from './engine';
import {
  AUDIO_CHANNELS,
  type AudioChannel,
  type AudioSnapshot,
  type InitialChannelSettings,
} from './types';

const AUDIO_SETTINGS_KEY = 'pastel-park-creator:audio-v1';

function loadAudioMix(): Partial<Record<AudioChannel, InitialChannelSettings>> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(AUDIO_SETTINGS_KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return {};
    const record = raw as Record<string, unknown>;
    const mix: Partial<Record<AudioChannel, InitialChannelSettings>> = {};
    for (const channel of AUDIO_CHANNELS) {
      const value = record[channel];
      if (typeof value !== 'object' || value === null) continue;
      const settings = value as Record<string, unknown>;
      if (
        typeof settings.volume === 'number' &&
        Number.isFinite(settings.volume) &&
        typeof settings.muted === 'boolean'
      ) {
        mix[channel] = { volume: settings.volume, muted: settings.muted };
      }
    }
    return mix;
  } catch {
    return {};
  }
}

/**
 * One audio graph is shared by the whole single-page application. Constructing
 * it is side-effect free; a user gesture is still required before sound starts.
 */
export const parkAudio = new ParkAudioEngine({ initialMix: loadAudioMix() });

parkAudio.subscribe((snapshot) => {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      AUDIO_SETTINGS_KEY,
      JSON.stringify(
        Object.fromEntries(
          AUDIO_CHANNELS.map((channel) => [
            channel,
            {
              volume: snapshot.channels[channel].volume,
              muted: snapshot.channels[channel].muted,
            },
          ]),
        ),
      ),
    );
  } catch {
    // Audio preference persistence is non-critical; the live mix stays active.
  }
});

export function useParkAudio(): AudioSnapshot {
  const [snapshot, setSnapshot] = useState<AudioSnapshot>(() => parkAudio.getSnapshot());
  useEffect(() => parkAudio.subscribe(setSnapshot), []);
  return snapshot;
}
