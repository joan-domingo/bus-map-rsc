import { afterEach, describe, expect, it, mock } from "bun:test";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CustomBusLineTimetable } from "../../types";
import MarkerTimetable from "../MarkerTimetable";

const mockTimetableData: CustomBusLineTimetable[] = [
  {
    lineId: 12,
    lineName: "A4 - A4-SANT CUGAT DEL VALLÈS - BARCELONA",
    nextBuses: [
      { minutesLeft: "14 min", name: "Barcelona", real: true },
      { departureTime: "14:56", name: "Barcelona", real: false },
    ],
  },
  {
    lineId: 15,
    lineName: "B2 - B2-SABADELL - RIPOLLET",
    nextBuses: [
      { minutesLeft: "6 min", name: "Ripollet pel Taulí", real: true },
    ],
  },
];

function renderTimetable(
  overrides: Partial<Parameters<typeof MarkerTimetable>[0]> = {},
) {
  const props = {
    selectedStopTimetable: mockTimetableData,
    isLoading: false,
    isLoaded: true,
    error: null,
    expanded: true,
    onRetry: mock(),
    ...overrides,
  };

  return { ...render(<MarkerTimetable {...props} />), props };
}

function getClockTimeAfter(minutes: number): string {
  const date = new Date(Date.now() + minutes * 60_000);
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

describe("MarkerTimetable", () => {
  afterEach(() => {
    window.gtag = undefined;
    localStorage.removeItem("bus-stop-view-feedback-v1:classic");
    localStorage.removeItem("bus-stop-view-feedback-v1:sheet");
  });

  it("remembers a response across openings and still allows the other view to be rated", async () => {
    const gtag = mock();
    window.gtag = gtag;
    const classic = renderTimetable({
      expanded: false,
      stopView: { stopId: 7, view: "classic" },
    });
    await userEvent.click(screen.getByRole("button", { name: "Sí" }));
    classic.unmount();

    const reopened = renderTimetable({
      expanded: false,
      stopView: { stopId: 8, view: "classic" },
    });
    expect(screen.queryByRole("button", { name: "Sí" })).toBeNull();
    expect(gtag).toHaveBeenCalledWith("event", "bus_stop_live_arrivals_shown", {
      stop_id: 8,
      stop_view: "classic",
      live_count: 2,
    });
    reopened.unmount();

    renderTimetable({ stopView: { stopId: 8, view: "sheet" } });
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    expect(
      gtag.mock.calls.filter(([, name]) => name === "bus_stop_view_feedback"),
    ).toEqual([
      [
        "event",
        "bus_stop_view_feedback",
        { stop_id: 7, stop_view: "classic", useful: "yes" },
      ],
      [
        "event",
        "bus_stop_view_feedback",
        { stop_id: 8, stop_view: "sheet", useful: "no" },
      ],
    ]);
  });

  it("groups classic arrivals by line, starting with the line due soonest", () => {
    const [a4, b2] = mockTimetableData;
    renderTimetable({
      expanded: false,
      stopView: { stopId: 7, view: "classic" },
      selectedStopTimetable: [
        {
          ...a4,
          nextBuses: [
            ...a4.nextBuses,
            { minutesLeft: "2 min", name: "Barcelona", real: true },
          ],
        },
        b2,
      ],
    });

    const [first, second] = screen.getAllByRole("region", { name: /^Línia / });
    expect(first).toHaveAccessibleName("Línia A4");
    expect(second).toHaveAccessibleName("Línia B2");
    expect(
      within(first)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["Barcelona2 min", "Barcelona14 min"]);
    expect(within(second).getByText("6 min")).toBeVisible();
  });

  it("shows only live arrivals in the classic view and records one answer across refreshes", async () => {
    const gtag = mock();
    window.gtag = gtag;
    const { rerender, props } = renderTimetable({
      expanded: false,
      stopView: { stopId: 7, view: "classic" },
    });

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("6 min")).toBeVisible();
    expect(screen.queryByText("14:56")).toBeNull();
    expect(gtag.mock.calls).toEqual([
      ["event", "bus_stop_view_open", { stop_id: 7, stop_view: "classic" }],
      [
        "event",
        "bus_stop_live_arrivals_shown",
        {
          stop_id: 7,
          stop_view: "classic",
          live_count: 2,
        },
      ],
    ]);

    await userEvent.click(screen.getByRole("button", { name: "Sí" }));
    rerender(<MarkerTimetable {...props} isLoading />);
    rerender(<MarkerTimetable {...props} />);
    expect(screen.queryByRole("button", { name: "Sí" })).toBeNull();
    expect(screen.getByText("Gràcies per la teva opinió.")).toBeVisible();
    expect(gtag.mock.calls.slice(2)).toEqual([
      [
        "event",
        "bus_stop_view_feedback",
        {
          stop_id: 7,
          stop_view: "classic",
          useful: "yes",
        },
      ],
    ]);
  });

  it("allows feedback when there are no live arrivals without reporting any", async () => {
    const gtag = mock();
    window.gtag = gtag;
    renderTimetable({
      expanded: false,
      stopView: { stopId: 7, view: "classic" },
      selectedStopTimetable: [
        {
          lineId: 12,
          lineName: "A4",
          nextBuses: [
            { departureTime: "14:56", name: "Barcelona", real: false },
          ],
        },
      ],
    });

    expect(
      screen.getByText("Cap arribada en temps real disponible."),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    expect(gtag.mock.calls).toEqual([
      ["event", "bus_stop_view_open", { stop_id: 7, stop_view: "classic" }],
      [
        "event",
        "bus_stop_view_feedback",
        {
          stop_id: 7,
          stop_view: "classic",
          useful: "no",
        },
      ],
    ]);
  });

  it("reports live arrivals in the sheet only once they are rendered", () => {
    const gtag = mock();
    window.gtag = gtag;
    const line = mockTimetableData[0];
    const { rerender, props } = renderTimetable({
      expanded: false,
      stopView: { stopId: 7, view: "sheet" },
      selectedStopTimetable: [
        {
          ...line,
          nextBuses: [
            ...Array.from({ length: 4 }, (_, index) => ({
              departureTime: `${index + 1} min`,
              name: "Scheduled",
              real: false as const,
            })),
            { minutesLeft: "14 min", name: "Live", real: true },
          ],
        },
      ],
    });
    expect(screen.queryByText("14 min")).toBeNull();
    expect(gtag).toHaveBeenCalledTimes(1);

    rerender(<MarkerTimetable {...props} expanded />);
    expect(screen.getByText("14 min")).toBeVisible();
    expect(gtag).toHaveBeenLastCalledWith(
      "event",
      "bus_stop_live_arrivals_shown",
      {
        stop_id: 7,
        stop_view: "sheet",
        live_count: 1,
      },
    );
  });
  it("shows a loading status while arrivals are being fetched", () => {
    renderTimetable({ isLoading: true, isLoaded: false });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Carregant properes arribades",
    );
  });

  it("shows an error and retry action when loading fails", async () => {
    const { props } = renderTimetable({
      error: "Network error",
      isLoaded: true,
      selectedStopTimetable: null,
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No s'han pogut carregar les dades",
    );
    await screen.getByRole("button", { name: "Torna-ho a provar" }).click();
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows an empty state when no buses are scheduled", () => {
    renderTimetable({ selectedStopTimetable: [] });

    expect(screen.getByText("Cap autobús previst properament.")).toBeVisible();
  });

  it("shows a filtered empty state with a reset button when active filters match no departures", async () => {
    const onClearFilter = mock();
    renderTimetable({
      selectedStopTimetable: [],
      isFiltered: true,
      onClearFilter,
    });

    expect(
      screen.getByText("Cap autobús previst per a les línies seleccionades."),
    ).toBeVisible();
    await screen
      .getByRole("button", { name: "Mostra totes les línies" })
      .click();
    expect(onClearFilter).toHaveBeenCalledTimes(1);
  });

  it("renders line, direction, ETA, and live-versus-scheduled status", () => {
    renderTimetable();

    expect(
      screen.getByText("A4 - A4-SANT CUGAT DEL VALLÈS - BARCELONA"),
    ).toBeVisible();
    expect(screen.getAllByText("Barcelona")).toHaveLength(2);
    expect(screen.getByText("14 min")).toBeVisible();
    expect(screen.getByText("14:56")).toBeVisible();
    expect(screen.getAllByText("En temps real")).toHaveLength(2);
    expect(screen.getByText("Horari")).toBeVisible();
  });

  it("renders duplicate arrivals without duplicate React keys", () => {
    const originalConsoleError = console.error;
    const errors: unknown[][] = [];
    console.error = (...args: unknown[]) => errors.push(args);

    try {
      renderTimetable({
        selectedStopTimetable: [
          {
            lineId: 12,
            lineName: "A4",
            nextBuses: [
              { minutesLeft: "7 min", name: "Barcelona", real: true },
              { minutesLeft: "7 min", name: "Barcelona", real: true },
            ],
          },
        ],
      });

      expect(screen.getAllByText("Barcelona")).toHaveLength(2);
      expect(
        errors.some(
          ([message]) =>
            typeof message === "string" && message.includes("same key"),
        ),
      ).toBe(false);
    } finally {
      console.error = originalConsoleError;
    }
  });

  it("links known lines and keeps unknown lines as plain text", () => {
    const { rerender } = renderTimetable();

    expect(
      screen
        .getByRole("link", {
          name: /A4 - A4-SANT CUGAT DEL VALLÈS - BARCELONA/,
        })
        .getAttribute("href"),
    ).toBe("/linia/a4");

    rerender(
      <MarkerTimetable
        selectedStopTimetable={[
          {
            lineId: 999999,
            lineName: "ZZ - LÍNIA DESCONEGUDA",
            nextBuses: [{ minutesLeft: "5 min", name: "Enlloc", real: true }],
          },
        ]}
        isLoading={false}
        isLoaded={true}
        error={null}
        expanded={true}
        onRetry={mock()}
      />,
    );

    expect(screen.getByText("ZZ - LÍNIA DESCONEGUDA").tagName).toBe("SPAN");
  });

  it("sorts the collapsed view by arrival time across lines and limits it to four", () => {
    renderTimetable({
      expanded: false,
      selectedStopTimetable: [
        {
          lineId: 12,
          lineName: "A4",
          nextBuses: [
            { minutesLeft: "14 min", name: "Later", real: true },
            {
              departureTime: getClockTimeAfter(8),
              name: "Clock scheduled",
              real: false,
            },
          ],
        },
        {
          lineId: 15,
          lineName: "B2",
          nextBuses: [
            { minutesLeft: "1 min", name: "Soonest", real: true },
            { minutesLeft: "4 min", name: "Second", real: true },
            {
              departureTime: "6 min",
              name: "Relative scheduled",
              real: false,
            },
            { minutesLeft: "12 min", name: "Not shown", real: true },
          ],
        },
      ],
    });

    const visibleDepartures = screen.getAllByRole("listitem");
    expect(visibleDepartures).toHaveLength(4);
    expect(visibleDepartures[0]).toHaveTextContent("Soonest");
    expect(visibleDepartures[1]).toHaveTextContent("Second");
    expect(visibleDepartures[2]).toHaveTextContent(/Relative scheduled/i);
    expect(visibleDepartures[3]).toHaveTextContent(/Clock scheduled/i);
    expect(screen.queryByText("Later")).toBeNull();
    expect(screen.queryByText("Not shown")).toBeNull();
  });

  it("sorts hour-long realtime arrivals in the collapsed view", () => {
    renderTimetable({
      expanded: false,
      selectedStopTimetable: [
        {
          lineId: 12,
          lineName: "A4",
          nextBuses: [
            { minutesLeft: "2 h", name: "Later", real: true },
            { minutesLeft: "1 h 34 min", name: "Middle", real: true },
            { minutesLeft: "58 min", name: "Sooner", real: true },
            { minutesLeft: "1 h 4 min", name: "Closer", real: true },
          ],
        },
      ],
    });

    const visibleDepartures = screen.getAllByRole("listitem");
    expect(visibleDepartures).toHaveLength(4);
    expect(visibleDepartures[0]).toHaveTextContent("Sooner");
    expect(visibleDepartures[1]).toHaveTextContent("Closer");
    expect(visibleDepartures[2]).toHaveTextContent("Middle");
    expect(visibleDepartures[3]).toHaveTextContent("Later");
    expect(screen.getByText("1 h 4 min")).toBeVisible();
    expect(screen.getByText("1 h 34 min")).toBeVisible();
    expect(screen.getByText("2 h")).toBeVisible();
  });

  it("shows short terminal names when collapsed and full destinations when expanded", () => {
    const selectedStopTimetable: CustomBusLineTimetable[] = [
      {
        lineId: 12,
        lineName: "A4 - SANT CUGAT DEL VALLÈS - BARCELONA",
        nextBuses: [
          { minutesLeft: "4 min", name: "Sant Cugat", real: true },
          {
            departureTime: "19:40",
            name: "BARCELONA - SANT CUGAT DEL VALLÈS",
            real: false,
          },
        ],
      },
      {
        lineId: 15,
        lineName: "B2 - SABADELL - RIPOLLET",
        nextBuses: [
          { minutesLeft: "6 min", name: "Sabadell pel Taulí", real: true },
          {
            departureTime: "19:41",
            name: "RIPOLLET - PARC TAULÍ - SABADELL",
            real: false,
          },
        ],
      },
    ];
    const { props, rerender } = renderTimetable({
      expanded: false,
      selectedStopTimetable,
    });

    expect(screen.getAllByText("Sant Cugat")).toHaveLength(2);
    expect(screen.getAllByText("Sabadell")).toHaveLength(2);
    expect(screen.queryByText("BARCELONA - SANT CUGAT DEL VALLÈS")).toBeNull();
    expect(screen.queryByText("RIPOLLET - PARC TAULÍ - SABADELL")).toBeNull();

    rerender(<MarkerTimetable {...props} expanded={true} />);

    expect(screen.getByText("Sant Cugat")).toBeVisible();
    expect(screen.getByText("BARCELONA - SANT CUGAT DEL VALLÈS")).toBeVisible();
    expect(screen.getByText("Sabadell pel Taulí")).toBeVisible();
    expect(screen.getByText("RIPOLLET - PARC TAULÍ - SABADELL")).toBeVisible();
  });

  it("derives the terminal from a scheduled destination when no live bus is available", () => {
    renderTimetable({
      expanded: false,
      selectedStopTimetable: [
        {
          lineId: 12,
          lineName: "A4 - SANT CUGAT DEL VALLÈS - BARCELONA",
          nextBuses: [
            {
              departureTime: "19:40",
              name: "BARCELONA - SANT CUGAT DEL VALLÈS",
              real: false,
            },
          ],
        },
      ],
    });

    expect(screen.getByText("Sant Cugat del Vallès")).toBeVisible();
  });
});
