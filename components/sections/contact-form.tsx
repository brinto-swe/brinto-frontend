"use client"

import { useRef, useState, type FormEvent } from "react"
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineEnvelope,
  HiOutlinePaperAirplane,
  HiOutlinePencilSquare,
  HiOutlineTag,
  HiOutlineUser,
} from "react-icons/hi2"
import { Button } from "@/components/ui/button"

import { PortfolioRequestError, sendContact } from "@/data/profile-contact-api"

export function ContactForm() {
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>()
  const pending = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = Object.fromEntries(
      ["name", "email", "subject", "message", "website"].map((key) => [
        key,
        String(data.get(key) ?? "").trim(),
      ])
    )
    if (["name", "email", "subject", "message"].some((key) => !values[key])) {
      setFeedback({ error: true, text: "Complete all four fields." })
      return
    }
    pending.current = true
    setSending(true)
    setFeedback(undefined)
    try {
      const result = await sendContact(values)
      if (result.received !== true) throw new Error("Unconfirmed submission")
      form.reset()
      setFeedback({
        error: false,
        text: "Your message was received and saved. Thank you.",
      })
    } catch (cause) {
      const key =
        cause instanceof PortfolioRequestError
          ? Object.keys(cause.fields ?? {})[0]
          : undefined
      const field = {
        name: "name",
        email: "email",
        subject: "subject",
        message: "message",
      }[key ?? ""]
      setFeedback({
        error: true,
        text: field
          ? `Check your ${field} and try again.`
          : cause instanceof PortfolioRequestError
            ? cause.message
            : "We couldn’t confirm your submission. Please try again.",
      })
    } finally {
      pending.current = false
      setSending(false)
    }
  }

  return (
    <form
      className="contact-form portfolio-card"
      method="post"
      action="/api/contact"
      aria-busy={sending}
      onSubmit={submit}
      onInput={() => setFeedback(undefined)}
      aria-describedby="contact-form-note"
    >
      <div className="contact-form-header">
        <span className="icon-tile">
          <HiOutlineChatBubbleLeftRight aria-hidden="true" />
        </span>
        <div>
          <h3>Send a Message</h3>
          <p id="contact-form-note">
            Your message goes to the portfolio inbox.
          </p>
        </div>
      </div>
      <fieldset className="form-fields min-w-0" disabled={sending}>
        <label>
          Your name <span aria-hidden="true">*</span>
          <span className="form-control">
            <HiOutlineUser aria-hidden="true" />
            <input
              name="name"
              autoComplete="name"
              placeholder="Enter your name"
              required
              maxLength={100}
            />
          </span>
        </label>
        <label>
          Your email <span aria-hidden="true">*</span>
          <span className="form-control">
            <HiOutlineEnvelope aria-hidden="true" />
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter your email"
              required
              maxLength={254}
            />
          </span>
        </label>
        <label className="form-wide">
          Subject <span aria-hidden="true">*</span>
          <span className="form-control">
            <HiOutlineTag aria-hidden="true" />
            <input
              name="subject"
              placeholder="Enter the subject"
              required
              maxLength={150}
            />
          </span>
        </label>
        <label className="form-wide">
          Message <span aria-hidden="true">*</span>
          <span className="form-control">
            <HiOutlinePencilSquare aria-hidden="true" />
            <textarea
              name="message"
              placeholder="Write your message here"
              required
              rows={4}
              maxLength={3000}
            />
          </span>
        </label>
        <input
          name="website"
          type="text"
          hidden
          tabIndex={-1}
          autoComplete="off"
        />
      </fieldset>
      <Button
        className="portfolio-button portfolio-button--primary"
        type="submit"
        disabled={sending}
      >
        <HiOutlinePaperAirplane aria-hidden="true" />{" "}
        {sending ? "Sending…" : "Send Message"}
      </Button>
      <div
        className="form-feedback"
        role={feedback?.error ? "alert" : "status"}
      >
        {feedback?.text}
      </div>
    </form>
  )
}
