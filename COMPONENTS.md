# React Bits pieces and what changed

| Original | Here | Used for | What changed |
| --- | --- | --- | --- |
| Flip Card | `TeeTurn` | Product pages | The card is gone. The shirt turns, back first, on a heavier spring. Glare replaced by cloth shading. The back print goes on first |
| Threads | `GoldThreads` | Values | Ninety white lines became one gold thread of nine strands, twisted tight on the left. It bows near the pointer and pulls straight |
| Curved Loop | `ArchBand` | Home | Bends upward like the RightOne wordmark. Only moves while the page is scrolling |
| Scroll Reveal | `InkWords` | Opening line of the story | Blur, tilt and rise removed. Words go from chalk to ink in reading order, with script for the stitched half and blackletter for the sprayed half |
| Staggered Menu | `ThreadMenu` | Phone menu | Coloured layers, numbers and spinning icon removed. Page names rise beside a stitched gold line |

Built from scratch: `reveal.ts`, which runs the spray, the stitching and the shirt prints.

## Type rules

- **Inter:** navigation, paragraphs, captions, product details, prices, buttons and forms, as the brief asks. Never as a large headline.
- **Blackletter:** headings and product names. Never all capitals.
- **Script:** one short line beside a blackletter heading. Dark gold on light surfaces, brand gold on black.
