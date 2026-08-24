# Final 1080p master QA

Date: 2026-08-24

## Production result

- Scenes 1–4 were upscaled with Higgsfield ByteDance Video Upscale, Pro/AIGC preset.
- Scene 5 was regenerated at native 1080p with Seedance 2.5 from the approved thumbnail-filled storyboard and the Scene 4 continuation source.
- Scene 6 was regenerated with Kling 3.0 Pro from the exact final card-back frame of Scene 5 and the approved Nana storyboard.
- All six web masters were normalized to 1920×1080, 24 fps, H.264 High, yuv420p, GOP 8, no audio and faststart.
- Final delivery size: 40.31 MiB across six independently seekable clips.

## Generation jobs

| Scene | Job                                    | Result                                    |
| ----- | -------------------------------------- | ----------------------------------------- |
| 1     | `123121c7-2af1-4531-be94-075b85fc6457` | 1080p upscale passed                      |
| 2     | `6c38f224-fda8-40f1-ae35-21014062ec3e` | 1080p upscale passed                      |
| 3     | `ed61f3b4-48d7-4b43-8e67-f8553ac8fe9b` | 1080p upscale passed                      |
| 4     | `2c258e0f-cc78-4a1b-841c-f55a99d0a411` | 1080p upscale passed                      |
| 5     | `02b906ef-4c5b-46de-89f9-bbccde6941bc` | Native 1080p Seedance 2.5 revision passed |
| 6     | `cc01819d-abc0-4ec8-9fb3-ebf8ef613d68` | Kling 3.0 Pro Nana revision passed        |

Higgsfield balance moved from 529.48 to 473.04 credits: 56.44 credits used in this final pass.

## Creative QA

- Scene 1 opens on the full world overview and retains the intended visual impact.
- Scenes 2–4 preserve Moa's first-person hands and the rabbit, owl and beaver guide actions.
- Scene 5 shows different text-free game or utility imagery on every visible work card from its first appearance. The foreground card contains the original lavender-and-teal robot platformer and flips to a neutral back only to create the lens-cover transition.
- Scene 6 contains Moa and Nana with no animal concierge. Nana reads as a friendly Korean woman with a blonde low bun, navy-and-cream librarian styling, orange accents and a book folio. Moa appears in third person only here.
- The final frame is stable and leaves clear space for the Lounge CTA overlay.

## Continuity QA

All five boundaries were inspected as side-by-side end/start frames. The locations and camera axes remain coherent. The strongest hard-match seam is Scene 5→6 (SSIM 0.982, PSNR 29.44 dB) because Scene 6 starts from Scene 5's exact card-back frame. Earlier boundaries retain small generative differences, covered by the page's 0.18-second crossfade without introducing a visible cut.

## Release decision

Passed for browser integration. No further paid generation is required unless the story direction changes.
