export function configureMediaPlayback(on: boolean) {
  const session = (navigator as Navigator & { audioSession?: { type: string } })
    .audioSession;
  if (session) {
    try {
      session.type = on ? "playback" : "auto";
    } catch {
      // AudioSession is optional; ordinary Web Audio remains available.
    }
  }
}

export function createAudioContext() {
  const Context =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Context) throw new Error("Web Audio unavailable");
  return new Context({ latencyHint: "interactive" });
}

export async function resumeAudioContext(context: AudioContext) {
  if (context.state === "running") return;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      context.resume(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Audio activation timed out")),
          2500,
        );
      }),
    ]);
    if (String(context.state) !== "running")
      throw new Error("Audio still suspended");
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}
