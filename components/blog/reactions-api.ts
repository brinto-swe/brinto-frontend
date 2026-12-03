export const reactionTypes = ["like", "love", "helpful"] as const
export type ReactionType = (typeof reactionTypes)[number]
export type Reactions = {
  counts: Record<ReactionType, number>
  total: number
  currentReaction: ReactionType | null
}

type ReactionAction =
  { method: "GET" | "DELETE" } | { method: "PUT"; type: ReactionType }

async function send(
  postId: string,
  action: ReactionAction,
  signal: AbortSignal
) {
  if (!/^[a-f0-9]{24}$/.test(postId)) throw new Error("Invalid article ID")
  const payload =
    action.method === "PUT" ? JSON.stringify({ type: action.type }) : undefined
  return fetch(`/api/posts/${postId}/reactions`, {
    method: action.method,
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(payload && { "Content-Type": "application/json" }),
    },
    body: payload,
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  })
}

export async function getReactions(
  postId: string,
  action: ReactionAction,
  signal: AbortSignal
): Promise<Reactions> {
  let response = await send(postId, action, signal)
  if (response.status === 428 && action.method !== "GET") {
    const bootstrap = await send(postId, { method: "GET" }, signal)
    if (!bootstrap.ok) throw new Error("Reactions unavailable")
    response = await send(postId, action, signal)
  }
  if (!response.ok) throw new Error("Reactions unavailable")
  const result = (await response.json()) as Reactions | null
  if (
    !result ||
    !reactionTypes.every(
      (type) =>
        Number.isSafeInteger(result.counts?.[type]) && result.counts[type] >= 0
    ) ||
    !Number.isSafeInteger(result.total) ||
    result.total !==
      result.counts.like + result.counts.love + result.counts.helpful ||
    (result.currentReaction !== null &&
      !reactionTypes.includes(result.currentReaction))
  ) {
    throw new Error("Invalid reactions response")
  }
  return result
}
