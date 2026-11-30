# Typography comparison (private, 29 November 2026)

Real site copy set in each candidate, all paired with Pinyon Script for signature lines. Renders: `comparison-1440.jpg` (desktop) and `comparison-390.jpg` (phone, rendered at 2x).

| Option | Families | Verdict |
|---|---|---|
| A: EB Garamond only | 2 (Pinyon + EB Garamond) | **Chosen.** One serif family covers headings, text, italic labels and form controls. Classic wedding-stationery feel with warm, readable text at 18px on a phone. Its true italics give labels a written quality, so no tracked capitals are needed |
| B: Bodoni Moda + EB Garamond | 3 | Elegant headings, but hairlines get fragile at phone sizes, and it adds a family |
| C: GFS Didot + Lora | 3 | GFS Didot has one weight only, sets wide, and reads stiff next to the script |
| D: Cormorant Garamond + Lora (the previous revision) | 3 | Good, but two serif families do the job one can do |
| E: Cormorant Garamond + EB Garamond | 3 | Close to A. Cormorant is thinner at small sizes, and it adds a family for little gain |

Licences: Pinyon Script and EB Garamond are both SIL Open Font License 1.1, self-hosted with their licence files in `public/fonts/`. Bodoni Moda, GFS Didot, Cormorant Garamond and Lora are also OFL, but they aren't shipped.

The fonts and palette are owner proposals, not client approved.


## Update, 30 November 2026: a more readable script

Rhys found Pinyon Script too slanted to read comfortably. Seven free (SIL OFL) scripts were set with real site phrases (`script-comparison.jpg`): Gwendolyn, Ballet, Birthstone, Petit Formal Script, Sacramento, Corinthia and Ephesis.

**Chosen: Petit Formal Script.** It's nearly upright, has by far the largest x-height and the most open letters of the set, and still reads as formal wedding stationery.
- Gwendolyn is elegant but thinner and smaller.
- Ballet is more ornate than Pinyon.
- Birthstone and Sacramento feel casual.

It sets wide, so the `@font-face` scales it to 82% (`size-adjust`), and the existing layouts still fit.

**Rule now:** the script is only for short display words, such as names, short headings and signatures. Anything longer than a few words is in EB Garamond: the home headline, the enquiry page headline and the Polaroid captions all moved to the serif.

**Checked:**
- No script text is smaller than 22px. That's the logo on phones; everything else is 24px or more.
- Every script element meets 4.5:1 contrast on its background at 1440 and 390.
- Nothing overflows at any width.
