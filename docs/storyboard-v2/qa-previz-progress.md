# Seedance 2.5 480p previz QA — progress checkpoint

Date: 2026-08-24 (Asia/Seoul)

## Credit checkpoint

- Balance before six-scene previz: 598.23 credits
- Current balance: 535.73 credits
- Net spent: 62.5 credits
- Current approved Scene 3–6 phase: 37.5 credits net spent
- Both Scene 6 safety-filter failures: 12.5 credits each automatically refunded
- No unapproved reroll was submitted

## Render jobs

| Scene                       | Job ID                                 | Result                  | QA                                                       |
| --------------------------- | -------------------------------------- | ----------------------- | -------------------------------------------------------- |
| 1 World reveal              | `1d3c77f7-efe1-4f88-8f28-9d88b99f0d35` | completed               | pass                                                     |
| 2 Admission                 | `954c949f-1b77-4fda-a038-f71065231fee` | completed               | pass                                                     |
| 3 Bank                      | `121cf528-dad1-4a79-b20a-f9967869e68f` | completed               | pass after frame-accurate trim                           |
| 4 Making academy            | `f4481b43-f19f-406b-99e3-454a7514fb1d` | completed               | pass                                                     |
| 5 Works carousel            | `58f37ebc-7df8-4613-b8c2-a7ff0212a84e` | completed               | conditional pass; entry needs practical card-wipe repair |
| 6 Lounge CTA, first attempt | `0b60cdef-87fe-4157-b07c-c1bcfdff56a3` | safety-filter rejection | fully refunded                                           |
| 6 Lounge CTA, revised retry | `182dd351-13af-4b1c-aeb7-a4722b1c8d03` | safety-filter rejection | blocked; fully refunded                                  |

## Boundary measurements

| Boundary    | First-frame PSNR | Assessment                                                             |
| ----------- | ---------------: | ---------------------------------------------------------------------- |
| Scene 1 → 2 |         19.49 dB | acceptable natural visual transition                                   |
| Scene 2 → 3 |         33.20 dB | excellent continuation                                                 |
| Scene 3 → 4 |         19.61 dB | acceptable natural visual transition                                   |
| Scene 4 → 5 |         12.04 dB | visible jump; repair with a physical cream-card wipe in the final edit |

## Visual QA notes

- Scene 3 contains one owl banker, first-person Moa hands and compass, and a physical brass account mechanism. No glow path or hologram appears.
- Scene 3's final eight generated frames contained an unwanted interior-to-exterior hard cut. They were removed without regeneration; the accepted clip ends at 4.666667 seconds on the owl bank counter.
- Scene 4 moves from the bank through a physical doorway into the academy. It contains one beaver guide and articulated brass assembly arms, with no magical assembly or energy trail.
- Scene 5 contains no animal guide, uses rails/gears/clips for cards, shows a mechanical works carousel, and ends with a complete blank-card lens cover suitable for the Scene 6 viewpoint change.
- Scene 6 was rejected twice by the Seedance 2.5 provider safety filter before output, including after rewriting the prompt in explicitly family-friendly language. Both charges were automatically refunded.
- The sanctioned different-filter fallback, Kling 3.0 Standard, accepts the exact Scene 5 final card frame as its start image and the approved Scene 6 still as its end image. A read-only cost check returned 7.5 credits for 5 seconds, 16:9, sound off. It has not been submitted.

## Files

- Partial five-scene preview: `public/scroll-world/video/v2-previz/partial-journey-scenes-01-05-480p.mp4`
- Accepted Scene 3 trim: `.tmp/scroll-world-v2/raw/scene-03-bank-extension-480p-trimmed.mp4`
- Revised Scene 6 prompt: `docs/storyboard-v2/video-prompts/scene-06-lounge-extension.txt`

## Next gated action

With explicit approval, render Scene 6 once on Kling 3.0 Standard using actual start/end frames. Exact estimated cost: 7.5 credits. Expect a possible slight grain or motion-character shift because it is a different provider; judge the card-covered entrance and the final hero frame before accepting it. Do not start 1080p production until the assembled six-scene previz passes visual and boundary QA.
