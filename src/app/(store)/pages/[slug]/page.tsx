import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, cache } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { pages, type CmsPage } from "@/db/schema";
import { formatDate } from "@/lib/utils";

const getPage = cache(async (slug: string): Promise<CmsPage | null> => {
  try {
    const [row] = await db
      .select()
      .from(pages)
      .where(and(eq(pages.slug, slug), eq(pages.isActive, true)))
      .limit(1);
    return row ?? null;
  } catch {
    return null; // DB unreachable — treat as not found
  }
});

interface PageRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  return { title: page?.title ?? "Page" };
}

async function CmsPageContent({ params }: PageRouteProps) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();

  const paragraphs = page.content
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="container-x section-y">
      <article className="mx-auto max-w-[760px]">
        <h1 className="font-serif text-4xl font-medium text-ink sm:text-5xl">{page.title}</h1>
        <p className="mt-3 text-xs uppercase tracking-[0.2em] text-muted">
          Updated {formatDate(page.updatedAt)}
        </p>
        <div className="mt-8 space-y-6">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p key={index} className="leading-relaxed text-muted">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="text-muted">Coming soon.</p>
          )}
        </div>
      </article>
    </div>
  );
}

/** CMS page renderer (privacy policy, terms, about, …) driven by `pages`. */
export default function CmsPageRoute({ params }: PageRouteProps) {
  return (
    <Suspense fallback={null}>
      <CmsPageContent params={params} />
    </Suspense>
  );
}
