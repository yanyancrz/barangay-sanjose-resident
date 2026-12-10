import { useEffect, useRef, useState } from 'react';
import { Inbox, MessageCircle, Search, Send, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApiResource } from '../hooks/useApiResource';
import { api, apiError } from '../services/api';
import { formatDate } from '../components/RequestSummary';
import './HelpService.css';

export default function HelpService({ catalog, onOpenChat }) {
  const guide = useApiResource('/help/guide');
  return <>
    <header className="page-heading"><h1>Help & Support</h1><p>Document requests, pickup instructions, and help from barangay staff.</p></header>
    <div className="help-service-layout">
      <div>
        <section className="panel help-guide">
          <h2>Document request guide</h2>
          {guide.loading && <p role="status">Loading guide…</p>}
          {guide.error && <p role="alert" className="error">{guide.error} <button type="button" className="button secondary" onClick={guide.reload}>Try again</button></p>}
          {guide.data?.topics.map(({ question, answer }) => <details key={question}>
            <summary>{question}</summary><p>{answer}</p>
          </details>)}
          <p><Link to="/requests">Go to My Requests</Link></p>
        </section>
        <section className="panel help-guide">
          <h2>Requirements by document</h2>
          {catalog.map(document => <details key={document.id}>
            <summary>{document.name}</summary>
            <ul>{document.requirements.map(requirement => <li key={requirement}>{requirement}</li>)}</ul>
            <Link to={'/documents/' + document.id}>Open request form</Link>
          </details>)}
        </section>
      </div>
      <aside className="panel help-guide">
        <h2>Need help with a request?</h2>
        <button type="button" className="button primary" onClick={onOpenChat}><MessageCircle size={18} aria-hidden="true"/> Chat with us</button>
      </aside>
    </div>
  </>;
}

export function HelpChat({ open, onOpen, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    if (open && !panel.open) panel.showModal();
    if (!open && panel.open) panel.close();
    if (!open) return;

    const viewport = window.visualViewport;
    function fitViewport() {
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      panel.style.setProperty('--chat-viewport-height', `${height}px`);
      panel.style.setProperty('--chat-viewport-top', `${top}px`);
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);
    window.addEventListener('resize', fitViewport);
    window.addEventListener('orientationchange', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
      window.removeEventListener('resize', fitViewport);
      window.removeEventListener('orientationchange', fitViewport);
    };
  }, [open]);

  return <>
    <button type="button" className="help-chat-launcher" aria-haspopup="dialog" aria-expanded={open} aria-controls="resident-help-chat" onClick={onOpen}>
      <MessageCircle size={23} aria-hidden="true"/>
      <span>Chat With Us</span>
    </button>
    <dialog id="resident-help-chat" ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} className="help-chat-dialog" aria-labelledby="resident-help-chat-title">
      <header className="help-chat-header">
        <span className="help-chat-icon"><MessageCircle size={22} aria-hidden="true"/></span>
        <div><h2 id="resident-help-chat-title">Kabarangay Help</h2><p>Barangay San Jose</p></div>
        <button type="button" className="help-chat-icon-button" aria-label="Close help chat" onClick={onClose} autoFocus><X size={22} aria-hidden="true"/></button>
      </header>
      {open && <HelpChatContent/>}
    </dialog>
  </>;
}

function HelpChatContent() {
  const [talkToStaff, setTalkToStaff] = useState(false);

  if (talkToStaff) return <>
    <h3 className="help-chat-staff-heading" tabIndex={-1} ref={node => node?.focus()}>Chat with barangay staff</h3>
    <HelpThread url="/help/conversation" sendUrl="/help/threads"/>
  </>;

  return <HelpAssistant onTalkToStaff={() => setTalkToStaff(true)}/>;
}

function HelpAssistant({ onTalkToStaff }) {
  const [selectedTopic, setSelectedTopic] = useState(null);
  const guide = useApiResource('/help/guide');
  const answer = useRef(null);
  useEffect(() => {
    if (selectedTopic) answer.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedTopic]);
  return <div className="help-assistant">
    <div className="help-assistant-body">
      <div className="help-message help-message-assistant">
        <strong>Kabarangay Assistant</strong>
        <p>Kumusta! Pumili ng paksa para matulungan kita.</p>
      </div>
      <div ref={answer} role="status" aria-atomic="true">
        {selectedTopic && <>
          <div className="help-message help-message-resident"><p>{selectedTopic.question}</p></div>
          <div className="help-message help-message-assistant"><strong>Kabarangay Assistant</strong><p>{selectedTopic.answer}</p></div>
        </>}
      </div>
      {guide.loading && <p role="status">Loading topics…</p>}
      {guide.error && <p role="alert">Hindi ma-load ang help topics. <button type="button" className="button secondary" onClick={guide.reload}>Try again</button></p>}
      {guide.data?.topics.length > 0 && <div className="help-assistant-topics" role="group" aria-label="Help topics">
        {guide.data.topics.map(topic => (
          <button key={topic.id ?? topic.question} type="button" className="button secondary" aria-pressed={selectedTopic === topic} onClick={() => setSelectedTopic(topic)}>
            {topic.question}
          </button>
        ))}
      </div>}
    </div>
    <div className="help-assistant-actions">
      <p>Kailangan pa ng tulong?</p>
      <button type="button" className="button primary" onClick={onTalkToStaff}>Chat with barangay staff</button>
    </div>
  </div>;
}

