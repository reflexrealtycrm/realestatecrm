import type { CSSProperties } from "react";

function Apartment({ x, y, floors, phase }: { x: number; y: number; floors: number; phase: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="m-12 3 61 31 66-33-61-31Z" fill="#10283a" opacity=".6" />
      {Array.from({ length: floors }, (_, level) => (
        <g key={level} className="realty-storey" style={{ "--level": level + phase } as CSSProperties}>
          <g transform={`translate(0 ${-level * 23})`} stroke="#243e52" strokeWidth="1">
            <path d="M0 0 52 26V3L0-23Z" fill="#c6d5d8" />
            <path d="m52 26 48-24v-23L52 3Z" fill="#52768a" />
            <path d="m0-23 48-24 52 26L52 3Z" fill="#e0e9e7" />
            {[0, 1, 2].map((window) => (
              <g key={window} stroke="none">
                <path d={`m${7 + window * 15} ${-15 + window * 7.5} 9 4.5v11l-9-4.5Z`} fill={(level + window + phase) % 3 === 0 ? "#f4cf92" : "#42667c"} />
                <path d={`m${60 + window * 13} ${5 - window * 6.5} 8-4v11l-8 4Z`} fill={(level + window) % 3 === 0 ? "#f4cf92" : "#9dc7d2"} />
              </g>
            ))}
            <path d="M0-2 52 24 100 0M52 24v-4" stroke="#e7eeec" strokeWidth="2" />
            {level === floors - 1 && <path d="m9-23 39-19 42 21-38 19Z" fill="#8da8ad" />}
          </g>
        </g>
      ))}
      <path d="m42 20 8 4V9l-8-4Z" fill="#24465a" />
    </g>
  );
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse rx="13" ry="6" fill="#153d37" opacity=".5" />
    <path d="M0 0v-24" stroke="#bdba97" strokeWidth="3" />
    <ellipse cy="-28" rx="13" ry="20" fill="#488d78" />
    <ellipse cx="-4" cy="-31" rx="8" ry="15" fill="#68aa89" />
  </g>;
}

/** A landscaped apartment society with independently assembling floors. */
export function RealtyBackdrop() {
  return (
    <div className="realty-art" aria-hidden="true">
      <svg viewBox="20 95 640 475" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="realty-ground" x1="100" y1="300" x2="550" y2="560" gradientUnits="userSpaceOnUse">
            <stop stopColor="#426075" /><stop offset="1" stopColor="#1b354a" />
          </linearGradient>
          <linearGradient id="realty-lawn" x1="230" y1="350" x2="430" y2="480" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6aa68a" /><stop offset="1" stopColor="#367762" />
          </linearGradient>
        </defs>
        <g stroke="#7cabc4" strokeOpacity=".14">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => <path key={n} d={`M ${25 + n * 55} ${390 - n * 27.5} l 310 155 M ${25 + n * 55} ${390 + n * 27.5} l 330 -165`} />)}
        </g>
        <path d="m35 385 290-145 320 160-290 145Z" fill="url(#realty-ground)" stroke="#69879a" />
        <path d="m35 385 320 160 290-145v14L355 559 35 399Z" fill="#142c40" stroke="#3a556b" />
        {/* Perimeter drives and pavement frame the central shared garden. */}
        <path d="m77 384 248-124 277 139-247 124Z" stroke="#9baaa9" strokeWidth="14" />
        <path d="m77 384 248-124 277 139-247 124Z" stroke="#e0d9bf" strokeWidth="1" strokeDasharray="8 9" />
        <path d="m202 395 135-67 154 77-135 68Z" fill="#c6c7ac" />
        <path d="m218 395 119-59 138 69-119 60Z" fill="url(#realty-lawn)" />
        <path d="m238 395 99-49 118 59-99 50Z" stroke="#d1cbb0" strokeWidth="7" strokeLinejoin="round" />
        <path d="m282 373 118 59m-103 9 80-80" stroke="#d1cbb0" strokeWidth="5" />
        {/* Central fountain with an elliptical basin on the isometric lawn. */}
        <ellipse cx="346" cy="401" rx="29" ry="15" fill="#d4ddce" />
        <ellipse cx="346" cy="399" rx="24" ry="11" fill="#5da3b1" />
        <ellipse cx="346" cy="398" rx="15" ry="6" stroke="#b9e2df" strokeWidth="1.5" />
        <path d="M346 398v-24m0 0q-12 2-12 15m12-15q12 2 12 15" stroke="#c6ece8" strokeWidth="2" strokeLinecap="round" />
        <Apartment x={245} y={301} floors={6} phase={0} />
        <Apartment x={375} y={366} floors={7} phase={2} />
        <Apartment x={105} y={374} floors={5} phase={1} />
        <Tree x={228} y={376} scale={.75} /><Tree x={294} y={350} scale={.7} />
        <Tree x={437} y={403} scale={.75} /><Tree x={264} y={414} scale={.7} />
        <Tree x={392} y={444} scale={.8} /><Tree x={322} y={448} scale={.7} />
        {/* Benches and flower beds around the walking loop. */}
        <g stroke="#e4bd86" strokeWidth="4" strokeLinecap="round">
          <path d="m288 398 14 7m77-28 14 7" />
        </g>
        <g fill="#e4b7a1"><circle cx="252" cy="388" r="2" /><circle cx="258" cy="391" r="2" /><circle cx="414" cy="420" r="2" /><circle cx="420" cy="417" r="2" /></g>
        <Apartment x={480} y={407} floors={5} phase={3} />
        <Apartment x={167} y={435} floors={4} phase={2} />
        <Apartment x={345} y={477} floors={3} phase={4} />
        <Tree x={120} y={407} /><Tree x={292} y={502} scale={.85} /><Tree x={486} y={466} scale={.9} />
        <Tree x={569} y={419} scale={.8} />
        {/* Society entrance and warm landscape lighting. */}
        <path d="m305 527 31 15m-31-15v-17m31 32v-17" stroke="#b8cbd0" strokeWidth="3" />
        <g stroke="#afc2c6" strokeWidth="1.5">
          <path d="M191 425v-21m286 64v-21M85 388v-21" />
        </g>
        <g fill="#f4d59b"><circle cx="191" cy="404" r="3" /><circle cx="477" cy="447" r="3" /><circle cx="85" cy="367" r="3" /></g>
      </svg>
      <div className="realty-art-caption"><span /> Spaces to live. Communities to grow.</div>
    </div>
  );
}
