import React, { useMemo, useRef, useState } from "react";
import { Stethoscope, X, Play, Pause } from "lucide-react";
import type { CycleClock } from "./clock";
import { traceAt } from "./cycle";
import { envelope } from "./Traces";
import {
  defaultListening,
  manoeuvreEffect,
  manoeuvres,
  preferredSite,
  sites,
  type Site,
} from "./listening";
import "./auscultation.css";

const positions: Partial<Record<Site, [number, number]>> = {
  aortic: [43, 35],
  pulmonary: [57, 35],
  erb: [57, 45],
  tricuspid: [57, 58],
  mitral: [73, 68],
};

export function Auscultation({
  clock,
  refresh,
}: {
  clock: CycleClock;
  refresh: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const waveform = useMemo(
    () => (open ? envelope(clock.pcm) : ""),
    [open, clock.pcm],
  );
  const { listening, p } = clock;
  const preferred = preferredSite(p.lesion);
  const effect = manoeuvreEffect(p.lesion, listening.manoeuvre);
  function select(site: Site) {
    clock.setListening({ ...listening, site });
    refresh();
  }
  async function toggleSound() {
    await clock.sound(clock.muted);
    refresh();
  }
  return (
    <>
      <button
        className="ausc-launch"
        aria-label="Virtual stethoscope"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <Stethoscope size={16} /> Stethoscope
      </button>
      <dialog
        className="ausc-dialog"
        ref={dialog}
        aria-labelledby="ausc-title"
        onClose={() => setOpen(false)}
      >
        <div className="ausc-header">
          <h2 id="ausc-title">Virtual stethoscope</h2>
          <button
            aria-label="Close stethoscope"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <p>
          Move the chest piece between listening areas and compare the selected
          case. These schematic intensity changes affect the audible and
          displayed sound wave.
        </p>
        <div className="ausc-layout">
          <div
            className="ausc-chest"
            role="group"
            aria-label="Anterior chest, patient’s right on the left"
          >
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <path
                d="M75 5v15Q55 29 28 32Q8 38 8 68l9 119h166l9-119Q192 38 172 32Q145 29 125 20V5"
                fill="#243343"
                stroke="#718491"
                strokeWidth="1.5"
              />
              <path
                d="M100 42v93M48 42Q75 29 100 48Q125 29 152 42"
                stroke="#92a5ad"
                strokeWidth="3"
                fill="none"
              />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path
                  key={i}
                  d={`M28 ${51 + i * 13}Q54 ${43 + i * 13} 92 ${61 + i * 13}M108 ${61 + i * 13}Q146 ${43 + i * 13} 172 ${51 + i * 13}`}
                  stroke="#5a7180"
                  strokeWidth="2"
                  fill="none"
                />
              ))}
              <text x="20" y="24" fill="#b9c9d4" fontSize="10">
                R
              </text>
              <text x="174" y="24" fill="#b9c9d4" fontSize="10">
                L
              </text>
            </svg>
            {sites
              .filter((site) => site.id !== "overview")
              .map((site, index) => {
                const [x, y] = positions[site.id]!;
                return (
                  <button
                    key={site.id}
                    style={{ left: x + "%", top: y + "%" }}
                    title={site.name}
                    aria-label={`${index + 1}. ${site.name} listening site`}
                    aria-pressed={listening.site === site.id}
                    onClick={() => select(site.id)}
                  >
                    {index + 1}
                  </button>
                );
              })}
          </div>
          <div className="ausc-sites">
            {sites.map((site, index) => (
              <button
                key={site.id}
                aria-pressed={listening.site === site.id}
                onClick={() => select(site.id)}
              >
                <b>
                  {index ? index + ". " : ""}
                  {site.name}
                </b>
                <small>{site.location}</small>
              </button>
            ))}
          </div>
        </div>
        {preferred && (
          <p>
            Typical listening focus for this example:{" "}
            <strong>{preferred.name}</strong>.{" "}
            {p.lesion === "as" &&
              "The murmur may radiate into the carotid arteries."}{" "}
            {p.lesion === "mr" &&
              "The murmur may radiate toward the left axilla."}
          </p>
        )}
        <label htmlFor="manoeuvre-select">Simulated manoeuvre</label>
        <select
          id="manoeuvre-select"
          value={listening.manoeuvre}
          onChange={(event) => {
            clock.setListening({
              ...listening,
              manoeuvre: event.target.value as typeof listening.manoeuvre,
            });
            refresh();
          }}
        >
          {manoeuvres.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <p role="status">
          {listening.manoeuvre === "rest"
            ? "Baseline sound intensity."
            : effect > 1
              ? "The murmur is typically accentuated."
              : effect < 1
                ? "The murmur is typically reduced."
                : "No manoeuvre-related intensity change is illustrated for this case."}{" "}
          {listening.manoeuvre === "inspiration" &&
            " Increased right ventricular filling can accentuate right-sided murmurs."}
          {listening.manoeuvre === "handgrip" &&
            " Sustained handgrip increases afterload, affecting murmurs differently depending on their cause."}
          {listening.manoeuvre === "valsalva" &&
            " Maintained strain reduces venous return, with effects depending on the cause of the murmur."}{" "}
          Relative gain is illustrative. Timing, heart mechanics and split
          intervals stay fixed.
        </p>
        <svg
          className="ausc-waveform"
          viewBox="0 0 1600 68"
          preserveAspectRatio="none"
          role="img"
          aria-label="Current listening waveform"
        >
          <line x1="0" x2="1600" y1="34" y2="34" stroke="#30455b" />
          <polygon
            points={waveform}
            fill="#e9b972"
            stroke="#e9b972"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={traceAt(p.t) * 1600}
            x2={traceAt(p.t) * 1600}
            y1="0"
            y2="68"
            stroke="white"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="ausc-actions">
          <button onClick={toggleSound}>
            {clock.muted ? "Enable sound" : "Mute sound"}
          </button>
          <button
            onClick={() => {
              clock.change({ playing: !p.playing });
              refresh();
            }}
          >
            {p.playing ? <Pause size={15} /> : <Play size={15} />}{" "}
            {p.playing ? "Pause" : "Play"}
          </button>
          <button
            onClick={() => {
              clock.setListening(defaultListening);
              refresh();
            }}
          >
            Reset listening
          </button>
        </div>
        <small>
          Clinical reference:{" "}
          <a
            href="https://www.merckmanuals.com/professional/multimedia/table/maneuvers-that-aid-in-diagnosis-of-murmurs"
            target="_blank"
            rel="noreferrer"
          >
            Merck Manual — auscultation manoeuvres
          </a>
          .{" "}
          <a
            href="https://www.merckmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation"
            target="_blank"
            rel="noreferrer"
          >
            Cardiac auscultation
          </a>
          .
        </small>
      </dialog>
    </>
  );
}
