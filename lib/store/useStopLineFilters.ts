import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

const STORAGE_KEY = "stop-line-filters";

export const EMPTY_SELECTED_LINES: string[] = [];

interface StopLineFiltersState {
  selectedLinesByStop: Record<number, string[]>;
  toggleLineForStop: (stopId: number, lineId: string) => void;
  clearLinesForStop: (stopId: number) => void;
}

export const useStopLineFilters = create<StopLineFiltersState>()(
  devtools(
    persist(
      (set) => ({
        selectedLinesByStop: {},
        toggleLineForStop: (stopId: number, lineId: string) => {
          set((state) => {
            const current = state.selectedLinesByStop[stopId] ?? [];
            const next = current.includes(lineId)
              ? current.filter((id) => id !== lineId)
              : [...current, lineId];

            if (next.length === 0) {
              const { [stopId]: _, ...rest } = state.selectedLinesByStop;
              return { selectedLinesByStop: rest };
            }

            return {
              selectedLinesByStop: {
                ...state.selectedLinesByStop,
                [stopId]: next,
              },
            };
          });
        },
        clearLinesForStop: (stopId: number) => {
          set((state) => {
            if (!(stopId in state.selectedLinesByStop)) {
              return state;
            }
            const { [stopId]: _, ...rest } = state.selectedLinesByStop;
            return { selectedLinesByStop: rest };
          });
        },
      }),
      {
        name: STORAGE_KEY,
      },
    ),
    { name: "stopLineFiltersStore" },
  ),
);
