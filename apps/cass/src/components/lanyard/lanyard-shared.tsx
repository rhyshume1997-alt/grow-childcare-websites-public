/**
 * TeamLanyardRail
 *
 * Original component: "Team Lanyard Rail" by DHxWhy, published on 21st.dev
 *   https://21st.dev/@dhxwhy/components/team-lanyard-rail
 * Licence: MIT. Copyright (c) DHxWhy.
 * The licence was checked by the project owner on the component's 21st.dev page (2026-11-29). The licence covers the
 * component code only. It does not cover the demonstration photographs or the demonstration names that came with it,
 * and none of those are used here. See apps/cass/THIRD-PARTY-NOTICES.md.
 *
 * MIT licence
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * Changes made for Clarkston After School Service (CASS). The physics, pointer and keyboard code is the original's.
 *   - Removed the generated QR code, the barcode and the 9 digit ID number from the badge faces.
 *   - Removed autoplay (automatic flipping) and the swing that played on load.
 *   - Removed the heading, eyebrow and action props. The page supplies its own heading.
 *   - Badge text is larger, with a floor of 12px, and the badge is larger and slightly taller (104:62, was 96:62), so it
 *     stays readable on a phone.
 *   - The portrait is optional. Without one the badge shows a plain silhouette. A footnote line replaces the barcode.
 *   - The caption uses a comma, not an em dash. The hint text says "tap", not "click".
 *   - Tailwind classes and shadcn colour tokens are ported to plain CSS (lanyard.css) and mapped to the CASS palette.
 *   - Before it has measured itself (on the server and the first client render) it renders an empty section, so the page
 *     never shows stacked badges and nothing shifts when it starts. The contact list sits outside it, in the page.
 *   - The edge fade on the carousel is narrow (1rem, was 3rem), so on a phone the centre badge is prominent and its
 *     neighbours are clearly partly visible. The pitch stays at the original 1.2: closer than that, neighbours overlap at
 *     rest, and the original collision code never settles.
 *   - In the carousel the middle badge faces front from the start, tapping it turns it over at once, and tapping a neighbour
 *     brings it to the middle. The carousel has its own caption ("Swipe...").
 *   - Carousel dots are real 44px targets. Contact links can carry data attributes for analytics.
 *   - The badge button has no aria-label. Its name comes from the face that is showing, and the other face is hidden from
 *     assistive technology, so the name is always what is printed on the badge (WCAG 2.5.3) and the front and back are
 *     never read together.
 */

// Shared by TeamLanyardRail (the desktop rail) and LanyardCarousel (the touch carousel). The code below is moved unchanged from TeamLanyardRail.tsx.
import * as React from "react";

export interface LanyardLink {
  label: string;
  href: string;
  /** Used for analytics and to pick the icon. */
  kind?: "email" | "phone" | "enquire";
  /** Route key such as a service id, for analytics. */
  route?: string;
}

export interface LanyardMember {
  id: string;
  /** Accessible name, printed on both faces of the badge. */
  name: string;
  role: string;
  /** The service or team line printed under the role. */
  team?: string;
  /** Optional portrait, cropped to a circle. Without one the badge shows a silhouette. */
  image?: string;
  /** What the empty photo window says instead of the default "Sample", for example "No photo" once a real name is shown. */
  sampleLabel?: string;
  /** One or two sentences printed on the back. */
  bio?: string;
  /** Short chips on the back. */
  tags?: string[];
  /** Short line at the foot of the front, such as "Photo to be approved". */
  footnote?: string;
  /** The organisation, printed in the header of the front like a staff ID card. Decoration only (hidden from assistive technology). */
  org?: string;
  /** Contact links on the back. */
  links?: LanyardLink[];
  /** Colour of the strap and the badge band, 1 to 4. */
  tone?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Extra lanyard length in pixels at a 124 px badge; it scales with the badge. */
  drop?: number;
}

