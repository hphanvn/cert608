import type { ExamSection } from '@/types/exam';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * 220-degree HVAC manifold-style semicircular readiness dial with 70% pass mark tick.
 */
export function ReadinessGaugeSvg({
  value,
  size = 152,
  label,
  passMark = 70,
}: {
  value: number;
  size?: number;
  label?: string;
  passMark?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const startDeg = -110;
  const sweepDeg = 220;
  const endDeg = startDeg + sweepDeg;
  const valDeg = startDeg + (clamped / 100) * sweepDeg;
  const passDeg = startDeg + (passMark / 100) * sweepDeg;

  const cx = 80;
  const cy = 76;
  const r = 58;

  const trackPath = describeArc(cx, cy, r, startDeg, endDeg);
  const valuePath =
    clamped > 0 ? describeArc(cx, cy, r, startDeg, Math.max(startDeg + 1, valDeg)) : '';
  const passInner = polarToCartesian(cx, cy, r - 9, passDeg);
  const passOuter = polarToCartesian(cx, cy, r + 9, passDeg);

  const strokeColor =
    clamped >= passMark ? 'var(--success)' : 'var(--accent)';

  return (
    <svg
      width={size}
      height={Math.round(size * 0.84)}
      viewBox="0 0 160 134"
      role="img"
      aria-label={`${label ?? 'Readiness'}: ${clamped}%`}
      className="shrink-0 select-none"
    >
      <path
        d={trackPath}
        fill="none"
        stroke="var(--surface-hover)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      {clamped > 0 && (
        <path
          d={valuePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          className="transition-all duration-300 ease-out"
        />
      )}
      <line
        x1={passInner.x}
        y1={passInner.y}
        x2={passOuter.x}
        y2={passOuter.y}
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fill="var(--ink-primary)"
        className="font-mono text-[28px] font-bold tabular-nums"
      >
        {clamped}%
      </text>
      {label && (
        <text
          x={cx}
          y={cy + 24}
          textAnchor="middle"
          fill="var(--ink-muted)"
          className="text-[11px] font-semibold"
        >
          {label}
        </text>
      )}
    </svg>
  );
}

/**
 * Unmistakable HVAC equipment icons for Core, Type I, Type II, and Type III.
 */
export function SectionEquipmentIcon({
  section,
  className = 'h-10 w-10',
}: {
  section: ExamSection;
  className?: string;
}) {
  if (section === 'core') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <rect
          x="6"
          y="10"
          width="15"
          height="15"
          rx="7.5"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="2.2"
        />
        <rect
          x="27"
          y="10"
          width="15"
          height="15"
          rx="7.5"
          fill="var(--error-soft)"
          stroke="var(--error)"
          strokeWidth="2.2"
        />
        <path
          d="M13.5 17.5L17 14M34.5 17.5L38 14"
          stroke="var(--ink-primary)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M13.5 25V31H34.5V25M24 31V40"
          stroke="var(--ink-secondary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="19"
          y="28"
          width="10"
          height="6"
          rx="2"
          fill="var(--surface-soft)"
          stroke="var(--border-strong)"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (section === 'type1') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <rect
          x="6"
          y="12"
          width="36"
          height="24"
          rx="4"
          fill="var(--surface-soft)"
          stroke="var(--accent)"
          strokeWidth="2.2"
        />
        <rect
          x="10"
          y="16"
          width="17"
          height="16"
          rx="2"
          fill="var(--card)"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
        />
        <path
          d="M13 20H24M13 24H24M13 28H24"
          stroke="var(--ink-secondary)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle
          cx="34.5"
          cy="21"
          r="3.2"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="1.8"
        />
        <circle cx="34.5" cy="29" r="2" fill="var(--success)" />
      </svg>
    );
  }

  if (section === 'type2') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <rect
          x="8"
          y="8"
          width="32"
          height="32"
          rx="4"
          fill="var(--surface-soft)"
          stroke="var(--accent)"
          strokeWidth="2.2"
        />
        <circle
          cx="22"
          cy="24"
          r="10"
          fill="var(--card)"
          stroke="var(--ink-secondary)"
          strokeWidth="2"
        />
        <path
          d="M22 16C24.5 19 24.5 22 22 24C19.5 22 19.5 19 22 16ZM30 24C27 26.5 24 26.5 22 24C24 21.5 27 21.5 30 24ZM22 32C19.5 29 19.5 26 22 24C24.5 26 24.5 29 22 32ZM14 24C17 21.5 20 21.5 22 24C20 26.5 17 26.5 14 24Z"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="1.4"
        />
        <circle cx="22" cy="24" r="2.2" fill="var(--ink-primary)" />
        <path
          d="M35 14V34"
          stroke="var(--border-strong)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // type3: Centrifugal chiller barrel
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="6"
        y="16"
        width="36"
        height="16"
        rx="7"
        fill="var(--surface-soft)"
        stroke="var(--accent)"
        strokeWidth="2.2"
      />
      <path
        d="M14 16V32M34 16V32"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
      <path
        d="M17 16V10H24M31 16V10H28"
        stroke="var(--ink-secondary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13 32V38M35 32V38"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle
        cx="24"
        cy="24"
        r="4"
        fill="var(--accent-soft)"
        stroke="var(--accent)"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/**
 * Interactive HVAC Manifold Pressure Gauge (-30 in Hg vac to 450 psig).
 */
