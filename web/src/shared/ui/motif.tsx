// Line drawings that give each section of the site its own look. They are
// decoration only: no meaning is in them that the text does not say.

export type MotifName =
  | "khatam"
  | "shelf"
  | "leaves"
  | "nuqta"
  | "road"
  | "arches"
  | "threads"
  | "astrolabe"
  | "years"
  | "answers"
  | "cells"
  | "graph"
  | "orbits"
  | "spring"
  | "voices"
  | "talk"
  | "scales"
  | "pages"
  | "stairs"
  | "sieve"
  | "ribbons";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const round = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return [round(cx + r * Math.cos(a)), round(cy + r * Math.sin(a))] as const;
};

// The eight-pointed star of manuscripts: two squares, one turned by 45°.
export function starPath(cx: number, cy: number, r: number) {
  const inner = r * 0.765;
  return `M${range(16)
    .map((i) => polar(cx, cy, i % 2 ? inner : r, i * 22.5).join(" "))
    .join("L")}Z`;
}

const DRAWINGS: Record<MotifName, () => React.ReactNode> = {
  khatam: () =>
    range(5).flatMap((row) =>
      range(8).map((col) => {
        const x = 24 + col * 48;
        const y = 14 + row * 48;
        return (
          <g key={`${row}-${col}`}>
            <path d={starPath(x, y, 21)} />
            <path d={starPath(x, y, 9)} />
            <path d={`M${x + 24} ${y + 13}l11 11l-11 11l-11 -11z`} />
          </g>
        );
      }),
    ),
  shelf: () => {
    const books = [22, 16, 30, 18, 24, 14, 28, 20, 34, 16, 22, 26, 18];
    return books.map((w, i) => {
      const x = 14 + books.slice(0, i).reduce((sum, b) => sum + b + 3, 0);
      const h = 118 + ((i * 37) % 60);
      return (
        <g key={i} transform={i === 7 ? `rotate(7 ${x} 205)` : undefined}>
          <rect x={x} y={205 - h} width={w} height={h} rx="2" />
          <path d={`M${x} ${225 - h}h${w}M${x} ${231 - h}h${w}M${x} 188h${w}`} />
          <circle cx={x + w / 2} cy={205 - h / 2} r={w / 5} />
        </g>
      );
    }).concat(<path key="board" d="M0 206H360M0 212H360" />);
  },
  leaves: () =>
    range(5).map((i) => (
      <g key={i} transform={`translate(${60 + i * 44} ${34 + (i % 2) * 14}) rotate(${-10 + i * 5})`}>
        <path d="M0 0h84v126h-84z" />
        <path d="M8 8h68v110h-68z" strokeDasharray="2 4" />
        {range(7).map((line) => (
          <path key={line} d={`M${line === 6 ? 40 : 16} ${24 + line * 13}H68`} />
        ))}
      </g>
    )),
  // The proportions of a letter: measured in dots of the pen inside a circle.
  nuqta: () => (
    <>
      <circle cx="230" cy="110" r="84" />
      <path d="M230 14V206M134 110H326" strokeDasharray="3 5" />
      {range(7).map((i) => (
        <path key={i} d={`M230 ${26 + i * 24}l12 12l-12 12l-12 -12z`} />
      ))}
      {range(5).map((i) => (
        <path key={`h${i}`} d={`M${86 - i * 22} ${166}l10 10l-10 10l-10 -10z`} />
      ))}
      <path d="M20 60H120M20 96H120M20 132H120" />
    </>
  ),
  road: () => (
    <>
      {range(6).map((i) => (
        <path key={i} d={`M0 ${96 + i * 24}C70 ${50 + i * 26} 120 ${140 + i * 16} 190 ${96 + i * 22}S310 ${60 + i * 26} 360 ${104 + i * 20}`} />
      ))}
      <path d="M10 196C90 150 130 190 176 132S270 96 344 34" strokeDasharray="1 9" strokeWidth="4" strokeLinecap="round" />
      {[
        [10, 196],
        [176, 132],
        [264, 86],
        [344, 34],
      ].map(([x, y]) => (
        <path key={x} d={starPath(x, y, 11)} />
      ))}
    </>
  ),
  arches: () =>
    range(4).map((i) => {
      const x = 8 + i * 90;
      return (
        <g key={i}>
          {[0, 9, 18].map((d) => (
            <path key={d} d={`M${x + d} 220V${104}C${x + d} ${64 + d} ${x + 26} ${44 + d} ${x + 40} ${24 + d}C${x + 54} ${44 + d} ${x + 80 - d} ${64 + d} ${x + 80 - d} 104V220`} />
          ))}
          <circle cx={x + 40} cy="96" r="7" />
        </g>
      );
    }),
  threads: () => (
    <>
      {range(9).map((i) => (
        <g key={i}>
          <circle cx="60" cy={18 + i * 23} r="4.5" />
          <circle cx="312" cy={18 + i * 23} r="4.5" />
          <path d={`M66 ${18 + i * 23}C160 ${18 + i * 23} 210 ${18 + ((i * 4) % 9) * 23} 306 ${18 + ((i * 4) % 9) * 23}`} />
        </g>
      ))}
    </>
  ),
  astrolabe: () => (
    <>
      <circle cx="230" cy="112" r="98" />
      <circle cx="230" cy="112" r="88" />
      <circle cx="230" cy="132" r="58" />
      <circle cx="230" cy="112" r="34" />
      <circle cx="230" cy="112" r="4" />
      {range(72).map((i) => {
        const [x1, y1] = polar(230, 112, 98, i * 5);
        const [x2, y2] = polar(230, 112, i % 6 ? 92 : 80, i * 5);
        return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} />;
      })}
      <path d="M144 62L316 162M146 164C190 96 270 96 314 164" />
      {[
        [40, 40],
        [74, 96],
        [30, 150],
        [104, 180],
      ].map(([x, y]) => (
        <path key={x} d={starPath(x, y, 7)} />
      ))}
    </>
  ),
  years: () => (
    <>
      <path d="M0 150H360" />
      {range(37).map((i) => (
        <path key={i} d={`M${i * 10} 150v${i % 5 ? 8 : 18}`} />
      ))}
      {[
        [40, 60],
        [90, 104],
        [140, 34],
        [200, 84],
        [250, 50],
        [310, 100],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} 150V${y + 9}`} />
          <path d={starPath(x, y, 10)} />
        </g>
      ))}
    </>
  ),
  answers: () =>
    range(4).flatMap((row) =>
      range(5).map((col) => (
        <g key={`${row}-${col}`}>
          <circle cx={70 + col * 60} cy={32 + row * 50} r="17" />
          {(row * 3 + 1) % 5 === col && <path d={`M${62 + col * 60} ${32 + row * 50}l6 7l11 -14`} strokeWidth="3" />}
        </g>
      )),
    ),
  cells: () =>
    range(9).flatMap((row) =>
      range(15).map((col) => (
        <rect
          key={`${row}-${col}`}
          x={6 + col * 24}
          y={4 + row * 24}
          width="19"
          height="19"
          rx="3"
          fill={(row * 7 + col * 5) % 11 < 3 ? "currentColor" : "none"}
          fillOpacity={0.15 + ((row + col) % 4) * 0.2}
        />
      )),
    ),
  graph: () => {
    const nodes = [
      [60, 60, 10],
      [130, 30, 6],
      [150, 110, 16],
      [70, 160, 8],
      [220, 60, 9],
      [250, 150, 12],
      [320, 40, 7],
      [330, 110, 9],
      [180, 190, 7],
      [310, 190, 6],
    ];
    const links = [
      [0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [2, 5], [4, 6], [4, 7], [5, 7], [5, 8], [5, 9], [2, 8], [6, 7],
    ];
    return (
      <>
        {links.map(([a, b]) => (
          <path key={`${a}-${b}`} d={`M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}`} />
        ))}
        {nodes.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="var(--background)" />
        ))}
      </>
    );
  },
  orbits: () => (
    <>
      {range(5).map((i) => (
        <ellipse key={i} cx="210" cy="110" rx={36 + i * 34} ry={12 + i * 17} transform="rotate(-18 210 110)" />
      ))}
      <circle cx="210" cy="110" r="12" fill="currentColor" fillOpacity="0.5" />
      {range(22).map((i) => {
        const [x, y] = polar(0, 0, 1, i * 47);
        const k = 1 + (i % 4);
        return <circle key={i} cx={round(210 + x * (36 + k * 34))} cy={round(110 + y * (12 + k * 17) - x * (10 * k))} r={2 + (i % 3)} fill="currentColor" />;
      })}
    </>
  ),
  // «Манба» is a spring: rings on the water.
  spring: () => (
    <>
      {range(9).map((i) => (
        <circle key={i} className="motif-ring" style={{ animationDelay: `${i * 0.35}s` }} cx="252" cy="104" r={10 + i * 24} />
      ))}
      <path d={starPath(252, 104, 13)} fill="currentColor" fillOpacity="0.35" />
    </>
  ),
  // One question, several answers to it.
  voices: () => (
    <>
      {range(9).map((i) => (
        <g key={i}>
          <path d={`M300 110C220 110 170 ${10 + i * 25} 60 ${10 + i * 25}`} />
          <circle cx="54" cy={10 + i * 25} r="5" />
        </g>
      ))}
      <path d={starPath(312, 110, 26)} />
      <path d={starPath(312, 110, 13)} />
    </>
  ),
  talk: () => (
    <>
      {[0, 10, 20].map((d) => (
        <g key={d}>
          <path d={`M${40 + d} ${30 + d}H${196 - d}V${116 - d}H${100}l-22 ${22 - d}v-${22 - d}H${40 + d}z`} />
          <path d={`M${176 + d} ${88 + d}H${336 - d}V${176 - d}H${300}v${24 - d}l-24 -${24 - d}H${176 + d}z`} />
        </g>
      ))}
    </>
  ),
  // A claim is weighed against the texts.
  scales: () => (
    <>
      <path d="M232 30V190M188 192H276M200 200H264" />
      <path d={starPath(232, 26, 14)} />
      <path d="M120 74L344 46" strokeWidth="3" />
      {[
        [126, 73],
        [338, 47],
      ].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}l-34 66M${x} ${y}l34 66`} />
          <path d={`M${x - 42} ${y + 66}h84c-4 26 -20 34 -42 34s-38 -8 -42 -34z`} />
          {[0, 9, 18].map((d) => (
            <path key={d} d={`M${x - 24 + d / 2} ${y + 56 - d}h${48 - d}`} />
          ))}
        </g>
      ))}
    </>
  ),
  // Three open books: one of them has the phrase.
  pages: () => (
    <>
      {[
        [66, 150, -8],
        [184, 74, 5],
        [296, 156, -3],
      ].map(([x, y, turn]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path d="M0 -34C-14 -46 -38 -46 -54 -38V34C-38 26 -14 26 0 38C14 26 38 26 54 34V-38C38 -46 14 -46 0 -34ZM0 -34V38" />
          {range(5).map((i) => (
            <path key={i} d={`M-44 ${-24 + i * 11}C-32 ${-29 + i * 11} -18 ${-29 + i * 11} -9 ${-22 + i * 11}M44 ${-24 + i * 11}C32 ${-29 + i * 11} 18 ${-29 + i * 11} 9 ${-22 + i * 11}`} />
          ))}
        </g>
      ))}
    </>
  ),
  // Steps up to a star, a mark on each.
  stairs: () => (
    <>
      <path d={`M10 210${range(7).map((i) => `V${184 - i * 24}H${58 + i * 46}`).join("")}V210Z`} />
      {range(7).map((i) => (
        <g key={i}>
          <path d={`M${10 + i * 46} ${192 - i * 24}H${58 + i * 46}`} strokeDasharray="3 4" />
          <path d={starPath(33 + i * 46, 168 - i * 24, i === 6 ? 15 : 6)} fill="currentColor" fillOpacity={i === 6 ? 0.4 : 0.15} />
        </g>
      ))}
    </>
  ),
  sieve: () => (
    <>
      {range(9).flatMap((row) =>
        range(14).map((col) => {
          const x = 14 + col * 26;
          const y = 12 + row * 25;
          return Math.hypot(x - 232, y - 104) > 58 && <circle key={`${row}-${col}`} cx={x} cy={y} r="3" />;
        }),
      )}
      <circle cx="232" cy="104" r="48" />
      <path d="M266 138L312 184" strokeWidth="5" />
    </>
  ),
  ribbons: () =>
    range(6).map((i) => (
      <path key={i} d={`M${30 + i * 54} 0v${92 + ((i * 53) % 90)}l16 -16l16 16V0`} />
    )),
};

export function Motif({ name, className }: { name: MotifName; className?: string }) {
  return (
    <svg viewBox="0 0 360 220" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden className={className}>
      {DRAWINGS[name]()}
    </svg>
  );
}

// A number in the star that marks places in a mushaf.
export function StarNumber({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`relative inline-grid size-11 shrink-0 place-items-center text-sm font-semibold tabular-nums ${className ?? ""}`}>
      <svg viewBox="0 0 44 44" aria-hidden className="absolute inset-0 size-full fill-(--tint)/8 stroke-(--tint) transition-colors group-hover/star:fill-(--tint)">
        <path d={starPath(22, 22, 20.5)} strokeWidth="1.25" />
      </svg>
      <span className="relative text-(--tint) transition-colors group-hover/star:text-(--tint-ink)">{children}</span>
    </span>
  );
}
