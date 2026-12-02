import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import CardView from './CardView'
import ContractDrawer from './ContractDrawer'
import ExplainSelection from './ExplainSelection'
import IntakeCard from './IntakeCard'
import Library from './Library'
import { OpenInLibrary } from './LibraryLink'
import type { LibraryTarget } from './LibraryLink'
import Playbook from './Playbook'
import Review from './Review'
import RichText from './RichText'
import { CAN_EDIT, askNonna, fetchReviewQueue, uploadContract } from './nonnaApi'
import UserSwitch, { ReadOnlyBanner } from './UserSwitch'
import type { Draft, Message } from './nonnaApi'
import './App.css'

export default function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [view, setView] = useState<'chat' | 'library' | 'review' | 'playbook'>('chat')
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [openDraft, setOpenDraft] = useState<Draft | null>(null) // a draft from chat, to open in the Library
  const [jumpTo, setJumpTo] = useState<LibraryTarget | null>(null) // a contract to open in the Library
  const [peek, setPeek] = useState<{ target: LibraryTarget; key: number } | null>(null) // a source tapped in chat
  const [draft, setDraft] = useState('')
  const [waiting, setWaiting] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

     // Scrolling like Claude: when you send a message, it moves to the top of the chat and Nonna's
  // reply appears under it. Nothing moves while she answers, so you read her reply top to bottom.
  const userCount = useRef(0)
  useEffect(() => {
    const count = messages.filter((m) => m.role === 'user').length
    const sent = count > userCount.current
    userCount.current = count
    if (!sent) return
    // Wait a frame so the message box finishes shrinking first, or the scroll gets cancelled
    const frame = requestAnimationFrame(() => {
      const chat = endRef.current?.closest<HTMLElement>('.chat')
      const mine = chat?.querySelectorAll<HTMLElement>('.row-user')
      const latest = mine && mine.length > 0 ? mine[mine.length - 1] : null
      if (!chat || !latest || !latest.parentElement) return
      // Leave exactly enough room under your message for it to reach the top of the chat
      const gap = parseFloat(getComputedStyle(latest.parentElement).rowGap) || 0
      const padding = parseFloat(getComputedStyle(chat).paddingBottom) || 0
      const room = chat.clientHeight - latest.offsetHeight - 24 - gap - padding
      chat.style.setProperty('--reply-room', `${Math.max(room, 0)}px`)
      // Scroll only the chat, never the whole page
      const top = chat.scrollTop + latest.getBoundingClientRect().top - chat.getBoundingClientRect().top - 24
      chat.scrollTo({ top, behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [messages])

  // Grow the message box as you type (up to a limit), and shrink it after sending
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [draft])

    // A source tapped in a chat card: slide the contract in from the right, chat stays put
  function peekContract(target: LibraryTarget) {
    setPeek((current) => ({ target, key: (current?.key ?? 0) + 1 }))
  }

  // From the drawer: open that contract in the Library, at that section
  function openInLibrary(target: LibraryTarget) {
    setPeek(null)
    setJumpTo(target)
    setView('library')
  }

  const closePeek = useCallback(() => setPeek(null), [])

  // How many extracted terms are waiting for review, shown on the Review tab
    function refreshPendingCount() {
      fetchReviewQueue()
        .then((queue) => setPendingCount(queue.length))
        .catch(() => setPendingCount(null))
    }
  
    // Check again whenever you switch views (an upload in chat adds new terms)
    useEffect(() => {
      refreshPendingCount()
    }, [view])

  // Replace Nonna's "thinking" placeholder with her real reply
  function finish(pendingId: string, update: Partial<Message>) {
    setMessages((prev) =>
      prev.map((m) => (m.id === pendingId ? { ...m, ...update, pending: false } : m)),
    )
  }

  async function send() {
    const text = draft.trim()
    if (!text || waiting) return

    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', text }
    const pendingId = crypto.randomUUID()
    const conversation = [...messages, userMessage]

    setMessages([...conversation, { id: pendingId, role: 'nonna', text: '', pending: true }])
    setDraft('')
    setWaiting(true)

    try {
      const reply = await askNonna(conversation)
      finish(pendingId, { text: reply.text, status: reply.status, cards: reply.cards })
    } catch (error) {
      finish(pendingId, {
        text: error instanceof Error ? error.message : "Nonna couldn't answer that.",
      })
    } finally {
      setWaiting(false)
      inputRef.current?.focus()
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same file can be picked again later
    if (!file || waiting) return

    const pendingId = crypto.randomUUID()
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', text: `Uploaded ${file.name}`, attachment: file.name },
      { id: pendingId, role: 'nonna', text: '', pending: true },
    ])
    setWaiting(true)

    try {
      const proposal = await uploadContract(file)
      finish(pendingId, { text: "I read it. Here's what I found:", intake: proposal })
    } catch (error) {
      finish(pendingId, {
        text: error instanceof Error ? error.message : "Nonna couldn't read that file.",
      })
    } finally {
      setWaiting(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send()
  }

  // Enter sends, Shift + Enter makes a new line
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }

  return (
    <div className={peek && view === 'chat' ? 'app has-drawer' : 'app'}>
      <header className="header">
        <h1 className="logo">nonna</h1>
        <div className="header-right">
        <UserSwitch />
        <nav className="views" aria-label="Views">
          <button
            type="button"
            className={view === 'chat' ? 'view-btn view-btn-active' : 'view-btn'}
            aria-current={view === 'chat' ? 'page' : undefined}
            onClick={() => setView('chat')}
          >
            Chat
          </button>
          <button
            type="button"
            className={view === 'library' ? 'view-btn view-btn-active' : 'view-btn'}
            aria-current={view === 'library' ? 'page' : undefined}
            onClick={() => setView('library')}
          >
            Library
          </button>
          {CAN_EDIT && (
            <button
              type="button"
              className={view === 'review' ? 'view-btn view-btn-active' : 'view-btn'}
              aria-current={view === 'review' ? 'page' : undefined}
              onClick={() => setView('review')}
            >
              Review
              {pendingCount ? <span className="view-count">{pendingCount}</span> : null}
            </button>
          )}
          <button
            type="button"
            className={view === 'playbook' ? 'view-btn view-btn-active' : 'view-btn'}
            aria-current={view === 'playbook' ? 'page' : undefined}
            onClick={() => setView('playbook')}
          >
            Playbook
          </button>
        </nav>
        </div>
      </header>
      <ReadOnlyBanner />

      {view === 'library' && (
        <Library
          openDraft={openDraft}
          onDraftOpened={() => setOpenDraft(null)}
          jumpTo={jumpTo}
          onJumped={() => setJumpTo(null)}
        />
      )}
      {view === 'review' && CAN_EDIT && <Review onDecided={refreshPendingCount} />}
      {view === 'playbook' && <Playbook />}
      <OpenInLibrary.Provider value={peekContract}>

      <main className="chat" aria-live="polite" hidden={view !== 'chat'}>
        <div className="thread">
          {messages.length === 0 && (
            <p className="empty">Pull up a chair. Ask nonna anything about your contracts.</p>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="row row-user">
                {m.attachment ? (
                  <div className="bubble file-bubble">
                    <PaperclipIcon />
                    {m.attachment}
                  </div>
                ) : (
                  <div className="bubble">{m.text}</div>
                )}
              </div>
            ) : (
              <div key={m.id} className="row row-nonna">
                {m.pending ? (
                  <p className="thinking">Thinking…</p>
                ) : (
                  <>
                    <div className="nonna-text" data-explain="">
  <RichText text={m.text} />
</div>
                    {m.status && <p className="status">{m.status}</p>}
                    {m.cards?.map((card, i) => (
                      <CardView
                        key={i}
                        card={card}
                        onOpenDraft={(d) => {
                          setOpenDraft(d)
                          setView('library')
                        }}
                      />
                    ))}
                    {m.intake && <IntakeCard proposal={m.intake} />}
                  </>
                )}
              </div>
            ),
          )}

          <div ref={endRef} />
        </div>
      </main>
      </OpenInLibrary.Provider>
      {peek && view === 'chat' && (
        <ContractDrawer key={peek.key} target={peek.target} onClose={closePeek} onOpenInLibrary={openInLibrary} />
      )}

      <div className="composer-wrap" hidden={view !== 'chat'}>
        <form className="composer" onSubmit={handleSubmit}>
          {CAN_EDIT && (
            <>
              <input ref={fileRef} type="file" accept=".pdf,.docx" onChange={handleFile} hidden />
              <button
                type="button"
                className="attach"
                aria-label="Upload a contract"
                title="Upload a contract (PDF or Word)"
                onClick={() => fileRef.current?.click()}
              >
                <PaperclipIcon />
              </button>
            </>
          )}
          <textarea
            ref={inputRef}
            className="composer-input"
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask nonna about a contract"
            aria-label="Message nonna"
          />
          <button type="submit" className="send" aria-label="Send">
            <svg width="22" height="12" viewBox="0 0 22 12" fill="none" aria-hidden="true">
              <path
                d="M1 6h19M15 1l5 5-5 5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </form>
      </div>

      <ExplainSelection />
    </div>
  )
}

function PaperclipIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}