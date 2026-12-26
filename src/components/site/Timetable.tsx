import Link from "next/link";
import { DESTINATIONS } from "@/lib/site/content";

/** The home page's opening: where, when and how much, before anything else. */
export default function Timetable() {
  return (
    <>
      <table className="sx-table">
        <caption>
          Study destinations from Bangladesh. <span className="sx-free">Underlined in red: tuition can be €0.</span>
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-[21%]">Destination</th>
            <th scope="col" className="w-[21%]">Universities include</th>
            <th scope="col" className="w-[12%]">Intake</th>
            <th scope="col" className="w-[16%]">Tuition a year</th>
            <th scope="col" className="w-[14%]">Living a month</th>
            <th scope="col">Good to know</th>
          </tr>
        </thead>
        <tbody>
          {DESTINATIONS.map((d) => (
            <tr key={d.name}>
              <th scope="row" className="sx-full sx-place">
                <Link href={d.guide ? `/destinations/${d.guide}` : `/destinations#${d.name.toLowerCase()}`}>{d.name}</Link>
              </th>
              <td className="sx-full" data-label="Universities include">{d.universities ?? "Ask us for a shortlist"}</td>
              <td className="font-bold" data-label="Intake">{d.intake}</td>
              <td className="font-bold" data-label="Tuition a year">
                {d.zeroTuition ? <span className="sx-free">{d.tuition}</span> : d.tuition}
              </td>
              <td data-label="Living a month">
                {d.living}
                {d.livingNote && `, ${d.livingNote}`}
              </td>
              <td data-label="Good to know">{d.goodToKnow}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sx-small mt-4 max-w-[75ch]">
        Typical ranges from our country guides. We confirm the exact cost and requirements for your programme before you
        apply.
      </p>
    </>
  );
}
