# Creative brief and motion plan

Written before any code, as Phase 1 of the Webild guide asks. The guide waits for approval here; this is a test on a
separate preview, so the build carried on.

## 1. Aesthetic direction: reduced-sticker editorial

The site is the Covenant of the Cheap, so its one loud thing is the yellow "reduced" sticker of a British supermarket.
Everything else stays quiet: white or near-black ground, hairlines, large tight type, lots of space. That keeps the
Apple-like calm asked for earlier and still gives the page a face of its own.

## 2. Design tokens

| Token | Light | Dark |
|---|---|---|
| `--bg-primary` | #FFFFFF | #0F0F0E |
| `--bg-secondary` | #F5F4F0 | #1A1A18 |
| `--surface` | #FFFFFF | #252522 |
| `--text-primary` | #141412 | #F5F4EE |
| `--text-muted` | #63635E | #A3A29A |
| `--accent` | #FFD60A | #FFD60A |

Display: Schibsted Grotesk 800, tracking -0.035em. Body: Instrument Sans. Both served from the site itself.

## 3. Section and motion map

| # | Section | Motion | On a phone |
|---|---|---|---|
| 1 | Around Lupton: the map, edge to edge | Headline words rise out of a mask. Pins land nearest first, distance rings open. The sticker drifts with the scroll | Same, map on the first screen |
| 2 | Price strip | Seamless marquee of real prices, with a pause button | Same, slower |
| 3 | The room, in 3D | Pinned. Scrolling turns the room once and stops at the bed, desk and kitchen, saying what to bring. Then it is yours to turn | No pin: the room sticks to the top and the notes scroll past under it |
| 4 | Currency converter | Digits roll like an odometer as you type | Same |
| 5 | Train and coach prices | Best prices roll in, rows follow one after another | Same, stacked rows |
| 6 | Useful links | Rows rise in, arrow slides on hover | Rows only |
| 7 | Closing band in sticker yellow | Name set huge, rises by the word. Magnetic railcard button | No magnet, there is no cursor |

Easing: `cubic-bezier(0.16, 1, 0.3, 1)` for entrances, spring 300/30 for the shopping sheet. Only `transform`, `opacity`
and `clip-path` move. With reduced motion on, nothing scrubs, pins, rolls or loops, and Lenis stays off.

## 4. Where the guide and earlier wishes pull apart

- The guide opens on a headline-led hero. This site was asked to open on the map, so the hero **is** the map.
- The guide wants heavy 3D off below 768px. The 3D room was asked for, on a phone, so it stays and only the pin goes.
- The guide's social proof and case study sections have nothing true to hold here, so they are left out.
