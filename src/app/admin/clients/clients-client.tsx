"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CopyIcon, KeyIcon, MagnifyingGlassIcon, MapPinIcon, PhoneIcon, UsersIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Dialog, Sheet } from "@/components/ui/feedback";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { useTic } from "@/components/admin/use-tic";
import { numeroCommande, quand, STATUTS, type Statut } from "@/lib/equipe/commandes";
import { telephoneLisible } from "@/lib/compte/schema";
import { cn, formatFCFA } from "@/lib/utils";
import { activerClient, ficheClient, reinitialiserMotDePasse, type FicheClient } from "./actions";

type Client = {
  id: string;
  prenom: string | null;
  nom: string | null;
  telephone: string | null;
  email: string | null;
  actif: boolean;
  promos_sms: boolean;
  created_at: string;
  commandes: number;
  total: number;
  derniere: string | null;
};

const sansAccents = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const nomDe = (c: Pick<Client, "prenom" | "nom">) => [c.prenom, c.nom].filter(Boolean).join(" ") || "Sans nom";

export function ClientsClient({ clients }: { clients: Client[] }) {
  const [q, setQ] = useState("");
  const [ouvert, setOuvert] = useState<Client | null>(null);
  const maintenant = useTic();
  const t = sansAccents(q.trim());
  const chiffres = q.replace(/\D/g, "");
  const liste = clients.filter(
    (c) => !t || sansAccents(`${nomDe(c)} ${c.email ?? ""}`).includes(t) || (chiffres.length >= 2 && (c.telephone ?? "").replace(/\D/g, "").includes(chiffres)),
  );

  return (
    <>
      <label className="flex h-11 max-w-[420px] items-center gap-2 rounded-control border-2 border-brun bg-blanc px-3 focus-within:shadow-hard-sm">
        <MagnifyingGlassIcon size={18} weight="bold" aria-hidden />
        <input
          type="search"
          aria-label="Rechercher un client"
          placeholder="Nom, téléphone ou e-mail"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-0 flex-1 border-0 bg-transparent font-body text-16 text-brun outline-0"
        />
      </label>

      {!clients.length ? (
        <div className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-brun bg-blanc px-6 py-10 text-center">
          <UsersIcon size={56} weight="bold" aria-hidden />
          <span className="font-label text-24 font-bold">Rien à afficher pour l&apos;instant</span>
          <span className="max-w-[460px] text-16">Aucun compte client. Ils apparaissent ici dès la première inscription sur le site.</span>
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[820px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                {["Client", "Téléphone", "Commandes", "Total dépensé", "Dernière commande", "État"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2.5 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {liste.map((c) => (
                <tr key={c.id} onClick={() => setOuvert(c)} className="cursor-pointer border-b-2 border-creme-fonce hover:bg-creme">
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={(e) => (e.stopPropagation(), setOuvert(c))}
                      className="cursor-pointer border-0 bg-transparent p-0 text-left font-label text-17 font-bold text-brun underline"
                    >
                      {nomDe(c)}
                    </button>
                    {c.email && <span className="block text-14 text-brun-80">{c.email}</span>}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{telephoneLisible(c.telephone)}</td>
                  <td className="px-3 py-2.5">{c.commandes}</td>
                  <td className="px-3 py-2.5 font-label font-bold whitespace-nowrap">{formatFCFA(c.total)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{c.derniere ? quand(c.derniere, maintenant) : "Jamais"}</td>
                  <td className="px-3 py-2.5">{c.actif ? <Badge tone="succes">Actif</Badge> : <Badge tone="neutre">Désactivé</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="m-0 p-4 text-16">Aucun client ne correspond à « {q} ».</p>}
        </div>
      )}

      <Fiche client={ouvert} onFermer={() => setOuvert(null)} />
    </>
  );
}

function Fiche({ client, onFermer }: { client: Client | null; onFermer: () => void }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const maintenant = useTic();
  const [fiche, setFiche] = useState<FicheClient | null>(null);
  const [erreur, setErreur] = useState("");
  const [motDePasse, setMotDePasse] = useState<string | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [envoi, demarrer] = useTransition();
  const id = client?.id;

  useEffect(() => {
    if (!id) return;
    let actif = true;
    ficheClient(id).then((r) => {
      if (!actif) return;
      if (r.ok) {
        setFiche(r.fiche);
        setErreur("");
      } else setErreur(r.message);
    });
    return () => {
      actif = false;
      setFiche(null);
    };
  }, [id]);

  const reinitialiser = () =>
    client &&
    demarrer(async () => {
      const r = await reinitialiserMotDePasse(client.id);
      setConfirmer(false);
      if (!r.ok) return montrer(r.message, "erreur");
      setMotDePasse(r.motDePasse);
    });

  const basculer = () =>
    client &&
    demarrer(async () => {
      const r = await activerClient(client.id, !client.actif);
      if (!r.ok) return montrer(r.message, "erreur");
      montrer(`${nomDe(client)} ${client.actif ? "désactivé" : "réactivé"}.`);
      onFermer();
      router.refresh();
    });

  const panier = client && client.commandes ? Math.round(client.total / client.commandes) : 0;

  return (
    <Sheet open={!!client} onOpenChange={(o) => !o && onFermer()} title={client ? nomDe(client) : ""} className="max-w-[480px]">
      {client && (
        <div className="flex flex-col gap-5">
          <section aria-label="Statistiques" className="grid grid-cols-3 gap-2">
            {[
              ["Commandes", String(client.commandes)],
              ["Total dépensé", formatFCFA(client.total)],
              ["Panier moyen", client.commandes ? formatFCFA(panier) : "—"],
            ].map(([l, v]) => (
              <span key={l} className="flex flex-col gap-1 rounded-control border-2 border-brun bg-blanc p-2.5">
                <span className="text-14 text-brun-80">{l}</span>
                <span className="font-label text-18 font-bold">{v}</span>
              </span>
            ))}
          </section>

          <section aria-label="Contact" className="flex flex-col gap-1.5">
            {client.telephone && (
              <a href={`tel:${client.telephone}`} className="inline-flex min-h-11 items-center gap-2 self-start font-label text-17 font-bold text-brun">
                <PhoneIcon size={18} weight="bold" aria-hidden />
                {telephoneLisible(client.telephone)}
              </a>
            )}
            {client.email && <span className="text-16">{client.email}</span>}
            <span className="text-14 text-brun-80">
              Client depuis le {new Date(client.created_at).toLocaleDateString("fr-FR", { timeZone: "Africa/Abidjan" })} · promos par SMS :{" "}
              {client.promos_sms ? "oui" : "non"}
            </span>
          </section>

          {erreur && <p role="alert" className="m-0 text-16 text-erreur">{erreur}</p>}
          {!fiche && !erreur && <p className="m-0 text-16">Chargement…</p>}
          {fiche && (
            <>
              <section aria-label="Adresses" className="flex flex-col gap-1.5">
                <span className="font-label text-14 font-bold tracking-label text-brun-80">ADRESSES</span>
                {!fiche.adresses.length && <span className="text-16">Aucune adresse enregistrée.</span>}
                {fiche.adresses.map((a, i) => (
                  <span key={i} className="flex items-start gap-2 text-16">
                    <MapPinIcon size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden />
                    <span>
                      <strong className="font-label">{a.libelle}</strong>
                      {a.par_defaut && " (par défaut)"} · {[a.zone, a.quartier].filter(Boolean).join(" · ")}
                      {a.repere && <span className="block text-14 text-brun-80">Repère : {a.repere}</span>}
                    </span>
                  </span>
                ))}
              </section>
              <section aria-label="Commandes" className="flex flex-col gap-1.5">
                <span className="font-label text-14 font-bold tracking-label text-brun-80">DERNIÈRES COMMANDES</span>
                {!fiche.commandes.length && <span className="text-16">Aucune commande.</span>}
                {fiche.commandes.map((c) => (
                  <Link
                    key={c.numero}
                    href={`/admin/commandes?vue=liste&commande=${c.numero}`}
                    className="grid grid-cols-[80px_minmax(0,1fr)_auto_auto] items-center gap-2 border-t-2 border-creme-fonce pt-1.5 text-16 text-brun no-underline hover:bg-creme"
                  >
                    <span className="font-label font-bold underline">{numeroCommande(c.numero)}</span>
                    <span className="truncate text-14">{quand(c.created_at, maintenant)}</span>
                    <span className="font-label font-bold whitespace-nowrap">{formatFCFA(c.total)}</span>
                    <Badge tone={STATUTS[c.statut as Statut].ton}>{STATUTS[c.statut as Statut].libelle}</Badge>
                  </Link>
                ))}
              </section>
            </>
          )}

          <div className="flex flex-wrap gap-2.5 border-t-2 border-brun pt-4">
            <Button variant="ghost" icon={KeyIcon} onClick={() => setConfirmer(true)} disabled={envoi || !client.actif}>
              Réinitialiser le mot de passe
            </Button>
            <Button variant="ghost" onClick={basculer} disabled={envoi}>
              {client.actif ? "Désactiver le compte" : "Réactiver le compte"}
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={confirmer}
        onOpenChange={setConfirmer}
        title="Nouveau mot de passe ?"
        description="L'ancien mot de passe ne marchera plus. Un mot de passe provisoire s'affiche une seule fois : dictez-le au client par téléphone."
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmer(false)}>
              Annuler
            </Button>
            <Button icon={KeyIcon} onClick={reinitialiser} disabled={envoi}>
              Générer
            </Button>
          </>
        }
      />
      <Dialog
        open={!!motDePasse}
        onOpenChange={(o) => !o && setMotDePasse(null)}
        title="Mot de passe provisoire"
        description="Affiché une seule fois. Le client se connecte avec, puis le change dans Mon compte › Profil."
        actions={<Button onClick={() => setMotDePasse(null)}>J&apos;ai transmis le mot de passe</Button>}
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <code data-mot-de-passe className={cn("rounded-control border-2 border-dashed border-brun bg-jaune px-3 py-2 font-label text-24 font-bold tracking-wide")}>
            {motDePasse}
          </code>
          <Button
            variant="ghost"
            size="sm"
            icon={CopyIcon}
            onClick={() => motDePasse && navigator.clipboard?.writeText(motDePasse).then(() => montrer("Copié."))}
          >
            Copier
          </Button>
        </div>
      </Dialog>
    </Sheet>
  );
}
