"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Pause, Play, RotateCcw, Sprout } from "lucide-react";

const TOTAL_BUBBLES = 5;

export function HeroPhoneMockup() {
  const prefersReduced = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(1);
  const [isTyping, setIsTyping] = useState(false);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const effectiveCount = prefersReduced ? TOTAL_BUBBLES : visibleCount;
  const showTyping = !prefersReduced && isTyping && effectiveCount < TOTAL_BUBBLES;

  useEffect(() => {
    if (prefersReduced || paused || visibleCount >= TOTAL_BUBBLES) {
      return;
    }

    const typingTimer = window.setTimeout(() => {
      setIsTyping(true);
    }, 350);

    const nextTimer = window.setTimeout(() => {
      setIsTyping(false);
      setVisibleCount((prev) => Math.min(TOTAL_BUBBLES, prev + 1));
    }, 1050);

    return () => {
      window.clearTimeout(typingTimer);
      window.clearTimeout(nextTimer);
    };
  }, [prefersReduced, paused, visibleCount]);

  function handleReplay() {
    setPaused(false);
    setIsTyping(false);
    setVisibleCount(1);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 8).toFixed(2)), // max +/- 4 deg
      ry: Number((x * 8).toFixed(2)),
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="mx-auto w-[88vw] max-w-[360px]"
      style={{ perspective: "1000px" }}
    >
      <div
        aria-label="Animated iPhone chat preview of Freshround"
        className="rounded-[44px] border border-white/10 bg-[#161c1f] p-2.5 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_40px_120px_-30px_rgba(62,227,155,0.45)] transition-transform duration-200 ease-out"
        style={{
          transform: prefersReduced
            ? undefined
            : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Inner iPhone Screen */}
        <div className="overflow-hidden rounded-[36px] border border-[var(--border)] bg-[var(--paper)] text-[var(--ink)]">
          {/* Status bar + Dynamic Island */}
          <div className="flex items-center justify-between px-6 pt-3 pb-2">
            <span className="font-mono text-[11px] font-semibold text-[var(--ink)]">
              9:41
            </span>
            <div
              className="h-5 w-24 rounded-full bg-black"
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] text-[var(--muted)]">
              5G
            </span>
          </div>

          {/* In-phone App Header */}
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <Sprout className="h-4 w-4 text-[var(--sprout)]" aria-hidden="true" />
              <span className="font-heading text-lg leading-none text-[var(--ink)]">
                freshround
              </span>
            </div>

            {!prefersReduced && (
              <button
                type="button"
                onClick={
                  effectiveCount >= TOTAL_BUBBLES
                    ? handleReplay
                    : () => setPaused((p) => !p)
                }
                aria-label={
                  effectiveCount >= TOTAL_BUBBLES
                    ? "Replay chat preview"
                    : paused
                      ? "Play chat preview"
                      : "Pause chat preview"
                }
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 font-mono text-[10px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
              >
                {effectiveCount >= TOTAL_BUBBLES ? (
                  <>
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Replay
                  </>
                ) : paused ? (
                  <>
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Play
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" aria-hidden="true" />
                    Pause
                  </>
                )}
              </button>
            )}
          </div>

          {/* Fixed-height Chat Viewport (0 CLS) */}
          <div className="flex h-[456px] flex-col justify-start gap-2.5 overflow-hidden px-3.5 py-3.5 text-[12.5px] leading-[1.45]">
            {effectiveCount >= 1 && (
              <ChatBubble from="bot" reduced={Boolean(prefersReduced)}>
                🌱 Fresh round: <strong className="font-semibold">Northwind Labs</strong>{" "}
                raised a <span className="font-mono text-[11px]">$4M</span> seed
                yesterday.
              </ChatBubble>
            )}

            {effectiveCount >= 2 && (
              <ChatBubble from="bot" reduced={Boolean(prefersReduced)}>
                <span className="font-semibold text-[var(--sprout)]">You fit:</span>{" "}
                you scaled onboarding at your last startup, and they&apos;re hiring
                their first growth lead.
              </ChatBubble>
            )}

            {effectiveCount >= 3 && (
              <ChatBubble from="bot" reduced={Boolean(prefersReduced)} isCard>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Subject: growth at northwind
                </p>
                <p className="mt-1.5 text-[12px] text-[var(--ink)]">
                  Hi Maya — congrats on the $4M seed. At my last startup I lifted
                  trial-to-paid onboarding 28%, and I&apos;d love to help build
                  Northwind&apos;s growth engine. Open to a 15-min call next week?
                </p>
                <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold">
                  <span className="rounded-full bg-[var(--sprout)] px-2.5 py-1 text-[var(--primary-foreground)]">
                    SEND
                  </span>
                  <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--muted)]">
                    EDIT
                  </span>
                  <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[var(--muted)]">
                    SKIP
                  </span>
                </div>
              </ChatBubble>
            )}

            {effectiveCount >= 4 && (
              <ChatBubble from="user" reduced={Boolean(prefersReduced)}>
                <span className="font-mono text-[11px] font-semibold tracking-wider">
                  SEND
                </span>
              </ChatBubble>
            )}

            {effectiveCount >= 5 && (
              <ChatBubble from="bot" reduced={Boolean(prefersReduced)}>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--sprout)]">
                  Sent from your Gmail
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>{" "}
                I&apos;ll follow up Thursday if they don&apos;t reply.
              </ChatBubble>
            )}

            {showTyping && (
              <div
                aria-hidden="true"
                className="inline-flex w-fit items-center gap-1 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
              >
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted)] [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted)] [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--muted)]" />
              </div>
            )}
          </div>

          {/* Home indicator */}
          <div className="flex justify-center pb-2.5 pt-1">
            <div
              className="h-1 w-28 rounded-full bg-[var(--ink)]/25"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({
  from,
  reduced,
  isCard = false,
  children,
}: {
  from: "bot" | "user";
  reduced: boolean;
  isCard?: boolean;
  children: React.ReactNode;
}) {
  const isUser = from === "user";
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={
        isUser
          ? "ml-auto max-w-[75%] rounded-[18px] rounded-br-[4px] bg-[var(--sprout)] px-3.5 py-2 text-[var(--primary-foreground)]"
          : `mr-auto w-full max-w-[92%] rounded-[18px] rounded-bl-[4px] border ${
              isCard
                ? "border-[var(--sunrise)]/60 bg-[var(--surface)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            } px-3.5 py-2.5 text-[var(--ink)]`
      }
    >
      {children}
    </motion.div>
  );
}
