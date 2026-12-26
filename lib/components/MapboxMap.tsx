"use client";

import type {
  Map as MapboxGLMap,
  Marker as MapboxGLMarker,
  Popup as MapboxGLPopup,
} from "mapbox-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { BusStop, UserLocation } from "../types";
import {
  getLineStopBadgeLabel,
  getLineStopColor,
  getLineStopTextColor,
} from "../utils/seo";
import { MapboxStopPopup } from "./MapboxStopPopup";

interface MapboxMapProps {
  accessToken?: string;
  busStops: BusStop[];
  selectedStopId: number | null;
  userLocation: UserLocation | undefined;
  zoom: number;
  locationRequestId: number;
  onStopClick: (stop: BusStop) => void;
  setIsDragging: (isDragging: boolean) => void;
  setZoom: (zoom: number) => void;
  onMapError: (error: unknown) => void;
  classicStop?: BusStop | null;
  onCloseClassicStop?: () => void;
}

type MapStatus = "loading" | "ready" | "error";

export function createBusStopFeatureCollection(
  busStops: BusStop[],
  selectedStopId: number | null,
) {
  const features = [];

  for (const stop of busStops) {
    const latitude = Number(stop.lat);
    const longitude = Number(stop.lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      continue;
    }

    features.push({
      type: "Feature" as const,
      properties: {
        stopId: stop.id,
        name: stop.name,
        selected: stop.id === selectedStopId,
      },
      geometry: {
        type: "Point" as const,
        coordinates: [longitude, latitude] as [number, number],
      },
    });
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
}

export function createBusStopMarkerElement(
  stop: BusStop,
  selected: boolean,
  onClick: () => void,
): HTMLButtonElement {
  const marker = document.createElement("button");
  const columns = Math.max(1, Math.ceil(Math.sqrt(stop.buses.length)));
  const lineLabels = stop.buses.map(getLineStopBadgeLabel);

  marker.type = "button";
  marker.title = stop.name;
  marker.setAttribute(
    "aria-label",
    lineLabels.length > 0
      ? `${stop.name}, ${lineLabels.join(", ")}`
      : stop.name,
  );
  marker.style.display = "flex";
  marker.style.flexDirection = "column";
  marker.style.alignItems = "center";
  marker.style.padding = "0";
  marker.style.border = "0";
  marker.style.background = "transparent";
  marker.style.cursor = "pointer";
  marker.style.zIndex = selected ? "1" : "0";

  const content = document.createElement("span");
  content.style.position = "relative";
  content.style.display = "flex";
  content.style.flexDirection = "column";
  content.style.alignItems = "center";

  const badgeContainer = document.createElement("div");
  badgeContainer.style.display = "flex";
  badgeContainer.style.flexDirection = "row";
  badgeContainer.style.gap = "2px";
  badgeContainer.style.borderRadius = "8px";
  badgeContainer.style.backgroundColor = "rgba(0, 0, 0, 0.7)";
  badgeContainer.style.padding = "2px";

  const badgeColumn = document.createElement("div");
  badgeColumn.setAttribute("role", "group");
  badgeColumn.setAttribute("aria-label", "Línies de bus");
  badgeColumn.style.display = "flex";
  badgeColumn.style.flexDirection = "column";
  badgeColumn.style.gap = "2px";

  for (let index = 0; index < stop.buses.length; index += columns) {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.justifyContent = "center";
    row.style.gap = "2px";

    for (const lineStopId of stop.buses.slice(index, index + columns)) {
      const label = getLineStopBadgeLabel(lineStopId);
      const badge = document.createElement("span");
      badge.textContent = label;
      badge.style.display = "inline-flex";
      badge.style.height = "24px";
      badge.style.minWidth = "24px";
      badge.style.alignItems = "center";
      badge.style.justifyContent = "center";
      badge.style.padding = "0 4px";
      badge.style.borderRadius = "6px";
      badge.style.color = getLineStopTextColor(lineStopId);
      badge.style.backgroundColor = getLineStopColor(lineStopId);
      badge.style.fontWeight = "600";
      badge.style.fontSize =
        label.length <= 3 ? "12px" : label.length <= 5 ? "10px" : "9px";
      row.append(badge);
    }

    badgeColumn.append(row);
  }

  badgeContainer.append(badgeColumn);

  const pointer = document.createElement("span");
  pointer.setAttribute("aria-hidden", "true");
  pointer.style.position = "absolute";
  pointer.style.top = "100%";
  pointer.style.left = "50%";
  pointer.style.width = "0";
  pointer.style.height = "0";
  pointer.style.transform = "translateX(-50%)";
  pointer.style.borderLeft = "8px solid transparent";
  pointer.style.borderRight = "8px solid transparent";
  pointer.style.borderTop = "12px solid rgba(0, 0, 0, 0.7)";

  content.append(badgeContainer, pointer);
  marker.append(content);
  marker.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });

  return marker;
}

