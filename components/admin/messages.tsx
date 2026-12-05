"use client"

import { useRef, useState } from "react"
import {
  Archive,
  ArchiveRestore,
  Eye,
  Mail,
  MailOpen,
  Search,
  Trash2,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  deleteMessage,
  messageListPath,
  messagePath,
  readMessage,
  readMessages,
  updateMessage,
  type MessageItem,
} from "@/data/profile-contact-api"
import { Badge, Button, Confirm, Empty, Heading, RowActions } from "./ui"
import { useInboxAndProfile } from "./inbox-profile-context"

export function Messages({ find }: { find: string }) {
  const [query, setQuery] = useState(find.slice(0, 100))
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)
  const [selected, select] = useState<MessageItem | null>(null)
  const [remove, setRemove] = useState<MessageItem | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const { inbox } = useInboxAndProfile()
  const list = useProjectQuery(
    messageListPath(query, status, page),
    readMessages,
    200
  )
  const detail = useProjectQuery(
    selected ? messagePath(selected.id) : null,
    readMessage
  )
  const active = detail.data
  const items = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const current = list.data?.page ?? page
  const pages = Math.max(1, Math.ceil(total / (list.data?.limit ?? 12)))

  async function mutate(
    action: () => Promise<unknown>,
    success: string,
    after?: () => void
  ) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      await action()
      after?.()
      inbox.retry()
      list.retry()
      detail.retry()
      toast.success(success)
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "The message could not be updated."
      )
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function mark(item: MessageItem) {
    void mutate(
      () => updateMessage(item.id, { read: !item.read }),
      item.read ? "Marked unread." : "Marked read."
    )
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Messages"
        description="Review and organize enquiries received through your public contact form."
      />
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search messages"
            placeholder="Search messages…"
            value={query}
            maxLength={100}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          aria-label="Filter messages"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">Inbox</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="archived">Archived</option>
        </select>
        {inbox.data && <Badge tone="blue">{inbox.data.unread} unread</Badge>}
      </div>
      <div className="admin-card">
        {list.loading ? (
          <Empty title="Loading messages…" />
        ) : list.error ? (
          <div role="alert">
            <Empty
              title="Messages are unavailable"
              detail="Try loading your inbox again."
            />
            <Button variant="outline" onClick={list.retry}>
              Retry
            </Button>
          </div>
        ) : items.length ? (
          <div
            className="admin-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Messages table"
          >
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Sender</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Received</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <span className="admin-name">
                        <span className="admin-metric-icon blue">
                          {item.name.slice(0, 1)}
                        </span>
                        <span>
                          {item.name}
                          <small>{item.email}</small>
                        </span>
                      </span>
                    </th>
                    <td>
                      <strong>{item.subject}</strong>
                    </td>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td>
                      <Badge tone={item.read ? "neutral" : "blue"}>
                        {item.read ? "Read" : "Unread"}
                      </Badge>
                    </td>
                    <td>
                      <RowActions
                        label={item.subject}
                        actions={[
                          { name: "View", icon: Eye, run: () => select(item) },
                          {
                            name: item.read ? "Mark unread" : "Mark read",
                            icon: item.read ? Mail : MailOpen,
                            run: () => mark(item),
                          },
                          {
                            name: item.archived ? "Unarchive" : "Archive",
                            icon: item.archived ? ArchiveRestore : Archive,
                            run: () =>
                              void mutate(
                                () =>
                                  updateMessage(item.id, {
                                    archived: !item.archived,
                                  }),
                                item.archived
                                  ? "Message restored to inbox."
                                  : "Message archived."
                              ),
                          },
                          {
                            name: "Delete",
                            icon: Trash2,
                            danger: true,
                            run: () => setRemove(item),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title={
              query || status ? "No matching messages" : "Your inbox is empty"
            }
            detail={
              query || status
                ? "Try another search or filter."
                : "New contact form submissions will appear here."
            }
          />
        )}
      </div>
      {pages > 1 && (
        <nav className="admin-actions end" aria-label="Messages pages">
          <Button
            variant="outline"
            disabled={current === 1 || list.loading}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </Button>
          <span>
            Page {current} of {pages}
          </span>
          <Button
            variant="outline"
            disabled={current === pages || list.loading}
            onClick={() => setPage(current + 1)}
          >
            Next
          </Button>
        </nav>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) select(null)
        }}
      >
        <DialogContent className="admin-surface flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden bg-white p-0 shadow-xl motion-reduce:animate-none sm:max-w-3xl">
          <header className="shrink-0 border-b border-slate-200 px-5 py-4 sm:px-7 sm:py-5">
            <DialogTitle className="pr-9 text-lg font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
              {selected?.subject ?? "Message"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Contact form message
            </DialogDescription>
            {selected && (
              <div className="mt-4 flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-50 font-semibold text-blue-700"
                >
                  {Array.from(selected.name.trim())[0]?.toLocaleUpperCase() || (
                    <Mail size={17} />
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="font-semibold">{selected.name}</p>
                    <p className="text-sm text-slate-600">{selected.email}</p>
                  </div>
                  <time
                    className="text-xs text-slate-600 sm:shrink-0 sm:pt-1"
                    dateTime={selected.createdAt}
                  >
                    {new Date(selected.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </div>
              </div>
            )}
          </header>
          <div
            className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 sm:px-7 sm:py-6"
            role="region"
            aria-label="Message body"
            tabIndex={0}
          >
            {detail.loading && (
              <p className="text-slate-600" role="status">
                Loading message…
              </p>
            )}
            {detail.error && (
              <div className="space-y-3" role="alert">
                <p>{detail.error.message}</p>
                <Button variant="outline" onClick={detail.retry}>
                  Retry
                </Button>
              </div>
            )}
            {active && (
              <p className="min-h-16 text-[0.9375rem] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
                {active.message}
              </p>
            )}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-7">
            {selected && (
              <div className="flex flex-wrap gap-2">
                {(active?.archived ?? selected.archived) && (
                  <Badge tone="neutral">Archived</Badge>
                )}
                {(active?.read ?? selected.read) ? (
                  <Badge tone="neutral">Read</Badge>
                ) : (
                  <Badge tone="blue">Unread</Badge>
                )}
              </div>
            )}
            <Button
              className="ml-auto"
              variant="outline"
              disabled={busy || !active}
              onClick={() => {
                if (active) mark(active)
              }}
            >
              {(active?.read ?? selected?.read) ? (
                <Mail size={16} />
              ) : (
                <MailOpen size={16} />
              )}
              {(active?.read ?? selected?.read)
                ? "Mark as unread"
                : "Mark as read"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
      <Confirm
        open={!!remove}
        onClose={() => {
          if (!busy) setRemove(null)
        }}
        title="Delete message?"
        pending={busy}
        description={`“${remove?.subject ?? ""}” will be permanently deleted.`}
        onConfirm={() => {
          if (remove)
            void mutate(
              () => deleteMessage(remove.id),
              "Message deleted.",
              () => setRemove(null)
            )
        }}
      />
    </div>
  )
}
