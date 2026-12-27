import type { CSSProperties, ReactNode } from "react";
import type { Purpose } from "@/lib/industries";

// An industry drawn as a building: one window per case, so more cases make it taller.
// Drawn 72 units wide. `roof` rises from y = 0; `door` hangs below it, BASE units tall.

const WIDTH = 72;
const ROOF = 62;
const BASE = 28;
const MOST_ROWS = 11;

type Look = { wall: string; roof: ReactNode; door: ReactNode };

const PALE = "#fff6e0";
/** Lighter at night, to stand out from the sky. */
const DARK = "var(--line)";
const EMBER = "#ff6719";
const YELLOW = "#ffc83d";
const STEEL = "#7f95a3";

const plainDoor = <><path d="M27 28V8h18v20z" style={{ fill: DARK }} /><path d="M36 8v20" stroke={PALE} strokeWidth="1.5" /></>;

const LOOKS: Record<string, Look> = {
  retail: {
    wall: "#b8442a",
    roof: <><path d="M20 0v-28h32V0z" fill={YELLOW} /><path d="M28-24v-6a8 8 0 0 1 16 0v6" fill="none" style={{ stroke: DARK }} strokeWidth="3" /></>,
    door: <><path d="M8 28V12h56v16z" style={{ fill: DARK }} /><path d="M2 3h68v7a5.7 5.7 0 0 1-11.3 0 5.7 5.7 0 0 1-11.4 0 5.7 5.7 0 0 1-11.3 0 5.7 5.7 0 0 1-11.3 0 5.7 5.7 0 0 1-11.4 0A5.7 5.7 0 0 1 2 10z" fill={PALE} /><path d="M13.3 3h11.4v7a5.7 5.7 0 0 1-11.4 0zM36 3h11.3v7A5.7 5.7 0 0 1 36 10zM58.7 3H70v7a5.7 5.7 0 0 1-11.3 0z" fill={EMBER} /></>,
  },
  logistics: {
    wall: "#2b4a7f",
    roof: <><path d="M6 0v-13h29V0z" fill={EMBER} /><path d="M37 0v-13h29V0z" fill={YELLOW} /><path d="M20-15v-13h29v13z" fill="#2f8f83" /><path d="M13-10v7M20.5-10v7M28-10v7M44-10v7M51.5-10v7M59-10v7M27-25v7M34.5-25v7M42-25v7" style={{ stroke: DARK }} strokeOpacity=".45" strokeWidth="2" /></>,
    door: <><path d="M7 28V7h26v21zM39 28V7h26v21z" fill={PALE} /><path d="M7 12h26M7 17h26M7 22h26M39 12h26M39 17h26" stroke={STEEL} strokeWidth="1.5" /></>,
  },
  finance: {
    wall: "#17615f",
    roof: <><path d="M-3 0 36-28 75 0z" fill={PALE} /><circle cx="36" cy="-10" r="7" fill={YELLOW} /></>,
    door: <><path d="M0 0h72v5H0z" fill={PALE} /><path d="M5 5h7v20H5zM22 5h7v20h-7zM43 5h7v20h-7zM60 5h7v20h-7zM0 25h72v3H0z" fill={PALE} /><path d="M31 25V9h10v16z" style={{ fill: DARK }} /></>,
  },
  insurance: {
    wall: "#6e3558",
    roof: <><path d="M36 0v-38" style={{ stroke: DARK }} strokeWidth="3" /><path d="M8-18a28 28 0 0 1 56 0 7 7 0 0 0-14 0 7 7 0 0 0-14 0 7 7 0 0 0-14 0 7 7 0 0 0-14 0z" fill={EMBER} /><path d="M22-18a14 28 0 0 1 28 0 7 7 0 0 0-14 0 7 7 0 0 0-14 0z" fill={PALE} /></>,
    door: plainDoor,
  },
  healthcare: {
    wall: "#2f7f8f",
    roof: <><path d="M18 0v-36h36V0z" fill={PALE} /><path d="M31-31h10v8h8v10h-8v8H31v-8h-8v-10h8z" fill="#d8392b" /></>,
    door: <><path d="M14 28V7h44v21z" fill={PALE} /><path d="M19 28V11h15.5v17zM37.5 28V11H53v17z" style={{ fill: DARK }} /></>,
  },
  manufacturing: {
    wall: "#8a4f1c",
    roof: <><g className="smoke" fill="#fff"><circle cx="60" cy="-48" r="6" /><circle cx="60" cy="-48" r="8" /><circle cx="60" cy="-48" r="7" /></g><path d="M54 0v-44h12V0z" style={{ fill: DARK }} /><path d="M54-38h12v5H54z" fill={EMBER} /><path d="M0 0v-16L18-4v-12L36-4v-12L54-4V0z" fill={STEEL} /></>,
    door: <><path d="M12 28V6h48v22z" style={{ fill: DARK }} /><path d="M12 11h48M12 16h48M12 21h48" stroke={STEEL} strokeWidth="1.5" /></>,
  },
  travel: {
    wall: "#c25a1b",
    roof: <><path d="M30 0v-28h12V0z" fill={PALE} /><path d="M18-44h36l-6 16H24z" style={{ fill: DARK }} /><path d="M23-41h7l1 10h-4zM33-41h6v10h-6zM42-41h7l-4 10h-4z" fill="#9fd6e6" /><path d="M16-48h40v4H16z" fill={PALE} /><path d="M36-48v-10" style={{ stroke: DARK }} strokeWidth="2" /></>,
    door: <><path d="M16 6h40v5H16z" fill={YELLOW} /><path d="M24 28V11h24v17z" style={{ fill: DARK }} /><path d="M36 11v17" stroke={PALE} strokeWidth="1.5" /></>,
  },
  education: {
    wall: "#3f6b3b",
    roof: <><path d="M18 0v-14h36V0z" fill={PALE} /><path d="M36-44 74-29 36-14-2-29z" style={{ fill: DARK }} /><path d="M36-29 62-25v17" fill="none" stroke={YELLOW} strokeWidth="2.5" /><circle cx="62" cy="-7" r="3.5" fill={YELLOW} /></>,
    door: <><path d="M24 28V16a12 12 0 0 1 24 0v12z" fill={PALE} /><path d="M28 28V16a8 8 0 0 1 16 0v12z" style={{ fill: DARK }} /></>,
  },
  media: {
    wall: "#5a4691",
    roof: <><path d="M16 0v-10M56 0v-10" style={{ stroke: DARK }} strokeWidth="4" /><path d="M4-46h64v37H4z" fill={PALE} /><path d="M8-42h56v29H8z" fill="#d8392b" /><path className="blink" d="m30-36 15 8.5L30-19z" fill={PALE} /></>,
    door: plainDoor,
  },
  technology: {
    wall: "#17615f",
    roof: <><path d="M52 0v-46" style={{ stroke: DARK }} strokeWidth="3" /><path d="M45-22h14M47-33h10" style={{ stroke: DARK }} strokeWidth="2" /><circle className="blink" cx="52" cy="-49" r="4" fill={EMBER} /><path d="M22 0v-14" style={{ stroke: DARK }} strokeWidth="4" /><path d="M6-30a19 19 0 0 0 30 18z" fill={PALE} /><path d="m21-21 10-10" style={{ stroke: DARK }} strokeWidth="2" /><circle cx="32" cy="-32" r="3" fill={YELLOW} /></>,
    door: <><path d="M10 28V8h52v20z" style={{ fill: DARK }} /><path d="M27 8v20M45 8v20" stroke="#9fd6e6" strokeWidth="1.5" /></>,
  },
  "real-estate": {
    wall: "#b8442a",
    roof: <><path d="M16 0v-52M24 0v-52M16-2l8-10-8-10 8-10-8-10 8-10" fill="none" stroke={YELLOW} strokeWidth="2.5" /><path d="M2-50h72" stroke={YELLOW} strokeWidth="4" /><path d="M20-61 2-50M20-61l44 11M20-61v11" style={{ stroke: DARK }} strokeWidth="1.5" /><path d="M1-50h9v9H1z" style={{ fill: DARK }} /><g className="hoist"><path d="M60-49v18" style={{ stroke: DARK }} strokeWidth="1.5" /><path d="M50-31h20v7H50z" fill={EMBER} /></g></>,
    door: <><path d="M4 28V9h64v19z" fill={YELLOW} /><path d="m10 28 10-19h9L19 28zM30 28 40 9h9L39 28zM50 28 60 9h8v2l-9 17z" style={{ fill: DARK }} /></>,
  },
  energy: {
    wall: "#2b4a7f",
    roof: <><path d="m34.5 0 .5-38h2l.5 38z" fill={PALE} stroke={PALE} strokeWidth="2" /><g className="blades" fill={PALE}><path d="M36-38l-2.5-8L36-62l2.5 16z" /><path d="M36-38l-2.5-8L36-62l2.5 16z" transform="rotate(120 36 -38)" /><path d="M36-38l-2.5-8L36-62l2.5 16z" transform="rotate(240 36 -38)" /></g><circle cx="36" cy="-38" r="3" fill={EMBER} /><path d="m2 0 6-11h20L25 0zM47 0l-3-11h20l6 11z" fill="#5fa8d3" /></>,
    door: <><path d="M20 28V6h32v22z" style={{ fill: DARK }} /><path d="m38 8-9 10h6l-2 8 9-10h-6z" fill={YELLOW} /></>,
  },
  agriculture: {
    wall: "#a5301f",
    roof: <><path d="M-4 0 8-20 36-34 64-20 76 0z" style={{ fill: DARK }} /><path d="M6 0 14-15l22-11 22 11L66 0z" fill="#a5301f" /><path d="M29 0v-13h14V0z" fill={PALE} /></>,
    door: <><path d="M14 28V4h44v24z" fill={PALE} /><path d="M18 28V8h36v20z" fill="#7d2115" /><path d="m18 8 36 20M54 8 18 28" stroke={PALE} strokeWidth="3" /></>,
  },
  government: {
    wall: "#4a5a6a",
    roof: <><path d="M36-34v-26" style={{ stroke: DARK }} strokeWidth="2" /><path className="flag" d="M37-60h20l-5 6 5 6H37z" fill={EMBER} /><path d="M12-8a24 26 0 0 1 48 0z" fill="#2f8f83" /><path d="M6-8h60v8H6z" fill={PALE} /></>,
    door: <><path d="M4 4h6v24H4zM16 4h6v24h-6zM50 4h6v24h-6zM62 4h6v24h-6z" fill={PALE} /><path d="M28 28V14a8 8 0 0 1 16 0v14z" style={{ fill: DARK }} /></>,
  },
  "professional-services": {
    wall: "#6e3558",
    roof: <><path d="M27-28v-7h18v7" fill="none" style={{ stroke: DARK }} strokeWidth="4" /><path d="M10 0v-28h52V0z" fill={YELLOW} /><path d="M10-16h52" style={{ stroke: DARK }} strokeWidth="2.5" /><path d="M31-20h10v8H31z" style={{ fill: DARK }} /></>,
    door: plainDoor,
  },
};

