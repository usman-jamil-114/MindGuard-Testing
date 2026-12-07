"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import type { CaseCounselor, CaseState, ChatMessage, Helpline } from "@/lib/chat/queries";
import { cn } from "@/lib/shared/utils";
import { CrisisBanner } from "./crisis-banner";

interface Props {
  conversationId: string;
  title: string;
  initialMessages: ChatMessage[];
  userId: string;
  /** When the latest medium/high risk message was sent (ms), if within the last 7 days. */
  initialLastRiskAt: number | null;
  /** When the student closed the banner (ms), from the cookie. */
  initialDismissedAt: number | null;
  /** This conversation holds a medium or high risk message (the red dot by its title). */
  initialFlagged: boolean;
  initialCaseState: CaseState;
  initialCounselor: CaseCounselor | null;
  initialHelplines: Helpline[];
  consentOk: boolean;
  initialQuery?: string;
}

type UiMessage = ChatMessage & { key: string };

type Event =
  | { t: "meta"; conversationId: string; risk: string; flagged: boolean; caseState: CaseState; helplines: Helpline[] }
  | { t: "delta"; v: string }
  | { t: "replace"; v: string }
  | { t: "done"; messageId: string; studentMessageId: string; conversationId: string }
  | { t: "helplines"; helplines: Helpline[] }
  | { t: "error"; message: string; helplines?: Helpline[] };

