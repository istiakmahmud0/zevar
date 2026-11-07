import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customerAddresses } from "@/db/schema";
import { getCustomerSession } from "@/lib/auth";
import { AddressesView } from "@/components/account/addresses-view";

export const metadata: Metadata = {
  title: "Addresses",
  robots: { index: false, follow: false },
};

export default async function AddressesPage() {
  const customer = await getCustomerSession();
  if (!customer) redirect("/account/login");

  const rows = await db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.customerId, customer.id))
    .orderBy(desc(customerAddresses.isDefault), asc(customerAddresses.createdAt));

  return (
    <AddressesView
      addresses={rows.map((row) => ({
        id: row.id,
        label: row.label,
        fullName: row.fullName,
        phone: row.phone,
        division: row.division,
        district: row.district,
        addressLine: row.addressLine,
        postcode: row.postcode,
        isDefault: row.isDefault,
        createdAt: row.createdAt.toISOString(),
      }))}
    />
  );
}
