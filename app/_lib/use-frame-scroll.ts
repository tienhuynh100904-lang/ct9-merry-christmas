import { useEffect, useState } from "react";

/** Share of the scroll during which each frame rests before moving on. */
const REST = 0.082;
/** Relative length of each move: shards to snowflake, snowflake to tree. */
const MOVES = [1, 0.82];
const MOVE_UNIT =
  (1 - REST * (MOVES.length + 1)) / MOVES.reduce((sum, move) => sum + move, 0);

/** How far from a frame, in frames, its text is still shown. */
const TEXT_RANGE = 0.12;

/**
 * Where the page is between the frames: 0 is the first frame, 0.5 is halfway
 * to the second, and so on. Scrolling has a short rest on every frame.
 */
export function getFramePosition() {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  if (distance <= 0) return 0;
  let left = Math.min(1, Math.max(0, window.scrollY / distance));

  for (const [index, move] of MOVES.entries()) {
    left -= REST;
    if (left <= 0) return index;
    const length = move * MOVE_UNIT;
    if (left < length) return index + left / length;
    left -= length;
  }
  return MOVES.length;
}

/** Returns the frame whose text should be visible, or null between frames. */
export function useActiveFrame() {
  const [active, setActive] = useState<number | null>(0);

  useEffect(() => {
    // A reload starts again from the first frame instead of the old position.
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";

    const update = () => {
      const position = getFramePosition();
      const nearest = Math.round(position);
      setActive(Math.abs(position - nearest) < TEXT_RANGE ? nearest : null);
    };
    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      history.scrollRestoration = restoration;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return active;
}
