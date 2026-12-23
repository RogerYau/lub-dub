import {
  configureMediaPlayback,
  createAudioContext,
  resumeAudioContext,
} from "./audioSession";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  assessmentRate,
  makeStrip,
  ecgLeads,
  withLead,
  normalBeat,
  speeds,
  studyWave,
  traceAt,
  type Rhythm,
  type Lesion,
} from "./cycle";
import { signalPoints } from "./Rhythm";
import { hz, synthesise } from "./sound";
import type { Question } from "./questions";

function ExampleStrip({
  question,
  bpm,
  variant,
  marked,
}: {
  question: Question;
  bpm: number;
  variant: number;
  marked: boolean;
}) {
  const rhythm = question.example as Rhythm;
  const [lead, selectLead] = useState<string>();
  const [focus, focusLead] = useState<string>();
  const strip = useMemo(() => {
    const base = makeStrip(bpm, rhythm, variant);
    return lead && ecgLeads(rhythm).includes(lead)
      ? withLead(base, lead)
      : base;
  }, [bpm, rhythm, variant, lead]);
  const end = question.displayBeats
    ? strip.slots[question.displayBeats - 1].end
    : strip.ms;
  const gridMs = question.displayBeats === 1 ? 40 : 200;
  const points = useMemo(() => signalPoints(strip, 0, end), [strip, end]);
  const marker = (100 * traceAt(studyWave(strip)) * strip.ms) / end;
  const first = strip.slots[0];
  const measurement =
    question.displayBeats === 1 && first.p && first.q
      ? { from: first.p.start, to: first.q.start, kind: "PR" }
      : question.displayBeats === 2 && first.q && strip.slots[1].q
        ? { from: first.q.peak, to: strip.slots[1].q.peak, kind: "RR" }
        : undefined;
  const selectedLeads = question.leads?.filter((name) =>
    ecgLeads(rhythm).includes(name),
  );
  const leadKey = selectedLeads?.join(",") ?? "";
  const simultaneous = useMemo(
    () =>
      leadKey
        .split(",")
        .filter(Boolean)
        .map((name) => ({
          name,
          points: signalPoints(
            withLead(strip, name),
            0,
            strip.slots[0].end,
            600,
          ),
        })),
    [strip, leadKey],
  );
  const focused = simultaneous.find((item) => item.name === focus);
  if (focused) {
    return (
      <div className="qECG">
        <div className="qLeadFocusBar">
          <strong>Lead {focused.name}</strong>
          <button onClick={() => focusLead(undefined)}>All leads</button>
        </div>
        <div className="qPaper qLeadFocused">
          <svg
            viewBox="0 0 1600 80"
            preserveAspectRatio="none"
            role="img"
            aria-label={"Focused simulated lead " + focused.name}
          >
            <polyline
              points={focused.points}
              stroke="currentColor"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {marked && (
            <i
              style={{
                left:
                  (100 * traceAt(studyWave(strip)) * strip.ms) / first.end +
                  "%",
              }}
            />
          )}
        </div>
        <small>Simulated lead · same cardiac cycle</small>
      </div>
    );
  }
  if (simultaneous.length > 1)
    return (
      <div className="qECG">
        <div className="qLeadGrid">
          {simultaneous.map(({ name, points }) => (
            <button
              type="button"
              className="qLeadTile qPaper"
              data-lead={name}
              key={name}
              aria-label={"Focus simulated lead " + name}
              onClick={() => focusLead(name)}
            >
              <b>{name}</b>
              <svg
                viewBox="0 0 1600 80"
                preserveAspectRatio="none"
                role="img"
                aria-label={"Simulated lead " + name}
              >
                <polyline
                  points={points}
                  stroke="currentColor"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {marked && (
                <i
                  style={{
                    left:
                      (100 * traceAt(studyWave(strip)) * strip.ms) /
                        strip.slots[0].end +
                      "%",
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <small>
          Simultaneous simulated leads · one cardiac cycle · select a lead to
          enlarge
        </small>
      </div>
    );
  return (
    <div className="qECG">
      <div
        className="qPaper"
        style={{ backgroundSize: (100 * gridMs) / end + "% 20px" }}
      >
        <svg
          viewBox="0 0 1600 60"
          preserveAspectRatio="none"
          role="img"
          aria-label="Single-lead rhythm strip"
        >
          <polyline
            points={points}
            stroke="currentColor"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {marked &&
          (measurement ? (
            <div
              className="qMeasurement"
              style={{
                left: (100 * measurement.from) / end + "%",
                width: (100 * (measurement.to - measurement.from)) / end + "%",
              }}
            />
          ) : (
            <i style={{ left: marker + "%" }} />
          ))}
      </div>
      {ecgLeads(rhythm).length > 1 && (
        <label className="practiceLead">
          Simulated lead
          <select
            aria-label="Practice simulated lead"
            value={strip.lead}
            onChange={(e) => selectLead(e.target.value)}
          >
            {ecgLeads(rhythm).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      )}
      {marked && measurement && (
        <p className="qMeasuredValue">
          {measurement.kind} interval ·{" "}
          {Math.round(measurement.to - measurement.from)} ms
          {measurement.kind === "RR" &&
            " · " +
              Math.round(60000 / (measurement.to - measurement.from)) +
              " beats/min"}
        </p>
      )}
      <small>
        Simulated {strip.lead ? "lead " + strip.lead : "strip"} ·{" "}
        {(end / 1000).toFixed(1)} s
        {question.displayBeats && " · " + gridMs + " ms per grid interval"}
      </small>
    </div>
  );
}

export function QuestionMedia({
  question,
  questionId,
  variant,
  speed,
  onSpeedChange,
  volume,
  marked,
  active,
}: {
  question: Question;
  questionId: string;
  variant: number;
  speed: number;
  onSpeedChange: (speed: number) => void;
  volume: number;
  marked: boolean;
  active: boolean;
}) {
  const [playing, play] = useState(false);
  const [error, fail] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const gainNode = useRef<GainNode | null>(null);
  const stop = useCallback(() => {
    const node = source.current;
    source.current = null;
    node?.stop();
    node?.disconnect();
    gainNode.current?.disconnect();
    gainNode.current = null;
    play(false);
  }, []);
  useEffect(() => {
    stop();
    fail(false);
  }, [questionId, variant, marked, speed, active, stop]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
      if (ctx.current) {
        ctx.current.onstatechange = null;
        void ctx.current.close();
        ctx.current = null;
      }
    };
  }, [stop]);

  const bpm = assessmentRate(variant, questionId);
  function listen() {
    if (!active) return;
    if (playing) {
      stop();
      return;
    }
    try {
      fail(false);
      configureMediaPlayback(true);
      const state = ctx.current?.state as string | undefined;
      if (ctx.current && (state === "closed" || state === "interrupted")) {
        ctx.current.onstatechange = null;
        if (state !== "closed") void ctx.current.close().catch(() => {});
        ctx.current = null;
      }
      const audio = (ctx.current ??= createAudioContext());
      audio.onstatechange = () => {
        if (audio.state !== "running" && source.current) stop();
      };
      const node = audio.createBufferSource();
      const beat = normalBeat(bpm, question.example as Lesion);
      const samples = synthesise(beat, speed, variant, question.listening);
      const buf = audio.createBuffer(1, samples.length, hz);
      buf.getChannelData(0).set(samples);
      node.buffer = buf;
      node.loop = true;
      const gain = audio.createGain();
      gain.gain.value = volume;
      node.connect(gain);
      gain.connect(audio.destination);
      source.current = node;
      gainNode.current = gain;
      node.start(0, (beat.close / beat.ms) * buf.duration);
      play(true);
      void resumeAudioContext(audio).catch(() => {
        if (source.current === node) {
          stop();
          fail(true);
        }
      });
    } catch {
      stop();
      fail(true);
    }
  }

  if (question.presentation === "clinical") return null;
  if (question.topic === "ecg")
    return (
      <ExampleStrip
        key={questionId}
        question={question}
        bpm={bpm}
        variant={variant}
        marked={marked}
      />
    );
  return (
    <>
      <div className="qAudio">
        <button onClick={listen} disabled={!active}>
          {playing ? <Pause size={17} /> : <Play size={17} />}
          {playing ? "Pause sound" : "Play sound"}
        </button>
        <span>Simulated · Loop</span>
        <select
          aria-label="Practice speed"
          value={speed}
          onChange={(e) => {
            stop();
            onSpeedChange(+e.target.value);
          }}
        >
          {speeds.map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p role="alert">
          Audio unavailable. Check your browser’s sound settings.
        </p>
      )}
    </>
  );
}
