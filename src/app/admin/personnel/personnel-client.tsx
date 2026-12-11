"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CopyIcon, KeyIcon, MinusIcon, UserPlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Dialog } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/forms";
import { useToastAdmin } from "@/components/admin/toast-admin";
import { useTic } from "@/components/admin/use-tic";
import { quand } from "@/lib/equipe/commandes";
import { DROITS, ROLES_LIBELLES, type RoleEquipe } from "@/lib/equipe/droits";
import { telephoneLisible } from "@/lib/compte/schema";
import { cn } from "@/lib/utils";
import { activerMembre, changerRole, inviterMembre, reinitialiserMembre } from "./actions";

type Membre = {
  id: string;
  prenom: string | null;
  nom: string | null;
  telephone: string | null;
  email: string | null;
  role: RoleEquipe | "client";
  actif: boolean;
  derniere_connexion: string | null;
  created_at: string;
};

const ROLES: RoleEquipe[] = ["admin", "gerant", "cuisine", "livreur"];
const nomDe = (m: Membre) => [m.prenom, m.nom].filter(Boolean).join(" ") || "Sans nom";

export function PersonnelClient({ equipe, moi }: { equipe: Membre[]; moi: string }) {
  const router = useRouter();
  const montrer = useToastAdmin((s) => s.montrer);
  const maintenant = useTic();
  const [invite, setInvite] = useState(false);
  const [motDePasse, setMotDePasse] = useState<{ nom: string; mdp: string } | null>(null);
  const [envoi, demarrer] = useTransition();

  const agir = (action: () => Promise<{ ok: boolean; message?: string; motDePasse?: string }>, succes: string, nom: string) =>
    demarrer(async () => {
      const r = await action();
      if (!r.ok) return montrer(r.message ?? "Action impossible.", "erreur");
      if (r.motDePasse) setMotDePasse({ nom, mdp: r.motDePasse });
      else montrer(succes);
      router.refresh();
    });

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex-1 text-16">
          {equipe.length} compte{equipe.length > 1 ? "s" : ""} · les livreurs se créent dans <strong>Livraison</strong> (connexion par PIN).
        </span>
        <Button icon={UserPlusIcon} onClick={() => setInvite(true)}>
          Inviter un membre
        </Button>
      </div>

      <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
        <table className="w-full min-w-[880px] border-collapse text-left text-16">
          <thead>
            <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
              {["Membre", "Rôle", "Contact", "Dernière connexion", "État", ""].map((h, i) => (
                <th key={i} scope="col" className="px-3 py-2.5 font-bold">
                  {h || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {equipe.map((m) => {
              const soi = m.id === moi;
              const livreur = m.role === "livreur";
              return (
                <tr key={m.id} className={cn("border-b-2 border-creme-fonce", !m.actif && "opacity-60")}>
                  <td className="px-3 py-2.5 font-label text-17 font-bold">
                    {nomDe(m)}
                    {soi && <span className="ml-1.5 font-body text-14 font-normal text-brun-80">(vous)</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    {soi || livreur ? (
                      <Badge tone={m.role === "admin" ? "brun" : "neutre"}>{ROLES_LIBELLES[m.role as RoleEquipe]}</Badge>
                    ) : (
                      <select
                        aria-label={`Rôle de ${nomDe(m)}`}
                        value={m.role}
                        disabled={envoi}
                        onChange={(e) => agir(() => changerRole(m.id, e.target.value), `${nomDe(m)} : ${ROLES_LIBELLES[e.target.value as RoleEquipe]}.`, nomDe(m))}
                        className="h-10 rounded-control border-2 border-brun bg-blanc px-2 font-body text-16 text-brun"
                      >
                        {(["admin", "gerant", "cuisine"] as const).map((r) => (
                          <option key={r} value={r}>
                            {ROLES_LIBELLES[r]}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-14">
                    {m.email && !livreur && <span className="block">{m.email}</span>}
                    {m.telephone && <span className="block">{telephoneLisible(m.telephone)}</span>}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{m.derniere_connexion ? quand(m.derniere_connexion, maintenant) : "Jamais"}</td>
                  <td className="px-3 py-2.5">{m.actif ? <Badge tone="succes">Actif</Badge> : <Badge tone="neutre">Désactivé</Badge>}</td>
                  <td className="px-3 py-2.5">
                    {!soi && (
                      <span className="flex justify-end gap-2">
                        {!livreur && m.actif && (
                          <button
                            type="button"
                            disabled={envoi}
                            onClick={() => agir(() => reinitialiserMembre(m.id), "", nomDe(m))}
                            aria-label={`Nouveau mot de passe pour ${nomDe(m)}`}
                            title="Nouveau mot de passe provisoire"
                            className="flex size-10 cursor-pointer items-center justify-center rounded-control border-2 border-brun bg-blanc text-brun"
                          >
                            <KeyIcon size={18} weight="bold" aria-hidden />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={envoi}
                          onClick={() => agir(() => activerMembre(m.id, !m.actif), `${nomDe(m)} ${m.actif ? "désactivé" : "réactivé"}.`, nomDe(m))}
                          className="inline-flex min-h-10 cursor-pointer items-center rounded-control border-2 border-brun bg-blanc px-3 font-label text-16 font-bold text-brun"
                        >
                          {m.actif ? "Désactiver" : "Réactiver"}
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="titre-droits" className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="titre-droits" className="m-0 font-label text-24 font-bold">
            Droits par rôle
          </h2>
          <span className="text-14 text-brun-80">Appliqués par la base de données. L&apos;administrateur a tous les droits.</span>
        </div>
        <div className="relative overflow-x-auto rounded-card border-2 border-brun bg-blanc">
          <table className="w-full min-w-[640px] border-collapse text-left text-16">
            <thead>
              <tr className="border-b-2 border-brun bg-creme-fonce font-label text-14">
                <th scope="col" className="px-3 py-2.5 font-bold">
                  Droit
                </th>
                {ROLES.map((r) => (
                  <th key={r} scope="col" className="px-3 py-2.5 text-center font-bold">
                    {ROLES_LIBELLES[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DROITS.map((d) => (
                <tr key={d.droit} className="border-b-2 border-creme-fonce">
                  <th scope="row" className="px-3 py-2 text-left font-body font-normal">
                    {d.droit}
                  </th>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2 text-center">
                      {d.roles.includes(r) ? (
                        <CheckIcon size={20} weight="bold" className="inline text-succes" aria-label="Oui" />
                      ) : (
                        <MinusIcon size={20} weight="bold" className="inline text-brun-80" aria-label="Non" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DialogueInvite
        ouvert={invite}
        onFermer={() => setInvite(false)}
        onCree={(nom, mdp) => {
          setInvite(false);
          setMotDePasse({ nom, mdp });
          router.refresh();
        }}
      />
      <Dialog
        open={!!motDePasse}
        onOpenChange={(o) => !o && setMotDePasse(null)}
        title="Mot de passe provisoire"
        description={`Pour ${motDePasse?.nom ?? ""}. Affiché une seule fois : transmettez-le de vive voix. Il se change ensuite dans Mon compte › Profil.`}
        actions={<Button onClick={() => setMotDePasse(null)}>J&apos;ai transmis le mot de passe</Button>}
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <code data-mot-de-passe className="rounded-control border-2 border-dashed border-brun bg-jaune px-3 py-2 font-label text-24 font-bold tracking-wide">
            {motDePasse?.mdp}
          </code>
          <Button
            variant="ghost"
            size="sm"
            icon={CopyIcon}
            onClick={() => motDePasse && navigator.clipboard?.writeText(motDePasse.mdp).then(() => montrer("Copié."))}
          >
            Copier
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function DialogueInvite({ ouvert, onFermer, onCree }: { ouvert: boolean; onFermer: () => void; onCree: (nom: string, mdp: string) => void }) {
  const vide = { prenom: "", nom: "", email: "", telephone: "", role: "cuisine" };
  const [v, setV] = useState(vide);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoi, demarrer] = useTransition();
  const montrer = useToastAdmin((s) => s.montrer);

  const fermer = () => {
    setV(vide);
    setErreurs({});
    onFermer();
  };
  const inviter = () =>
    demarrer(async () => {
      const r = await inviterMembre(v);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        return r.champs ? undefined : montrer(r.message, "erreur");
      }
      const nom = `${v.prenom} ${v.nom}`;
      setV(vide);
      setErreurs({});
      onCree(nom, r.motDePasse);
    });

  return (
    <Dialog
      open={ouvert}
      onOpenChange={(o) => !o && fermer()}
      title="Inviter un membre"
      description="Il se connecte sur la page Connexion avec son e-mail et un mot de passe provisoire."
      width={560}
      actions={
        <>
          <Button variant="ghost" onClick={fermer}>
            Annuler
          </Button>
          <Button icon={UserPlusIcon} onClick={inviter} disabled={envoi}>
            {envoi ? "Création…" : "Créer le compte"}
          </Button>
        </>
      }
    >
      <div className="mt-4 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
        <Input label="Prénom" value={v.prenom} onChange={(e) => setV({ ...v, prenom: e.target.value })} error={erreurs.prenom} />
        <Input label="Nom" value={v.nom} onChange={(e) => setV({ ...v, nom: e.target.value })} error={erreurs.nom} />
        <Input label="E-mail" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} error={erreurs.email} />
        <Input
          label="Téléphone (facultatif)"
          type="tel"
          value={v.telephone}
          onChange={(e) => setV({ ...v, telephone: e.target.value })}
          error={erreurs.telephone}
        />
        <Select
          label="Rôle"
          value={v.role}
          onChange={(e) => setV({ ...v, role: e.target.value })}
          options={(["cuisine", "gerant", "admin"] as const).map((r) => ({ value: r, label: ROLES_LIBELLES[r] }))}
        />
      </div>
    </Dialog>
  );
}
