"use client";

import { useEffect, useRef, useState } from "react";
import { getFramePosition, useActiveFrame } from "../_lib/use-frame-scroll";
import { QUOTES, WISHES } from "../_lib/wishes";
import type { TreeScene } from "../_lib/tree-scene";

export function ChristmasCard() {
  const backdropRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  // Kept in memory only: reloading the page starts over without a wish.
  const [wish, setWish] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // Lets the first quote in, timed to the opening of the 3D scene.
  const [started, setStarted] = useState(false);

  const active = useActiveFrame();

  useEffect(() => {
    let cancelled = false;
    let scene: TreeScene | null = null;
    // On a slow connection, do not hold the quote back for the 3D scene.
    const fallback = setTimeout(() => setStarted(true), 3000);

    // three.js is large, so it loads after the page itself.
    import("../_lib/tree-scene")
      .then(({ createTreeScene }) => {
        if (cancelled || !rootRef.current || !backdropRef.current) return;
        const frames = Array.from(
          rootRef.current.querySelectorAll<HTMLElement>(".frame"),
          (frame) => ({
            frame,
            stage: frame.querySelector<HTMLElement>(".stage")!,
            text: frame.querySelector<HTMLElement>(".text")!,
          }),
        );
        scene = createTreeScene(
          backdropRef.current,
          frames,
          getFramePosition,
        );
        setStarted(true);
      })
      .catch((error) => {
        console.error("Could not start the 3D tree", error);
        if (cancelled) return;
        setFailed(true);
        setStarted(true);
      });

    return () => {
      cancelled = true;
      clearTimeout(fallback);
      scene?.dispose();
    };
  }, []);

  const openWish = () => {
    setWish(WISHES[Math.floor(Math.random() * WISHES.length)]);
  };

  return (
    <main ref={rootRef}>
      <h1 className="sr-only">Chúc mừng Giáng sinh</h1>
      <div
        ref={backdropRef}
        className="backdrop"
        role="img"
        aria-label="Các mảnh tam giác nhiều màu tụ lại thành bông tuyết, vỡ ra rồi ghép thành cây thông Noel 3D khi cuộn trang"
      />

      <section
        className="frame frame-side frame-reverse frame-opening"
        data-active={active === 0}
        data-started={started}
      >
        <div className="stage">
          {failed && <p>Trình duyệt này chưa hiển thị được hình 3D.</p>}
        </div>
        <div className="text">
          <h2 className="quote">{QUOTES[0]}</h2>
          <p className="scroll-hint">Cuộn xuống</p>
        </div>
      </section>

      <section className="frame frame-side" data-active={active === 1}>
        <div className="stage" />
        <div className="text">
          <h2 className="quote">{QUOTES[1]}</h2>
        </div>
      </section>

      <section className="frame" data-active={active === 2}>
        <div className="stage" />
        <div className="text wish-slot" aria-live="polite">
          {wish === null ? (
            <>
              <h2 className="quote">{QUOTES[2]}</h2>
              <button
                type="button"
                className="wish-button"
                onClick={openWish}
                // Reached with Tab from another frame: bring it into view.
                onFocus={() => {
                  if (active !== 2) {
                    window.scrollTo(0, document.documentElement.scrollHeight);
                  }
                }}
              >
                Mở lời chúc
              </button>
            </>
          ) : (
            <p className="quote wish">{wish}</p>
          )}
        </div>
      </section>

      <div className="track" />
    </main>
  );
}
