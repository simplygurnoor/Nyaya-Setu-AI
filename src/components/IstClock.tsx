import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface IstClockProps {
  compact?: boolean;
}

export function formatCurrentIst(): string {
  const now = new Date();
  const datePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);
  const timePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);
  return `${datePart} · ${timePart} IST`;
}

export const IstClock: React.FC<IstClockProps> = ({ compact = false }) => {
  const [istText, setIstText] = useState<string>(() => formatCurrentIst());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    const startTs = Date.now();
    const timer = window.setInterval(() => {
      setIstText(formatCurrentIst());
      setElapsedSeconds(Math.floor((Date.now() - startTs) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const secs = String(elapsedSeconds % 60).padStart(2, "0");

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-slate-600 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>{istText}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-200 whitespace-nowrap shrink-0">
      <span className="inline-flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>{istText}</span>
      </span>
      <span className="text-slate-500" aria-hidden="true">
        ·
      </span>
      <span className="text-slate-300">
        Session {mins}:{secs}
      </span>
    </div>
  );
};
