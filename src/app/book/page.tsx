"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PageTop, RouteLine, WhatsAppButton } from "@/components/site/parts";
import { AvailabilityService, type MentorWithSlots } from "@/lib/services/availability.service";
import { AppointmentService, DuplicatePhoneError } from "@/lib/services/appointment.service";
import { WEEKDAYS_LONG, formatTime } from "@/lib/types/scheduling";

interface Slot {
  weekday: number;
  start_time: string;
  end_time: string;
  key: string;
}

/** "Available every day", "Available on Tuesday", "Available on Monday and Friday". */
function availableOn(m: MentorWithSlots) {
  const days = [...new Set(m.slots.map((s) => s.weekday))].sort();
  if (!days.length) return "";
  if (days.length === 7) return "Available every day";
  const list = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(days.map((d) => WEEKDAYS_LONG[d]));
  return `Available on ${list}`;
}

function slotsOf(m: MentorWithSlots): Slot[] {
  return m.slots.map((s) => ({
    weekday: s.weekday,
    start_time: s.start_time,
    end_time: s.end_time,
    key: `${s.weekday}-${s.start_time}-${s.end_time}`,
  }));
}

export default function BookPage() {
  const [mentors, setMentors] = useState<MentorWithSlots[]>([]);
  const [loading, setLoading] = useState(true);

  const [mentorId, setMentorId] = useState<string>("any");
  const [slotKey, setSlotKey] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", interest: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    AvailabilityService.listBookableMentors()
      .then(setMentors)
      .catch(() => setMentors([]))
      .finally(() => setLoading(false));
  }, []);

  const selectedMentor = mentors.find((m) => m.id === mentorId) ?? null;

  // Slots to show: chosen mentor's, or the union of everyone's for "any".
  const slots: Slot[] = useMemo(() => {
    if (mentorId === "any") {
      const seen = new Map<string, Slot>();
      mentors.forEach((m) => slotsOf(m).forEach((s) => seen.set(s.key, s)));
      return [...seen.values()].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));
    }
    return selectedMentor ? slotsOf(selectedMentor) : [];
  }, [mentorId, mentors, selectedMentor]);

  const selectedSlot = slots.find((s) => s.key === slotKey) ?? null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Say which field and why. The previous version accepted anything, then the
    // service rejected it and the catch below reported "try again in a moment"
    // — advice that could never work, for a problem it never named.
    if (!form.name.trim()) {
      setError("Please enter your name.");
      return;
    }
    const digits = form.phone.replace(/[^0-9]/g, "");
    if (digits.length < 10) {
      setError("Please enter a valid phone number, like 01712 345678.");
      return;
    }
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError("That email address doesn't look right. Leave it blank if you'd rather not share one.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await AppointmentService.create({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        interest: form.interest.trim() || null,
        preferred_mentor_id: mentorId === "any" ? null : mentorId,
        weekday: selectedSlot?.weekday ?? null,
        slot_start: selectedSlot?.start_time ?? null,
        slot_end: selectedSlot?.end_time ?? null,
      });
      setDone(true);
    } catch (err) {
      if (err instanceof DuplicatePhoneError) {
        setError("This phone number already has a booking with us. We'll be in touch — or call us directly.");
      } else if (err instanceof Error && err.message === "INVALID_PHONE") {
        setError("Please enter a valid phone number, like 01712 345678.");
      } else {
        // Genuinely unexpected. Log it — the generic line below tells the person
        // nothing, so at least leave something behind for whoever investigates.
        console.error("Booking failed:", err);
        setError("We couldn't save that booking. Please try again, or message us on WhatsApp.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    const first = form.name.trim().split(/\s+/)[0];
    return (
      <section className="sx-yellow min-h-[70vh]">
        <div className="sx-wrap sx-top" role="status">
          <h1 className="sx-h1 max-w-[14ch]">You&apos;re booked{first ? `, ${first}` : ""}.</h1>
          <p className="sx-lead mt-7">
            Your request is in. A mentor will message you on WhatsApp shortly to confirm the exact time.
          </p>
          <div className="sx-row mt-8">
            <Link href="/destinations" className="sx-btn">Compare destinations</Link>
            <Link href="/" className="sx-btn sx-btn-o">Back to home</Link>
          </div>
        </div>
      </section>
    );
  }

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [field]: e.target.value });
    if (error) setError(null);
  };

  return (
    <>
      <PageTop
        title="Book your free call."
        lead="Talk to someone who has actually studied in Europe. Honest advice, no pressure, and no account needed."
      >
        <RouteLine
          className="mt-[clamp(40px,4.4vw,62px)]"
          stops={[
            { name: "Choose a mentor", note: "Or let us match you" },
            { name: "Pick a time", note: "45 minutes" },
            { name: "Leave your details", note: "We confirm on WhatsApp" },
          ]}
        />
      </PageTop>

      <form onSubmit={submit} noValidate>
        <div className="sx-wrap sx-sec grid gap-[clamp(56px,6.4vw,92px)]">
          <fieldset className="sx-two sx-step" aria-busy={loading}>
            <legend className="sr-only">Choose your mentor</legend>
            <h2 className="sx-h2">Choose your mentor</h2>
            <div className="sx-rows">
              <MentorOption
                checked={mentorId === "any"}
                onSelect={() => { setMentorId("any"); setSlotKey(null); }}
                name="Any mentor"
                detail="We'll match you to the best fit"
              />
              {mentors.map((m) => (
                <MentorOption
                  key={m.id}
                  checked={mentorId === m.id}
                  onSelect={() => { setMentorId(m.id); setSlotKey(null); }}
                  name={m.full_name}
                  detail={m.title ?? "Mentor"}
                  photo={m.avatar_url}
                  when={availableOn(m)}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="sx-two sx-step">
            <legend className="sr-only">Pick a time</legend>
            <h2 className="sx-h2">Pick a time</h2>
            {loading ? (
              <p className="sx-lead" role="status">Loading times…</p>
            ) : slots.length === 0 ? (
              <p className="sx-lead">There are no set times right now. Leave your details and we&apos;ll arrange one with you.</p>
            ) : (
              <div className="sx-seg content-start">
                <label className="sx-chip">
                  <input type="radio" name="slot" className="sr-only" checked={slotKey === null} onChange={() => setSlotKey(null)} />
                  Any time works
                </label>
                {slots.map((s) => (
                  <label key={s.key} className="sx-chip">
                    <input type="radio" name="slot" className="sr-only" checked={slotKey === s.key} onChange={() => setSlotKey(s.key)} />
                    {WEEKDAYS_LONG[s.weekday]}, {formatTime(s.start_time)}
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <fieldset className="sx-two sx-step">
            <legend className="sr-only">Your details</legend>
            <h2 className="sx-h2">Your details</h2>
            <div>
              <div className="sx-form">
                <label className="sx-field">
                  Full name
                  <input className="sx-input" value={form.name} onChange={set("name")} required autoComplete="name" placeholder="Your name" />
                </label>
                <label className="sx-field">
                  Phone, on WhatsApp
                  <input className="sx-input" type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} required autoComplete="tel" placeholder="01XXXXXXXXX" />
                </label>
                <label className="sx-field">
                  Email, optional
                  <input className="sx-input" type="email" value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" />
                </label>
                <label className="sx-field">
                  What do you want to study? Optional
                  <input className="sx-input" value={form.interest} onChange={set("interest")} placeholder="Master's in Italy" />
                </label>
                {error && <p className="sx-alert sx-full" role="alert">{error}</p>}
                <div className="sx-row sx-full">
                  <button type="submit" className="sx-btn" disabled={submitting}>
                    {submitting ? "Booking…" : "Confirm my free call"}
                  </button>
                  {error && <WhatsAppButton />}
                </div>
              </div>
              <p className="sx-muted mt-[18px]">We&apos;ll confirm your free consultation on WhatsApp.</p>
            </div>
          </fieldset>
        </div>
      </form>
    </>
  );
}

function MentorOption({
  checked, onSelect, name, detail, photo, when,
}: {
  checked: boolean;
  onSelect: () => void;
  name: string;
  detail: string;
  photo?: string | null;
  when?: string;
}) {
  return (
    <label className="sx-pick">
      <input type="radio" name="mentor" className="sr-only" checked={checked} onChange={onSelect} />
      <span className="sx-dot" aria-hidden="true" />
      <span className="flex items-center gap-4">
        {photo && <Image src={photo} alt="" width={56} height={56} className="h-14 w-14 flex-none object-cover" />}
        <span>
          <b className="block text-[23px] leading-tight">{name}</b>
          <span className="sx-muted">{detail}</span>
        </span>
      </span>
      {when && <span className="font-semibold">{when}</span>}
    </label>
  );
}
