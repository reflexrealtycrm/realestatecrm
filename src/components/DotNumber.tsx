// 5x7 dot-matrix glyphs, one string per row ("1" = dot).
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
};

const CELL = 10;

/**
 * Number drawn as a dot-matrix (LED-style). Height is set with className
 * (e.g. "h-8"); width follows. Screen readers get the plain number.
 */
export function DotNumber({
  value,
  color = "currentColor",
  className = "h-8",
}: {
  value: number | string;
  color?: string;
  className?: string;
}) {
  const digits = String(value).split("").filter((d) => d in GLYPHS);
  const width = digits.length * 5 * CELL + Math.max(0, digits.length - 1) * CELL;

  return (
    <span className="inline-flex" role="img" aria-label={String(value)}>
      <svg viewBox={`0 0 ${width} ${7 * CELL}`} className={`w-auto ${className}`} aria-hidden>
        {digits.flatMap((digit, d) =>
          GLYPHS[digit].flatMap((row, r) =>
            row.split("").map((bit, c) =>
              bit === "1" ? (
                <circle
                  key={`${d}-${r}-${c}`}
                  cx={d * 6 * CELL + c * CELL + CELL / 2}
                  cy={r * CELL + CELL / 2}
                  r={3.1}
                  fill={color}
                />
              ) : null,
            ),
          ),
        )}
      </svg>
    </span>
  );
}
