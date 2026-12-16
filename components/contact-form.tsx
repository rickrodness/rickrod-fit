"use client";

import { useState, type FormEvent } from "react";
import { CONTACT_EMAIL, contactTopics } from "@/content/site";

/**
 * The form does not post anywhere. Phase 2 adds the endpoint.
 * Submit opens the visitor's email client. Without JavaScript, the
 * mailto action on the form still does that, with a rougher body.
 */
export function ContactForm() {
  const [status, setStatus] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const topic = String(data.get("topic") || "").trim();
    const message = String(data.get("message") || "").trim();
    const subject = encodeURIComponent(`[rickrod.fit] ${topic} — ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom ${name}\n${email}`);
    setStatus("Opening your email client. This form does not store the message.");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <form
      action={`mailto:${CONTACT_EMAIL}`}
      method="post"
      encType="text/plain"
      onSubmit={onSubmit}
      className="mt-8 max-w-xl space-y-5"
    >
      <div>
        <label htmlFor="name" className="block text-sm">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          className="mt-2 w-full border border-line bg-surface px-3 py-3 text-base"
        />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-2 w-full border border-line bg-surface px-3 py-3 text-base"
        />
      </div>
      <div>
        <label htmlFor="topic" className="block text-sm">
          Topic
        </label>
        <select
          id="topic"
          name="topic"
          required
          className="mt-2 w-full border border-line bg-surface px-3 py-3 text-base"
          defaultValue={contactTopics[0]}
        >
          {contactTopics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="message" className="block text-sm">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          className="mt-2 w-full border border-line bg-surface px-3 py-3 text-base"
        />
      </div>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center bg-accent px-5 text-sm font-medium text-accent-fg hover:bg-fg hover:text-bg"
      >
        Email this message
      </button>
      <p className="text-sm text-muted" role="status" aria-live="polite">
        {status || "Nothing is sent to a server. The button opens a draft in your email client."}
      </p>
    </form>
  );
}