export function HelpInbox({ refreshUnread }) {
  const base = '/admin/help/threads';
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const next = search.trim();
    if (next === query) return;
    const timer = setTimeout(() => { setPage(1); setQuery(next); }, 250);
    return () => clearTimeout(timer);
  }, [search, query]);
  const list = useApiResource(base + '?' + new URLSearchParams({ page, q: query }), 15000);
  const inbox = useRef(null);
  const conversation = useRef(null);
  useEffect(() => {
    if (!selected) return;
    function dismissOnOutsideTap(event) {
      if (event.button === 0 && !event.composedPath().includes(inbox.current)) setSelected(null);
    }
    document.addEventListener('pointerdown', dismissOnOutsideTap, true);
    return () => document.removeEventListener('pointerdown', dismissOnOutsideTap, true);
  }, [selected]);

  function openThread(id) {
    setSelected(id);
    if (window.matchMedia('(max-width: 1000px)').matches) {
      conversation.current?.scrollIntoView({ block: 'start' });
    }
  }

  return <div ref={inbox} className="help-staff-layout">
    <section className="panel help-inbox" aria-labelledby="help-inbox-title">
      <header className="help-inbox-heading">
        <div className="help-staff-title"><span className="help-staff-icon"><Inbox size={20} aria-hidden="true"/></span><h2 id="help-inbox-title">Resident concerns</h2></div>
        {list.data?.items.length > 0 && <span className="help-result-count" aria-label={list.data.items.length + ' concerns on this page'}>{list.data.items.length}{list.data.hasMore ? '+' : ''}</span>}
      </header>
      <label className="help-inbox-search" htmlFor="help-resident-search">
        <span className="help-chat-message-label">Search by resident name</span>
        <Search size={17} aria-hidden="true"/>
        <input id="help-resident-search" type="search" placeholder="Search by resident name" maxLength={160} value={search} onChange={event => setSearch(event.target.value)}/>
      </label>
      {list.loading && <p className="help-inbox-feedback" role="status">Loading concerns…</p>}
      {list.error && <p className="help-inbox-feedback error" role="alert">{list.error} <button type="button" className="button secondary" onClick={list.reload}>Try again</button></p>}
      {list.data?.items.length === 0 && <p className="help-inbox-feedback">{query ? 'No residents match that name.' : 'No concerns on this page.'}</p>}
      {!!list.data?.items.length && <ul className="help-thread-list">
        {list.data.items.map(thread => <li key={thread.id}>
          <button type="button" aria-pressed={selected === thread.id} onClick={() => openThread(thread.id)}>
            <ResidentAvatar name={thread.resident}/>
            <span className="help-card-content"><strong>{thread.resident}</strong><span>{thread.subject}</span></span>
            {thread.unread && <span className="help-unread-label">Unread</span>}
          </button>
        </li>)}
      </ul>}
      {(page > 1 || list.data?.hasMore) && <nav className="help-pages" aria-label="Concern pages">
        <button type="button" className="button secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" className="button secondary" disabled={!list.data?.hasMore} onClick={() => setPage(page + 1)}>Next</button>
      </nav>}
    </section>
    <section ref={conversation} className="panel help-staff-conversation" aria-label="Conversation and reply">
      {selected ? <HelpThread key={selected} url={base + '/' + selected} staff refreshList={list.reload} refreshUnread={refreshUnread} onClose={() => setSelected(null)}/>
        : <div className="help-staff-empty">
          <span className="help-staff-icon"><MessageCircle size={28} aria-hidden="true"/></span>
          <div><h2>Open a conversation</h2><p>Select a resident concern to read and reply.</p></div>
        </div>}
    </section>
  </div>;
}

function ResidentAvatar({ name }) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const initials = parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : parts[0]?.slice(0, 1);
  return <span className="help-resident-avatar" aria-hidden="true">{initials?.toUpperCase() || 'R'}</span>;
}