export interface TeamLanyardRailLabels {
  /** Hint under the name while a badge faces the front. */
  flip: string;
  /** Hint under the name while a badge shows its back. */
  back: string;
  /** Prefix of the carousel dots on narrow screens. */
  show: string;
  /** Printed on the front where a pointer can click. */
  detailsClick: string;
  /** Printed on the front where a finger taps. */
  detailsTap: string;
  /** The control on the back that turns the badge round again. */
  turnBack: string;
  /** Small word printed in the band of the back, like the "Staff" mark on a pass. */
  staff: string;
  /** Printed in the empty photo window and the band of the back, while no approved photograph or details exist. */
  sample: string;
}

export const DEFAULT_LABELS: TeamLanyardRailLabels = {
  flip: "Click, tap or press Enter for details",
  back: "Press Esc or use Turn back to return",
  show: "Show",
  detailsClick: "Click for details",
  detailsTap: "Tap for details",
  turnBack: "Turn back",
  staff: "Staff",
  sample: "Sample",
};

// DESIGN_W is the width the original geometry was drawn for. Everything scales from it.
// The original was 96 / 62. A little taller, so the back fits three real size contact links at a readable size.
export const RATIO = 104 / 62;
export const DESIGN_W = 124;
export const MAX_W = 168;
export const MIN_RAIL_W = 150;
export const EM = 11.2;
export const PERSPECTIVE = 900;
export const MAX_STRETCH = 64;
export const SWING_K = 28;
export const SWING_DAMP = 2.2;
export const LAG = 0.12;
export const REST_Y = [9, -10, 7, -8, 10, -7, 8, -9];
export const REST_Z = [-1.6, 1.2, -2, 1.5, -1, 1.8, -1.3, 2];
export const DROPS = [6, 20, 0, 13, 22, 4, 16, 9];
export const TONES = ["lr-tone-1", "lr-tone-2", "lr-tone-3", "lr-tone-4", "lr-tone-5", "lr-tone-6"] as const;
export const METAL = "linear-gradient(to right, color-mix(in oklab, var(--color-muted-foreground) 70%, black), color-mix(in oklab, var(--color-muted-foreground) 22%, white) 38%, var(--color-muted-foreground) 70%, color-mix(in oklab, var(--color-muted-foreground) 65%, black))";
export const PLASTIC = "linear-gradient(180deg, color-mix(in oklab, var(--color-muted-foreground) 30%, var(--color-background)), color-mix(in oklab, var(--color-muted-foreground) 72%, var(--color-background)))";

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function geometry(W: number, items: LanyardMember[]) {
  const u = W / DESIGN_W;
  const H = W * RATIO;
  const railR = Math.max(3, 4.2 * u);
  const railY = 14 + railR;
  const ring = 9 * u;
  const pivotY = railY + ring * 0.8;
  const strapW = Math.max(8, 11 * u);
  const crimp = 6 * u;
  const reel = 21 * u;
  const cordRest = 12 * u;
  const clipH = 13 * u;
  const clipW = 30 * u;
  const base = 56 * u;
  const straps = items.map((item, i) => base + Math.max(0, item.drop ?? DROPS[i % DROPS.length] ?? 0) * u);
  const reelTops = straps.map((len) => pivotY + len + crimp * 0.6);
  const clipTops = reelTops.map((top) => top + reel * 0.82 + cordRest);
  const cardTops = clipTops.map((top) => top + clipH * 0.62);
  const pendulum = cardTops.map((top) => top + H / 2 - pivotY);
  const restLength = pivotY + base + crimp * 0.6 + reel * 0.82 + cordRest + clipH * 0.62 + H / 2 - pivotY;
  const bottom = Math.max(0, ...cardTops.map((top) => top + H));
  return {
    W, H, u, railR, railY, ring, pivotY, strapW, crimp, reel, cordRest, clipH, clipW, straps, reelTops, clipTops, cardTops, pendulum,
    swingK: pendulum.map((len) => (SWING_K * restLength) / len),
    couple: pendulum.map((len) => (0.25 * 57.3) / len),
    maxStretch: Math.round(MAX_STRETCH * Math.min(1, W / 118)),
    height: Math.ceil(bottom + 16 * u + 8),
  };
}

