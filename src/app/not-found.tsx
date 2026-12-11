import SiteLayout from "./(site)/layout";
import PageIntrouvable from "./(site)/not-found";

export { metadata } from "./(site)/not-found";

// notFound() appelé hors du groupe (site) : même 404, avec le gabarit du site.
export default function NotFound() {
  return (
    <SiteLayout params={Promise.resolve({})}>
      <PageIntrouvable />
    </SiteLayout>
  );
}
