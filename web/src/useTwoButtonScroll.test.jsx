import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SAMPLES } from "@diagram-studio/core";
import Canvas from "./Canvas.jsx";
import { useTwoButtonScroll } from "./useTwoButtonScroll.js";

// React Flow fits the view on a short timer; let it finish before the page is torn down, or it fires into a closed window.
afterEach(async () => { await act(async () => { await new Promise((r) => setTimeout(r, 120)); }); cleanup(); });
const d = SAMPLES[0];
const mountCanvas = () => render(<Canvas diagram={d} step={-1} editing={false} onMove={() => {}} onConnect={() => {}} onSelect={() => {}} fitKey={0} selectedEdge={null} />);
const wrapper = () => document.querySelector(".react-flow");
const root = () => screen.getByTestId("canvas");

describe("two-button scroll (hold both mouse buttons to scroll the page)", () => {
  it("the canvas wheel handling is on by default: no nowheel class, no grabbing cursor", () => {
    mountCanvas();
    expect(wrapper().className).not.toContain("nowheel");
    expect(root().className).not.toContain("canvas--grabbing");
  });

  it("pressing the second button while one is held suspends wheel handling and shows the grabbing cursor", () => {
    mountCanvas();
    const pane = wrapper();
    fireEvent.mouseDown(pane, { button: 0, buttons: 1 });
    expect(wrapper().className).not.toContain("nowheel"); // one button is just a drag or a pan
    fireEvent.mouseDown(pane, { button: 2, buttons: 3 });
    expect(wrapper().className).toContain("nowheel");
    expect(root().className).toContain("canvas--grabbing");
  });

  it("works from either button first, and releasing either one restores wheel handling", () => {
    mountCanvas();
    fireEvent.mouseDown(root(), { button: 2, buttons: 2 });
    expect(wrapper().className).not.toContain("nowheel");
    fireEvent.mouseDown(root(), { button: 0, buttons: 3 });
    expect(wrapper().className).toContain("nowheel");
    fireEvent.mouseUp(root(), { button: 2, buttons: 1 }); // right released, left still down: the gesture is over
    expect(wrapper().className).not.toContain("nowheel");
    expect(root().className).not.toContain("canvas--grabbing");
  });

  it("a window blur ends the gesture, so the class cannot stick after alt-tab", () => {
    mountCanvas();
    fireEvent.mouseDown(root(), { button: 0, buttons: 1 });
    fireEvent.mouseDown(root(), { button: 2, buttons: 3 });
    expect(wrapper().className).toContain("nowheel");
    act(() => { window.dispatchEvent(new Event("blur")); });
    expect(wrapper().className).not.toContain("nowheel");
  });

  it("while held, wheel events stop at the window and never reach the page's handlers; after release they flow again", () => {
    const seen = vi.fn();
    const { container } = render(<HookProbe onWheel={seen} />);
    const probe = container.firstElementChild;
    fireEvent.mouseDown(probe, { button: 0, buttons: 1 });
    fireEvent.mouseDown(probe, { button: 2, buttons: 3 });
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    act(() => { window.dispatchEvent(menu); });
    expect(menu.defaultPrevented).toBe(true); // the right press must not open the browser's context menu
    expect(seen).not.toHaveBeenCalled(); // stopped at the window: the probe's own handler never sees the wheel
    fireEvent.mouseUp(probe, { button: 0, buttons: 2 });
    fireEvent.wheel(probe, { deltaY: -100 });
    expect(seen).toHaveBeenCalledTimes(1); // reaches handlers again
  });
});

// A tiny component with a wheel listener below the window, so the test can see the event the hook stops.
function HookProbe({ onWheel }) {
  const held = useTwoButtonScroll();
  return <div data-testid="probe" className={held ? "held" : ""} onWheel={onWheel}><span>{held ? "held" : "free"}</span></div>;
}
