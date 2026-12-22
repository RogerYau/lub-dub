import { useMemo, useState, type PointerEvent } from "react";
import {
  Activity,
  AudioLines,
  Repeat as RepeatIcon,
  Volume2,
  VolumeX,
  Info,
} from "lucide-react";
import { signalPoints, interval } from "./Rhythm";
import {
  slotAt,
  stripPose,
  traceAt,
  poseAt,
  ecgAt,
  loopRange,
  supportsSystoleLoop,
  type Repeat,
} from "./cycle";
import type { CycleClock } from "./clock";

interface Props {
  clock: CycleClock;
  soundMode: boolean;
  mode: (sound: boolean, marker?: number) => void;
  seek: (t: number) => void;
  redraw: () => void;
  explain: () => void;
}
export function envelope(samples: Float32Array) {
  // Per-column extrema retain transient peaks at every zoom level.
  const n = 1600;
  let hi = "",
    lo = "";
  for (let i = 0; i < n; i++) {
    let min = 0,
      max = 0;
    for (
      let k = Math.floor((samples.length * i) / n);
      k < Math.floor((samples.length * (i + 1)) / n);
      k++
    ) {
      max = Math.max(max, samples[k]);
      min = Math.min(min, samples[k]);
    }
    hi += i + "," + (34 - 33 * max).toFixed(2) + " ";
    lo = i + "," + (34 - 33 * min).toFixed(2) + " " + lo;
  }
  return hi + lo;
}
const format = (x: number) => 100 * x + "%";
export function Traces({
  clock,
  soundMode,
  mode,
  seek,
  redraw,
  explain,
}: Props) {
  const { beat, pcm, p, strip } = clock;
  const point = traceAt(p.t);
  const vf = strip?.rhythm === "vf";
  const active = strip && slotAt(strip, point * strip.ms);
  const signal = useMemo(
    () =>
      strip
        ? signalPoints(strip)
        : Array.from(
            { length: 1601 },
            (_, i) =>
              i +
              "," +
              (40 - 24 * ecgAt(beat, (i / 1600) * beat.ms)).toFixed(2),
          ).join(" "),
    [beat, strip],
  );
  const audio = useMemo(() => envelope(pcm), [pcm]);
  const [a, b] = loopRange(beat, clock.loop);
  const [volumePanel, show] = useState(false);
  const [drag, dragging] = useState(false);
  function locate(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    seek(
      poseAt(
        Math.max(0, Math.min(0.999999, (e.clientX - rect.x) / rect.width)),
      ),
    );
  }
  function listen() {
    if (clock.muted && !p.playing) clock.change({ playing: true });
    void clock.sound(clock.muted).then(redraw);
    redraw();
  }
  return (
    <section
      className={"monitor" + (soundMode ? " focus-sounds" : " focus-ecg")}
      aria-label="Synchronised traces"
    >
      <div className="channel">
        <button
          aria-label="Focus ECG"
          aria-pressed={!soundMode}
          title="Focus on the ECG"
          onClick={() => mode(false)}
        >
          <Activity />
          {strip?.lead ? "ECG " + strip.lead : "ECG"}
        </button>
        <button
          aria-label="Focus sound"
          aria-pressed={soundMode}
          title="Focus on heart sounds"
          onClick={() => mode(true)}
        >
          <AudioLines />
          Sound
        </button>
      </div>
      <div
        className="chart"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging(true);
          const peak = (e.target as HTMLElement).closest<HTMLElement>(
            ".waveHit",
          )?.dataset.peak;
          if (peak && strip) seek(stripPose(strip, Number(peak)));
          else locate(e);
        }}
        onPointerMove={(e) => {
          if (drag && e.currentTarget.hasPointerCapture(e.pointerId)) locate(e);
        }}
        onLostPointerCapture={() => dragging(false)}
      >
        {strip ? (
          strip.slots
            .filter((s) => !vf && (s.p || s.q))
            .map((s) => (
              <div
                key={s.index}
                className={
                  "stripSlot" +
                  (s === active ? " active" : "") +
                  (!s.q ? " blocked" : "")
                }
                style={{
                  left: format(s.start / strip.ms),
                  width: format((s.end - s.start) / strip.ms),
                }}
              >
                <button
                  className="metric"
                  title={interval(s)}
                  aria-label={
                    (s.q ? "" : "P × · ") +
                    interval(s) +
                    " at position " +
                    (s.index + 1)
                  }
                  onPointerDown={(ev) => ev.stopPropagation()}
                  onClick={() => seek(stripPose(strip, (s.p ?? s.q)!.peak))}
                >
                  <span>{s.q ? (s.p ? "PR " : "RR ") : ""}</span>
                  {s.q ? Math.round((s.pr ?? s.rr)!) : "P ×"}
                </button>
              </div>
            ))
        ) : (
          <div
            className="shading"
            style={{
              left: format(clock.loop === "systole" ? a : beat.close / beat.ms),
              right: format(
                1 - (clock.loop === "systole" ? b : beat.s2 / beat.ms),
              ),
            }}
          />
        )}
        <svg
          className="lead"
          viewBox="0 0 1600 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            vectorEffect="non-scaling-stroke"
            points={signal}
            stroke="currentColor"
            fill="none"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          className="pcg"
          viewBox="0 0 1600 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon
            vectorEffect="non-scaling-stroke"
            points={audio}
            stroke="currentColor"
            fill="currentColor"
            strokeLinejoin="round"
          />
        </svg>
        <i className="cursor" style={{ left: format(point) }} />
        {strip
          ? strip.events
              .filter((e) => e.id === "P" || e.id === "QRS")
              .map((e, i) => (
                <button
                  key={i}
                  className={"waveHit " + e.id}
                  aria-label={
                    "Jump to " + e.id + " " + (slotAt(strip, e.peak).index + 1)
                  }
                  style={{ left: format(e.peak / strip.ms) }}
                  data-peak={e.peak}
                  onClick={() => seek(stripPose(strip, e.peak))}
                />
              ))
          : beat.events.map((e) => (
              <button
                key={e.id}
                className={
                  "landmark " +
                  (e.chamber === "valves" ? "pcg" : "lead") +
                  (e.id === "P2" ? " splitSecond" : "")
                }
                style={{ left: format((e.peak % beat.ms) / beat.ms) }}
                title={e.text}
                aria-label={"Inspect " + e.id}
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={() => {
                  mode(e.chamber === "valves", poseAt(e.peak / beat.ms));
                }}
              >
                {e.id}
              </button>
            ))}
      </div>
      <div className="extras">
        <div className="listening">
          <button
            aria-label={
              vf
                ? "No organised heart sounds"
                : clock.failed
                  ? "Retry sound"
                  : clock.muted
                    ? "Listen · Enable sound"
                    : "Mute sound"
            }
            title={clock.muted ? "Enable sound" : "Mute sound"}
            className="sound"
            disabled={vf}
            aria-pressed={!vf && !clock.muted}
            onClick={listen}
          >
            {clock.muted ? <VolumeX /> : <Volume2 />}
            <span>
              {vf
                ? "Silent"
                : clock.failed
                  ? "Retry"
                  : clock.muted
                    ? "Listen"
                    : "Mute"}
            </span>
          </button>
          <button
            className="volBtn"
            onClick={() => show(!volumePanel)}
            aria-label="Adjust volume"
            aria-expanded={volumePanel}
          >
            ±
          </button>
          <label className={"vol" + (volumePanel ? " open" : "")}>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={100}
              value={Math.round(clock.volume * 100)}
              onChange={(e) => {
                clock.setVolume(+e.target.value / 100);
                redraw();
              }}
            />
          </label>
        </div>
        <label className="repeat">
          <RepeatIcon size={16} />
          <span>
            {
              {
                cycle: strip ? "Full strip" : "Full cycle",
                systole: "S1 to S2",
                once: "Play once",
              }[clock.loop]
            }
          </span>
          <select
            aria-label="Loop range"
            value={clock.loop}
            onChange={(e) => {
              clock.repeat(e.target.value as Repeat);
              redraw();
            }}
          >
            <option value="cycle">{strip ? "Full strip" : "Full cycle"}</option>
            {!strip && supportsSystoleLoop(beat.lesion) && (
              <option value="systole">S1 to S2</option>
            )}
            <option value="once">Play once</option>
          </select>
        </label>
        <button
          className="explain"
          aria-label="Explain this moment"
          onClick={explain}
        >
          <Info size={16} />
          <span>Explain</span>
        </button>
      </div>
    </section>
  );
}