export type Geo = ReturnType<typeof geometry>;

export function LinkIcon({ kind }: { kind?: string }) {
  if (kind === "email") {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="lr-icon" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <rect x="2" y="3.5" width="12" height="9" rx="1.6" />
        <path d="M2.6 4.6 8 8.9l5.4-4.3" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="lr-icon" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 11 11 5M6.2 5H11v4.8" />
    </svg>
  );
}

export function Band({ tone, tall }: { tone: string; tall?: boolean }) {
  return (
    <span aria-hidden="true" className={`lr-band ${tone} ${tall ? "lr-band--tall" : ""}`}>
      <span className="lr-band-edge" />
    </span>
  );
}

export function Hole() {
  return (
    <span
      aria-hidden="true"
      className="lr-hole"
      style={{ boxShadow: "inset 0 0.09em 0.2em color-mix(in oklab, black 55%, transparent), 0 0.05em 0 color-mix(in oklab, white 30%, transparent)" }}
    />
  );
}

export function Finish() {
  return (
    <>
      <span aria-hidden="true" className="lr-sheen" style={{ background: "linear-gradient(100deg, transparent 40%, color-mix(in oklab, white 26%, transparent) 48%, color-mix(in oklab, white 8%, transparent) 52%, transparent 58%)", transform: "translateX(var(--gx, 0%))" }} />
      <span aria-hidden="true" className="lr-shade" style={{ opacity: "var(--shade, 0)" }} />
    </>
  );
}

export function Silhouette() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className="lr-sil">
      <circle cx="20" cy="15" r="7" fill="currentColor" />
      <path d="M6 38c1.5-8 7-12 14-12s12.5 4 14 12z" fill="currentColor" />
    </svg>
  );
}

function TurnIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="lr-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 8a5 5 0 1 1-1.8-3.8" />
      <path d="M13.2 2.2v3h-3" />
    </svg>
  );
}

/**
 * The contact controls on the back of a badge: the first link on its own row, the others side by side, then Turn back.
 * `drawn` is the copy painted on the face (so it turns with the card). The real ones sit in a layer above the 3D turn, so a
 * tap on a link is a tap on a link and never reaches the badge button. Both use the same layout so they line up.
 */
export function ContactControls({ links, labels, drawn, onTurnBack, stopPointer }: { links: LanyardLink[]; labels: TeamLanyardRailLabels; drawn?: boolean; onTurnBack?: () => void; stopPointer?: boolean }) {
  const [first, ...rest] = links;
  const item = (link: LanyardLink, extra: string) => {
    const inner = (<><LinkIcon kind={link.kind} />{link.label}</>);
    if (drawn) return <span key={link.label} className={`lr-link ${extra}`}>{inner}</span>;
    return (
      <a key={link.label} href={link.href} data-contact={link.kind === "enquire" ? undefined : link.kind} data-service-link={link.kind === "enquire" ? "" : undefined} data-route={link.route} onPointerDown={stopPointer ? (event) => { event.stopPropagation(); } : undefined} className={`lr-link ${extra}`}>
        {inner}
      </a>
    );
  };
  return (
    <div className="lr-contact">
      {first && item(first, "lr-link--primary")}
      {rest.length > 0 && <div className="lr-contact-row">{rest.map((link) => item(link, "lr-link--field"))}</div>}
      {drawn
        ? <span className="lr-link lr-link--back"><TurnIcon />{labels.turnBack}</span>
        : <button type="button" data-turn-back onPointerDown={stopPointer ? (event) => { event.stopPropagation(); } : undefined} onClick={() => onTurnBack?.()} className="lr-link lr-link--back"><TurnIcon />{labels.turnBack}</button>}
    </div>
  );
}

