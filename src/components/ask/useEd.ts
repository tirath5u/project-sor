import { useEffect, useRef, type RefObject } from "react";
import type { EdHandle, EdMood } from "./ed3d";

/**
 * One Ed for the whole page. His canvas is moved between the page's
 * [data-ed-anchor] slots, so there is only ever one 3D scene. Each slot also
 * holds a still picture, shown until he loads or if 3D is not available.
 */
export function useEd(root: RefObject<HTMLElement | null>, started: boolean, mood: EdMood) {
  const ed = useRef<EdHandle | null>(null);
  const place = useRef<(hop: boolean) => void>(() => {});
  const home = useRef("hero");
  const latest = useRef<EdMood>(mood);

  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const node = document.createElement("div");
    node.className = "ed-live";
    const canvas = document.createElement("canvas");
    node.append(canvas);
    const slot = (name: string) => page.querySelector<HTMLElement>(`[data-ed-anchor="${name}"]`);
    const bridge = page.querySelector<HTMLElement>(".ed-bridge");
    const spines = [...page.querySelectorAll<HTMLElement>(".ed-spine")];
    let gone = false;
    let frame = 0;

    const onScreen = (el: HTMLElement | null) => {
      const box = el?.getBoundingClientRect();
      return !!box && box.height > 0 && box.bottom > 0 && box.top < window.innerHeight;
    };
    place.current = (hop) => {
      const homeSlot = slot(home.current);
      const crossing = slot("bridge");
      const target = !hop && !onScreen(homeSlot) && onScreen(crossing) ? crossing : homeSlot;
      if (!target || !ed.current || node.parentElement === target) return;
      const from = node.getBoundingClientRect();
      node.parentElement?.removeAttribute("data-live");
      target.append(node);
      if (canvas.dataset.edReady) target.setAttribute("data-live", "");
      ed.current.resize();
      const to = node.getBoundingClientRect();
      if (!hop || still || !from.width || !to.width) return;
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.bottom - to.bottom;
      const scale = from.width / to.width;
      ed.current.hop();
      node.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${scale})` },
          {
            transform: `translate(${x * 0.45}px, ${Math.min(y, 0) - 90}px) scale(${(scale + 1) / 2})`,
            offset: 0.5,
          },
          { transform: "none" },
        ],
        { duration: 650, easing: "cubic-bezier(.3,.9,.5,1)" },
      );
    };

    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        place.current(false);
        if (!bridge || still) return;
        const box = bridge.getBoundingClientRect();
        const travelled = (window.innerHeight - box.top) / (window.innerHeight + box.height);
        const walk = Math.min(1, Math.max(0, (travelled - 0.3) / 0.4));
        bridge.style.setProperty("--walk", walk.toFixed(4));
        bridge.style.setProperty(
          "--bob",
          `${(-Math.abs(Math.sin(walk * Math.PI * 7)) * 9).toFixed(1)}px`,
        );
        spines.forEach((spine, i) =>
          spine.toggleAttribute("data-passed", walk * spines.length > i + 0.35),
        );
      });
    };
    const onPointer = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      if (!box.width) return;
      const clamp = (n: number) => Math.min(1, Math.max(-1, n));
      ed.current?.lookAt(
        clamp((event.clientX - box.left - box.width / 2) / (window.innerWidth / 2)),
        clamp((event.clientY - box.top - box.height * 0.35) / (window.innerHeight / 2)),
      );
    };
    const onResize = () => ed.current?.resize();

    // The still picture stays until the first 3D frame is drawn, or for good if 3D fails.
    const ready = new MutationObserver(() => {
      ready.disconnect();
      node.parentElement?.setAttribute("data-live", "");
      if (!still) ed.current?.hop();
    });
    const load = () =>
      void import("./ed3d")
        .then(({ mountEd }) => {
          const first = slot(home.current);
          if (gone || !first) return;
          first.append(node);
          ready.observe(canvas, { attributes: true, attributeFilter: ["data-ed-ready"] });
          ed.current = mountEd(canvas, { reducedMotion: still });
          ed.current.setMood(latest.current);
          onScroll();
        })
        .catch(() => {
          ed.current = null;
          node.remove();
        });
    const wait = window.setTimeout(load, 300);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("resize", onResize);
    onScroll();
    return () => {
      gone = true;
      clearTimeout(wait);
      ready.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      node.parentElement?.removeAttribute("data-live");
      ed.current?.dispose();
      ed.current = null;
      node.remove();
    };
  }, [root]);

  useEffect(() => {
    home.current = started ? "rail" : "hero";
    if (started) place.current(true);
  }, [started]);

  useEffect(() => {
    latest.current = mood;
    ed.current?.setMood(mood);
  }, [mood]);
}
