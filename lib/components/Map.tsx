"use client";

import { useCallback } from "react";
import { useBusStopSelection } from "../hooks/useBusStopSelection";
import type { StopView } from "../store/stopView";
import type { BusStop, UserLocation } from "../types";
import { MapboxMap } from "./MapboxMap";
import { StopDeparturesSheet } from "./StopDeparturesSheet";

interface MapProps {
  accessToken?: string;
  busStops: BusStop[];
  userLocation: UserLocation | undefined;
  zoom: number;
  locationRequestId: number;
  setIsDragging: (isDragging: boolean) => void;
  setZoom: (zoom: number) => void;
  onStopSelectionChange: (selected: boolean) => void;
  onMapError: (error: unknown) => void;
  stopView: StopView;
}

export function BusMap({
  accessToken,
  busStops,
  userLocation,
  zoom,
  locationRequestId,
  setIsDragging,
  setZoom,
  onStopSelectionChange,
  onMapError,
  stopView,
}: MapProps) {
  const { selectedStopId, selectStop, clearSelection } = useBusStopSelection();
  const selectedStop =
    busStops.find((stop) => stop.id === selectedStopId) ?? null;

  const handleSelectStop = useCallback(
    async (stop: BusStop) => {
      onStopSelectionChange(true);
      await selectStop(stop);
    },
    [onStopSelectionChange, selectStop],
  );
  const handleCloseStop = useCallback(() => {
    clearSelection();
    onStopSelectionChange(false);
  }, [clearSelection, onStopSelectionChange]);

  return (
    <div className="relative h-full w-full">
      <MapboxMap
        accessToken={accessToken}
        busStops={busStops}
        selectedStopId={selectedStopId}
        userLocation={userLocation}
        zoom={zoom}
        locationRequestId={locationRequestId}
        onStopClick={handleSelectStop}
        setIsDragging={setIsDragging}
        setZoom={setZoom}
        onMapError={onMapError}
        classicStop={stopView === "classic" ? selectedStop : null}
        onCloseClassicStop={handleCloseStop}
      />
      {selectedStop && stopView === "sheet" && (
        <StopDeparturesSheet
          key={selectedStop.id}
          stop={selectedStop}
          onClose={handleCloseStop}
        />
      )}
    </div>
  );
}
