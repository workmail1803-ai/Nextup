/** Schematic route map from Dhaka. Drawn for wide screens only; phones get the list below it. */

const WHITE = "#ffffff";
const BLUE = "var(--color-route)";
const YELLOW = "var(--color-signal)";

type Anchor = "start" | "middle" | "end";
const cities: [x: number, y: number, name: string, anchor: Anchor, dx: number, dy: number, color: string][] = [
  [1090, 450, "Dhaka", "middle", 0, 38, WHITE],
  [720, 240, "Kaunas", "start", 22, 6, WHITE],
  [770, 170, "Vilnius", "start", 22, 6, WHITE],
  [670, 310, "Krakow", "end", -20, 12, BLUE],
  [620, 260, "Warsaw", "middle", 0, -20, BLUE],
  [430, 260, "Berlin", "start", 8, -20, BLUE],
  [300, 260, "Hannover", "middle", 0, -20, BLUE],
  [240, 320, "Aachen", "end", -22, 6, BLUE],
  [370, 120, "Copenhagen", "start", 22, 6, BLUE],
  [645, 360, "Debrecen", "middle", 0, 36, YELLOW],
  [560, 360, "Budapest", "middle", -8, -20, YELLOW],
  [390, 420, "Bologna", "start", 14, 32, YELLOW],
  [330, 480, "Rome", "end", -22, 6, YELLOW],
  [330, 360, "Milan", "end", -22, 6, YELLOW],
];
const countries: [x: number, y: number, name: string, anchor: Anchor][] = [
  [792, 128, "Lithuania", "start"],
  [660, 214, "Poland", "end"],
  [268, 214, "Germany", "end"],
  [392, 84, "Denmark", "start"],
  [600, 432, "Hungary", "start"],
  [352, 524, "Italy", "start"],
];

export default function RouteMap() {
  return (
    <svg
      className="sx-wide block h-auto w-full"
      viewBox="0 0 1152 560"
      role="img"
      aria-label="Route map from Dhaka to cities in Lithuania, Poland, Hungary, Germany, Denmark and Italy"
    >
      <g fill="none" strokeWidth={10} strokeLinejoin="round">
        <path d="M1090 450H810L720 360" stroke={WHITE} />
        <path d="M720 360V220L770 170" stroke={WHITE} />
        <path d="M720 360L620 260H300L240 320" stroke={BLUE} />
        <path d="M430 260L370 200V120" stroke={BLUE} />
        <path d="M720 360H560L500 420H390L330 480M390 420L330 360" stroke={YELLOW} />
      </g>
      {cities.map(([x, y, name, anchor, dx, dy, color]) => (
        <g key={name}>
          <circle cx={x} cy={y} r={10} fill="var(--color-ink)" stroke={color} strokeWidth={6} />
          <text x={x + dx} y={y + dy} textAnchor={anchor} fill={WHITE} fontSize={17} fontWeight={500}>{name}</text>
        </g>
      ))}
      {countries.map(([x, y, name, anchor]) => (
        <text key={name} x={x} y={y} textAnchor={anchor} fill={YELLOW} fontSize={28} fontWeight={800} style={{ fontStretch: "125%", letterSpacing: "-.02em" }}>
          {name}
        </text>
      ))}
    </svg>
  );
}
