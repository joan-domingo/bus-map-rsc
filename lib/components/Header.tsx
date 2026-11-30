"use client";

import Image from "next/image";

interface HeaderProps {
  showOnlyStarred: boolean;
  onToggleStarred: () => void;
  highlightedLineName?: string;
  classicViewToggle?: { enabled: boolean; onToggle: () => void };
}

export function Header({
  showOnlyStarred,
  onToggleStarred,
  highlightedLineName,
  classicViewToggle,
}: HeaderProps) {
  return (
    <header className="absolute inset-x-0 top-0 z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 bg-[#066675]/95 px-2 py-0.5 sm:bg-[#088b9f]/80">
      <div className="relative flex flex-col gap-1 pl-8 sm:pl-10">
        <a href="/">
          <Image
            src="/busIcon.svg"
            alt=""
            width={32}
            height={32}
            className="absolute inset-y-0 left-0 my-auto size-6 sm:size-8"
            aria-hidden
          />
          <h1 className="text-xs leading-tight font-semibold text-white sm:text-sm">
            {highlightedLineName
              ? `QuanTriga.com | Bus ${highlightedLineName.toUpperCase()} temps real`
              : "QuanTriga.com"}
          </h1>
        </a>
        <p className="text-[11px] leading-tight text-white/90">
          Dades de{" "}
          <a
            href="https://www.moventis.es/ca/temps-real"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-white"
          >
            Moventis
          </a>
        </p>
      </div>
      <div className="flex items-center gap-1">
        {classicViewToggle && (
          <button
            aria-pressed={classicViewToggle.enabled}
            className="group flex min-h-11 touch-manipulation items-center whitespace-nowrap"
            onClick={classicViewToggle.onToggle}
            type="button"
          >
            <span className="rounded-lg border border-white/60 px-2 py-1 text-xs font-semibold text-white group-hover:bg-black/15 group-aria-pressed:bg-white group-aria-pressed:text-[#066675]">
              Vista clàssica
            </span>
          </button>
        )}
        <button
          className="flex size-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded text-xl text-white transition-colors hover:bg-white/20"
          aria-label={
            showOnlyStarred
              ? "Mostrar totes les parades"
              : "Mostrar només parades preferides"
          }
          onClick={onToggleStarred}
          type="button"
          title={
            showOnlyStarred
              ? "Mostrar totes les parades"
              : "Mostrar només parades preferides"
          }
        >
          {showOnlyStarred ? "★" : "☆"}
        </button>
      </div>
    </header>
  );
}
