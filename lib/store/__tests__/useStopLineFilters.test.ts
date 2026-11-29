import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { useStopLineFilters } from "../useStopLineFilters";

const STORAGE_KEY = "stop-line-filters";

describe("useStopLineFilters", () => {
  beforeEach(() => {
    localStorage.clear();
    useStopLineFilters.setState({ selectedLinesByStop: {} });
  });

  afterEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it("toggles multiple lines independently per stop", () => {
    const { toggleLineForStop } = useStopLineFilters.getState();

    toggleLineForStop(101, "12");
    toggleLineForStop(101, "15");
    toggleLineForStop(202, "53");

    expect(useStopLineFilters.getState().selectedLinesByStop).toEqual({
      101: ["12", "15"],
      202: ["53"],
    });
  });

  it("removes a stop entry when its last selected line is toggled off", () => {
    const { toggleLineForStop } = useStopLineFilters.getState();

    toggleLineForStop(101, "12");
    toggleLineForStop(101, "12");

    expect(useStopLineFilters.getState().selectedLinesByStop).toEqual({});
  });

  it("clears filters for a single stop without affecting other stops", () => {
    const { toggleLineForStop, clearLinesForStop } =
      useStopLineFilters.getState();

    toggleLineForStop(101, "12");
    toggleLineForStop(101, "15");
    toggleLineForStop(202, "53");

    clearLinesForStop(101);

    expect(useStopLineFilters.getState().selectedLinesByStop).toEqual({
      202: ["53"],
    });
  });

  it("persists per-stop line filters to localStorage", () => {
    const { toggleLineForStop } = useStopLineFilters.getState();

    toggleLineForStop(101, "12");
    toggleLineForStop(101, "15");

    const stored = localStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();
    if (stored) {
      const parsed = JSON.parse(stored);
      expect(parsed.state.selectedLinesByStop).toEqual({
        101: ["12", "15"],
      });
    }
  });
});
