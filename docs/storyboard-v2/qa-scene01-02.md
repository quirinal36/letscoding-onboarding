# Seedance 2.5 Scene 1→2 continuity qualification

- Date: 2026-08-24
- Model: `seedance_2_5`
- Resolution: 480p, 854×480
- Frame rate: 24fps
- Duration: 5 seconds per leg
- Audio: disabled
- Architecture: A, forward video extension
- Scene 1 job: `1d3c77f7-efe1-4f88-8f28-9d88b99f0d35`
- Scene 2 job: `954c949f-1b77-4fda-a038-f71065231fee`
- Cost: 12.5 + 12.5 = 25 credits
- Balance: 598.22998 → 573.22998 credits

## Result

- Scene 1 holds the world overview, then moves continuously toward the admission pavilion.
- No human, animal, glowing route, energy trail, hologram or generated text appears in Scene 1.
- Scene 2 begins from the rendered Scene 1 endpoint and moves through the entrance into the studio.
- Moa remains first-person; only matching sleeves, hands and the left-wrist compass appear.
- Exactly one rabbit registrar appears and performs a readable welcome/presentation gesture.
- The portrait booth, card press, counter and rear bank corridor remain physical and legible.
- Boundary PSNR between Scene 1 last frame and Scene 2 first frame: 19.49dB.
- Visual inspection at 0.25-second intervals confirms continuous forward motion with no cut,
  backward jump or teleport.
- A 0.08-second crossfade is applied only as seam insurance.

The model re-renders the first frame rather than preserving the source still pixel-for-pixel
(measured PSNR 16.83dB after resize), so the web poster should use the rendered first frame
extracted from Scene 1 instead of the original storyboard still. This removes the poster→video pop.

## Deliverables

- `public/scroll-world/video/v2-previz/01-world-reveal-480p.mp4`
- `public/scroll-world/video/v2-previz/02-admission-extension-480p.mp4`
- `public/scroll-world/video/v2-previz/scene-01-02-continuity-test.mp4`
- `public/scroll-world/stills/v2-previz/01-world-reveal-rendered-poster.png`
- `docs/storyboard-v2/qa-scene01-02-seam.png`
