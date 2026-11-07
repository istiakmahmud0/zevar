import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { AnnouncementEditor } from "@/components/admin/announcement-editor";

export const metadata: Metadata = { title: "Announcement bar" };

export default async function AdminAnnouncementPage() {
  await requireAdminPage();

  const [row] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, "announcement"))
    .limit(1);

  const value = (row?.value ?? {}) as { messages?: string[]; speedSeconds?: number };
  const messages = Array.isArray(value.messages) ? value.messages : [];
  const speed = typeof value.speedSeconds === "number" ? value.speedSeconds : 5;

  return (
    <div>
      <AdminPageHeader
        title="Announcement bar"
        subtitle="The rotating message strip shown above the header on every page"
        actions={
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Content
          </Link>
        }
      />
      <Card title="Messages">
        <AnnouncementEditor
          initialMessages={messages.length ? messages : ["Free delivery on orders over ৳4,999"]}
          initialSpeed={speed}
        />
      </Card>
    </div>
  );
}
