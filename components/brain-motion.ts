import { BRAIN_HEIGHT, BRAIN_MAP, BRAIN_WIDTH } from "@/lib/brain-map";
import { BRAIN_REGIONS } from "@/lib/brain-regions";
import { DAIR_TOPICS, type DairTopic } from "@/lib/dair-topics";

/** A paper of the last days, shown as a pulsing dot that can be opened. */
export type FreshPaper = { id: string; title: string; href: string; topics: string[] };
export type FreshDot = { paper: FreshPaper; topic: DairTopic; x: number; y: number };

type Point = [x: number, y: number];
type RegionState = {
  slug: DairTopic;
  group: SVGGElement;
  dots: Point[];
  fresh: FreshDot[];
  center: Point;
  /** 0 at rest, 1 when chosen or pointed at. */
  lift: number;
  offset: Point;
  scale: number;
};
type Ripple = { region: RegionState; from: Point; start: number };
type Signal = { from: RegionState; to: RegionState; a: Point; b: Point; bend: Point; start: number; duration: number };

const FRESH_COLOR = "#fff36b";
const DARK = "#1e1f1f";
const MIDDLE: Point = [520, 330];
const RIPPLE_MS = 1500;
const IDLE_SIGNAL_MS = 750;
const ACTIVE_SIGNAL_MS = 260;

const smooth = (t: number) => t * t * (3 - 2 * t);
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The same numbers on every visit, so a dot does not jump around between pages. */
function seededRandom(seed: number) {
  let state = seed;
  return () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648;
}

/** Spreads `count` dots evenly over a region, off its folds and its name. */
function placeDots(slug: DairTopic, count: number, context: CanvasRenderingContext2D, lines: string[]): Point[] {
  const { shape, folds } = BRAIN_MAP[slug];
  const outline = new Path2D(shape);
  context.globalCompositeOperation = "source-over";
  context.clearRect(0, 0, BRAIN_WIDTH, BRAIN_HEIGHT);
  context.fill(outline);
  context.globalCompositeOperation = "destination-out";
  context.lineWidth = 7;
  context.stroke(outline);
  context.fill(new Path2D(folds));
  const { at: [x, y], size } = BRAIN_REGIONS[slug];
  // The name, then the number of papers under it.
  const width = Math.max(...lines.map((line) => line.length)) * size * 0.54 + 12;
  context.fillRect(x - width / 2, y - size, width, size * 1.05 * lines.length + 32);

  const { data } = context.getImageData(0, 0, BRAIN_WIDTH, BRAIN_HEIGHT);
  const free: Point[] = [];
  for (let row = 0; row < BRAIN_HEIGHT; row += 2)
    for (let column = 0; column < BRAIN_WIDTH; column += 2) if (data[(row * BRAIN_WIDTH + column) * 4 + 3] > 200) free.push([column, row]);

  const random = seededRandom(count + slug.length * 7919);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }

  const dots: Point[] = [];
  const taken = new Map<number, Point[]>();
  const cell = 16;
  const keyOf = (column: number, row: number) => row * 1000 + column;
  // Start roomy and tighten until every paper has its place.
  for (let gap = Math.min(cell, Math.sqrt((free.length * 4) / count)); dots.length < count && gap > 1; gap *= 0.88) {
    for (const point of free) {
      if (dots.length === count) break;
      const column = Math.floor(point[0] / cell);
      const row = Math.floor(point[1] / cell);
      let clear = true;
      for (let i = -1; i <= 1 && clear; i++)
        for (let j = -1; j <= 1 && clear; j++) clear = !taken.get(keyOf(column + i, row + j))?.some((other) => distance(other, point) < gap);
      if (!clear) continue;
      dots.push(point);
      const key = keyOf(column, row);
      const cellDots = taken.get(key);
      if (cellDots) cellDots.push(point);
      else taken.set(key, [point]);
    }
  }
  return dots;
}

type BrainOptions = {
  svg: SVGSVGElement;
  canvas: HTMLCanvasElement;
  counts: ReadonlyMap<string, number>;
  fresh: FreshPaper[];
  labelLines: (slug: DairTopic) => string[];
};

