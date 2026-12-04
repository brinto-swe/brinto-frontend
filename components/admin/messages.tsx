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
import { Badge, Button, Confirm, Empty, Heading, Modal, RowActions } from "./ui"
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
      <Modal
        open={!!selected}
        onClose={() => select(null)}
        title={selected?.subject ?? "Message"}
        description={
          selected
            ? `From ${selected.name} · ${new Date(selected.createdAt).toLocaleString()}`
            : "Contact message"
        }
      >
        {detail.loading && <p role="status">Loading message…</p>}
        {detail.error && (
          <p role="alert">
            {detail.error.message}{" "}
            <Button variant="outline" onClick={detail.retry}>
              Retry
            </Button>
          </p>
        )}
        {active && (
          <>
            <dl className="admin-detail">
              <div>
                <dt>Email</dt>
                <dd className="[overflow-wrap:anywhere]">{active.email}</dd>
              </div>
              <div>
                <dt>Message</dt>
                <dd className="[overflow-wrap:anywhere] whitespace-pre-wrap">
                  {active.message}
                </dd>
              </div>
            </dl>
            <div className="admin-actions end">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => mark(active)}
              >
                {active.read ? "Mark as unread" : "Mark as read"}
              </Button>
            </div>
          </>
        )}
      </Modal>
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
