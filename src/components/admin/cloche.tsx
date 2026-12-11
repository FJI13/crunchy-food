"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BellIcon, ReceiptIcon } from "@phosphor-icons/react";
import { Switch } from "@/components/ui/forms";
import { heure } from "@/lib/equipe/commandes";
import { useCommandesAdmin } from "./veille-commandes";

/** Cloche de l'en-tête : dernières nouvelles commandes, compteur non lu, signal sonore. */
export function Cloche() {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const notifications = useCommandesAdmin((s) => s.notifications);
  const nonLues = useCommandesAdmin((s) => s.nonLues);
  const son = useCommandesAdmin((s) => s.son);
  const setSon = useCommandesAdmin((s) => s.setSon);
  const toutLire = useCommandesAdmin((s) => s.toutLire);

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: PointerEvent) => !zone.current?.contains(e.target as Node) && setOuvert(false);
    const echap = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);

  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-label={nonLues ? `Notifications, ${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Notifications"}
        aria-expanded={ouvert}
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun shadow-hard-sm"
      >
        <BellIcon size={22} weight="bold" aria-hidden />
        {nonLues > 0 && (
          <span
            aria-hidden
            className="absolute -top-2 -right-2 box-border h-[22px] min-w-[22px] rounded-pill bg-orange px-1.5 text-center font-label text-14 leading-[22px] font-bold text-blanc"
          >
            {nonLues}
          </span>
        )}
      </button>
      {ouvert && (
        <div className="absolute top-[54px] right-0 z-60 w-[min(360px,calc(100vw-96px))] overflow-hidden rounded-card border-2 border-brun bg-blanc shadow-hard">
          <div className="flex items-center justify-between gap-2.5 border-b-2 border-creme-fonce px-3.5 py-3">
            <span className="font-label text-18 font-bold">Notifications</span>
            {nonLues > 0 && (
              <button type="button" onClick={toutLire} className="min-h-8 cursor-pointer border-0 bg-transparent text-14 text-brun underline">
                Tout marquer comme lu
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="m-0 px-3.5 py-4 text-16">Aucune nouvelle commande depuis l&apos;ouverture de cette page.</p>
          ) : (
            <ul className="m-0 max-h-[320px] list-none overflow-y-auto p-0">
              {notifications.map((n) => (
                <li key={n.id + n.at} className="border-b-2 border-creme-fonce">
                  <Link
                    href={`/admin/commandes?commande=${n.numero}`}
                    onClick={() => setOuvert(false)}
                    className="grid grid-cols-[24px_minmax(0,1fr)] gap-2.5 px-3.5 py-2.5 text-brun no-underline hover:bg-creme"
                  >
                    <ReceiptIcon size={20} weight="bold" className="mt-0.5 text-orange" aria-hidden />
                    <span className="flex flex-col gap-0.5">
                      <span className="font-label text-16 font-bold">{n.texte}</span>
                      <span className="text-14 text-brun-80">{heure(new Date(n.at).toISOString())}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="bg-creme px-3.5 py-3">
            <Switch checked={son} onCheckedChange={setSon} label="Signal sonore" className="text-16" />
          </div>
        </div>
      )}
    </div>
  );
}
