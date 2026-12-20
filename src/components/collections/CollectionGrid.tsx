"use client";
import Link from "next/link";
import { useState } from "react";
import { Arrow } from "@/components/Arrow";
import type { Room } from "@/lib/collections";
import type { CollectionCard } from "@/lib/collections.server";

type T = { all: string; rooms: Record<Room, string>; from: string; view: string; count: string };

export function CollectionGrid({ lang, cards, rooms, t, price }: { lang: string; cards: CollectionCard[]; rooms: Room[]; t: T; price: Record<string, string> }) {
  const [room, setRoom] = useState<Room | null>(null);
  const shown = room ? cards.filter((c) => c.room === room) : cards;
  return (
    <>
      <div className="mt-8 flex items-center gap-4 sm:mt-10">
        <div className="no-scrollbar -mx-5 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>button]:shrink-0" role="group">
          <button type="button" aria-pressed={!room} onClick={() => setRoom(null)} className="chip press">{t.all}</button>
          {rooms.map((r) => (
            <button key={r} type="button" aria-pressed={room === r} onClick={() => setRoom(r)} className="chip press">{t.rooms[r]}</button>
          ))}
        </div>
        <span className="tnum shrink-0 text-sm text-muted max-sm:hidden" aria-live="polite">{t.count.replace("{n}", String(shown.length))}</span>
      </div>
      <ul key={room ?? "all"} className="swap-in mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {shown.map((c, i) => (
          <li key={c.id} className="card-link press group relative flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-white">
            <div className="relative m-2 mb-0 aspect-[4/3] overflow-hidden rounded-[var(--radius-sm)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/collections/${c.id}.webp`} alt="" width={1200} height={900} loading={i < 3 ? "eager" : "lazy"} className="zoom h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-medium">{t.rooms[c.room]}</span>
            </div>
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="display text-3xl">
                  <Link href={`/${lang}/collections/${c.id}`} className="after:absolute after:inset-0">{c.name}</Link>
                </h2>
                <span className="tnum shrink-0 text-sm text-muted">{t.from} <b className="text-base font-medium text-ink">{price[c.id]}</b></span>
              </div>
              <p className="mt-1 font-medium">{c.title}</p>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{c.text}</p>
              <p className="tnum mt-4 flex items-center justify-between border-t border-line pt-4 text-sm text-muted">
                <span>{c.size} mm</span>
                <span className="inline-flex items-center gap-2 font-medium text-ink">{t.view} <span className="arrow" aria-hidden><Arrow /></span></span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
