"use client"

import { useEffect, useRef, useState } from "react"
import {
  HiOutlineHandThumbUp,
  HiOutlineHeart,
  HiOutlineLightBulb,
} from "react-icons/hi2"
import { feedCopy } from "@/data/blog/copy"
import type { Language } from "@/data/blog/schema"
import {
  getReactions,
  reactionTypes,
  type Reactions,
  type ReactionType,
} from "./reactions-api"

const icons = {
  like: HiOutlineHandThumbUp,
  love: HiOutlineHeart,
  helpful: HiOutlineLightBulb,
}
const labels = {
  en: {
    group: "Article reactions",
    like: "Like",
    love: "Love",
    helpful: "Helpful",
    loading: "Loading reactions…",
    empty: "No reactions yet.",
    error: "Reactions are temporarily unavailable.",
    pending: "Saving reaction…",
    mutationError:
      "We couldn’t confirm your reaction. Refresh reactions to try again.",
    saved: "Reaction saved.",
    removed: "Reaction removed.",
  },
  bn: {
    group: "নিবন্ধের প্রতিক্রিয়া",
    like: "পছন্দ",
    love: "ভালোবাসা",
    helpful: "সহায়ক",
    loading: "প্রতিক্রিয়া লোড হচ্ছে…",
    empty: "এখনও কোনো প্রতিক্রিয়া নেই।",
    error: "প্রতিক্রিয়া সাময়িকভাবে পাওয়া যাচ্ছে না।",
    pending: "প্রতিক্রিয়া সেভ হচ্ছে…",
    mutationError:
      "প্রতিক্রিয়া নিশ্চিত করা যায়নি। আবার চেষ্টা করতে প্রতিক্রিয়া রিফ্রেশ করুন।",
    saved: "প্রতিক্রিয়া সেভ হয়েছে।",
    removed: "প্রতিক্রিয়া সরানো হয়েছে।",
  },
}

export function ReactionControls({
  postId,
  language,
}: {
  postId: string
  language: Language
}) {
  const copy = labels[language]
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    attempt: number
    data: Reactions | null
  }>()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<
    "saved" | "removed" | "mutationError" | null
  >(null)
  const mutation = useRef<AbortController | null>(null)
  const current = result?.attempt === attempt ? result : undefined
  const data = current?.data

  useEffect(() => {
    const request = new AbortController()
    void getReactions(postId, { method: "GET" }, request.signal).then(
      (data) => {
        if (!request.signal.aborted) setResult({ attempt, data })
      },
      () => {
        if (!request.signal.aborted) setResult({ attempt, data: null })
      }
    )
    return () => request.abort()
  }, [postId, attempt])

  useEffect(
    () => () => {
      mutation.current?.abort()
    },
    []
  )

  async function react(type: ReactionType) {
    if (!data || mutation.current) return
    const remove = data.currentReaction === type
    const request = new AbortController()
    mutation.current = request
    setPending(true)
    setMessage(null)
    try {
      const next = await getReactions(
        postId,
        remove ? { method: "DELETE" } : { method: "PUT", type },
        request.signal
      )
      if (!request.signal.aborted) {
        setResult({ attempt, data: next })
        setMessage(remove ? "removed" : "saved")
      }
    } catch {
      if (!request.signal.aborted) setMessage("mutationError")
    } finally {
      mutation.current = null
      if (!request.signal.aborted) setPending(false)
    }
  }

  function retry() {
    setMessage(null)
    setAttempt((value) => value + 1)
  }

  return (
    <section className="blog-reactions" aria-label={copy.group}>
      {data ? (
        <>
          <div
            className="blog-reaction-options"
            role="group"
            aria-label={copy.group}
          >
            {reactionTypes.map((type) => {
              const Icon = icons[type]
              const count = data.counts[type].toLocaleString(
                language === "bn" ? "bn-BD" : "en-US"
              )
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={data.currentReaction === type}
                  disabled={pending || message === "mutationError"}
                  onClick={() => react(type)}
                >
                  <Icon aria-hidden="true" /> {copy[type]} <span>{count}</span>
                </button>
              )
            })}
          </div>
          {message === "mutationError" ? (
            <div className="blog-reaction-options">
              <p role="alert">{copy.mutationError}</p>
              <button type="button" onClick={retry}>
                {feedCopy[language].retry}
              </button>
            </div>
          ) : pending || message ? (
            <p role="status">
              {pending ? copy.pending : message && copy[message]}
            </p>
          ) : reactionTypes.every((type) => data.counts[type] === 0) ? (
            <p>{copy.empty}</p>
          ) : null}
        </>
      ) : !current ? (
        <p role="status">{copy.loading}</p>
      ) : (
        <div className="blog-reaction-options">
          <p role="alert">{copy.error}</p>
          <button type="button" onClick={retry}>
            {feedCopy[language].retry}
          </button>
        </div>
      )}
    </section>
  )
}