/** Draws the papers on the brain and keeps it moving. */
export function startBrain({ svg, canvas, counts, fresh, labelLines }: BrainOptions) {
  const context = canvas.getContext("2d");
  const scratch = document.createElement("canvas");
  scratch.width = BRAIN_WIDTH;
  scratch.height = BRAIN_HEIGHT;
  const scratchContext = scratch.getContext("2d", { willReadFrequently: true });
  if (!context || !scratchContext) return null;

  const regions = DAIR_TOPICS.flatMap(({ slug }): RegionState[] => {
    const group = svg.querySelector<SVGGElement>(`[data-region="${slug}"]`);
    if (!group) return [];
    const lines = labelLines(slug);
    const placed = placeDots(slug, counts.get(slug) ?? 0, scratchContext, lines);
    // New papers come first, and keep off the name, which is larger on a phone.
    const [left, top] = BRAIN_REGIONS[slug].at;
    const onName = ([x, y]: Point) => Math.abs(x - left) < Math.max(...lines.map((line) => line.length)) * 9 + 12 && Math.abs(y - top + 8) < 34;
    const dots = [...placed.filter((dot) => !onName(dot)), ...placed.filter(onName)];
    const papers = fresh.filter((paper) => paper.topics.includes(slug)).slice(0, dots.length);
    const pulsing = papers.map((paper, i) => ({ paper, topic: slug, x: dots[i][0], y: dots[i][1] }));
    group.querySelector(".brain-dots")?.setAttribute("d", dots.slice(papers.length).map(([x, y]) => `M${x} ${y}h0`).join(""));
    return [{ slug, group, dots, fresh: pulsing, center: BRAIN_REGIONS[slug].at, lift: 0, offset: [0, 0], scale: 1 }];
  });
  const find = (slug: DairTopic | null) => regions.find((region) => region.slug === slug);

  let active: DairTopic | null = null;
  let hot: FreshDot | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let nextSignal = 0;
  let pointer: Point = [0, 0];
  let lean: Point = [0, 0];
  let ripples: Ripple[] = [];
  let signals: Signal[] = [];

  /** Where a point of the map is now that its region has moved. */
  const moved = (region: RegionState, [x, y]: Point): Point => [
    region.center[0] + (x - region.center[0]) * region.scale + region.offset[0],
    region.center[1] + (y - region.center[1]) * region.scale + region.offset[1],
  ];

  const ripple = (region: RegionState, from: Point, now: number) => {
    ripples = [...ripples.filter((item) => item.region !== region), { region, from, start: now }];
  };

  const send = (from: RegionState, to: RegionState, now: number) => {
    if (!from.dots.length || !to.dots.length) return;
    const [a, b] = [from, to].map(({ dots }) => dots[Math.floor(Math.random() * dots.length)]);
    const [ax, ay] = a;
    const [bx, by] = b;
    const side = Math.random() < 0.5 ? -0.3 : 0.3;
    signals.push({
      from,
      to,
      a,
      b,
      bend: [(ax + bx) / 2 - (by - ay) * side, (ay + by) / 2 + (bx - ax) * side],
      start: now,
      duration: 420 + distance(a, b) * 1.7,
    });
  };

  const draw = (now: number, still: boolean) => {
    const width = canvas.clientWidth;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const [pixelWidth, pixelHeight] = [width, canvas.clientHeight].map((side) => Math.round(side * ratio));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const scale = canvas.width / BRAIN_WIDTH;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, BRAIN_WIDTH, BRAIN_HEIGHT);
    // On a small brain the dots need to be larger to be seen.
    const size = Math.max(1, Math.min(2, 620 / width));

    ripples = ripples.filter((item) => now - item.start < RIPPLE_MS);
    for (const { region, from, start } of ripples) {
      const t = (now - start) / RIPPLE_MS;
      const reach = t * (region.slug === "agents" ? 420 : 230);
      context.fillStyle = BRAIN_REGIONS[region.slug].ink;
      context.globalAlpha = (1 - t * t) * (active !== null && active !== region.slug ? 0.35 : 1);
      context.beginPath();
      for (const dot of region.dots) {
        const near = 1 - Math.abs(distance(dot, from) - reach) / 26;
        if (near <= 0) continue;
        const [x, y] = moved(region, dot);
        context.moveTo(x, y);
        context.arc(x, y, (1.5 + near * 2.6) * size, 0, 7);
      }
      context.fill();
    }
    context.globalAlpha = 1;

    for (const region of regions) {
      const quiet = active !== null && active !== region.slug;
      region.fresh.forEach((dot, i) => {
        const [x, y] = moved(region, [dot.x, dot.y]);
        const beat = still ? 0.5 : (now / 1700 + i * 0.37) % 1;
        const radius = (dot === hot ? 7 : 3.6) * size;
        context.globalAlpha = quiet ? 0.45 : 1;
        if (!quiet && !still) {
          context.strokeStyle = FRESH_COLOR;
          context.lineWidth = 1.6 * (1 - beat);
          context.beginPath();
          context.arc(x, y, radius + beat * 11 * size, 0, 7);
          context.stroke();
        }
        context.fillStyle = FRESH_COLOR;
        context.strokeStyle = DARK;
        context.lineWidth = 1.2;
        context.beginPath();
        context.arc(x, y, radius, 0, 7);
        context.fill();
        context.stroke();
      });
    }
    context.globalAlpha = 1;

    const arrived = signals.filter((signal) => now - signal.start >= signal.duration);
    signals = signals.filter((signal) => now - signal.start < signal.duration);
    for (const { to, b } of arrived) ripple(to, b, now);
    context.lineCap = "round";
    for (const { from, to, a: leaves, b: lands, bend, start, duration } of signals) {
      const a = moved(from, leaves);
      const b = moved(to, lands);
      const at = (t: number): Point => {
        const s = 1 - t;
        return [s * s * a[0] + 2 * s * t * bend[0] + t * t * b[0], s * s * a[1] + 2 * s * t * bend[1] + t * t * b[1]];
      };
      const head = smooth((now - start) / duration);
      for (let i = 9; i > 0; i--) {
        const p = at(Math.max(0, head - i * 0.022));
        const q = at(Math.max(0, head - (i - 1) * 0.022));
        context.strokeStyle = `rgba(255, 248, 234, ${1 - i / 10})`;
        context.lineWidth = (6 - i * 0.45) * size;
        context.beginPath();
        context.moveTo(p[0], p[1]);
        context.lineTo(q[0], q[1]);
        context.stroke();
      }
      const [x, y] = at(head);
      context.fillStyle = "#fff";
      context.strokeStyle = DARK;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x, y, 5 * size, 0, 7);
      context.fill();
      context.stroke();
    }
  };

  const place = (elapsed: number, now: number, still: boolean) => {
    const ease = still ? 1 : 1 - Math.exp(-elapsed / 110);
    lean = [lean[0] + (pointer[0] - lean[0]) * ease * 0.5, lean[1] + (pointer[1] - lean[1]) * ease * 0.5];
    regions.forEach((region, i) => {
      region.lift += ((region.slug === active ? 1 : 0) - region.lift) * ease;
      const away = Math.max(1, distance(region.center, MIDDLE));
      const out: Point = [(region.center[0] - MIDDLE[0]) / away, (region.center[1] - MIDDLE[1]) / away];
      // Breathing in and out, plus a slight lean towards the pointer.
      const breath = still ? 0 : (Math.sin(now / 1300) + 1) * 1.6 + Math.sin(now / 900 + i * 1.7) * 0.9;
      const push = breath + region.lift * 9;
      region.offset = [out[0] * push + (still ? 0 : lean[0] * (3 + (i % 3) * 2)), out[1] * push + (still ? 0 : lean[1] * (3 + (i % 3) * 2))];
      region.scale = 1 + region.lift * (region.slug === "agents" ? 0.012 : 0.04);
      const [cx, cy] = region.center;
      region.group.setAttribute(
        "transform",
        `translate(${(cx + region.offset[0]).toFixed(2)} ${(cy + region.offset[1]).toFixed(2)}) scale(${region.scale.toFixed(4)}) translate(${-cx} ${-cy})`,
      );
    });
  };

  const tick = (now: number) => {
    const elapsed = Math.min(64, now - last);
    last = now;
    place(elapsed, now, false);
    if (now >= nextSignal && regions.length > 1) {
      const from = find(active) ?? regions[Math.floor(Math.random() * regions.length)];
      const others = regions.filter((region) => region !== from);
      send(from, others[Math.floor(Math.random() * others.length)], now);
      nextSignal = now + (active ? ACTIVE_SIGNAL_MS : IDLE_SIGNAL_MS);
    }
    draw(now, false);
    frame = requestAnimationFrame(tick);
  };

  const redraw = () => {
    if (moving) return;
    place(0, 0, true);
    draw(0, true);
  };
  const resized = new ResizeObserver(redraw);
  resized.observe(canvas);

  return {
    /** Runs the movement, or stops it on a still picture. */
    setMoving(next: boolean) {
      if (next === moving) return;
      moving = next;
      cancelAnimationFrame(frame);
      if (moving) {
        last = performance.now();
        nextSignal = last + 900;
        frame = requestAnimationFrame(tick);
      } else {
        ripples = [];
        signals = [];
        redraw();
      }
    },
    setActive(slug: DairTopic | null) {
      if (slug === active) return;
      active = slug;
      const region = find(slug);
      if (moving && region) {
        const now = performance.now();
        ripple(region, region.center, now);
        nextSignal = now + 120;
      }
      redraw();
    },
    /** Takes a position on the page; returns the paper whose pulsing dot is there. */
    point(clientX: number, clientY: number): (FreshDot & { left: number; top: number }) | null {
      const box = canvas.getBoundingClientRect();
      const at: Point = [((clientX - box.left) / box.width) * BRAIN_WIDTH, ((clientY - box.top) / box.height) * BRAIN_HEIGHT];
      pointer = [at[0] / BRAIN_WIDTH - 0.5, at[1] / BRAIN_HEIGHT - 0.5];
      const reach = (12 / box.width) * BRAIN_WIDTH;
      let nearest: { dot: FreshDot; away: number; at: Point } | null = null;
      for (const region of regions)
        for (const dot of region.fresh) {
          const now = moved(region, [dot.x, dot.y]);
          const away = distance(now, at);
          if (away < reach && (!nearest || away < nearest.away)) nearest = { dot, away, at: now };
        }
      const found = nearest as { dot: FreshDot; at: Point } | null;
      if (hot !== (found?.dot ?? null)) {
        hot = found?.dot ?? null;
        redraw();
      }
      return found ? { ...found.dot, left: (found.at[0] / BRAIN_WIDTH) * 100, top: (found.at[1] / BRAIN_HEIGHT) * 100 } : null;
    },
    leave() {
      pointer = [0, 0];
      hot = null;
      redraw();
    },
    stop() {
      cancelAnimationFrame(frame);
      resized.disconnect();
    },
  };
}

export type Brain = NonNullable<ReturnType<typeof startBrain>>;