type IndustryBuildingProps = {
  slug: string;
  /** What each case is about. */
  purposes: Purpose[];
  /** Only these cases' windows stay lit. */
  lit: Purpose | null;
  /** Cases in the tallest building it stands next to, so that all share one scale. */
  tallest?: number;
};

export function IndustryBuilding({ slug, purposes, lit, tallest = purposes.length }: IndustryBuildingProps) {
  const { wall, roof, door } = LOOKS[slug] ?? LOOKS["professional-services"];
  const columns = Math.max(3, Math.ceil(tallest / MOST_ROWS));
  const cell = (WIDTH - 10) / columns;
  const floor = Math.min(14, cell);
  const heightOf = (cases: number) => Math.ceil(cases / columns) * floor + 8;
  const body = heightOf(purposes.length);
  const top = -(body + BASE);

  return (
    <svg className="building" viewBox={`-6 ${-(heightOf(tallest) + BASE + ROOF)} 84 ${heightOf(tallest) + BASE + ROOF}`} aria-hidden="true">
      <g transform={`translate(0 ${top})`}>{roof}</g>
      <path className="wall" d={`M0 0V${top}h${WIDTH}V0z`} style={{ "--wall": wall } as CSSProperties} />
      {purposes.map((purpose, index) => (
        <rect
          key={index}
          className={!lit || lit === purpose ? "window lit" : "window"}
          x={5 + (index % columns) * cell + cell * 0.18}
          y={top + 6 + Math.floor(index / columns) * floor + floor * 0.12}
          width={cell * 0.64}
          height={floor * 0.68}
          rx={1}
          style={{ transitionDelay: `${(index % 7) * 45}ms` }}
        />
      ))}
      <g transform={`translate(0 ${-BASE})`}>{door}</g>
    </svg>
  );
}
