import {
  recordedState,
  pulmonaryOpening,
  tricuspidOpening,
  mitralOpening,
  rightVentricularMotion,
  recordIndex,
  type Beat,
  type Frame,
  type Playback,
  type StripState,
} from "./cycle";
import { leads } from "./ludb";

// The four chambers share the 3D viewer’s contraction and activation state.
export function Diagram({
  p,
  state,
  current,
  beat,
  at,
}: {
  p: Playback;
  state: Frame;
  current?: StripState;
  beat: Beat;
  at: number;
}) {
  const signal = p.recording
    ? recordedState(leads[1], recordIndex(p.t))
    : current;
  const f = signal?.frame ?? state;
  const active = p.conduction && signal;
  const atria = active && (signal.a >= 0 || signal.af);
  const ventricles = active && signal.v >= 0;
  const recovery = active && signal.recovery >= 0;
  const leak = p.recording ? 0 : beat.murmur(at);
  const ar = beat.lesion === "ar" ? leak : 0;
  const mr = beat.lesion === "mr" || beat.lesion === "mvp" ? leak : 0;
  const pda = beat.lesion === "pda" && !p.recording;
  const rub = beat.lesion === "rub" && !p.recording;
  const pulmOpen =
    !current && !p.recording ? pulmonaryOpening(beat, at, f.open) : f.open;
  const rightInflow =
    !current && !p.recording ? tricuspidOpening(beat, at, f.inflow) : f.inflow;
  const rightVent =
    !current && !p.recording
      ? rightVentricularMotion(beat, at, f.vent)
      : f.vent;
  const mitralOpen =
    !current && !p.recording ? mitralOpening(beat, at, f.inflow) : f.inflow;
  const arGap = !p.recording && beat.lesion === "ar" ? 1 - f.open : 0;
  const trGap = !p.recording && beat.lesion === "tr" ? 1 - rightInflow : 0;
  const mrGap = !p.recording && beat.lesion === "mr" ? 1 - mitralOpen : mr;
  const narrow = !p.recording && beat.lesion === "as";
  const stenotic = !p.recording && beat.lesion === "ms";
  const tr = beat.lesion === "tr" ? leak : 0;
  const ps = !p.recording && beat.lesion === "ps";
  const vf = p.rhythm === "vf" && !p.recording;

  const arrow = (
    x: number,
    y: number,
    d: number,
    opacity: number,
    color: string,
  ) =>
    p.flow &&
    !p.recording &&
    !vf &&
    opacity > 0.03 && (
      <path
        transform={`translate(${x} ${y}) scale(1 ${d})`}
        stroke={color}
        opacity={Math.min(1, opacity * 1.6)}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M0 -21V20 M-8 12L0 21L8 12"
      />
    );
  const infraStop = active && "infraStop" in signal && signal.infraStop;
  const label = pda
    ? "Aorta → pulmonary artery"
    : rub
      ? "Pericardial friction (illustrative)"
      : vf
        ? "No effective cardiac output"
        : tr > 0
          ? "Tricuspid leak"
          : ps
            ? "Pulmonary stenosis"
            : infraStop
              ? "Infranodal block"
              : active && signal.avStop
                ? "AV block"
                : atria
                  ? "Atrial activity"
                  : ventricles
                    ? "Ventricular activation"
                    : recovery
                      ? "Ventricular recovery"
                      : ar > 0
                        ? "Aortic leak"
                        : mr > 0
                          ? "Mitral leak"
                          : narrow
                            ? "Aortic stenosis"
                            : stenotic
                              ? "Mitral stenosis"
                              : "";
  return (
    <div
      className="diagram"
      role="img"
      aria-label={"2D chamber diagram. " + label}
    >
      <svg viewBox="0 0 360 294" aria-hidden>
        <g strokeWidth="13" strokeLinecap="round" stroke="#99656b" fill="none">
          <path d="M205 189V69Q205 26 233 26H256" />
          <path stroke="#607da4" d="M155 189V69Q155 26 127 26H104" />
        </g>
        {[false, true].map((left) => {
          const x = left ? 247 : 113;
          const stroke = left ? "#ff8b89" : "#89b9ef",
            fill = left ? "#762e42" : "#284c78";
          const out = left ? 205 : 155;
          const activation =
            signal && "lvActivation" in signal
              ? left
                ? signal.lvActivation
                : signal.rvActivation
              : signal?.v;
          const chamberActive =
            active &&
            typeof activation === "number" &&
            activation >= 0 &&
            activation <= 1;
          const vent = left ? f.vent : rightVent;
          const opening = left
            ? f.open * (narrow ? 0.36 : 1) + arGap * 0.26
            : pulmOpen * (ps ? 0.36 : 1);
          const gap =
            (left ? mitralOpen : rightInflow) * (left && stenotic ? 5 : 16) +
            (left ? mrGap * 6 : trGap * 6);
          return (
            <g key={x}>
              <g fill={fill} stroke={stroke} strokeWidth="3">
                <ellipse
                  cx={x}
                  cy="91"
                  rx={49 - f.atrium * 6}
                  ry={41 - f.atrium * 4}
                  stroke={atria ? "#ffd274" : stroke}
                />
                <path
                  transform={`translate(${x} 199) scale(${1 - vent * 0.16} ${1 - vent * 0.19})`}
                  d="M-58 -3 Q-58 -55 0 -55 Q58 -55 58 -3 Q58 65 0 65 Q-58 65 -58 -3Z"
                  stroke={
                    vf && p.conduction
                      ? Math.sin(at * 0.023 + (left ? 1 : 3)) > 0
                        ? "#ffd274"
                        : "#bd784b"
                      : chamberActive
                        ? "#ffd274"
                        : recovery
                          ? "#caa7ff"
                          : stroke
                  }
                  strokeWidth={
                    chamberActive || recovery || (vf && p.conduction) ? 6 : 3
                  }
                />
              </g>
              <g
                fill="none"
                stroke="#ffe0a0"
                strokeWidth="5"
                strokeLinecap="round"
              >
                <path
                  d={`M${x - 23} 137 L${x - gap} ${137 + gap} M${x + 23} 137 L${x + gap} ${137 + gap}`}
                />
                <path
                  d={`M${out - 12} 128 l${12 - opening * 11} ${-opening * 11} M${out + 12} 128 l${opening * 11 - 12} ${-opening * 11}`}
                />
              </g>
              {arrow(
                x,
                139,
                1,
                left ? mitralOpen : rightInflow,
                left ? "#ffcc7b" : "#89e3ff",
              )}
              {arrow(out, 129, -1, f.open, left ? "#ffcc7b" : "#89e3ff")}
              {p.labels && (
                <g
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="14"
                  fontWeight="650"
                >
                  <text x={x} y="87">
                    {left ? "Left" : "Right"}
                    <tspan x={x} dy="16">
                      atrium
                    </tspan>
                  </text>
                  <text x={x} y="201">
                    {left ? "Left" : "Right"}
                    <tspan x={x} dy="16">
                      ventricle
                    </tspan>
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {pda && (
          <g aria-hidden="true">
            <path
              d="M205 45 Q180 25 155 45"
              stroke="#ff83b7"
              fill="none"
              strokeWidth="3"
              strokeDasharray="4 3"
            />
            {p.flow && (
              <path
                d="M184 30 L155 45 l6 -12 M155 45 l14 -1"
                stroke="#ff83b7"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        )}
        {rub && (
          <path
            d="M52 80 Q50 48 110 35 Q180 12 250 35 Q310 48 308 80 V207 Q305 275 180 272 Q55 275 52 207Z"
            stroke="#e9b786"
            strokeWidth="2"
            strokeDasharray="6 4"
            fill="none"
          />
        )}
        {arrow(205, 129, 1, ar, "#ff83b7")}
        {arrow(247, 139, -1, mr, "#ff83b7")}
        {arrow(113, 139, -1, tr, "#ff83b7")}
        {active && (signal.avStop || infraStop) && (
          <path
            strokeWidth="5"
            stroke="#ff8488"
            d="M170 125l20 20m0 -20l-20 20"
          />
        )}
        <text
          x="180"
          y="286"
          textAnchor="middle"
          fill="#aee7e3"
          fontSize="15"
          fontWeight="700"
        >
          {label}
        </text>
      </svg>
    </div>
  );
}
