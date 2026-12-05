import { useCallback, useEffect, useRef, useState } from "react";

// A tall section with a sticky stage: scrolling through it steps through `steps` features.
// `progress` (0..1) is how far through the whole scene the reader is, for the progress bar.
export function useFeatureScene(steps: number) {
  const sceneRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const travel = scene.offsetHeight - window.innerHeight;
      if (travel <= 0) return;
      const p = Math.min(Math.max(-scene.getBoundingClientRect().top / travel, 0), 0.9999);
      setProgress(p);
      setActive(Math.floor(p * steps));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [steps]);

  // Scroll to the middle of feature n's stretch of the scene.
  const goTo = useCallback(
    (n: number) => {
      const scene = sceneRef.current;
      if (!scene) return;
      const travel = scene.offsetHeight - window.innerHeight;
      const top = scene.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (travel * (n + 0.5)) / steps, behavior: "smooth" });
    },
    [steps],
  );

  const featureState = (n: number) => (n === active ? "is-active" : n < active ? "is-before" : "is-after");
  return { sceneRef, active, progress, featureState, goTo };
}
