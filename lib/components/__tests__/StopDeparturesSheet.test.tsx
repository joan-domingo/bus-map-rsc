import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMapStore } from "../../store/useMapStore";
import { useStarredStops } from "../../store/useStarredStops";
import { useStopLineFilters } from "../../store/useStopLineFilters";
import type {
  BusLineStopTimetable,
  BusStop,
  CustomBusLineTimetable,
} from "../../types";
import { StopDeparturesSheet } from "../StopDeparturesSheet";

const stop: BusStop = {
  id: 200071,
  name: "Av. Primavera - Les Fontetes",
  lat: 41.5,
  lon: 2.1,
  buses: ["12", "15"],
  lineId: 12,
  zoneId: 3,
};

const timetable: CustomBusLineTimetable[] = [
  {
    lineId: 12,
    lineName: "A4 - SANT CUGAT DEL VALLÈS - BARCELONA",
    nextBuses: [
      { minutesLeft: "10 min", name: "Barcelona", real: true },
      { minutesLeft: "27 min", name: "Barcelona", real: true },
      { departureTime: "14:56", name: "Sabadell", real: false },
      { departureTime: "15:26", name: "Sabadell", real: false },
      { departureTime: "15:56", name: "Sabadell", real: false },
    ],
  },
];

const originalFetch = globalThis.fetch;

function renderSheet(onClose = mock()) {
  return {
    ...render(<StopDeparturesSheet stop={stop} onClose={onClose} />),
    onClose,
  };
}

