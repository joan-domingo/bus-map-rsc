"use client";

import { getLineStopDisplayName } from "../utils/seo";
import { BusLineBadge } from "./BusLineBadge";

interface StopLineFilterBarProps {
  availableLineIds: string[];
  selectedLineIds: string[];
  onToggleLine: (lineId: string) => void;
  onClearFilter: () => void;
}

export function StopLineFilterBar({
  availableLineIds,
  selectedLineIds,
  onToggleLine,
  onClearFilter,
}: StopLineFilterBarProps) {
  const isFiltering = selectedLineIds.length > 0;

  return (
    <div className="min-w-0 shrink-0 overflow-x-auto overscroll-x-contain touch-pan-x">
      <fieldset
        aria-label="Filtra per línia"
        className="m-0 flex w-max items-center gap-2 border-0 px-4 py-1 pb-2.5"
      >
        <button
          aria-pressed={!isFiltering}
          className={`h-7 shrink-0 cursor-pointer rounded-md border px-2.5 text-xs font-semibold transition-colors ${
            !isFiltering
              ? "border-[#088b9f] bg-[#088b9f] text-white"
              : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
          }`}
          onClick={onClearFilter}
          type="button"
        >
          Totes
        </button>
        {availableLineIds.map((lineId) => {
          const isSelected = selectedLineIds.includes(lineId);
          const displayName = getLineStopDisplayName(lineId);

          return (
            <button
              aria-label={`Línia ${displayName}`}
              aria-pressed={isSelected}
              className={`inline-flex shrink-0 cursor-pointer rounded-md transition-all ${
                isSelected
                  ? "ring-2 ring-[#088b9f] ring-offset-1"
                  : isFiltering
                    ? "opacity-45 hover:opacity-80"
                    : "hover:opacity-85"
              }`}
              key={lineId}
              onClick={() => onToggleLine(lineId)}
              type="button"
            >
              <BusLineBadge
                className="h-7 min-w-10 text-sm"
                lineStopId={lineId}
              />
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
