import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChefLoader } from "@/components/ui/brand";
import { Coque } from "@/components/livreur/coque";
import { chargerLivreur } from "@/lib/livreur/donnees";
import { SELECTION_COURSE, type Course } from "@/lib/livreur/courses";
import { CourseClient } from "./course-client";

export const metadata: Metadata = { title: "Course" };

async function Detail({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  const { sb, coque, membre } = await chargerLivreur();
  const n = Number(numero);
  const { data } = Number.isInteger(n)
    ? await sb.from("commandes").select(SELECTION_COURSE).eq("numero", n).eq("livreur_id", membre.id).maybeSingle()
    : { data: null };
  const course = data as unknown as Course | null;
  const { data: probleme } = course
    ? await sb.from("livraison_problemes").select("motif, created_at").eq("commande_id", course.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
    : { data: null };

  return (
    <Coque {...coque} onglets={false} nbCourses={0}>
      {!course || course.statut === "annulee" ? (
        <main id="contenu" className="flex flex-col gap-4 px-4 py-6">
          <h1 className="m-0 font-display text-42 font-normal">Course introuvable</h1>
          <p className="m-0 text-18">{course ? "Cette commande a été annulée par le restaurant." : "Cette commande ne vous est pas attribuée."}</p>
          <Link href="/livreur" className="inline-flex min-h-14 items-center justify-center rounded-control border-2 border-brun bg-jaune font-label text-18 font-bold text-brun no-underline">
            Retour à mes livraisons
          </Link>
        </main>
      ) : (
        <CourseClient course={course} telephoneRestaurant={coque.telephoneRestaurant} dernierProbleme={probleme} />
      )}
    </Coque>
  );
}

export default function PageCourse({ params }: { params: Promise<{ numero: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <ChefLoader message="Chargement de la course…" />
        </div>
      }
    >
      <Detail params={params} />
    </Suspense>
  );
}
