import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { requireAdminPage } from "@/lib/actions/admin/session";
import { AdminPageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const settings = await getSettings();

  return (
    <div>
      <AdminPageHeader
        title="Settings"
        subtitle="Store identity, delivery rates, payment channels and footer content"
      />
      <SettingsForm
        general={settings.general}
        shipping={settings.shipping}
        payment={settings.payment}
        trustBadges={{ badges: settings.trustBadges }}
        footer={settings.footer}
      />
    </div>
  );
}