describe("StopDeparturesSheet", () => {
  beforeEach(() => {
    useMapStore.setState({
      selectedStopTimetable: timetable,
      selectedStopTimetableIsLoading: false,
      selectedStopTimetableIsLoaded: true,
      selectedStopTimetableError: null,
      selectedStopTimetableUpdatedAt: Date.now(),
    });
    useStarredStops.setState({
      starredStopIdsArray: [],
      showOnlyStarred: false,
    });
    useStopLineFilters.setState({
      selectedLinesByStop: {},
    });
    window.gtag = undefined;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    window.gtag = undefined;
    localStorage.clear();
  });

  it("shows the selected stop and its upcoming live and scheduled arrivals", () => {
    renderSheet();

    expect(
      screen.getByRole("heading", { name: "Av. Primavera - Les Fontetes" }),
    ).toBeVisible();
    expect(screen.getByText("Parada 200071")).toBeVisible();
    expect(screen.getByText("10 min")).toBeVisible();
    expect(screen.getByText("14:56")).toBeVisible();
    expect(screen.getAllByText("En temps real")).toHaveLength(2);
    expect(screen.getAllByText("Horari")).toHaveLength(2);
    expect(screen.getByText(/Actualitzat a/)).toBeVisible();
  });

  it("keeps the arrivals scrollable and the show-all button below them", () => {
    renderSheet();

    const arrivals = screen.getByRole("region", { name: "Properes arribades" });
    const showAllButton = screen.getByRole("button", {
      name: "Veure tots els horaris",
    });

    expect(arrivals).toHaveClass("min-h-0", "overflow-y-auto");
    expect(arrivals).not.toContainElement(showAllButton);
    expect(arrivals.parentElement).toHaveStyle({
      paddingBottom: "calc(3rem + env(safe-area-inset-bottom, 0px))",
    });
  });

  it("expands to show the full timetable", async () => {
    renderSheet();

    expect(screen.queryByText("15:56")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Veure tots els horaris" }),
    );

    expect(screen.getByText("15:56")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Mostra menys" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("closes the sheet from its close button", async () => {
    const { onClose } = renderSheet();

    await userEvent.click(
      screen.getByRole("button", { name: "Tanca els horaris de la parada" }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stars the stop and tracks the action", async () => {
    const gtag = mock();
    window.gtag = gtag;
    renderSheet();

    await userEvent.click(
      screen.getByRole("button", { name: "Afegir als preferits" }),
    );

    expect(useStarredStops.getState().starredStopIdsArray).toEqual([stop.id]);
    expect(gtag.mock.calls[0]).toEqual([
      "event",
      "bus_stop_star",
      {
        stop_id: stop.id,
        stop_name: stop.name,
        action: "star",
        bus_lines: "12,15",
      },
    ]);
  });

  it("refreshes the selected stop's timetable", async () => {
    const response: BusLineStopTimetable[] = [];
    const fetchMock = mock(
      async (_input: RequestInfo | URL) =>
        new Response(JSON.stringify(response), {
          headers: { "Content-Type": "application/json" },
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    renderSheet();

    await userEvent.click(
      screen.getByRole("button", { name: "Actualitza les arribades" }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toContain(
      `/GetTiemposParada/es/${stop.id}/${stop.lineId}/${stop.zoneId}`,
    );
  });

  it("does not show the line filter bar when only one line has departures", () => {
    renderSheet();

    expect(
      screen.queryByRole("group", { name: "Filtra per línia" }),
    ).toBeNull();
  });

  it("filters departures by one or multiple bus lines and resets with Totes", async () => {
    const multiLineTimetable: CustomBusLineTimetable[] = [
      {
        lineId: 12,
        lineName: "A4 - SANT CUGAT DEL VALLÈS - BARCELONA",
        nextBuses: [{ minutesLeft: "5 min", name: "Barcelona", real: true }],
      },
      {
        lineId: 15,
        lineName: "B2 - SABADELL - RIPOLLET",
        nextBuses: [{ minutesLeft: "8 min", name: "Ripollet", real: true }],
      },
      {
        lineId: 53,
        lineName: "C10 - SABADELL - CASTELLAR",
        nextBuses: [{ minutesLeft: "12 min", name: "Castellar", real: true }],
      },
    ];
    useMapStore.setState({ selectedStopTimetable: multiLineTimetable });
    const gtag = mock();
    window.gtag = gtag;

    renderSheet();

    const filterGroup = screen.getByRole("group", { name: "Filtra per línia" });
    expect(filterGroup).toBeVisible();
    expect(screen.getByRole("button", { name: "Totes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Select B2 (line 15)
    await userEvent.click(screen.getByRole("button", { name: "Línia B2" }));
    expect(screen.getByRole("button", { name: "Línia B2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Ripollet")).toBeVisible();
    expect(screen.queryByText("Barcelona")).toBeNull();
    expect(screen.queryByText("Castellar")).toBeNull();

    // Add C10 (line 53) to selection
    await userEvent.click(screen.getByRole("button", { name: "Línia C10" }));
    expect(screen.getByText("Ripollet")).toBeVisible();
    expect(screen.getByText("Castellar")).toBeVisible();
    expect(screen.queryByText("Barcelona")).toBeNull();
    expect(useStopLineFilters.getState().selectedLinesByStop[stop.id]).toEqual([
      "15",
      "53",
    ]);

    // Reset with Totes
    await userEvent.click(screen.getByRole("button", { name: "Totes" }));
    expect(screen.getByText("Barcelona")).toBeVisible();
    expect(screen.getByText("Ripollet")).toBeVisible();
    expect(screen.getByText("Castellar")).toBeVisible();
    expect(
      useStopLineFilters.getState().selectedLinesByStop[stop.id],
    ).toBeUndefined();
    expect(gtag).toHaveBeenCalledWith("event", "bus_stop_line_filter", {
      stop_id: stop.id,
      stop_name: stop.name,
      action: "clear",
      selected_lines: "",
    });
  });

  it("shows a clear-filter empty state when a saved line has no current departures", async () => {
    useStopLineFilters.setState({
      selectedLinesByStop: { [stop.id]: ["15"] },
    });
    renderSheet();

    expect(
      screen.getByText("Cap autobús previst per a les línies seleccionades."),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Veure tots els horaris" }),
    ).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: "Mostra totes les línies" }),
    );

    expect(screen.getByText("10 min")).toBeVisible();
    expect(
      useStopLineFilters.getState().selectedLinesByStop[stop.id],
    ).toBeUndefined();
  });
});
