import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Globals are off, so React Testing Library's automatic cleanup never registers
// itself — mounted trees would otherwise leak from one test into the next.
afterEach(cleanup);

/**
 * jsdom implements no layout, so it ships no `ResizeObserver`. `input-otp`
 * measures its hidden input with one on mount, which is enough to fail every
 * test that renders the passcode field. Observing nothing is the right answer
 * here: there are no box sizes to report.
 */
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

/**
 * Same gap, second symptom: `input-otp` polls `document.elementFromPoint` on a
 * timer to keep the fake caret over the right box. Without layout there is
 * nothing under any point, and the poll fires after the test that mounted it
 * has finished — which surfaces as an unhandled error rather than a failure.
 */
if (typeof document !== "undefined" && !document.elementFromPoint) {
  document.elementFromPoint = () => null;
}