export const BadgeFaces = React.memo(function BadgeFaces({ item, tone, flipped, labels = DEFAULT_LABELS }: { item: LanyardMember; tone: string; flipped: boolean; labels?: TeamLanyardRailLabels }) {
  const [failed, setFailed] = React.useState(false);
  const links = (item.links ?? []).slice(0, 3);
  return (
    <>
      <span data-face="front" aria-hidden={flipped || undefined} className="lr-face lr-front" style={{ transform: "translateZ(1px)" }}>
        <Band tone={tone} tall />
        <Hole />
        {item.org && <span aria-hidden="true" className="lr-org">{item.org}</span>}
        <span className="lr-photo-ring">
          <span className="lr-photo">
            <Silhouette />
            {(!item.image || failed) && <span aria-hidden="true" className="lr-sample">{item.sampleLabel ?? labels.sample}</span>}
            {item.image && !failed && <img src={item.image} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} className="lr-img" />}
          </span>
        </span>
        <span className="lr-name">{item.name}</span>
        {/* The service is printed under the name. It is already part of the badge's name (next line), so it is hidden from assistive technology here. */}
        {item.team && <span aria-hidden="true" className="lr-service">{item.team}</span>}
        {/* Not drawn on the front, but part of the badge's name, so six badges that all say "Name to be supplied" can still be told apart. */}
        <span className="lr-sr">{[item.role, item.team].filter(Boolean).join(", ")}</span>
        <span className="lr-hint"><span className="lr-hint-click">{labels.detailsClick}</span><span className="lr-hint-tap">{labels.detailsTap}</span></span>
        {item.footnote && <span className="lr-foot">{item.footnote}</span>}
        <Finish />
      </span>
      <span data-face="back" aria-hidden={!flipped || undefined} className="lr-face" style={{ transform: "rotateY(180deg) translateZ(1px)" }}>
        <Band tone={tone} />
        <Hole />
        <span aria-hidden="true" className="lr-bandtext lr-bandtext--l">{labels.staff}</span>
        {/* A badge with a real name says what is missing in the photo window on the front. Repeating it in the band would run into the clip, so only the unnamed placeholders print it here. */}
        {!item.sampleLabel && <span aria-hidden="true" className="lr-bandtext lr-bandtext--r">{labels.sample}</span>}
        <span className="lr-idstrip">{item.role}</span>
        <span className="lr-back-body">
          <span className="lr-back-name">{item.name}</span>
          {item.team && <span className="lr-back-team">{item.team}</span>}
          {item.bio && <span data-bio className="lr-bio">{item.bio}</span>}
        </span>
        <span aria-hidden="true" className="lr-links-drawn" style={{ opacity: "var(--drawn, 1)" }}>
          <ContactControls links={links} labels={labels} drawn />
        </span>
        <Finish />
      </span>
      {[0, 1].map((side) => (
        <span key={side} aria-hidden="true" className="lr-edge" style={{ [side ? "right" : "left"]: 0, transform: `translateX(${side ? 1 : -1}px) rotateY(90deg)`, background: "color-mix(in oklab, var(--color-foreground) 30%, var(--color-card))" }} />
      ))}
    </>
  );
});