function createUserLocationFeatureCollection(
  userLocation: UserLocation | undefined,
) {
  if (
    !userLocation ||
    !Number.isFinite(userLocation.lat) ||
    !Number.isFinite(userLocation.lng)
  ) {
    return {
      type: "FeatureCollection" as const,
      features: [],
    };
  }

  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: {},
        geometry: {
          type: "Point" as const,
          coordinates: [userLocation.lng, userLocation.lat] as [number, number],
        },
      },
    ],
  };
}

type LocationCameraUpdateReason = "automatic" | "requested";

export function getLocationCameraOptions(
  userLocation: UserLocation | undefined,
  reason: LocationCameraUpdateReason,
  hasUserInteracted: boolean,
) {
  if (!userLocation || (reason === "automatic" && hasUserInteracted)) {
    return null;
  }

  return {
    center: [userLocation.lng, userLocation.lat] as [number, number],
    duration: 300,
    ...(reason === "requested" ? { zoom: 18 } : {}),
  };
}

export function MapboxMap({
  accessToken,
  busStops,
  selectedStopId,
  userLocation,
  zoom,
  locationRequestId,
  onStopClick,
  setIsDragging,
  setZoom,
  onMapError,
  classicStop,
  onCloseClassicStop,
}: MapboxMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxGLMap | null>(null);
  const popupClassRef = useRef<typeof MapboxGLPopup | null>(null);
  const hasUserInteractedRef = useRef(false);
  const lastLocationRequestIdRef = useRef(0);
  const stopMarkersRef = useRef(
    new Map<number, { marker: MapboxGLMarker; signature: string }>(),
  );
  const scheduleStopMarkersUpdateRef = useRef<(() => void) | null>(null);
  const busStopsById = useMemo(() => {
    const map = new Map<number, BusStop>();
    for (const stop of busStops) {
      map.set(stop.id, stop);
    }
    return map;
  }, [busStops]);
  const currentPropsRef = useRef({
    busStops,
    busStopsById,
    selectedStopId,
    userLocation,
    zoom,
    onStopClick,
    setIsDragging,
    setZoom,
    onMapError,
  });
  const [status, setStatus] = useState<MapStatus>(
    accessToken ? "loading" : "error",
  );
  const prevCenterTriggerRef = useRef({
    status,
    userLocation,
  });

  currentPropsRef.current = {
    busStops,
    busStopsById,
    selectedStopId,
    userLocation,
    zoom,
    onStopClick,
    setIsDragging,
    setZoom,
    onMapError,
  };

  useEffect(() => {
    const container = mapContainerRef.current;

    if (!accessToken || !container) {
      return;
    }

    let active = true;
    let hasLoaded = false;
    let map: MapboxGLMap | undefined;
    const stopMarkers = stopMarkersRef.current;
    let markerUpdateFrame: number | null = null;

    const reportError = (error: unknown) => {
      console.error("Mapbox failed to load:", error);
      currentPropsRef.current.onMapError(error);
      if (active) {
        setStatus("error");
      }
    };

    const initializeMap = async () => {
      try {
        const { default: mapboxgl } = await import("mapbox-gl");

        if (!active) {
          return;
        }

        mapboxgl.accessToken = accessToken;
        const initialLocation = currentPropsRef.current.userLocation;
        map = new mapboxgl.Map({
          container,
          style: "mapbox://styles/mapbox/streets-v12",
          center: initialLocation
            ? [initialLocation.lng, initialLocation.lat]
            : [2.1403111, 41.4912314],
          zoom: currentPropsRef.current.zoom,
          attributionControl: false,
        });
        mapRef.current = map;
        popupClassRef.current = mapboxgl.Popup;
        hasUserInteractedRef.current = false;

        map.addControl(
          new mapboxgl.NavigationControl({
            showCompass: false,
            showZoom: false,
          }),
          "top-right",
        );

        const updateStopMarkers = () => {
          if (!map || !active) {
            return;
          }

          if (
            !map.getLayer("bus-stops-unclustered") ||
            !map.isSourceLoaded("bus-stops")
          ) {
            return;
          }

          const visibleStops: BusStop[] = [];
          const visibleStopIds = new Set<number>();
          const {
            busStopsById: stopsById,
            selectedStopId: activeSelectedStopId,
          } = currentPropsRef.current;

          const bounds = map.getBounds();

          if (bounds) {
            const northEast = bounds.getNorthEast();
            const southWest = bounds.getSouthWest();
            const latitudeSpan = Math.max(
              northEast.lat - southWest.lat,
              0.000001,
            );
            const longitudeSpan = Math.max(
              northEast.lng - southWest.lng,
              0.000001,
            );
            const expandedBounds = new mapboxgl.LngLatBounds(
              [
                southWest.lng - longitudeSpan * 0.2,
                southWest.lat - latitudeSpan * 0.2,
              ],
              [
                northEast.lng + longitudeSpan * 0.2,
                northEast.lat + latitudeSpan * 0.2,
              ],
            );

            for (const feature of map.querySourceFeatures("bus-stops")) {
              const properties = (
                feature as { properties?: Record<string, unknown> }
              ).properties;
              if (properties?.cluster) {
                continue;
              }

              const stopId = Number(properties?.stopId);
              if (!Number.isFinite(stopId) || visibleStopIds.has(stopId)) {
                continue;
              }

              const stop = stopsById.get(stopId);
              if (
                stop &&
                Number.isFinite(stop.lat) &&
                Number.isFinite(stop.lon) &&
                expandedBounds.contains([stop.lon, stop.lat])
              ) {
                visibleStopIds.add(stopId);
                visibleStops.push(stop);
              }
            }

            if (
              activeSelectedStopId !== null &&
              !visibleStopIds.has(activeSelectedStopId)
            ) {
              const selectedStop = stopsById.get(activeSelectedStopId);
              if (
                selectedStop &&
                Number.isFinite(selectedStop.lat) &&
                Number.isFinite(selectedStop.lon)
              ) {
                visibleStopIds.add(selectedStop.id);
                visibleStops.unshift(selectedStop);
              }
            }
          }

          for (const [stopId, entry] of stopMarkers) {
            if (!visibleStopIds.has(stopId)) {
              entry.marker.remove();
              stopMarkers.delete(stopId);
            }
          }

          for (const stop of visibleStops) {
            const position: [number, number] = [stop.lon, stop.lat];
            const signature = [
              stop.name,
              stop.lat,
              stop.lon,
              stop.buses.join(","),
            ].join("|");
            const existingEntry = stopMarkers.get(stop.id);

            if (existingEntry?.signature === signature) {
              existingEntry.marker.setLngLat(position);
              existingEntry.marker.getElement().style.zIndex =
                stop.id === activeSelectedStopId ? "1" : "0";
              continue;
            }

            existingEntry?.marker.remove();
            const element = createBusStopMarkerElement(
              stop,
              stop.id === activeSelectedStopId,
              () => {
                const currentStop = currentPropsRef.current.busStopsById.get(
                  stop.id,
                );
                if (currentStop) {
                  hasUserInteractedRef.current = true;
                  currentPropsRef.current.onStopClick(currentStop);
                }
              },
            );
            const marker = new mapboxgl.Marker({
              element,
              anchor: "bottom",
            })
              .setLngLat(position)
              .addTo(map);

            stopMarkers.set(stop.id, { marker, signature });
          }
        };

        const scheduleStopMarkersUpdate = () => {
          if (!map || !active || markerUpdateFrame !== null) {
            return;
          }

          markerUpdateFrame = window.requestAnimationFrame(() => {
            markerUpdateFrame = null;
            updateStopMarkers();
          });
        };
        scheduleStopMarkersUpdateRef.current = scheduleStopMarkersUpdate;

        map.on("load", () => {
          if (!active || !map) {
            return;
          }

          map.addSource("bus-stops", {
            type: "geojson",
            data: createBusStopFeatureCollection(
              currentPropsRef.current.busStops,
              currentPropsRef.current.selectedStopId,
            ),
            cluster: true,
            clusterMaxZoom: 13,
            clusterRadius: 40,
          });

          map.addLayer({
            id: "bus-stop-clusters",
            type: "circle",
            source: "bus-stops",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#4338ca",
              "circle-radius": 18,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 2,
            },
          });

          map.addLayer({
            id: "bus-stop-cluster-count",
            type: "symbol",
            source: "bus-stops",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 12,
            },
            paint: {
              "text-color": "#ffffff",
            },
          });

          map.addLayer({
            id: "bus-stops-unclustered",
            type: "circle",
            source: "bus-stops",
            filter: ["!", ["has", "point_count"]],
            layout: {
              visibility: "none",
            },
            paint: {
              "circle-color": [
                "case",
                ["get", "selected"],
                "#d97706",
                "#087f8c",
              ],
              "circle-radius": ["case", ["get", "selected"], 9, 6],
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 2,
            },
          });

          map.addSource("user-location", {
            type: "geojson",
            data: createUserLocationFeatureCollection(
              currentPropsRef.current.userLocation,
            ),
          });

          map.addLayer({
            id: "user-location",
            type: "circle",
            source: "user-location",
            paint: {
              "circle-color": "#4285f4",
              "circle-radius": 9,
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 3,
            },
          });

          hasLoaded = true;
          setStatus("ready");
          scheduleStopMarkersUpdate();
        });

        map.on("click", "bus-stop-clusters", (event) => {
          if (!map) {
            return;
          }

          hasUserInteractedRef.current = true;
          map.easeTo({
            center: event.lngLat,
            zoom: Math.min(map.getZoom() + 2, 16),
          });
        });

        map.on("mouseenter", "bus-stop-clusters", () => {
          if (map) {
            map.getCanvas().style.cursor = "pointer";
          }
        });

        map.on("mouseleave", "bus-stop-clusters", () => {
          if (map) {
            map.getCanvas().style.cursor = "";
          }
        });

        map.on("zoomstart", (event) => {
          if (event.originalEvent) {
            hasUserInteractedRef.current = true;
          }
        });

        map.on("dragstart", () => {
          hasUserInteractedRef.current = true;
          currentPropsRef.current.setIsDragging(true);
        });

        map.on("sourcedata", (event) => {
          if (event.sourceId === "bus-stops" && event.isSourceLoaded) {
            scheduleStopMarkersUpdate();
          }
        });

        map.on("move", () => {
          scheduleStopMarkersUpdate();
        });

        map.on("zoomend", () => {
          if (map) {
            currentPropsRef.current.setZoom(map.getZoom());
            scheduleStopMarkersUpdate();
          }
        });

        map.on("moveend", () => {
          scheduleStopMarkersUpdate();
        });

        map.on("error", (event) => {
          if (!hasLoaded) {
            reportError(event.error);
          }
        });
      } catch (error) {
        if (active) {
          reportError(error);
        }
      }
    };

    void initializeMap();

    return () => {
      active = false;
      scheduleStopMarkersUpdateRef.current = null;
      if (markerUpdateFrame !== null) {
        window.cancelAnimationFrame(markerUpdateFrame);
        markerUpdateFrame = null;
      }
      for (const entry of stopMarkers.values()) {
        entry.marker.remove();
      }
      stopMarkers.clear();
      map?.remove();
      if (mapRef.current === map) {
        mapRef.current = null;
        popupClassRef.current = null;
      }
    };
  }, [accessToken]);

  useEffect(() => {
    if (status !== "ready") {
      return;
    }

    const source = mapRef.current?.getSource("bus-stops");
    if (source?.type === "geojson") {
      source.setData(createBusStopFeatureCollection(busStops, null));
    }
    scheduleStopMarkersUpdateRef.current?.();
  }, [busStops, status]);

  useEffect(() => {
    if (status !== "ready") {
      return;
    }

    currentPropsRef.current.selectedStopId = selectedStopId;
    scheduleStopMarkersUpdateRef.current?.();
  }, [selectedStopId, status]);

  useEffect(() => {
    if (status !== "ready") {
      return;
    }

    const source = mapRef.current?.getSource("user-location");
    if (source?.type === "geojson") {
      source.setData(createUserLocationFeatureCollection(userLocation));
    }
  }, [status, userLocation]);

  useEffect(() => {
    const centerTriggerChanged =
      prevCenterTriggerRef.current.status !== status ||
      prevCenterTriggerRef.current.userLocation !== userLocation;
    prevCenterTriggerRef.current = { status, userLocation };
    const map = mapRef.current;
    const locationRequestPending =
      locationRequestId > lastLocationRequestIdRef.current;

    if (
      status !== "ready" ||
      !map ||
      locationRequestPending ||
      !centerTriggerChanged
    ) {
      return;
    }

    const camera = getLocationCameraOptions(
      userLocation,
      "automatic",
      hasUserInteractedRef.current,
    );
    if (camera) {
      map.easeTo(camera);
    }
  }, [locationRequestId, status, userLocation]);

  useEffect(() => {
    const map = mapRef.current;
    if (
      status !== "ready" ||
      !map ||
      locationRequestId <= lastLocationRequestIdRef.current
    ) {
      return;
    }

    const camera = getLocationCameraOptions(
      userLocation,
      "requested",
      hasUserInteractedRef.current,
    );
    if (!camera) {
      return;
    }

    lastLocationRequestIdRef.current = locationRequestId;
    hasUserInteractedRef.current = true;
    map.easeTo(camera);
  }, [locationRequestId, status, userLocation]);

  if (!accessToken) {
    return (
      <section
        aria-label="Mapa interactiu de Mapbox"
        className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-slate-900"
      >
        <output
          aria-label="Configuració del token de Mapbox"
          className="max-w-md rounded-xl bg-white p-6 shadow"
        >
          <span className="block text-lg font-semibold">
            Mapbox needs a public token
          </span>
          <span className="mt-2 block text-sm text-slate-600">
            Add <code>NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code> to{" "}
            <code>.env.local</code>, then restart the dev server.
          </span>
        </output>
      </section>
    );
  }

  return (
    <div className="relative h-full w-full">
      <section
        ref={mapContainerRef}
        aria-label="Mapa interactiu de Mapbox"
        className="h-full w-full"
      />
      {status === "ready" &&
        mapRef.current &&
        popupClassRef.current &&
        classicStop &&
        onCloseClassicStop && (
          <MapboxStopPopup
            key={classicStop.id}
            map={mapRef.current}
            Popup={popupClassRef.current}
            stop={classicStop}
            markerHeight={
              stopMarkersRef.current.get(classicStop.id)?.marker.getElement()
                .offsetHeight ?? 0
            }
            onClose={onCloseClassicStop}
          />
        )}
      {status === "loading" && (
        <output
          aria-live="polite"
          className="absolute bottom-4 left-4 rounded-md bg-white/95 px-3 py-2 text-sm text-slate-700 shadow"
        >
          S'està carregant el mapa…
        </output>
      )}
      {status === "error" && (
        <p
          className="absolute bottom-4 left-4 rounded-md bg-white px-3 py-2 text-sm text-red-700 shadow"
          role="alert"
        >
          No s'ha pogut carregar Mapbox. Comprova el token i els dominis
          autoritzats.
        </p>
      )}
    </div>
  );
}
