'use client';

import { useChat } from '@livekit/components-react';
import React, { useEffect, useRef } from 'react';

const COLORS = ['#f94144', '#f3722c', '#f9c74f', '#90be6d', '#43aa8b', '#577590', '#b980f0'];
const COUNT = 90;
const DURATION_MS = 2500;

/** Whether a chat message was posted by the assistant (Jamie), not a person. */
function isFromJamie(from?: { name?: string; identity?: string; attributes?: Record<string, string> }) {
  if (!from) return false;
  if (from.attributes?.tts !== undefined) return true; // the voice agent marks itself with `tts`
  return /^jamie$/i.test(from.name ?? from.identity ?? '');
}

/** Draw one burst of confetti on a throwaway full-screen canvas. */
function burst() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '9999',
  });
  const dpr = window.devicePixelRatio || 1;
  const w = (canvas.width = window.innerWidth * dpr);
  const h = (canvas.height = window.innerHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.appendChild(canvas);

  const pieces = Array.from({ length: COUNT }, () => ({
    x: w / 2,
    y: h * 0.6,
    vx: (Math.random() - 0.5) * 16 * dpr,
    vy: (-Math.random() * 14 - 6) * dpr,
    size: (4 + Math.random() * 6) * dpr,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));

  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, 1 - t / DURATION_MS);
    for (const p of pieces) {
      p.vy += 0.35 * dpr;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (t < DURATION_MS) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Plays confetti once for each new chat message Jamie posts. Renders nothing. */
export function JamieConfetti() {
  const { chatMessages } = useChat();
  const lastSeen = useRef<number | null>(null);

  useEffect(() => {
    // Messages present on first render are history: remember them, don't celebrate.
    if (lastSeen.current === null) {
      lastSeen.current = Math.max(0, ...chatMessages.map((m) => m.timestamp));
      return;
    }
    const fresh = chatMessages.filter((m) => m.timestamp > (lastSeen.current as number));
    if (fresh.length === 0) return;
    lastSeen.current = Math.max(...fresh.map((m) => m.timestamp));
    fresh.filter((m) => isFromJamie(m.from as any)).forEach(() => burst());
  }, [chatMessages]);

  return null;
}
