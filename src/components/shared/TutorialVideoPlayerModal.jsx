"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Globe, Loader2, Maximize2, Play, RotateCw, Volume2, VolumeX, X } from "lucide-react";

export const TUTORIAL_VIDEO_SOURCES = {
  en: process.env.NEXT_PUBLIC_TUTORIAL_VIDEO_EN_URL || "/videos/dottnest-tutorial-english.mp4",
  hi: process.env.NEXT_PUBLIC_TUTORIAL_VIDEO_HI_URL || "/videos/dottnest-tutorial-v4.mp4",
};

const TUTORIAL_DOWNLOAD_NAMES = {
  en: "dottnest-tutorial-english.mp4",
  hi: "dottnest-tutorial-hindi.mp4",
};

export default function TutorialVideoPlayerModal({
  open,
  onClose,
  initialLanguage = "en",
}) {
  const [languageOverride, setLanguageOverride] = useState(null);
  const [buffering, setBuffering] = useState(false);
  const [hudText, setHudText] = useState("");
  const [rotated, setRotated] = useState(false);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hudTimerRef = useRef(null);

  const language = languageOverride ?? initialLanguage;
  const isRotated = open && rotated;

  const showHud = useCallback((text) => {
    setHudText(text);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudText(""), 1100);
  }, []);

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      try {
        window.screen?.orientation?.unlock?.();
      } catch {}
    }
  }, [open]);

  const handleClose = useCallback(() => {
    setRotated(false);
    setLanguageOverride(null);
    try {
      window.screen?.orientation?.unlock?.();
    } catch {}
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose?.();
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        try {
          window.screen?.orientation?.unlock?.();
        } catch {}
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [open]);

  const handleToggleRotate = useCallback(async () => {
    if (rotated) {
      setRotated(false);
      try {
        window.screen?.orientation?.unlock?.();
      } catch {}
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      showHud("Portrait");
      return;
    }

    let lockedNative = false;
    try {
      const target = containerRef.current || videoRef.current;
      if (!document.fullscreenElement && target?.requestFullscreen) {
        await target.requestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock("landscape");
        lockedNative = true;
        showHud("Landscape");
      }
    } catch {
      // Native orientation lock is unsupported on iOS Safari / some browsers; fall back to CSS rotation
    }

    if (!lockedNative) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      setRotated(true);
      showHud("Rotated 90°");
    }
  }, [rotated, showHud]);

  const handleLanguageSwitch = useCallback((nextLang) => {
    if (nextLang === language) return;
    const video = videoRef.current;
    const savedTime = video?.currentTime || 0;
    const wasPlaying = video ? !video.paused : true;
    setLanguageOverride(nextLang);
    requestAnimationFrame(() => {
      const el = videoRef.current;
      if (!el) return;
      el.currentTime = savedTime;
      if (wasPlaying) el.play().catch(() => {});
    });
  }, [language]);

  useEffect(() => {
    if (!open) return undefined;

    function onKeyDown(e) {
      const video = videoRef.current;
      const key = e.key;

      // Capture-phase handling so /workspace shortcuts (M, R, G, etc.) never fire while player is open
      if (
        key === " " ||
        key === "k" ||
        key === "K" ||
        key === "ArrowLeft" ||
        key === "ArrowRight" ||
        key === "j" ||
        key === "J" ||
        key === "l" ||
        key === "L" ||
        key === "ArrowUp" ||
        key === "ArrowDown" ||
        key === "m" ||
        key === "M" ||
        key === "f" ||
        key === "F" ||
        key === "Escape"
      ) {
        e.preventDefault();
        e.stopPropagation();
      } else {
        return;
      }

      if (key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          handleClose();
        }
        return;
      }

      if (!video) return;

      if (key === " " || key === "k" || key === "K") {
        if (video.paused) {
          video.play().catch(() => {});
          showHud("Play");
        } else {
          video.pause();
          showHud("Paused");
        }
      } else if (key === "ArrowLeft") {
        video.currentTime = Math.max(0, video.currentTime - 5);
        showHud("-5s");
      } else if (key === "j" || key === "J") {
        video.currentTime = Math.max(0, video.currentTime - 10);
        showHud("-10s");
      } else if (key === "ArrowRight") {
        video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 5);
        showHud("+5s");
      } else if (key === "l" || key === "L") {
        video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 10);
        showHud("+10s");
      } else if (key === "ArrowUp") {
        video.muted = false;
        video.volume = Math.min(1, Number((video.volume + 0.1).toFixed(2)));
        showHud(`Volume ${Math.round(video.volume * 100)}%`);
      } else if (key === "ArrowDown") {
        video.volume = Math.max(0, Number((video.volume - 0.1).toFixed(2)));
        if (video.volume === 0) video.muted = true;
        showHud(`Volume ${Math.round(video.volume * 100)}%`);
      } else if (key === "m" || key === "M") {
        video.muted = !video.muted;
        showHud(video.muted ? "Muted" : `Volume ${Math.round(video.volume * 100)}%`);
      } else if (key === "f" || key === "F") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          (containerRef.current || video).requestFullscreen?.().catch(() => {});
        }
      }
    }

    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [open, handleClose, showHud]);

  if (!open) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[1400] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0B0D11]/95 text-white backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial Video Player"
    >
      {/* Top Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-white/10 px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FB6107] text-white">
            <Play size={13} fill="currentColor" />
          </span>
          <span className="truncate text-xs font-bold text-white sm:text-sm">
            DottNest Tutorial
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 2-Language Switcher */}
          <div
            className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-white/5 p-0.5"
            role="group"
            aria-label="Tutorial language"
          >
            <Globe size={12} className="ml-2 hidden text-white/55 sm:inline" />
            <button
              type="button"
              onClick={() => handleLanguageSwitch("en")}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                language === "en" ? "bg-[#FB6107] !text-white" : "!text-white/75 hover:!text-white"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch("hi")}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                language === "hi" ? "bg-[#FB6107] !text-white" : "!text-white/75 hover:!text-white"
              }`}
            >
              हिन्दी
            </button>
          </div>

          <a
            href={TUTORIAL_VIDEO_SOURCES[language]}
            download={TUTORIAL_DOWNLOAD_NAMES[language]}
            aria-label="Download tutorial video"
            title="Download video"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-semibold !text-white/90 transition hover:bg-white/15 sm:h-9 sm:px-3.5 sm:text-xs"
          >
            <Download size={13} className="text-[#C6F36B]" />
            <span className="hidden sm:inline">Download</span>
          </a>

          <button
            type="button"
            onClick={handleToggleRotate}
            aria-label={isRotated ? "Reset video rotation" : "Rotate video to landscape"}
            title={isRotated ? "Reset rotation" : "Rotate to landscape"}
            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition md:hidden ${
              isRotated
                ? "border-[#FB6107] bg-[#FB6107] !text-white"
                : "border-white/15 bg-white/5 !text-white/90 hover:bg-white/15"
            }`}
          >
            <RotateCw size={13} />
            <span>{isRotated ? "Reset" : "Rotate"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              } else {
                (containerRef.current || videoRef.current)?.requestFullscreen?.().catch(() => {});
              }
            }}
            aria-label="Toggle fullscreen (F)"
            title="Fullscreen (F)"
            className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold !text-white/85 transition hover:bg-white/15 sm:inline-flex"
          >
            <Maximize2 size={13} />
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close video player (Esc)"
            title="Close (Esc)"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-bold !text-white transition hover:bg-white/20 sm:h-9 sm:px-4 sm:text-xs"
          >
            <X size={14} /> Close
          </button>
        </div>
      </div>

      {/* Video Stage */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
        <div
          className={`flex items-center justify-center transition-transform duration-300 ${
            isRotated ? "rotate-90" : "h-full w-full"
          }`}
          style={
            isRotated
              ? {
                  width: "calc(100dvh - 88px)",
                  height: "calc(100vw - 24px)",
                  flexShrink: 0,
                }
              : undefined
          }
        >
          <video
            ref={videoRef}
            src={TUTORIAL_VIDEO_SOURCES[language]}
            poster="/og/dottnest-workspace.jpg"
            controls
            autoPlay
            playsInline
            preload="auto"
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onPlaying={() => setBuffering(false)}
            className={
              isRotated
                ? "h-full w-full rounded-2xl bg-black object-contain shadow-2xl"
                : "h-full max-h-full w-auto max-w-full rounded-2xl bg-black object-contain shadow-2xl"
            }
          >
            Your browser does not support the video tag.
          </video>
        </div>

        {buffering && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#101217]/85 px-4 py-2 text-xs font-semibold text-white shadow-lg">
              <Loader2 size={15} className="animate-spin text-[#FB6107]" /> Loading video…
            </span>
          </div>
        )}

        {hudText && (
          <div className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-[#101217]/90 px-4 py-1.5 font-mono text-xs font-bold text-white shadow-lg">
            {hudText === "Muted" ? (
              <span className="inline-flex items-center gap-1.5">
                <VolumeX size={13} className="text-[#FB6107]" /> Muted
              </span>
            ) : hudText.startsWith("Volume") ? (
              <span className="inline-flex items-center gap-1.5">
                <Volume2 size={13} className="text-[#C6F36B]" /> {hudText}
              </span>
            ) : (
              hudText
            )}
          </div>
        )}
      </div>

      {/* Shortcuts Hint Bar */}
      <div className="hidden shrink-0 items-center justify-center gap-5 border-t border-white/10 bg-[#101217]/80 px-4 py-2 font-mono text-[11px] text-white/55 sm:flex">
        <span><strong className="text-white/85">Space / K</strong> Play</span>
        <span><strong className="text-white/85">← / →</strong> ±5s</span>
        <span><strong className="text-white/85">J / L</strong> ±10s</span>
        <span><strong className="text-white/85">↑ / ↓</strong> Volume</span>
        <span><strong className="text-white/85">M</strong> Mute</span>
        <span><strong className="text-white/85">F</strong> Fullscreen</span>
        <span><strong className="text-white/85">Esc</strong> Close</span>
      </div>
    </div>
  );
}
