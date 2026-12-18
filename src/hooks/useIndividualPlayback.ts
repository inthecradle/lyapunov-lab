import { useCallback, useEffect, useState } from "react";
import { DURATION } from "../model/lyapunov";

/** Owns the Theorem 1 rAF playback clock. */
export function useIndividualPlayback() {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | null = null;
    const animate = (now: number) => {
      // A hidden tab resumes without jumping over the experiment.
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      setTime((previous) => Math.min(DURATION, previous + dt));
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    if (time >= DURATION) setPlaying(false);
  }, [time]);

  const pause = useCallback(() => {
    setPlaying(false);
  }, []);

  const seek = useCallback((value: number) => {
    setPlaying(false);
    setTime(value);
  }, []);

  const play = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (time >= DURATION) setTime(0);
    setPlaying(true);
  }, [playing, time]);

  return { time, playing, play, pause, seek, setTime };
}