export function ManifoldGaugeSvg({
  tempF,
  bubblePsig,
  dewPsig,
  isBlendWithGlide,
  refrigerant,
}: {
  tempF: number;
  bubblePsig: number;
  dewPsig: number;
  isBlendWithGlide: boolean;
  refrigerant: string;
}) {
  // Map -30..450 onto -120..+120 degrees
  const toAngle = (val: number) => {
    const clamped = Math.max(-30, Math.min(450, val));
    const ratio = (clamped + 30) / 480;
    return -120 + ratio * 240;
  };

  const cx = 120;
  const cy = 108;
  const r = 82;

  const vacEnd = toAngle(0);
  const midEnd = toAngle(250);
  const maxEnd = toAngle(450);

  const bubbleAngle = toAngle(bubblePsig);
  const dewAngle = toAngle(dewPsig);
  const dewPos = polarToCartesian(cx, cy, r, dewAngle);
  const bubblePos = polarToCartesian(cx, cy, r, bubbleAngle);

  const ticks = [-30, 0, 100, 200, 300, 400, 450];

  const formatReadout = (v: number) =>
    v < 0 ? `${Math.abs(v)} in Hg vac` : `${v} psig`;

  return (
    <svg
      viewBox="0 0 240 210"
      role="img"
      aria-label={`${refrigerant} pressure gauge at ${tempF}°F: ${formatReadout(bubblePsig)}`}
      className="mx-auto w-full max-w-[240px] select-none"
    >
      {/* Outer housing */}
      <circle
        cx={cx}
        cy={cy}
        r="98"
        fill="var(--card)"
        stroke="var(--border-strong)"
        strokeWidth="3"
      />
      {/* Vacuum arc (-30 to 0) */}
      <path
        d={describeArc(cx, cy, r, -120, vacEnd)}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {/* Normal pressure arc (0 to 250) */}
      <path
        d={describeArc(cx, cy, r, vacEnd + 2, midEnd)}
        fill="none"
        stroke="var(--success)"
        strokeWidth="10"
      />
      {/* High pressure arc (250 to 450) */}
      <path
        d={describeArc(cx, cy, r, midEnd + 2, maxEnd)}
        fill="none"
        stroke="var(--error)"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Scale ticks */}
      {ticks.map((t) => {
        const deg = toAngle(t);
        const p1 = polarToCartesian(cx, cy, r - 11, deg);
        const p2 = polarToCartesian(cx, cy, r - 3, deg);
        const lbl = polarToCartesian(cx, cy, r - 22, deg);
        return (
          <g key={t}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="var(--ink-secondary)"
              strokeWidth="2"
            />
            <text
              x={lbl.x}
              y={lbl.y + 3}
              textAnchor="middle"
              fill="var(--ink-muted)"
              className="font-mono text-[9px] font-semibold"
            >
              {t}
            </text>
          </g>
        );
      })}

      {/* Refrigerant & Temp readout */}
      <text
        x={cx}
        y={cy - 22}
        textAnchor="middle"
        fill="var(--ink-primary)"
        className="font-mono text-[13px] font-bold"
      >
        {refrigerant}
      </text>
      <text
        x={cx}
        y={cy - 8}
        textAnchor="middle"
        fill="var(--ink-muted)"
        className="font-mono text-[10px] font-semibold"
      >
        {tempF}°F SAT
      </text>

      {/* Needle */}
      <g
        style={{
          transform: `rotate(${bubbleAngle}deg)`,
          transformOrigin: `${cx}px ${cy}px`,
          transition: 'transform 180ms ease-out',
        }}
      >
        <line
          x1={cx}
          y1={cy + 12}
          x2={cx}
          y2={cy - 66}
          stroke="var(--ink-primary)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
      <circle cx={cx} cy={cy} r="6.5" fill="var(--accent)" />

      {/* Bubble & Dew rim dots for glide blends */}
      {isBlendWithGlide && (
        <>
          <circle
            cx={dewPos.x}
            cy={dewPos.y}
            r="5"
            fill="var(--warning)"
            stroke="var(--card)"
            strokeWidth="1.5"
          />
          <circle
            cx={bubblePos.x}
            cy={bubblePos.y}
            r="5"
            fill="var(--accent)"
            stroke="var(--card)"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Digital LCD bottom strip */}
      <rect
        x="60"
        y="152"
        width="120"
        height="32"
        rx="8"
        fill="var(--surface-soft)"
        stroke="var(--border-hairline)"
        strokeWidth="1.5"
      />
      <text
        x={cx}
        y="173"
        textAnchor="middle"
        fill="var(--ink-primary)"
        className="font-mono text-[13px] font-bold tabular-nums"
      >
        {formatReadout(bubblePsig)}
      </text>
    </svg>
  );
}

