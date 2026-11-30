import { useStarredStops } from "../store/useStarredStops";
import type { BusStop } from "../types";
import { trackEvent } from "../utils/analytics";

interface Props {
  stop: BusStop;
  className: string;
}

export function StopFavoriteButton({ stop, className }: Props) {
  const starred = useStarredStops((state) =>
    state.starredStopIdsArray.includes(stop.id),
  );
  const toggleStar = useStarredStops((state) => state.toggleStar);
  const label = starred ? "Eliminar dels preferits" : "Afegir als preferits";

  const handleClick = () => {
    toggleStar(stop.id);
    trackEvent("bus_stop_star", {
      stop_id: stop.id,
      stop_name: stop.name,
      action: starred ? "unstar" : "star",
      bus_lines: stop.buses.join(","),
    });
  };

  return (
    <button
      aria-label={label}
      className={className}
      onClick={handleClick}
      title={label}
      type="button"
    >
      {starred ? "★" : "☆"}
    </button>
  );
}
