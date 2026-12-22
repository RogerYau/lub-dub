import { useMemo, useRef, useState } from "react";
import { Activity, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { normalBeat, ecgAt, traceAt, poseAt, smooth, type Beat } from "./cycle";
import type { CycleClock } from "./clock";
import { synthesise } from "./sound";
import "./physiology.css";

import { physiology } from "./wiggers";

const W = 640;
const plot = (at: (x: number) => number, center: number, scale: number) =>
  Array.from(
    { length: W + 1 },
    (_, i) => `${i},${(center - scale * at(i / W)).toFixed(2)}`,
  ).join(" ");
function audioPath(pcm: Float32Array, center: number, scale: number) {
  return Array.from({ length: W }, (_, i) => {
    let min = 0,
      max = 0;
    for (
      let j = Math.floor((i * pcm.length) / W);
      j < Math.floor(((i + 1) * pcm.length) / W);
      j++
    ) {
      min = Math.min(min, pcm[j]);
      max = Math.max(max, pcm[j]);
    }
    return `M${i},${center - scale * min}V${center - scale * max}`;
  }).join(" ");
}
function landmarks(beat: Beat) {
  return [
    { name: "Mitral closes · S1", at: beat.close / beat.ms },
    { name: "Aortic opens", at: beat.opening / beat.ms },
    { name: "Aortic closes · S2", at: beat.s2 / beat.ms },
    { name: "Mitral opens", at: beat.filling / beat.ms },
  ];
}
function Guides({ beat, height }: { beat: Beat; height: number }) {
  return (
    <>
      {landmarks(beat).map(({ name, at }) => (
        <line
          key={name}
          x1={at * W}
          x2={at * W}
          y1={0}
          y2={height}
          stroke="#42576b"
          strokeDasharray="4 5"
        />
      ))}
    </>
  );
}
function Cursor({ clock, height }: { clock: CycleClock; height: number }) {
  const x = traceAt(clock.p.t) * W;
  return (
    <line x1={x} x2={x} y1={0} y2={height} stroke="#fff" strokeWidth="1.5" />
  );
}
function Landmarks({ beat, seek }: { beat: Beat; seek: (t: number) => void }) {
  return (
    <div className="physLandmarks">
      {landmarks(beat).map(({ name, at }) => (
        <button key={name} onClick={() => seek(poseAt(at))}>
          {name}
        </button>
      ))}
    </div>
  );
}
function SeekBar({
  clock,
  seek,
}: {
  clock: CycleClock;
  seek: (t: number) => void;
}) {
  return (
    <label className="physSeek">
      Cycle position{" "}
      <input
        type="range"
        min={0}
        max={999}
        value={Math.floor(traceAt(clock.p.t) * 1000)}
        onChange={(event) => seek(poseAt(Number(event.target.value) / 1000))}
      />
    </label>
  );
}
function Wiggers({
  clock,
  beat,
  pcm,
  seek,
}: {
  clock: CycleClock;
  beat: Beat;
  pcm: Float32Array;
  seek: (t: number) => void;
}) {
  const curves = useMemo(
    () => ({
      aorta: plot((x) => physiology(beat, x).aorta, 141, 120),
      ventricle: plot((x) => physiology(beat, x).ventricle, 141, 120),
      atrium: plot((x) => physiology(beat, x).atrium, 141, 120),
      volume: plot((x) => physiology(beat, x).volume, 232, 70),
      ecg: plot((x) => ecgAt(beat, x * beat.ms), 275, 23),
      sound: audioPath(pcm, 340, 24),
    }),
    [beat, pcm],
  );
  const at = traceAt(clock.p.t) * beat.ms + 1e-6;
  const phase =
    at < beat.close || at >= beat.filling
      ? [
          "Ventricular filling",
          "The mitral valve is open and the ventricle fills. Atrial contraction completes filling before S1.",
        ]
      : at < beat.opening
        ? [
            "Isovolumetric contraction",
            "Both valves are closed. Left ventricular pressure rises at constant volume until it exceeds aortic pressure.",
          ]
        : at < beat.s2
          ? [
              "Ejection",
              "The aortic valve is open. Blood leaves the left ventricle as its volume falls.",
            ]
          : [
              "Isovolumetric relaxation",
              "The aortic valve has closed at S2. Both valves are closed as ventricular pressure falls at constant volume.",
            ];
  return (
    <>
      <p>Normal sinus rhythm · left heart · relative scales</p>
      <div className="physLegend">
        <span className="physAorta">Aortic pressure</span>
        <span className="physVentricle">LV pressure</span>
        <span className="physAtrium">LA pressure</span>
      </div>
      <svg
        viewBox={`0 0 ${W} 365`}
        role="img"
        aria-label="Normal Wiggers diagram: aligned pressure, volume, ECG and heart sounds"
      >
        <rect
          x={(beat.close / beat.ms) * W}
          y={0}
          width={((beat.s2 - beat.close) / beat.ms) * W}
          height={365}
          fill="#243747"
        />
        <Guides beat={beat} height={365} />
        {[145, 236, 303].map((y) => (
          <line key={y} x1={0} x2={W} y1={y} y2={y} stroke="#354659" />
        ))}
        <g fill="none" strokeWidth="2">
          <polyline stroke="#e9bb78" points={curves.aorta} />
          <polyline stroke="#ef858a" points={curves.ventricle} />
          <polyline stroke="#82d4d0" points={curves.atrium} />
          <polyline stroke="#a8a8f3" points={curves.volume} />
          <polyline stroke="#91d5a9" points={curves.ecg} />
          <path stroke="#83c2e9" d={curves.sound} />
        </g>
        <g fill="#d5e0eb" fontSize="12">
          <text x="5" y="14">
            Pressure (relative)
          </text>
          <text x="5" y="160">
            LV volume (relative)
          </text>
          <text x="5" y="250">
            ECG
          </text>
          <text x="5" y="317">
            Heart sounds
          </text>
          <text x={(beat.close / beat.ms) * W + 10} y="14">
            Systole
          </text>
          {beat.events.map((e) => (
            <text
              key={e.id}
              x={(e.peak / beat.ms) * W + 4}
              y={e.chamber === "valves" ? 330 : 263}
            >
              {e.id}
            </text>
          ))}
        </g>
        <Cursor clock={clock} height={365} />
      </svg>
      <Landmarks beat={beat} seek={seek} />
      <SeekBar clock={clock} seek={seek} />
      <p className="physLive">
        <strong>{phase[0]}</strong> · {phase[1]}
      </p>
      <p>
        <a
          href="https://www.ncbi.nlm.nih.gov/books/NBK459327/"
          target="_blank"
          rel="noreferrer"
        >
          Cardiac cycle physiology reference
        </a>{" "}
        · Original schematic, awaiting clinical review.
      </p>
    </>
  );
}
function Comparison({
  clock,
  beat,
  pcm,
  seek,
}: {
  clock: CycleClock;
  beat: Beat;
  pcm: Float32Array;
  seek: (t: number) => void;
}) {
  const casePcm = clock.pcm;
  const normalTrace = useMemo(() => audioPath(pcm, 60, 53), [pcm]);
  const caseTrace = useMemo(() => audioPath(casePcm, 60, 53), [casePcm]);
  return (
    <>
      <p>
        Matched heart rate, playback speed and waveform scale. Both rows use the
        same cycle landmarks.
      </p>
      <div className="physCompare">
        {[
          { name: "Normal reference", path: normalTrace },
          { name: "Selected sound case", path: caseTrace },
        ].map((row) => (
          <div key={row.name}>
            <h3>{row.name}</h3>
            <svg
              viewBox={`0 0 ${W} 120`}
              role="img"
              aria-label={`${row.name} heart sound waveform`}
            >
              <Guides beat={beat} height={120} />
              <line x1={0} x2={W} y1={60} y2={60} stroke="#354659" />
              <path stroke="#83c2e9" d={row.path} />
              <Cursor clock={clock} height={120} />
            </svg>
          </div>
        ))}
      </div>
      <Landmarks beat={beat} seek={seek} />
      <SeekBar clock={clock} seek={seek} />
      <p>
        Compare the position, duration and shape of additional sounds.
        Synthesised amplitude is illustrative.
      </p>
    </>
  );
}
export function PhysiologyPanel({
  clock,
  seek,
  refresh,
}: {
  clock: CycleClock;
  seek: (t: number) => void;
  refresh: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"wiggers" | "compare">("wiggers");
  const [normalAudio, setNormalAudio] = useState(false);
  const eligible = !clock.p.recording && !clock.strip;
  const compare = eligible && clock.p.lesion !== "normal";
  const beat = useMemo(() => normalBeat(clock.p.bpm), [clock.p.bpm]);
  const pcm = useMemo(
    () =>
      open
        ? synthesise(beat, clock.p.rate, 0, clock.listening)
        : new Float32Array(),
    [open, beat, clock.p.rate, clock.listening],
  );
  function selectAudio(normal: boolean) {
    setNormalAudio(normal);
    clock.selectComparisonAudio(normal);
    refresh();
  }
  function changeTab(next: "wiggers" | "compare") {
    setTab(next);
    selectAudio(next === "wiggers" && compare);
  }
  function close() {
    setOpen(false);
    selectAudio(false);
  }
  return (
    <>
      <button
        className="physiologyTrigger"
        aria-label="Explore interactive physiology"
        title="Interactive physiology"
        disabled={!eligible}
        onClick={() => {
          setOpen(true);
          changeTab("wiggers");
          dialog.current?.showModal();
        }}
      >
        <Activity size={16} /> Physiology
      </button>
      <dialog
        ref={dialog}
        className="physDialog"
        aria-label="Interactive physiology"
        onClose={close}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <header>
          <h2>Interactive physiology</h2>
          <button
            aria-label="Close physiology"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div className="physActions">
          <button
            aria-pressed={tab === "wiggers"}
            onClick={() => changeTab("wiggers")}
          >
            Wiggers diagram
          </button>
          <button
            aria-pressed={tab === "compare"}
            disabled={!compare}
            onClick={() => changeTab("compare")}
          >
            Compare sounds
          </button>
          <button
            aria-label={
              clock.p.playing ? "Pause physiology" : "Play physiology"
            }
            onClick={() => {
              clock.change({ playing: !clock.p.playing });
              refresh();
            }}
          >
            {clock.p.playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            aria-label={clock.muted ? "Unmute physiology" : "Mute physiology"}
            onClick={() => {
              void clock.sound(clock.muted).then(refresh);
              refresh();
            }}
          >
            {clock.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
        {open && eligible && (
          <>
            {tab === "wiggers" ? (
              <Wiggers clock={clock} beat={beat} pcm={pcm} seek={seek} />
            ) : (
              <>
                <div className="physActions">
                  <span>Listen to</span>
                  <button
                    aria-pressed={normalAudio}
                    onClick={() => selectAudio(true)}
                  >
                    Normal
                  </button>
                  <button
                    aria-pressed={!normalAudio}
                    onClick={() => selectAudio(false)}
                  >
                    Case
                  </button>
                </div>
                <Comparison clock={clock} beat={beat} pcm={pcm} seek={seek} />
              </>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
