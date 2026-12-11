"use client";

import { useEffect } from "react";
import Link from "next/link";
import { create } from "zustand";
import { ArrowRightIcon, BellRingingIcon, XIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import {
  COLONNES,
  estPayee,
  lieu,
  nbArticles,
  numeroCommande,
  SELECTION_COMMANDE,
  type CommandeAdmin,
  type LivreurEquipe,
} from "@/lib/equipe/commandes";
import { PROBLEMES } from "@/lib/livreur/courses";

export type Notification = { id: string; numero: number; texte: string; at: number };

type Etat = {
  commandes: CommandeAdmin[];
  livreurs: LivreurEquipe[];
  etat: "chargement" | "pret" | "erreur";
  /** Incrémenté à chaque rechargement : la vue liste se recharge aussi. */
  version: number;
  notifications: Notification[];
  nonLues: number;
  bandeau: Notification | null;
  son: boolean;
  charger: () => Promise<void>;
  modifier: (id: string, champs: Partial<CommandeAdmin>) => void;
  toutLire: () => void;
  /** Problème signalé par un livreur : bandeau, cloche et son, comme une nouvelle commande. */
  signaler: (commandeId: string, motif: string) => void;
  fermerBandeau: () => void;
  setSon: (son: boolean) => void;
};

// Commandes « nouvelles et payées » déjà vues : on ne sonne que pour les autres.
let connues: Set<string> | null = null;

function lireSon() {
  try {
    return localStorage.getItem("cf-admin-son") !== "0";
  } catch {
    return true;
  }
}

/** Commandes en cours (vue cuisine, compteurs, bandeau) partagées par toute l'administration. */
export const useCommandesAdmin = create<Etat>()((set, get) => ({
  commandes: [],
  livreurs: [],
  etat: "chargement",
  version: 0,
  notifications: [],
  nonLues: 0,
  bandeau: null,
  son: true,
  charger: async () => {
    const sb = createClient();
    const [cmd, liv] = await Promise.all([
      sb.from("commandes").select(SELECTION_COMMANDE).in("statut", [...COLONNES]).order("created_at").limit(300),
      sb.rpc("livreurs_equipe"),
    ]);
    if (cmd.error) return set({ etat: get().commandes.length ? "pret" : "erreur" });
    const commandes = cmd.data as unknown as CommandeAdmin[];
    const arrivees = commandes.filter((c) => c.statut === "nouvelle" && estPayee(c));
    if (connues) {
      const neuves = arrivees.filter((c) => !connues!.has(c.id));
      if (neuves.length) {
        const notifs = neuves.map((c) => ({
          id: c.id,
          numero: c.numero,
          texte: `Nouvelle commande ${numeroCommande(c.numero)} · ${nbArticles(c)} article${nbArticles(c) > 1 ? "s" : ""} · ${lieu(c)}`,
          at: Date.now(),
        }));
        set((s) => ({
          notifications: [...notifs.reverse(), ...s.notifications].slice(0, 20),
          nonLues: s.nonLues + notifs.length,
          bandeau: notifs[0],
        }));
        if (get().son) bip();
      }
    }
    connues = new Set(arrivees.map((c) => c.id));
    set((s) => ({ commandes, livreurs: liv.data ?? s.livreurs, etat: "pret", version: s.version + 1 }));
  },
  modifier: (id, champs) => set((s) => ({ commandes: s.commandes.map((c) => (c.id === id ? { ...c, ...champs } : c)) })),
  toutLire: () => set({ nonLues: 0 }),
  signaler: (commandeId, motif) => {
    const c = get().commandes.find((x) => x.id === commandeId);
    if (!c) return;
    const libelle = PROBLEMES.find((p) => p.motif === motif)?.libelle ?? "Autre problème";
    const notif = { id: `probleme-${commandeId}-${Date.now()}`, numero: c.numero, texte: `Problème livreur ${numeroCommande(c.numero)} : ${libelle}`, at: Date.now() };
    set((s) => ({ notifications: [notif, ...s.notifications].slice(0, 20), nonLues: s.nonLues + 1, bandeau: notif }));
    if (get().son) bip();
  },
  fermerBandeau: () => set({ bandeau: null }),
  setSon: (son) => {
    try {
      localStorage.setItem("cf-admin-son", son ? "1" : "0");
    } catch {}
    set({ son });
  },
}));

/* Signal sonore : deux notes courtes. Le navigateur n'autorise le son qu'après un premier geste. */
let audio: AudioContext | null = null;
function debloquerSon() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}
function bip() {
  if (!audio || audio.state !== "running") return;
  [880, 1320].forEach((freq, i) => {
    const t = audio!.currentTime + i * 0.16;
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(gain).connect(audio!.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

/**
 * Écoute les commandes en temps réel (Supabase Realtime, filtré par la RLS) et recharge la liste.
 * Filet de sécurité : rechargement toutes les 60 s. Affiche le bandeau « nouvelle commande ».
 */
export function VeilleCommandes() {
  const bandeau = useCommandesAdmin((s) => s.bandeau);
  const fermer = useCommandesAdmin((s) => s.fermerBandeau);

  useEffect(() => {
    const { charger } = useCommandesAdmin.getState();
    useCommandesAdmin.setState({ son: lireSon() });
    charger();
    let attente: ReturnType<typeof setTimeout> | undefined;
    const planifier = () => {
      clearTimeout(attente);
      attente = setTimeout(charger, 400);
    };
    // Le temps réel applique la RLS avec le jeton fourni : sans lui (session pas encore lue),
    // le canal écoute en anonyme et ne reçoit rien.
    const sb = createClient();
    const canal = sb
      .channel("commandes-equipe")
      .on("postgres_changes", { event: "*", schema: "public", table: "commandes" }, planifier)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "livraison_problemes" }, (p) => {
        const n = p.new as { commande_id?: string; motif?: string };
        if (n.commande_id) useCommandesAdmin.getState().signaler(n.commande_id, n.motif ?? "autre");
      });
    let ferme = false;
    sb.auth.getSession().then(async ({ data }) => {
      if (ferme) return;
      if (data.session) await sb.realtime.setAuth(data.session.access_token);
      canal.subscribe();
    });
    const { data: suivi } = sb.auth.onAuthStateChange((evenement, session) => {
      if (evenement === "TOKEN_REFRESHED" && session) void sb.realtime.setAuth(session.access_token);
    });
    const secours = setInterval(charger, 60_000);
    window.addEventListener("pointerdown", debloquerSon);
    window.addEventListener("keydown", debloquerSon);
    return () => {
      ferme = true;
      suivi.subscription.unsubscribe();
      clearTimeout(attente);
      clearInterval(secours);
      sb.removeChannel(canal);
      window.removeEventListener("pointerdown", debloquerSon);
      window.removeEventListener("keydown", debloquerSon);
      connues = null;
    };
  }, []);

  if (!bandeau) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3.5 border-b-2 border-brun bg-jaune px-4 py-2.5 min-[760px]:px-6">
      <BellRingingIcon size={26} weight="fill" aria-hidden />
      <span className="flex-1 font-label text-18 font-bold">{bandeau.texte}</span>
      <Link
        href={`/admin/commandes?commande=${bandeau.numero}`}
        onClick={fermer}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-control border-2 border-brun bg-brun px-3.5 font-label text-16 font-bold text-creme no-underline"
      >
        Voir la commande
        <ArrowRightIcon size={16} weight="bold" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={fermer}
        aria-label="Fermer"
        className="flex size-10 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
      >
        <XIcon size={18} weight="bold" aria-hidden />
      </button>
    </div>
  );
}
