// "A date to remember": draws the enquiry acknowledgement card onto a canvas and saves it as a PNG.
// Runs entirely in the browser with the fonts the page has already loaded. No libraries, no services,
// nothing is uploaded. It acknowledges an enquiry only: it never says the date is reserved or booked.

export type DateCardText = {
  kicker: string;   // "For your little guests" or "For the little guests"
  date: string;     // "Saturday 12 June 2027", or "Date to be decided"
  body: string[];   // acknowledgement lines
  note: string[];   // "not confirmed" lines
};

const W = 1200;
const H = 1600;
// The 60/30/10 palette (Neon, 13 Dec): ink, terracotta for the readable accent, gold and sage for decoration only.
const INK = '#3e312b';
const SOFT = '#63534b';
const ROSE = '#ecd2c4';
const ROSE_INK = '#8f513d';
const SAGE = '#7e9285';
const PAPER = '#fffcf8';
const CHAMPAGNE = '#c8a96e';

// The botanical sprig used on the table plan, as a path (viewBox 0 0 120 60).
function sprig(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, colour: string, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D('M4 52 C30 46 58 34 82 20 C94 13 105 8 116 6'));
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.55;
  const leaves: [number, number, number, number, number][] = [
    [22, 44, 7, 3.2, -38], [26, 53, 7, 3.2, 14], [44, 36, 7.5, 3.4, -44], [50, 45, 7.5, 3.4, 8],
    [66, 26, 7, 3.2, -50], [73, 35, 7, 3.2, 0], [88, 15, 6, 2.8, -56], [96, 22, 6, 2.8, -6],
  ];
  for (const [cx, cy, rx, ry, r] of leaves) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (r * Math.PI) / 180, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.arc(112, 7, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Draws a line centred on the card by measuring it (text alignment stays at its default, "start").
function centred(ctx: CanvasRenderingContext2D, text: string, y: number) {
  ctx.fillText(text, (W - ctx.measureText(text).width) / 2, y);
}

// Wrap a line of text to a maximum width, returning the lines.
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawDateCard(t: DateCardText): Promise<HTMLCanvasElement> {
  if (document.fonts) {
    await Promise.all([
      document.fonts.load('120px "Petit Formal Script"'),
      document.fonts.load('40px "EB Garamond"'),
      document.fonts.load('italic 40px "EB Garamond"'),
    ]).catch(() => undefined);
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;

  // paper, with a soft edge and a printed double border
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = CHAMPAGNE; ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, W - 120, H - 120);
  ctx.strokeStyle = ROSE; ctx.lineWidth = 1.5;
  ctx.strokeRect(78, 78, W - 156, H - 156);

  sprig(ctx, 250, 200, 2.1, SAGE);
  sprig(ctx, 950, 200, 2.1, SAGE, true);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ROSE_INK;
  ctx.font = 'italic 46px "EB Garamond", Georgia, serif';
  centred(ctx, t.kicker, 420);

  ctx.fillStyle = INK;
  ctx.font = '150px "Petit Formal Script", "EB Garamond", serif';
  centred(ctx, 'A date', 600);
  centred(ctx, 'to remember', 760);

  ctx.strokeStyle = CHAMPAGNE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 90, 830); ctx.lineTo(W / 2 + 90, 830); ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '58px "EB Garamond", Georgia, serif';
  centred(ctx, t.date, 920);

  ctx.fillStyle = ROSE_INK;
  ctx.font = 'italic 44px "EB Garamond", Georgia, serif';
  centred(ctx, 'Enquiry received', 1010);

  ctx.fillStyle = INK;
  ctx.font = '40px "EB Garamond", Georgia, serif';
  let y = 1110;
  for (const para of t.body) {
    for (const line of wrap(ctx, para, 860)) { centred(ctx, line, y); y += 54; }
  }
  y += 26;
  ctx.fillStyle = SOFT;
  ctx.font = 'italic 34px "EB Garamond", Georgia, serif';
  for (const para of t.note) {
    for (const line of wrap(ctx, para, 860)) { centred(ctx, line, y); y += 46; }
  }

  ctx.fillStyle = ROSE_INK; // the readable terracotta (6:1 on the paper), not the decorative one
  ctx.font = '64px "Petit Formal Script", serif';
  centred(ctx, 'Wedding Crèche Scotland', H - 170);
  // prototype only: the picture can travel without the page, so it says so itself
  ctx.fillStyle = SOFT;
  ctx.font = '26px "EB Garamond", Georgia, serif';
  centred(ctx, 'This enquiry was simulated and nothing was sent.', H - 112);
  return c;
}

export async function downloadDateCard(t: DateCardText, filename = 'wedding-creche-enquiry-card.png') {
  const c = await drawDateCard(t);
  const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png'));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
