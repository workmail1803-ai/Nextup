// Runs every hour on Vercel (see vercel.json) and re-reads the official sources
// that have waited longest, so each one is checked about once a day. Vercel keeps
// this route private. Calling it early does nothing: only sources that are due run.

import { handleSchedule } from "@vercel/schedules";
import { runDue } from "@/lib/admissions/run";
import { publishDates, serviceDb } from "@/lib/admissions/server";

export const maxDuration = 300;

export const POST = handleSchedule(async () => {
  const { checked, problems, waiting } = await runDue(serviceDb(), 280_000);
  if (checked) publishDates();
  console.log(`Application dates: ${checked} checked, ${waiting} still waiting, ${problems.length} problems.`, problems);
});
