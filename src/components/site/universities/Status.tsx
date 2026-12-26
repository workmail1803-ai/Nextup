import type { BoardStatus } from "@/lib/admissions/board";
import { daysBetween, longDate, type Status } from "@/lib/admissions/types";

const inDays = (n: number) => (n <= 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

export function statusText(status: Status | BoardStatus, opens: string | null, closes: string | null, today: string, watched = false): string {
  switch (status) {
    case "open": {
      const left = closes ? daysBetween(today, closes) : null;
      return left !== null && left <= 21 ? `Closes ${inDays(left)}` : "Open now";
    }
    case "soon": {
      const until = opens ? daysBetween(today, opens) : 0;
      return until <= 21 ? `Opens ${inDays(until)}` : `Opens ${longDate(opens!)}`;
    }
    case "barred":
      return "Not open to Bangladesh";
    case "closed":
      return closes ? `Closed ${longDate(closes)}` : "Closed";
    default:
      return watched ? "No open intake yet" : "Dates not confirmed yet";
  }
}

/** One flap of the departure board. */
export default function StatusFlap({ status, opens, closes, today, watched }: { status: Status | BoardStatus; opens: string | null; closes: string | null; today: string; watched?: boolean }) {
  return (
    <span className="sx-status" data-status={status}>
      {statusText(status, opens, closes, today, watched)}
    </span>
  );
}
