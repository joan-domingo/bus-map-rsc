import { useEffect, useRef, useState } from "react";
import type { StopView } from "../store/stopView";
import { trackEvent } from "../utils/analytics";

interface Props {
  stopId: number;
  view: StopView;
  liveCount: number;
  showPrompt: boolean;
}

export function StopArrivalFeedback({
  stopId,
  view,
  liveCount,
  showPrompt,
}: Props) {
  const opened = useRef(false);
  const showedLive = useRef(false);
  const [prompt, setPrompt] = useState<"hidden" | "ready" | "answered">(
    "hidden",
  );
  const storageKey = `bus-stop-view-feedback-v1:${view}`;

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey) === null) setPrompt("ready");
    } catch (error) {
      console.warn("Could not read the bus stop feedback preference:", error);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      trackEvent("bus_stop_view_open", { stop_id: stopId, stop_view: view });
    }
    if (liveCount > 0 && !showedLive.current) {
      showedLive.current = true;
      trackEvent("bus_stop_live_arrivals_shown", {
        stop_id: stopId,
        stop_view: view,
        live_count: liveCount,
      });
    }
  }, [liveCount, stopId, view]);

  const answer = (useful: boolean) => {
    try {
      if (localStorage.getItem(storageKey) !== null) {
        setPrompt("hidden");
        return;
      }
      localStorage.setItem(storageKey, "answered");
    } catch (error) {
      console.warn("Could not save the bus stop feedback preference:", error);
      setPrompt("hidden");
      return;
    }
    setPrompt("answered");
    trackEvent("bus_stop_view_feedback", {
      stop_id: stopId,
      stop_view: view,
      useful: useful ? "yes" : "no",
    });
  };

  if (!showPrompt || prompt === "hidden") return null;

  if (prompt === "answered") {
    return (
      <output className="block p-2 text-sm text-gray-700">
        Gràcies per la teva opinió.
      </output>
    );
  }

  return (
    <fieldset className="p-2 text-sm text-gray-700">
      <legend className="px-2 pt-2">
        Ha estat fàcil trobar el teu proper bus?
      </legend>
      <div className="flex gap-2">
        <button
          className="min-h-11 min-w-11 rounded-lg border border-gray-300 bg-white font-semibold hover:bg-gray-100"
          onClick={() => answer(true)}
          type="button"
        >
          Sí
        </button>
        <button
          className="min-h-11 min-w-11 rounded-lg border border-gray-300 bg-white font-semibold hover:bg-gray-100"
          onClick={() => answer(false)}
          type="button"
        >
          No
        </button>
      </div>
    </fieldset>
  );
}