/** The strap, hook, crimp, reel and cord that hang from the rail. Identical in the rail and the carousel. */
export function StrapAssembly({ g, W, i, strapRef, cordRef }: { g: Geo; W: number; i: number; strapRef?: React.Ref<HTMLSpanElement>; cordRef?: React.Ref<HTMLSpanElement> }) {
  const strap = g.straps[i] ?? 0;
  const reelTop = g.reelTops[i] ?? 0;
  return (
        <span ref={strapRef} data-strap aria-hidden="true" className="lr-strapbox">
          <span className="lr-strap-shadow" style={{ left: W / 2 - g.strapW / 2 + 3 * g.u, top: g.pivotY + 3, width: g.strapW, height: strap }} />
          <span
            className="lr-strap"
            style={{
              left: W / 2 - g.strapW / 2,
              top: g.pivotY - 2,
              width: g.strapW,
              height: strap + 2,
              background: [
                "linear-gradient(90deg, color-mix(in oklab, currentColor 68%, black) 0%, currentColor 16%, color-mix(in oklab, currentColor 86%, white) 48%, currentColor 80%, color-mix(in oklab, currentColor 66%, black) 100%)",
              ].join(","),
            }}
          >
            <span className="lr-strap-edge" />
            <span className="lr-strap-top" style={{ height: 7 * g.u }} />
            <span className="lr-strap-seam" style={{ top: 9 * g.u }} />
          </span>
          <svg aria-hidden="true" className="lr-hook" style={{ left: W / 2 - g.strapW * 0.75, top: g.pivotY - 4 * g.u, width: g.strapW * 1.5, height: 8 * g.u }} viewBox="0 0 30 16" preserveAspectRatio="none">
            <rect x="2" y="3" width="26" height="10" rx="5" fill="none" stroke="color-mix(in oklab, var(--color-muted-foreground) 40%, white)" strokeWidth="3" />
            <path d="M7 4.5 H23" stroke="white" strokeOpacity="0.6" strokeWidth="1" />
          </svg>
          <span className="lr-crimp" style={{ left: W / 2 - g.strapW / 2 - 1.5, top: g.pivotY + strap - g.crimp * 0.4, width: g.strapW + 3, height: g.crimp, background: METAL, boxShadow: "0 1px 1.5px color-mix(in oklab, black 30%, transparent)" }} />
          <span
            className="lr-reel"
            style={{
              left: W / 2 - g.reel / 2,
              top: reelTop,
              width: g.reel,
              height: g.reel,
              background: "radial-gradient(circle at 34% 30%, color-mix(in oklab, var(--color-foreground) 48%, var(--color-background)) 0%, var(--color-foreground) 58%, color-mix(in oklab, var(--color-foreground) 82%, var(--color-background)) 100%)",
              boxShadow: "inset 0 -1px 2px color-mix(in oklab, black 40%, transparent), 0 2px 3px color-mix(in oklab, black 28%, transparent)",
            }}
          >
            <span className="lr-reel-ring" />
            <span className="lr-reel-hub" style={{ background: METAL }} />
          </span>
          <span ref={cordRef} className="lr-cord" style={{ left: W / 2 - 0.75, top: reelTop + g.reel * 0.82, height: g.cordRest, transformOrigin: "50% 0" }} />
        </span>
  );
}

/** The plastic clip that holds the badge. */
export function ClipAssembly({ g, W, cardOffset, base }: { g: Geo; W: number; cardOffset: number; base: number }) {
  return (
          <span aria-hidden="true" className="lr-clip" style={{ position: "absolute", pointerEvents: "none", left: W / 2 - g.clipW / 2, top: 0, width: g.clipW, height: g.clipH + 10 * g.u }}>
            <span className="lr-clip-stem" style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", display: "block", top: g.clipH * 0.7, width: g.clipW * 0.42, height: cardOffset - g.clipH * 0.7 + 0.72 * base + 0.3 * base, background: PLASTIC }} />
            <span className="lr-clip-head" style={{ position: "absolute", insetInline: 0, top: 0, display: "block", height: g.clipH, clipPath: "polygon(24% 0, 76% 0, 100% 72%, 94% 100%, 6% 100%, 0 72%)", background: PLASTIC }} />
            <span style={{ position: "absolute", display: "block", left: "30%", right: "30%", top: 1, height: 1, background: "rgb(255 255 255 / 0.5)" }} />
            <span style={{ position: "absolute", display: "block", left: "50%", transform: "translateX(-50%)", borderRadius: "999px", background: "var(--color-background)", top: g.clipH * 0.14, width: g.clipH * 0.34, height: g.clipH * 0.34, boxShadow: "inset 0 1px 1px color-mix(in oklab, black 45%, transparent)" }} />
          </span>
  );
}
