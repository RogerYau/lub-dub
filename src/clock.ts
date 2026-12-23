import {
  recordSeconds,
  makeStrip,
  type Strip,
  loopRange,
  supportsSystoleLoop,
  withLead,
  normalBeat,
  poseAt,
  traceAt,
  type Playback,
  type Repeat,
} from "./cycle";
import { hz, synthesise } from "./sound";
import {
  configureMediaPlayback,
  createAudioContext,
  resumeAudioContext,
} from "./audioSession";
import { defaultListening, type Listening } from "./listening";

export class CycleClock {
  ctx?: AudioContext;
  source?: AudioBufferSourceNode;
  gain?: GainNode;
  beat = normalBeat(72);
  strip?: Strip;
  pcm!: Float32Array;
  listening: Listening = defaultListening;
  private normalComparison = false;
  private comparisonPcm?: Float32Array;
  muted = true;
  volume = 0.52;
  loop: Repeat = "cycle";
  failed = false;
  private start = 0;
  private soundRequest = 0;
  private anchor = 0;
  private get now() {
    return !this.p.recording &&
      this.ctx &&
      (this.source || this.ctx.state === "running")
      ? this.ctx.currentTime
      : performance.now() / 1000;
  }
  private get duration() {
    return this.p.recording
      ? recordSeconds / this.p.rate
      : this.pcm.length / hz;
  }
  constructor(readonly p: Playback) {
    this.rebuild();
    this.rebase();
  }
  private rebuild() {
    const { bpm, lesion, rhythm, rate } = this.p;
    this.strip = rhythm
      ? makeStrip(
          bpm,
          rhythm,
          0,
          this.strip?.rhythm === rhythm ? this.strip.lead : undefined,
        )
      : undefined;
    this.beat = this.strip?.base ?? normalBeat(bpm, lesion);
    this.pcm = synthesise(
      this.strip ?? this.beat,
      rate,
      0,
      this.strip ? defaultListening : this.listening,
    );
    this.comparisonPcm = this.normalComparison
      ? synthesise(normalBeat(bpm), rate, 0, this.listening)
      : undefined;
    if ((this.strip || !supportsSystoleLoop(lesion)) && this.loop === "systole")
      this.loop = "cycle";
  }
  private rebase() {
    this.source?.stop();
    this.source?.disconnect();
    this.source = undefined;
    let x = traceAt(this.p.t);
    const [a, b] = loopRange(this.beat, this.loop);
    if (this.p.playing && (x < a - 1e-6 || x >= b - 1e-6)) {
      x = a;
      this.p.t = poseAt(x);
    }
    this.anchor = x;
    this.start = this.now;
    if (
      this.p.recording ||
      this.strip?.rhythm === "vf" ||
      !this.ctx ||
      !this.gain ||
      this.muted ||
      !this.p.playing ||
      this.ctx.state !== "running"
    )
      return;
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, this.pcm.length, hz);
    buf.getChannelData(0).set(this.comparisonPcm ?? this.pcm);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = this.loop !== "once";
    s.loopStart = a * this.duration;
    s.loopEnd = b * this.duration;
    s.connect(this.gain);
    this.start = ctx.currentTime;
    s.start(this.start, Math.max(a, x) * this.duration);
    this.source = s;
  }
  tick() {
    if (!this.p.playing) return;
    const [a, b] = loopRange(this.beat, this.loop);
    const elapsed = Math.max(0, this.now - this.start);
    let x = this.anchor + elapsed / this.duration;
    if (x >= b) {
      if (this.loop === "once") {
        this.p.playing = false;
        x = 1 - 1e-7;
      } else x = a + ((x - a) % (b - a));
    }
    this.p.t = poseAt(x);
  }
  change(next: Partial<Playback>) {
    const p = this.p;
    const redraw =
      next.recording !== undefined ||
      next.rate !== undefined ||
      next.rhythm !== undefined ||
      next.bpm !== undefined ||
      next.lesion !== undefined;
    const reset = redraw || next.playing !== undefined || next.t !== undefined;
    if (reset && next.t === undefined) this.tick();
    if (
      next.lesion !== undefined ||
      next.rhythm !== undefined ||
      next.recording !== undefined
    )
      this.normalComparison = false;
    Object.assign(p, next);
    if (redraw && !p.recording) {
      this.rebuild();
    }
    if (reset) this.rebase();
  }
  setListening(listening: Listening) {
    this.tick();
    this.listening = listening;
    if (!this.p.recording) this.rebuild();
    this.rebase();
  }
  selectComparisonAudio(normal: boolean) {
    this.tick();
    this.normalComparison = normal && !this.strip && !this.p.recording;
    this.comparisonPcm = this.normalComparison
      ? synthesise(normalBeat(this.p.bpm), this.p.rate, 0, this.listening)
      : undefined;
    this.rebase();
  }
  selectLead(lead: string) {
    if (this.strip) this.strip = withLead(this.strip, lead);
  }
  repeat(value: Repeat) {
    this.tick();
    this.loop = value;
    this.rebase();
  }
  setVolume(v: number) {
    this.volume = v;
    if (this.gain && this.ctx)
      this.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.009);
  }
  async sound(on: boolean) {
    const request = ++this.soundRequest;
    this.failed = false;
    this.tick();
    this.muted = !on;
    if (!on) {
      this.rebase();
      configureMediaPlayback(false);
      return;
    }
    try {
      // This call runs inside the learner's explicit Listen/Play gesture.
      // WebKit's media category avoids the ambient/ringer-silent routing.
      configureMediaPlayback(true);
      const state = this.ctx?.state as string | undefined;
      if (this.ctx && (state === "interrupted" || state === "closed")) {
        this.source?.stop();
        this.source?.disconnect();
        this.source = undefined;
        this.ctx.onstatechange = null;
        if (state !== "closed") void this.ctx.close().catch(() => {});
        this.ctx = undefined;
      }
      if (!this.ctx) {
        this.ctx = createAudioContext();
        this.gain = this.ctx.createGain();
        this.gain.gain.value = this.volume;
        this.gain.connect(this.ctx.destination);
        const context = this.ctx;
        context.onstatechange = () => {
          if (this.ctx !== context) return;
          if (this.source && context.state !== "running") {
            this.tick();
            this.p.playing = false;
            this.failed = true;
            this.muted = true;
          }
          this.rebase();
        };
      }
      if (this.ctx.state !== "running") {
        const context = this.ctx;
        // Resume must be invoked synchronously from the user gesture;
        // older mobile WebKit can leave this promise pending indefinitely.
        await resumeAudioContext(context);
      }
      if (request !== this.soundRequest) return;
      if (this.ctx.state !== "running")
        throw new Error("Audio still suspended");
      this.muted = false;
      this.rebase();
    } catch {
      if (request !== this.soundRequest) return;
      this.failed = true;
      this.muted = true;
      this.rebase();
      if (this.ctx && this.ctx.state !== "running") {
        const context = this.ctx;
        context.onstatechange = null;
        this.ctx = undefined;
        if (context.state !== "closed") void context.close().catch(() => {});
      }
    }
  }
  dispose() {
    this.source?.stop();
    if (this.ctx) {
      this.ctx.onstatechange = null;
      void this.ctx.close();
    }
  }
}
