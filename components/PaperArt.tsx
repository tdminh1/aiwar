import type { CSSProperties, ReactNode } from "react";
import { type PaperTopic, paperTopic } from "@/lib/paper-topic";
import type { Paper } from "@/lib/types";

const W = 400;
const H = 260;

type Random = () => number;

/** Same paper, same drawing: a small seeded generator (mulberry32). */
function seededRandom(text: string): Random {
  let state = 0;
  for (const char of text) state = (Math.imul(state, 31) + char.charCodeAt(0)) | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rounded so the server and the browser write the same markup.
const r1 = (value: number) => Math.round(value * 10) / 10;
const range = (length: number) => Array.from({ length }, (_, index) => index);

/** Agents passing messages; one of them holds something the others do not. */
function team(random: Random) {
  const nodes = range(12).map((i) => ({
    x: r1(((i % 4) + 0.5 + (random() - 0.5) * 0.6) * (W / 4)),
    y: r1((Math.floor(i / 4) + 0.5 + (random() - 0.5) * 0.6) * (H / 3)),
    r: r1(7 + random() * 8),
  }));
  const hot = 5 + Math.floor(random() * 2);
  const links = nodes.flatMap((a, i) =>
    nodes.slice(i + 1).flatMap((b, j) => (Math.hypot(a.x - b.x, a.y - b.y) < 125 ? [{ a, b, hot: i === hot || i + 1 + j === hot }] : [])),
  );
  return (
    <>
      {links.map(({ a, b, hot: isHot }) => (
        <line key={`${a.x}-${a.y}-${b.x}-${b.y}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={isHot ? "art-hot-line art-flow" : "art-line"} />
      ))}
      {nodes.map((node, i) => (
        <circle key={i} cx={node.x} cy={node.y} r={i === hot ? 22 : node.r} className={i === hot ? "art-hot" : "art-fill"} />
      ))}
    </>
  );
}

/** A bank of memory cells: some written, a few being recalled. */
function memory(random: Random) {
  const size = 32;
  return range(9).flatMap((row) =>
    range(13).map((col) => {
      const value = random();
      return (
        <rect
          key={`${row}-${col}`}
          x={col * size - 6}
          y={row * size - 12}
          width={size - 7}
          height={size - 7}
          rx={5}
          className={value > 0.93 ? "art-hot art-blink" : value > 0.55 ? "art-fill" : "art-line"}
        />
      );
    }),
  );
}

/** Every round starts from the last one and reaches further. */
function improve(random: Random) {
  const turn = random() * 360;
  return (
    <g transform={`translate(${W / 2} ${H / 2}) rotate(${r1(turn)})`}>
      {range(8).map((i) => {
        const r = 20 + i * 23;
        const start = i * 0.7;
        const end = start + 4.6 + random() * 0.9;
        const at = (angle: number) => `${r1(Math.cos(angle) * r)} ${r1(Math.sin(angle) * r)}`;
        const [x, y] = at(end).split(" ");
        return (
          <g key={i} className="art-spin" style={{ animationDuration: `${14 + i * 5}s` }}>
            <path d={`M${at(start)}A${r} ${r} 0 1 1 ${at(end)}`} className={i === 4 ? "art-hot-line" : "art-line"} />
            <circle cx={x} cy={y} r={i === 4 ? 11 : 5} className={i === 4 ? "art-hot" : "art-fill"} />
          </g>
        );
      })}
    </g>
  );
}

/** Everything stays inside the line, except one. */
function safety(random: Random) {
  const cx = W * 0.44;
  const angle = -0.7 + random() * 1.2;
  return (
    <>
      {[104, 90].map((r, i) => (
        <circle key={r} cx={cx} cy={H / 2} r={r} className={i ? "art-line" : "art-line art-dash"} />
      ))}
      {range(46).map((i) => {
        const r = Math.sqrt((i + 0.5) / 46) * 76;
        const a = i * 2.39996 + angle;
        return <circle key={i} cx={r1(cx + Math.cos(a) * r)} cy={r1(H / 2 + Math.sin(a) * r)} r={r1(3 + random() * 3)} className="art-fill" />;
      })}
      <g className="art-escape">
        <circle cx={r1(cx + Math.cos(angle) * 138)} cy={r1(H / 2 + Math.sin(angle) * 138)} r={14} className="art-hot" />
      </g>
    </>
  );
}

/** Code being written and changed. */
function harness(random: Random) {
  const hot = 2 + Math.floor(random() * 5);
  let indent = 0;
  return range(10).map((row) => {
    indent = Math.max(0, Math.min(3, indent + Math.floor(random() * 3) - 1));
    let x = 34 + indent * 26;
    const parts = range(2 + Math.floor(random() * 3)).map(() => {
      const width = 28 + random() * 74;
      const part = { x: r1(x), width: r1(width) };
      x += width + 9;
      return part;
    });
    return (
      <g key={row}>
        {row === hot ? <rect x={0} y={row * 27 - 6} width={W} height={27} className="art-hot" /> : null}
        {parts.map((part, i) => (
          <rect
            key={part.x}
            x={part.x}
            y={row * 27 + 3}
            width={part.width}
            height={9}
            rx={4.5}
            className={row === hot ? "art-ground art-type" : i % 2 ? "art-soft art-type" : "art-fill art-type"}
            style={{ animationDelay: `${row * 45}ms` }}
          />
        ))}
      </g>
    );
  });
}

/** Many runs, one that keeps climbing. */
function training(random: Random) {
  const run = (gain: number, noise: number) =>
    range(33)
      .map((i) => {
        const y = H - 34 - (1 - Math.exp(-i / 9)) * gain + (random() - 0.5) * noise;
        return `${i ? "L" : "M"}${r1(i * 11.5 - 2)} ${r1(y)}`;
      })
      .join("");
  const best = run(182, 13);
  const [endX, endY] = best.slice(best.lastIndexOf("L") + 1).split(" ");
  return (
    <>
      {range(4).map((i) => (
        <line key={i} x1={0} x2={W} y1={48 + i * 58} y2={48 + i * 58} className="art-line art-faint" />
      ))}
      {range(6).map((i) => (
        <path key={i} d={run(34 + i * 21 + random() * 14, 24)} className="art-line" />
      ))}
      <path d={best} pathLength={1} className="art-hot-line art-draw" />
      <circle cx={endX} cy={endY} r={11} className="art-hot" />
    </>
  );
}

/** A stack of layers, one of them lit. */
function model(random: Random) {
  const hot = 1 + Math.floor(random() * 4);
  return range(6).map((i) => {
    const y = 212 - i * 31;
    const cx = W / 2;
    return (
      <g key={i} className="art-layer" style={{ transitionDelay: `${i * 18}ms`, "--lift": `${-i * 5}px` } as CSSProperties}>
        <path d={`M${cx - 128} ${y}L${cx} ${y - 52}L${cx + 128} ${y}L${cx} ${y + 52}Z`} className={i === hot ? "art-hot" : "art-plate"} />
        {i === 5
          ? range(9).map((n) => {
              const u = (n % 3) - 1;
              const v = Math.floor(n / 3) - 1;
              return <circle key={n} cx={cx + (u - v) * 36} cy={r1(y + (u + v) * 14.6)} r={r1(3 + random() * 4)} className="art-fill" />;
            })
          : null}
      </g>
    );
  });
}

const DRAWINGS: Record<PaperTopic, (random: Random) => ReactNode> = { team, memory, improve, safety, harness, training, model };

type PaperArtProps = { paper: Pick<Paper, "id" | "title"> };

/** The drawing alone: the subject picks it, the paper itself varies it. Colours come from the .art-* classes. */
export function PaperArtDrawing({ paper }: PaperArtProps) {
  const topic = paperTopic(paper);
  // Code reads from the left edge, so a tight crop must keep it.
  const crop = topic === "harness" ? "xMinYMid slice" : "xMidYMid slice";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={crop}>
      {DRAWINGS[topic](seededRandom(paper.id))}
    </svg>
  );
}

/** Decorative cover for a paper. */
export function PaperArt({ paper }: PaperArtProps) {
  return (
    <div className={`paper-art art-${paperTopic(paper)}`} aria-hidden="true">
      <PaperArtDrawing paper={paper} />
    </div>
  );
}