export function ChatThread(props: Props) {
  const t = useTranslations("chat");
  const tc = useTranslations("common");
  const router = useRouter();
  const [messages, setMessages] = useState<UiMessage[]>(() => props.initialMessages.map((m) => ({ ...m, key: m.id })));
  const seq = useRef(0);
  const [lastRiskAt, setLastRiskAt] = useState<number | null>(props.initialLastRiskAt);
  const [dismissedAt, setDismissedAt] = useState<number | null>(props.initialDismissedAt);
  // The banner shows while there is a recent medium/high risk message, until the student closes it.
  // A new medium/high message after that brings it back.
  const flagged = lastRiskAt !== null;
  const [convoFlagged, setConvoFlagged] = useState(props.initialFlagged);
  const closeBanner = useCallback(() => {
    const now = Date.now();
    setDismissedAt(now);
    document.cookie = `mg_cd_${props.userId}=${now}; path=/; max-age=${7 * 86400}; samesite=lax`;
  }, [props.userId]);
  const [caseState, setCaseState] = useState<CaseState>(props.initialCaseState);
  const [counselor, setCounselor] = useState<CaseCounselor | null>(props.initialCounselor);
  // The server refreshes after every message and when a chat opens; follow what it says about the case.
  useEffect(() => {
    setCaseState(props.initialCaseState);
    setCounselor(props.initialCounselor);
  }, [props.initialCaseState, props.initialCounselor]);
  const bannerVisible = (flagged || caseState !== "NONE") && !(dismissedAt !== null && dismissedAt >= (lastRiskAt ?? 0));
  const [helplines, setHelplines] = useState<Helpline[]>(props.initialHelplines);
  const [streaming, setStreaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(props.consentOk ? null : t("consentPaused"));
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true); // follow new text only while the reader is at the bottom
  const lastCount = useRef(props.initialMessages.length);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sentInitial = useRef(false);
  const createdId = useRef<string | null>(null); // set when the first message of a draft ("new") created the conversation

  // Put the cursor in the message box as soon as a chat opens (New chat, or opening a past chat).
  useEffect(() => {
    if (props.consentOk) inputRef.current?.focus();
  }, [props.conversationId, props.consentOk]);

  // Keep the newest message in view. A new message (yours, the "thinking" dots) glides down; text streaming in
  // follows instantly so it never lags behind. If you scroll up to read, it leaves you alone until you send again.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !stickToBottom.current) return;
    const added = messages.length !== lastCount.current;
    lastCount.current = messages.length;
    const id = requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: added ? "smooth" : "auto" }));
    return () => cancelAnimationFrame(id);
  }, [messages, streaming]);

  // First paint of an existing conversation: start at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [props.conversationId]);

  const patchPending = useCallback((fn: (m: UiMessage) => UiMessage) => {
    setMessages((all) => all.map((m) => (m.id === "pending-reply" ? fn(m) : m)));
  }, []);

  const send = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value || streaming || !props.consentOk) return;
      setError(null);
      stickToBottom.current = true; // sending always brings you back to the bottom
      setStreaming(true);
      const now = new Date().toISOString();
      const n = ++seq.current;
      setMessages((all) => [
        ...all,
        { id: "pending-student", key: `local-s-${n}`, sender: "STUDENT", text: value, at: now, risk: null },
        { id: "pending-reply", key: `local-r-${n}`, sender: "ASSISTANT", text: "", at: now, risk: null },
      ]);
      try {
        const res = await fetch(`/api/chat/${createdId.current ?? props.conversationId}/messages`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: value }),
        });
        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string; helplines?: Helpline[] };
          setMessages((all) => all.filter((m) => m.id !== "pending-reply"));
          if (body.helplines?.length) {
            setLastRiskAt(Date.now());
            setHelplines(body.helplines);
          }
          setError(body.error === "consent" ? t("consentPaused") : (body.message ?? body.error ?? t("errorGeneric")));
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value: chunk } = await reader.read();
          if (done) break;
          buffer += decoder.decode(chunk, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const ev = JSON.parse(line) as Event;
            if (ev.t === "meta") {
              if (props.conversationId === "new") createdId.current = ev.conversationId;
              if (ev.risk === "MEDIUM" || ev.risk === "HIGH") {
                setLastRiskAt(Date.now());
                setConvoFlagged(true);
              }
              if (ev.helplines.length) setHelplines(ev.helplines);
              setCaseState(ev.caseState);
            } else if (ev.t === "delta") {
              patchPending((m) => ({ ...m, text: m.text + ev.v }));
            } else if (ev.t === "replace") {
              patchPending((m) => ({ ...m, text: ev.v }));
            } else if (ev.t === "done") {
              if (props.conversationId === "new") createdId.current = ev.conversationId;
              setMessages((all) =>
                all.map((m) => (m.id === "pending-reply" ? { ...m, id: ev.messageId } : m.id === "pending-student" ? { ...m, id: ev.studentMessageId } : m)),
              );
            } else if (ev.t === "helplines") {
              if (ev.helplines.length) {
                setLastRiskAt(Date.now());
                setHelplines(ev.helplines);
              }
            } else if (ev.t === "error") {
              setError(ev.message);
              if (ev.helplines?.length) {
                setLastRiskAt(Date.now());
                setHelplines(ev.helplines);
              }
            }
          }
        }
      } catch {
        setError(t("errorGeneric"));
      } finally {
        setMessages((all) => all.filter((m) => !(m.id === "pending-reply" && !m.text)));
        setStreaming(false);
        if (createdId.current) router.replace(`/chat/${createdId.current}`);
        // The Recents list lives in the layout, which is not re-fetched by a plain navigation, so refresh it
        // (also for a brand-new chat, otherwise it only shows up after a manual reload).
        router.refresh();
        inputRef.current?.focus();
      }
    },
    [patchPending, props.consentOk, props.conversationId, router, streaming, t],
  );

  useEffect(() => {
    if (props.initialQuery && !sentInitial.current && props.initialMessages.length === 0) {
      sentInitial.current = true;
      router.replace(`/chat/${props.conversationId}`);
      void send(props.initialQuery);
    }
  }, [props.initialQuery, props.initialMessages.length, props.conversationId, router, send]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const v = draft;
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "";
    void send(v);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-paper px-5">
        <h1 className="min-w-0 flex-1 truncate whitespace-nowrap! text-h3 text-ink">{props.title}</h1>
        {convoFlagged && <span className="h-2 w-2 shrink-0 rounded-full bg-signal" aria-label="Flagged" />}
      </header>

      {bannerVisible && <CrisisBanner helplines={helplines} caseState={caseState} counselor={counselor} onClose={closeBanner} />}

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-8"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          {messages.length === 0 && !streaming && (
            <div className="flex flex-col items-center py-16 text-center">
              <span className="relative grid place-items-center">
                <span className="relative grid h-16 w-16 place-items-center rounded-[22px] bg-marigold-soft ring-8 ring-marigold-soft/50">
                  <LogoMark size={34} animate bare />
                </span>
              </span>
              <p className="mt-5 max-w-[40ch] text-body leading-relaxed text-ink-soft">{t("noMessages")}</p>
            </div>
          )}
          {messages.map((m) =>
            m.sender === "STUDENT" ? (
              <div key={m.key} className="mg-pop flex justify-end">
                <p dir="auto" className="max-w-[min(85%,720px)] whitespace-pre-wrap rounded-[var(--radius-panel)] rounded-ee-sm bg-brand px-4.5 py-3 text-body leading-relaxed text-brand-ink">
                  {m.text}
                </p>
              </div>
            ) : (
              <div key={m.key} className="mg-pop flex gap-3">
                <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface ring-1 ring-marigold/50">
                  <LogoMark size={22} bare animate={m.id === "pending-reply" && streaming} />
                </span>
                <div className="min-w-0 flex-1">
                  {m.text ? (
                    <p dir="auto" className="max-w-[min(100%,800px)] whitespace-pre-wrap rounded-[var(--radius-panel)] rounded-ss-sm bg-surface px-4.5 py-3 text-body leading-relaxed text-ink">
                      {m.text}
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-2 rounded-[var(--radius-panel)] rounded-ss-sm bg-surface px-4 py-3.5" role="status">
                      <span className="mg-typing flex gap-1" aria-hidden>
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                        <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
                      </span>
                      <span className="sr-only">{t("thinking")}…</span>
                    </p>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      </div>

      <div className="sticky bottom-0 shrink-0 bg-paper px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
        {error && (
          <p role="alert" className="mx-auto mb-2 max-w-5xl rounded-[var(--radius-control)] border border-signal/20 bg-signal-soft px-3.5 py-2.5 text-secondary text-signal">
            {error}
          </p>
        )}
        <form onSubmit={submit} className="mx-auto flex max-w-5xl items-end gap-2 rounded-[var(--radius-panel)] border border-line-strong bg-surface p-2 ps-3 transition-[border-color,box-shadow] focus-within:border-marigold focus-within:ring-1 focus-within:ring-marigold">
          <textarea
            ref={inputRef}
            dir="auto"
            rows={1}
            value={draft}
            disabled={!props.consentOk}
            maxLength={2000}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("placeholderLive")}
            aria-label={t("placeholderLive")}
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-body text-ink placeholder:text-ink-faint focus:outline-none focus-visible:outline-none!"
          />
          <button
            type="submit"
            disabled={streaming || !draft.trim() || !props.consentOk}
            aria-label={t("send")}
            className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marigold text-ink-soft transition-[opacity,transform] active:scale-95 disabled:opacity-30")}
          >
            {streaming ? <LoaderCircle size={18} aria-hidden className="animate-spin" /> : <ArrowUp size={18} aria-hidden />}
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-5xl text-center text-caption text-ink-faint">{tc("aiNotice")}</p>
      </div>
    </div>
  );
}
