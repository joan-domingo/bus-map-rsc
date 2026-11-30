import type { Map as MapboxGLMap, Popup as MapboxGLPopup } from "mapbox-gl";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useShallow } from "zustand/shallow";
import { useMapStore } from "../store/useMapStore";
import type { BusStop } from "../types";
import MarkerTimetable from "./MarkerTimetable";
import { StopFavoriteButton } from "./StopFavoriteButton";

interface Props {
  map: MapboxGLMap;
  Popup: typeof MapboxGLPopup;
  stop: BusStop;
  markerHeight: number;
  onClose: () => void;
}

export function MapboxStopPopup({
  map,
  Popup,
  stop,
  markerHeight,
  onClose,
}: Props) {
  const [host] = useState(() => document.createElement("div"));
  const closeButton = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const { lat, lon } = stop;
  const { timetable, isLoading, isLoaded, error, loadTimetable } = useMapStore(
    useShallow((state) => ({
      timetable: state.selectedStopTimetable,
      isLoading: state.selectedStopTimetableIsLoading,
      isLoaded: state.selectedStopTimetableIsLoaded,
      error: state.selectedStopTimetableError,
      loadTimetable: state.loadBusStopTimeTable,
    })),
  );

  useEffect(() => {
    const position: [number, number] = [lon, lat];
    const previousFocus = document.activeElement;
    const popup = new Popup({
      anchor: "bottom",
      className: "z-[2]",
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
      maxWidth: "none",
      offset: markerHeight + 8,
    })
      .setLngLat(position)
      .setDOMContent(host)
      .addTo(map);
    const mapHeight = map.getContainer().clientHeight;
    // Leave room above the stop for the card without putting it under the header.
    const verticalOffset = Math.min(96 + markerHeight, mapHeight * 0.4);
    map.easeTo({
      center: position,
      offset: [0, verticalOffset],
      duration: 300,
    });
    closeButton.current?.focus({ preventScroll: true });

    return () => {
      const restoreFocus = host.contains(document.activeElement);
      popup.remove();
      if (restoreFocus && previousFocus instanceof HTMLElement) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [Popup, host, lat, lon, map, markerHeight]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <section
      aria-labelledby={headingId}
      className="flex w-[min(20rem,calc(100vw-3rem))] flex-col gap-1 text-black"
    >
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="line-clamp-2 text-sm leading-tight font-bold wrap-anywhere"
            id={headingId}
          >
            {stop.name}
          </h2>
          <p className="text-xs text-gray-600">En temps real</p>
        </div>
        <div className="flex shrink-0 items-center">
          <StopFavoriteButton
            className="flex size-11 touch-manipulation items-center justify-center rounded-full text-xl text-[#087f91] hover:bg-gray-100"
            stop={stop}
          />
          <button
            aria-label="Tanca els horaris de la parada"
            className="group flex size-11 touch-manipulation items-center justify-center"
            onClick={onClose}
            ref={closeButton}
            type="button"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-gray-100 text-lg group-hover:bg-gray-200">
              ×
            </span>
          </button>
        </div>
      </header>
      <div
        aria-busy={isLoading}
        className="max-h-[min(34dvh,18rem)] overflow-y-auto overscroll-contain"
      >
        <MarkerTimetable
          error={error}
          expanded={false}
          isLoaded={isLoaded}
          isLoading={isLoading}
          onRetry={() => void loadTimetable(stop.id, stop.lineId, stop.zoneId)}
          selectedStopTimetable={timetable}
          stopView={{ stopId: stop.id, view: "classic" }}
        />
      </div>
    </section>,
    host,
  );
}
