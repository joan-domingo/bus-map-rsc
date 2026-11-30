import { create } from "zustand";
import { persist } from "zustand/middleware";

export type StopView = "sheet" | "classic";

export const useStopView = create<{
  view: StopView;
  setView: (view: StopView) => void;
}>()(
  persist((set) => ({ view: "sheet", setView: (view) => set({ view }) }), {
    name: "bus-stop-view",
    onRehydrateStorage: () => (_state, error) => {
      if (error) console.warn("Could not restore the bus stop view:", error);
    },
  }),
);
