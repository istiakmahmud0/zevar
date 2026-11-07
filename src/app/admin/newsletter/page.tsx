import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { Download, Mail, Trash2 } from "lucide-react";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { deleteSubscriber } from "@/lib/actions/admin/customers";
import { formatDate } from "@/lib/utils";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AdminPageHeader, AdminTable, EmptyRow, Td } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Newsletter" };

export default async function AdminNewsletterPage() {
  await requireAdminPage();

  const subscribers = await db
    .select()
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.createdAt));

  return (
    <div>
      <AdminPageHeader
        title="Newsletter"
        subtitle={`${subscribers.length} subscriber${subscribers.length === 1 ? "" : "s"}`}
        actions={
          subscribers.length > 0 ? (
            <a
              href="/admin/newsletter/export"
              download
              className="inline-flex items-center gap-2 bg-emerald-900 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" aria-hidden />
              Export CSV
            </a>
          ) : null
        }
      />

      <AdminTable head={["Email", "Source", "Subscribed", ""]}>
        {subscribers.length === 0 ? (
          <EmptyRow colSpan={4} message="No newsletter subscribers yet." />
        ) : (
          subscribers.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-cream/60">
              <Td>
                <span className="flex items-center gap-2 text-ink">
                  <Mail className="h-4 w-4 text-muted" aria-hidden />
                  {s.email}
                </span>
              </Td>
              <Td className="text-muted">{s.source}</Td>
              <Td className="whitespace-nowrap text-muted">{formatDate(s.createdAt)}</Td>
              <Td>
                <ConfirmButton
                  id={s.id}
                  action={deleteSubscriber}
                  confirm={`Remove ${s.email} from the newsletter list?`}
                  ariaLabel={`Remove ${s.email}`}
                  className="h-8 w-8"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </ConfirmButton>
              </Td>
            </tr>
          ))
        )}
      </AdminTable>
    </div>
  );
}
