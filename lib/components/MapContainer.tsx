"use client";

import { useCallback, useMemo, useState } from "react";
import { useGeolocation } from "../hooks/useGeolocation";
import { useStopView } from "../store/stopView";
import { useStarredStops } from "../store/useStarredStops";
import type { BusStop } from "../types";
import { trackEvent } from "../utils/analytics";
import {
  type BusStopLineFilter,
  filterBusStops,
} from "../utils/filterBusStops";
import { Header } from "./Header";
import { LocationButton } from "./LocationButton";
import { BusMap } from "./Map";

interface MapContainerProps {
  allBusStops: BusStop[];
  lineFilter?: BusStopLineFilter;
  /**
   * CSS height of the map. Pages that render content below the map shrink it,
   * so part of that content shows without the map swallowing the touch that
   * would scroll to it.
   */
  mapHeight?: string;
}

export function MapContainer({
  allBusStops,
  lineFilter,
  mapHeight = "100dvh",
}: MapContainerProps) {
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const { location: userLocation, error: locationError } = useGeolocation();
  const starredStopIdsArray = useStarredStops(
    (state) => state.starredStopIdsArray,
  );
  const showOnlyStarred = useStarredStops((state) => state.showOnlyStarred);
  const setShowOnlyStarred = useStarredStops(
    (state) => state.setShowOnlyStarred,
  );
  const stopView = useStopView((state) => state.view);
  const setStopView = useStopView((state) => state.setView);

  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(15);
  const [locationRequestId, setLocationRequestId] = useState(0);
  const [isStopSelected, setIsStopSelected] = useState(false);

  // Memoize the starred set separately to avoid recreating it unnecessarily
  const starredSet = useMemo(
    () => new Set(starredStopIdsArray),
    [starredStopIdsArray],
  );

  const filteredBusStops = useMemo(
    () => filterBusStops(allBusStops, lineFilter, showOnlyStarred, starredSet),
    [allBusStops, lineFilter, showOnlyStarred, starredSet],
  );

  const handleLocationButtonClick = useCallback(() => {
    trackEvent("location_button_click", {
      current_zoom: zoom,
    });
    setIsDragging(false);
    setLocationRequestId((requestId) => requestId + 1);
  }, [zoom]);

  const handleToggleStarred = useCallback(() => {
    const newValue = !showOnlyStarred;
    trackEvent("toggle_starred_filter", {
      show_only_starred: newValue,
      starred_stops_count: starredStopIdsArray.length,
    });
    setShowOnlyStarred(newValue);
  }, [showOnlyStarred, setShowOnlyStarred, starredStopIdsArray]);

  const handleMapError = useCallback((error: unknown) => {
    console.error("Mapbox failed to load:", error);
  }, []);

  const handleToggleStopView = () => {
    const nextView = stopView === "classic" ? "sheet" : "classic";
    setStopView(nextView);
    trackEvent("bus_stop_view_switch", { stop_view: nextView });
  };

  if (locationError) {
    // Show error if geolocation fails
    console.warn("Geolocation error:", locationError);
  }

  return (
    <div className="relative w-screen" style={{ height: mapHeight }}>
      <Header
        showOnlyStarred={showOnlyStarred}
        onToggleStarred={handleToggleStarred}
        highlightedLineName={lineFilter?.lineName}
        classicViewToggle={{
          enabled: stopView === "classic",
          onToggle: handleToggleStopView,
        }}
      />
      <BusMap
        accessToken={accessToken}
        busStops={filteredBusStops}
        userLocation={userLocation ?? undefined}
        setIsDragging={setIsDragging}
        zoom={zoom}
        locationRequestId={locationRequestId}
        setZoom={setZoom}
        onStopSelectionChange={setIsStopSelected}
        onMapError={handleMapError}
        stopView={stopView}
      />
      <LocationButton
        onClick={handleLocationButtonClick}
        isDragging={isDragging}
        isStopSelected={isStopSelected}
      />
    </div>
  );
}
