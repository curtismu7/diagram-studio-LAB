import { useEffect, useState } from "react";

// Hold both mouse buttons and the canvas hands the page its scroll back: React Flow (d3-zoom) owns the wheel, so a
// diagram taller or wider than the canvas would otherwise trap scrolling. While the gesture is held, the React Flow
// wrapper gets its "nowheel" class — the library skips wheel events over such an element before preventDefault — so the
// browser scrolls the page natively. The cursor shows "grabbing" while held. The two-button hold only works while the
// page itself can scroll (the embed view's body does not).
export function useTwoButtonScroll() {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    // Capture phase: see the press before React Flow starts a pan or a box drag, whatever the pointer is over.
    const down = (e) => { if (e.buttons === 3) setHeld(true); }; // second button down starts the gesture (button 0|2 = 3)
    const up = (e) => { if ((e.buttons & 3) !== 3) setHeld(false); }; // the first button up ends it
    const blur = () => setHeld(false); // alt-tab with the buttons down must not stick the class on
    window.addEventListener("mousedown", down, true);
    window.addEventListener("mouseup", up, true);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("mousedown", down, true);
      window.removeEventListener("mouseup", up, true);
      window.removeEventListener("blur", blur);
    };
  }, []);
  useEffect(() => {
    if (!held) return undefined;
    // With the class on, wheel events already reach the page; keep React Flow's handlers from reacting to them too.
    const quiet = (e) => e.stopPropagation();
    // The gesture's second press is usually the right button: it must not open the browser's context menu.
    const noMenu = (e) => e.preventDefault();
    window.addEventListener("wheel", quiet, true);
    window.addEventListener("contextmenu", noMenu, true);
    return () => {
      window.removeEventListener("wheel", quiet, true);
      window.removeEventListener("contextmenu", noMenu, true);
    };
  }, [held]);
  return held;
}
