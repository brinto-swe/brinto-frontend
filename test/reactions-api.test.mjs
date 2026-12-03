import assert from "node:assert/strict"
import { test } from "node:test"
import { getReactions } from "../components/blog/reactions-api.ts"

const id = "111111111111111111111111"
const empty = {
  counts: { like: 0, love: 0, helpful: 0 },
  total: 0,
  currentReaction: null,
}
const reacted = {
  counts: { like: 0, love: 1, helpful: 0 },
  total: 1,
  currentReaction: "love",
}
const signal = () => new AbortController().signal

test("fetches confirmed reaction counts and mutates within the same origin", async (t) => {
  const requests = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, `/api/posts/${id}/reactions`)
    assert.equal(options.credentials, "same-origin")
    assert.equal(options.cache, "no-store")
    requests.push([options.method, options.body])
    return Response.json(options.method === "PUT" ? reacted : empty)
  })
  assert.deepEqual(await getReactions(id, { method: "GET" }, signal()), empty)
  assert.deepEqual(
    await getReactions(id, { method: "PUT", type: "love" }, signal()),
    reacted
  )
  assert.deepEqual(
    await getReactions(id, { method: "DELETE" }, signal()),
    empty
  )
  assert.deepEqual(requests, [
    ["GET", undefined],
    ["PUT", '{"type":"love"}'],
    ["DELETE", undefined],
  ])
})

test("a missing visitor cookie is bootstrapped once before retrying a mutation", async (t) => {
  const calls = []
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    calls.push(options.method)
    return calls.length === 1
      ? new Response(null, { status: 428 })
      : Response.json(options.method === "GET" ? empty : reacted)
  })
  assert.deepEqual(
    await getReactions(id, { method: "PUT", type: "love" }, signal()),
    reacted
  )
  assert.deepEqual(calls, ["PUT", "GET", "PUT"])
})

test("rejects invalid article IDs, API failures, and malformed reaction data", async (t) => {
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 503 })
  )
  await assert.rejects(
    getReactions("../admin", { method: "GET" }, signal()),
    /Invalid article ID/
  )
  assert.equal(mock.mock.callCount(), 0)
  await assert.rejects(
    getReactions(id, { method: "GET" }, signal()),
    /unavailable/
  )
  mock.mock.mockImplementation(async () =>
    Response.json({
      counts: { ...empty.counts, helpful: -1 },
      currentReaction: null,
    })
  )
  await assert.rejects(
    getReactions(id, { method: "GET" }, signal()),
    /Invalid reactions response/
  )
  mock.mock.mockImplementation(async () =>
    Response.json({ ...reacted, total: 2 })
  )
  await assert.rejects(
    getReactions(id, { method: "GET" }, signal()),
    /Invalid reactions response/
  )
})
