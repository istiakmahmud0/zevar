import { Suspense } from "react";
import type { HomepageSection } from "@/db/schema";
import { getHomepageSections } from "@/lib/queries";
import { HomepageSectionRenderer } from "@/components/home/section-renderer";

async function HomepageSections() {
  let sections: HomepageSection[] = [];
  try {
    sections = await getHomepageSections();
  } catch {
    sections = []; // DB unreachable — render nothing yet
  }
  return (
    <>
      {sections.map((section) => (
        <Suspense key={section.id} fallback={null}>
          <HomepageSectionRenderer section={section} />
        </Suspense>
      ))}
    </>
  );
}

/**
 * Fully DB-driven homepage: rows from `homepage_sections` (ordered) are
 * mapped to section components; each section streams in independently
 * and renders nothing when its data is unavailable.
 */
export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Zevar by Zahid — premium fashion accessories</h1>
      <Suspense fallback={null}>
        <HomepageSections />
      </Suspense>
    </>
  );
}
