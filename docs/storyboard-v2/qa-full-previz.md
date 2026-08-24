# Six-scene 480p previz — final QA

Date: 2026-08-24 (Asia/Seoul)

## Decision

Creative supersession after previz approval: the golden-retriever concierge in the accepted Scene 6 clip is no longer the final character direction. The approved replacement candidate is Nana, documented in `docs/art-concepts/char-nana-turnaround-v1.png` and `docs/storyboard-v2/scene-06-lounge-entry-nana-v2.png`. The existing 720p clip remains a camera-and-seam previz only and must be replaced for the final master.

The six-scene story and camera direction are accepted for the web prototype. The journey begins with the world overview, moves forward in Moa's first-person view through admission, banking, making and the mechanical works carousel, then uses a physical card cover to reveal Moa only in the third-person Lounge CTA scene. No glowing connection paths, energy ribbons, portals or generated work thumbnails are present.

Scene 4 to Scene 5 remains the weakest native model boundary. The assembled previz applies a short 0.08-second blend, which reads as the cream project card entering the shot. Keep a deliberate physical card wipe at this point in the final edit rather than depending on a raw model cut.

## Accepted render jobs

| Scene            | Model              | Job ID                                 | Result                                              |
| ---------------- | ------------------ | -------------------------------------- | --------------------------------------------------- |
| 1 World reveal   | Seedance 2.5       | `1d3c77f7-efe1-4f88-8f28-9d88b99f0d35` | pass                                                |
| 2 Admission      | Seedance 2.5       | `954c949f-1b77-4fda-a038-f71065231fee` | pass                                                |
| 3 Bank           | Seedance 2.5       | `121cf528-dad1-4a79-b20a-f9967869e68f` | pass after removing the final eight hard-cut frames |
| 4 Making academy | Seedance 2.5       | `f4481b43-f19f-406b-99e3-454a7514fb1d` | pass                                                |
| 5 Works carousel | Seedance 2.5       | `58f37ebc-7df8-4613-b8c2-a7ff0212a84e` | pass with editorial card-wipe treatment at entry    |
| 6 Lounge CTA     | Kling 3.0 Standard | `39edf055-d051-41e5-98fc-6891fb565b12` | pass                                                |

Seedance 2.5 Scene 6 attempts `0b60cdef-87fe-4157-b07c-c1bcfdff56a3` and `182dd351-13af-4b1c-aeb7-a4722b1c8d03` were rejected by its safety filter and fully refunded.

## Boundary QA

| Boundary    | First-frame PSNR | Visual assessment                                           |
| ----------- | ---------------: | ----------------------------------------------------------- |
| Scene 1 → 2 |         19.49 dB | acceptable natural transition                               |
| Scene 2 → 3 |         33.20 dB | excellent continuation                                      |
| Scene 3 → 4 |         19.61 dB | acceptable natural transition                               |
| Scene 4 → 5 |         12.04 dB | native jump; accepted only with the physical card-wipe edit |
| Scene 5 → 6 |         43.20 dB | near-identical card-covered handoff                         |

## Scene 6 visual QA

- Starts on the exact cream card cover and reveals the location without a visible cut.
- Moa appears in third person for the first time and remains fully clothed in the approved lavender explorer costume.
- Exactly one golden-retriever concierge appears; there are no extra characters.
- The dog welcomes the visitor and Moa extends a hand toward the viewer.
- The Lounge entrance is centered with usable CTA and HTML carousel space.
- No glow path, portal, light ribbon, hologram, generated thumbnail or readable text appears.
- Kling's 720p source has a slightly crisper motion character than the Seedance clips, but the full-card mask hides the provider change cleanly.

## Output validation

- File: `public/scroll-world/video/v2-previz/full-journey-480p.mp4`
- Duration: 29.416667 seconds
- Video: H.264, 854×480, 24fps
- Audio: none
- Size: 10,132,406 bytes
- Full decode test: pass, no ffmpeg errors
- Scrub encode: CRF 20, yuv420p, GOP 8, faststart, light unsharp

## Credits

- Balance before six-scene previz: 598.23 credits
- Current balance: 529.48 credits
- Net six-scene previz spend: 68.75 credits
- Approved Scene 3–6 phase net spend: 43.75 credits, within the approved 50-credit ceiling
- Kling Scene 6 actual cost: 6.25 credits
- Both rejected Seedance Scene 6 attempts: fully refunded

## Next gate

Use this accepted 480p film to finish and browser-test the scroll website, including the ten real Lounge work thumbnails as HTML carousel content. Do not commission the 1080p master until the complete web interaction, copy placement and carousel timing are approved against this previz.