/**
 * Horizontal 4-band Pressure Classification Bar at 104°F.
 */
export function PressureSpectrumSvg() {
  const bands = [
    {
      label: 'LOW <45',
      unit: 'psia',
      barColor: 'bg-[var(--accent)]',
      pillClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    },
    {
      label: 'MED 45–170',
      unit: 'psia',
      barColor: 'bg-[var(--success)]',
      pillClass: 'bg-[var(--success-soft)] text-[var(--success)]',
    },
    {
      label: 'HIGH 170–355',
      unit: 'psia',
      barColor: 'bg-[var(--warning)]',
      pillClass: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    },
    {
      label: 'V. HIGH >355',
      unit: 'psia',
      barColor: 'bg-[var(--error)]',
      pillClass: 'bg-[var(--error-soft)] text-[var(--error)]',
    },
  ] as const;

  return (
    <div
      role="img"
      aria-label="Pressure classifications at 104°F: Low under 45 psia, Medium 45 to 170, High 170 to 355, Very High over 355 psia"
      className="space-y-2 select-none"
    >
      <div className="grid grid-cols-4 gap-1">
        {bands.map((b) => (
          <div key={b.label} className={`h-3 rounded-full ${b.barColor}`} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {bands.map((b) => (
          <div
            key={b.label}
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold ${b.pillClass}`}
          >
            <span>{b.label}</span>
            <span className="text-[10px] opacity-80">{b.unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Illustrated DOT Recovery Cylinder showing Yellow Shoulder, Gray Body, and 80% Max Liquid Fill Line.
 */
export function RecoveryCylinderSvg() {
  return (
    <svg
      viewBox="0 0 180 210"
      role="img"
      aria-label="Recovery cylinder diagram: yellow top, gray body, 80% maximum liquid fill line"
      className="mx-auto w-full max-w-[170px] select-none"
    >
      {/* Valve & collar */}
      <rect x="74" y="10" width="32" height="10" rx="3" fill="var(--ink-secondary)" />
      <rect x="85" y="20" width="10" height="14" fill="var(--ink-primary)" />
      <path
        d="M64 34C64 26 116 26 116 34"
        fill="none"
        stroke="var(--ink-secondary)"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Yellow shoulder */}
      <path
        d="M42 74C42 44 138 44 138 74Z"
        fill="var(--gauge-yellow)"
        stroke="var(--border-strong)"
        strokeWidth="2.5"
      />

      {/* Gray steel body */}
      <rect
        x="42"
        y="74"
        width="96"
        height="110"
        rx="10"
        fill="var(--gauge-steel)"
        stroke="var(--border-strong)"
        strokeWidth="2.5"
      />

      {/* Inner liquid fill up to 80% */}
      <rect
        x="48"
        y="94"
        width="84"
        height="84"
        rx="6"
        fill="var(--accent)"
        fillOpacity="0.32"
      />

      {/* 80% Max Fill Dashed Line */}
      <line
        x1="34"
        y1="94"
        x2="146"
        y2="94"
        stroke="var(--error)"
        strokeWidth="2.5"
        strokeDasharray="5 4"
      />
      <rect
        x="56"
        y="83"
        width="68"
        height="22"
        rx="6"
        fill="var(--card)"
        stroke="var(--error)"
        strokeWidth="1.5"
      />
      <text
        x="90"
        y="98"
        textAnchor="middle"
        fill="var(--error)"
        className="font-mono text-[11px] font-bold"
      >
        80% MAX
      </text>

      {/* Foot ring */}
      <rect x="52" y="184" width="76" height="10" rx="3" fill="var(--ink-secondary)" />
    </svg>
  );
}

/**
 * Compact radial dial for 10% / 20% / 30% annual leak repair trigger rates.
 */
export function LeakRateDialSvg({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const startDeg = -110;
  const sweepDeg = 220;
  const valDeg = startDeg + (clamped / 100) * sweepDeg;
  const cx = 44;
  const cy = 42;
  const r = 30;
  const tone =
    clamped <= 10
      ? 'var(--accent)'
      : clamped <= 20
        ? 'var(--warning)'
        : 'var(--error)';

  return (
    <div className="flex flex-col items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] p-2.5 text-center">
      <svg
        width="88"
        height="68"
        viewBox="0 0 88 68"
        role="img"
        aria-label={`${label}: ${clamped}% leak trigger`}
        className="select-none"
      >
        <path
          d={describeArc(cx, cy, r, startDeg, startDeg + sweepDeg)}
          fill="none"
          stroke="var(--surface-hover)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {clamped > 0 && (
          <path
            d={describeArc(cx, cy, r, startDeg, Math.max(startDeg + 1, valDeg))}
            fill="none"
            stroke={tone}
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}
        <text
          x={cx}
          y={cy + 6}
          textAnchor="middle"
          fill="var(--ink-primary)"
          className="font-mono text-[16px] font-bold tabular-nums"
        >
          {clamped}%
        </text>
      </svg>
      <span className="mt-0.5 text-[11px] font-semibold leading-tight text-[var(--ink-secondary)]">
        {label}
      </span>
    </div>
  );
}

/**
 * Visual pass threshold bar for 70% (18/25) or 84% (21/25).
 */
export function ExamPassMeterSvg({
  passPercent,
  label,
}: {
  passPercent: number;
  label: string;
}) {
  const clamped = Math.max(0, Math.min(100, passPercent));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-[var(--ink-primary)]">{label}</span>
        <span className="font-mono text-[var(--success)] tabular-nums">
          {clamped}%
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
        <div
          className="h-full rounded-full bg-[var(--success)]"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

/**
 * 5-bar equalizer graphic for Van Audio Cram mode.
 */
export function SoundWaveSvg({
  active,
  phase,
}: {
  active: boolean;
  phase: 'idle' | 'question' | 'thinking' | 'answer';
}) {
  const color =
    phase === 'answer'
      ? 'var(--success)'
      : phase === 'thinking'
        ? 'var(--warning)'
        : 'var(--accent)';
  const heights = [14, 24, 30, 20, 16];
  const delays = ['0ms', '140ms', '280ms', '90ms', '210ms'];

  return (
    <svg
      width="56"
      height="36"
      viewBox="0 0 56 36"
      aria-hidden="true"
      className="shrink-0"
    >
      {heights.map((h, i) => (
        <rect
          key={i}
          x={4 + i * 11}
          y={34 - h}
          width="6"
          height={h}
          rx="3"
          fill={active ? color : 'var(--border-strong)'}
          className={active ? 'audio-wave-bar' : ''}
          style={active ? { animationDelay: delays[i] } : undefined}
        />
      ))}
    </svg>
  );
}
