import assert from "node:assert/strict"
import { test } from "node:test"
import {
  deleteMessage, messageListPath, messageSummaryPath, ownerProfilePath,
  PortfolioRequestError, readMessages, readMessageSummary, readOwnerProfile,
  readPublicProfile, saveProfile, sendContact, updateMessage,
} from "../data/profile-contact-api.ts"

test("Profile Settings loads from the owner API and submits only changed fields", async (t) => {
  const calls = []
  t.mock.method(globalThis, "fetch", async (path, options) => {
    calls.push([path, options])
    return Response.json({ profile: { name: "Original", title: "Engineer" } })
  })
  const profile = await readOwnerProfile(ownerProfilePath, AbortSignal.timeout(500))
  assert.equal(profile.name, "Original")
  await saveProfile({ bio: "Updated biography", image: null })
  assert.equal(calls[0][0], "/api/admin/profile")
  assert.equal(calls[0][1].cache, "no-store")
  assert.equal(calls[1][1].method, "PATCH")
  assert.deepEqual(JSON.parse(calls[1][1].body), { bio: "Updated biography", image: null })
  assert.equal((await readPublicProfile("https://api.example.test")).title, "Engineer")
  assert.equal(calls[2][0], "https://api.example.test/api/profile")
})

test("Contact exposes only confirmed receipt, field validation, and service failure", async (t) => {
  const submission = { name: "Visitor", email: "guest@example.test", subject: "Enquiry", message: "Hello there." }
  const results = [
    Response.json({ received: true }, { status: 201 }),
    Response.json({ fields: { email: "Invalid value." } }, { status: 422 }),
    Response.json({ error: "private-details" }, { status: 503 }),
  ]
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, "/api/contact")
    assert.equal(options.method, "POST")
    assert.deepEqual(JSON.parse(options.body), submission)
    return results.shift()
  })
  assert.deepEqual(await sendContact(submission), { received: true })
  await assert.rejects(sendContact(submission), (error) => error instanceof PortfolioRequestError && error.fields.email === "Invalid value.")
  await assert.rejects(sendContact(submission), (error) => error.status === 503 && !error.message.includes("private-details"))
})

test("Owner inbox builds scoped list and action requests and reports backend dashboard metrics", async (t) => {
  const item = { id: "a".repeat(24), subject: "Enquiry", name: "Visitor", read: false }
  const metrics = { total: 18, unread: 4, recent: [item] }
  t.mock.method(globalThis, "fetch", async (path, options) => {
    if (path === messageSummaryPath) return Response.json(metrics)
    if (options.method === "PATCH") {
      assert.equal(path, `/api/admin/messages/${item.id}`)
      assert.deepEqual(JSON.parse(options.body), { archived: true })
      return Response.json({ message: { ...item, archived: true } })
    }
    if (options.method === "DELETE") return new Response(null, { status: 204 })
    assert.equal(path, "/api/admin/messages?q=+a+%26+b+&status=unread&page=2")
    return Response.json({ items: [item], total: 18, page: 2, limit: 12 })
  })
  const signal = AbortSignal.timeout(500)
  assert.equal((await readMessages(messageListPath(" a & b ", "unread", 2), signal)).page, 2)
  assert.deepEqual(await readMessageSummary(messageSummaryPath, signal), metrics)
  assert.equal((await updateMessage(item.id, { archived: true })).archived, true)
  assert.equal(await deleteMessage(item.id), undefined)
})

test("QR changes send only selected asset references and support clearing one independently", async (t) => {
  const changes = []
  const assetId = "a".repeat(24)
  const whatsappQr = { imageUrl: "https://i.ibb.co/fixture/wa.png", width: 320, height: 240, altText: "WhatsApp contact QR code" }
  t.mock.method(globalThis, "fetch", async (path, options) => {
    if (options.method === "PATCH") {
      assert.equal(path, ownerProfilePath)
      changes.push(JSON.parse(options.body))
    }
    return Response.json({ profile: { whatsappQr, whatsappPhone: "+1 555 010 1234", qqNumber: "000123456" } })
  })
  await saveProfile({ whatsappQr: { assetId }, whatsappPhone: "+1 555 010 1234" })
  await saveProfile({ wechatQr: null })
  assert.deepEqual(changes, [{ whatsappQr: { assetId }, whatsappPhone: "+1 555 010 1234" }, { wechatQr: null }])
  const profile = await readPublicProfile("https://api.example.test")
  assert.deepEqual(profile.whatsappQr, whatsappQr)
  assert.equal(profile.qqNumber, "000123456")
})
