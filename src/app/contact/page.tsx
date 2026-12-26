"use client";

import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { CONTACT } from "@/lib/site/content";

type Status = "idle" | "submitting" | "success" | "error";

const faqs = [
  { q: "How soon should I start my application?", a: "Start at least 6 to 8 months before your intended intake. That leaves time for documents, applications and the visa without last-minute stress." },
  { q: "Do I need to know the local language?", a: "Many European universities offer programmes entirely in English, so it's not required. Learning some of the local language will still help you." },
  { q: "What are the real costs involved?", a: "They vary by country and university. We map out every fee so there are no surprises, and you pay each one directly." },
  { q: "Can I work while studying?", a: "Yes. Most European countries let international students work part-time, typically around 20 hours a week." },
];

const channels = [
  { label: "WhatsApp", value: "Chat with a mentor", href: CONTACT.whatsapp },
  { label: "Phone", value: CONTACT.phone, href: CONTACT.phoneHref },
  { label: "Email", value: CONTACT.email, href: CONTACT.emailHref },
  { label: "Office hours", value: CONTACT.hours },
];

const countries = ["Italy", "Germany", "Lithuania", "Poland", "Hungary", "Denmark", "Other"];

function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("submitting");
    try {
      await db.messages.create({
        name: data.get("name") as string,
        email: data.get("email") as string,
        phone: (data.get("phone") as string) || null,
        destination: (data.get("destination") as string) || null,
        message: data.get("message") as string,
        status: "unread",
        replied_at: null,
      });
      setStatus("success");
      form.reset();
    } catch (err) {
      console.error("Error sending message:", err);
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div role="status">
        <h2 className="sx-h3">Message received</h2>
        <p className="mt-4">
          Thank you. A mentor will reply within one working day. For anything urgent, message us on WhatsApp.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="sx-btn sx-btn-o mt-6">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="mb-6 text-[clamp(28px,2.6vw,37px)] font-extrabold leading-none tracking-[-.03em] [font-stretch:125%]">
        Send us a message
      </h2>
      <div className="sx-form">
        <label className="sx-field">
          Full name
          <input className="sx-input" name="name" required autoComplete="name" placeholder="Your name" />
        </label>
        <label className="sx-field">
          Email
          <input className="sx-input" type="email" name="email" required autoComplete="email" placeholder="you@email.com" />
        </label>
        <label className="sx-field">
          Phone, optional
          <input className="sx-input" type="tel" name="phone" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" />
        </label>
        <label className="sx-field">
          Preferred destination
          <select className="sx-input" name="destination" defaultValue="">
            <option value="">Select a country</option>
            {countries.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="sx-field sx-full">
          Your message
          <textarea className="sx-input" name="message" required placeholder="Tell us about your academic background and goals" />
        </label>
        {status === "error" && (
          <p className="sx-alert sx-full" role="alert">
            Your message didn&apos;t send. Please try again, or reach us on WhatsApp.
          </p>
        )}
        <div className="sx-row sx-full">
          <button type="submit" className="sx-btn" disabled={status === "submitting"}>
            {status === "submitting" ? "Sending…" : "Send message"}
          </button>
        </div>
      </div>
      <p className="sx-small mt-5">
        A mentor replies within one working day. Want a time instead?{" "}
        <Link href="/book" className="sx-link">Book a free 45-minute call</Link>.
      </p>
    </form>
  );
}

export default function ContactPage() {
  return (
    <>
      <section className="sx-yellow">
        <div className="sx-wrap sx-top">
          <div className="sx-two">
            <div>
              <h1 className="sx-h1-side">Talk to someone who&apos;s been there.</h1>
              <p className="sx-lead mt-[26px]">
                No pressure and no obligation, just honest guidance from people who&apos;ve done it.
              </p>
              <dl className="mt-9 border-b-2 border-ink">
                {channels.map((c) => (
                  <div key={c.label} className="sx-rule grid gap-x-3 py-[15px] min-[420px]:grid-cols-[104px_minmax(0,1fr)]">
                    <dt>{c.label}</dt>
                    <dd className="font-bold">
                      {c.href ? (
                        <a
                          href={c.href}
                          className="hover:underline hover:underline-offset-4"
                          {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        >
                          {c.value}
                        </a>
                      ) : (
                        c.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="sx-panel self-start">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="sx-wrap sx-sec">
          <h2 className="sx-h2 mb-[clamp(28px,3.4vw,48px)]">Questions, answered honestly</h2>
          <div className="sx-rows">
            {faqs.map((f) => (
              <div key={f.q} className="sx-q !items-start">
                <h3 className="sx-h3 sx-q-h">{f.q}</h3>
                <p className="max-w-[52ch] text-[19px]">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