function HelpThread({ url, sendUrl = url, staff = false, refreshList, refreshUnread, onClose }) {
  const chat = !staff;
  const [pendingMessage, setPendingMessage] = useState(null);
  const resource = useApiResource(url, 10000);
  const throughMessageId = resource.data?.messages.findLast(message => message.author === 'resident')?.id;
  const readThroughId = resource.data?.thread?.readThroughId;
  const latestMessageId = resource.data?.messages.at(-1)?.id;
  const messageList = useRef(null);
  const stickToBottom = useRef(true);
  useEffect(() => {
    const list = messageList.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [latestMessageId, pendingMessage]);
  const [markedThrough, setMarkedThrough] = useState(0);
  const [readError, setReadError] = useState('');
  const [readAttempt, setReadAttempt] = useState(0);
  useEffect(() => {
    if (!staff || !throughMessageId || throughMessageId <= Math.max(readThroughId ?? 0, markedThrough)) return;
    let active = true;
    let pending = false;
    async function markVisibleThread() {
      if (document.visibilityState !== 'visible' || pending) return;
      pending = true;
      setReadError('');
      try {
        await api.post(url + '/read', { throughMessageId });
        if (active) {
          setMarkedThrough(throughMessageId);
          refreshList?.();
          refreshUnread?.();
        }
      } catch (error) {
        if (active) setReadError(apiError(error));
      } finally { pending = false; }
    }
    markVisibleThread();
    document.addEventListener('visibilitychange', markVisibleThread);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', markVisibleThread);
    };
  }, [staff, url, throughMessageId, readThroughId, markedThrough, readAttempt, refreshList, refreshUnread]);
  if (resource.loading) return <p className="help-thread-notice" role="status">Loading conversation…</p>;
  if (resource.error) return <p role="alert" className="help-thread-notice error">{resource.error} <button type="button" className="button secondary" onClick={resource.reload}>Try again</button></p>;
  if (!resource.data) return null;
  const { thread, messages } = resource.data;
  const showPending = pendingMessage && !messages.some(message =>
    message.id > pendingMessage.afterId && message.author === 'resident' && message.body === pendingMessage.body);
  return <div className="help-thread">
    {staff && <header className="help-staff-thread-header">
      <ResidentAvatar name={thread.resident}/>
      <div className="help-staff-thread-title"><h3>{thread.resident}</h3><p>{thread.subject}</p></div>
      <button type="button" className="help-chat-icon-button" aria-label="Close conversation" onClick={onClose}><X size={20} aria-hidden="true"/></button>
    </header>}
    {readError && <p className="error" role="alert">{readError} <button type="button" className="button secondary" onClick={() => setReadAttempt(attempt => attempt + 1)}>Retry marking as read</button></p>}
    {chat && !thread && !pendingMessage && <p className="help-chat-welcome">
      I-type ang concern mo. Dito rin makikita ang sagot ng barangay staff.
    </p>}
    <ol className="help-messages" aria-label="Conversation" aria-live={chat ? 'polite' : undefined} ref={messageList} onScroll={event => {
      const list = event.currentTarget;
      stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    }}>
      {messages.map(message => <li key={message.id} className={'help-message help-message-' + message.author}>
        <strong>{message.author === 'staff' ? 'Barangay staff' : ['assistant', 'guide'].includes(message.author) ? 'Kabarangay Assistant' : staff ? thread.resident : 'You'}</strong>
        <p>{message.body}</p><small>{formatDate(message.createdAt)}{!staff && message.author === 'resident' && message.id === readThroughId && ' · Seen by barangay staff'}</small>
      </li>)}
      {showPending && <li className="help-message help-message-resident help-message-pending">
        <p>{pendingMessage.body}</p><small>Sending…</small>
      </li>}
    </ol>
    <MessageForm staff={staff} chat={chat} endpoint={sendUrl} onPending={chat ? body => {
      if (body) stickToBottom.current = true;
      setPendingMessage(body ? { body, afterId: latestMessageId ?? 0 } : null);
    } : undefined} onSent={result => {
      stickToBottom.current = true;
      resource.replaceData(result);
      refreshList?.();
      refreshUnread?.();
    }}/>
  </div>;
}

function MessageForm({ staff = false, chat = false, endpoint, onPending, onSent }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function send(event) {
    event.preventDefault();
    if (busy || !body.trim()) return;
    setBusy(true);
    setError('');
    onPending?.(body.trim());
    try {
      const { data } = await api.post(endpoint, { body }, chat ? { timeout: 30000 } : undefined);
      setBody('');
      onSent(data);
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      onPending?.(null);
      setBusy(false);
    }
  }
  const disabled = busy || !body.trim();
  const sendLabel = staff ? 'Send staff reply' : chat ? 'Send message' : 'Send reply';
  return <form className="help-compose" onSubmit={send} aria-busy={busy}>
    <div className={chat ? 'help-compose-row' : undefined}>
      <label>
        {chat ? <span className="help-chat-message-label">Message</span> : 'Reply'}
        <textarea required rows={chat ? 1 : 4} maxLength={2000} value={chat && busy ? '' : body} disabled={busy}
          placeholder={chat ? 'Type your message…' : 'Write a reply…'} onChange={event => setBody(event.target.value)}/>
      </label>
      {chat && <button className="button primary help-chat-send" type="submit" disabled={disabled} aria-label={sendLabel}><Send size={19} aria-hidden="true"/></button>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {!chat && <button className="button primary" type="submit" disabled={disabled}><Send size={16} aria-hidden="true"/> {busy ? 'Sending…' : sendLabel}</button>}
  </form>;
}
