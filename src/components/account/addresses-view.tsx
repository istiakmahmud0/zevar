"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { BD_DIVISIONS, districtsOf } from "@/lib/bd-locations";
import {
  createAddress,
  deleteAddress,
  setDefaultAddress,
  updateAddress,
  type AuthFormState,
} from "@/lib/actions/auth";
import { addressSchema } from "@/lib/validators";
import { cn } from "@/lib/utils";

export interface AddressRow {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  division: string;
  district: string;
  addressLine: string;
  postcode: string | null;
  isDefault: boolean;
  createdAt: string;
}

type Mode = { type: "none" } | { type: "create" } | { type: "edit"; id: number };

export function AddressesView({ addresses }: { addresses: AddressRow[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>({ type: "none" });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(id: number, action: () => Promise<AuthFormState>) {
    setError(null);
    setPendingId(id);
    try {
      const res = await action();
      if (!res.ok) {
        setError(res.error ?? "Something went wrong.");
      } else {
        setConfirmId(null);
        setMode({ type: "none" });
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  function idFormData(id: number): FormData {
    const fd = new FormData();
    fd.set("id", String(id));
    return fd;
  }

  const editing = mode.type === "edit" ? addresses.find((a) => a.id === mode.id) : undefined;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-ink">Saved Addresses</h2>
          <p className="mt-1 text-sm text-muted">
            {addresses.length === 0
              ? "Save an address to check out faster next time."
              : `${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}`}
          </p>
        </div>
        {mode.type !== "create" && (
          <Button onClick={() => setMode({ type: "create" })}>
            <Plus className="h-4 w-4" aria-hidden /> Add address
          </Button>
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn("mt-4 text-sm", error ? "text-red-600" : "sr-only")}
      >
        {error ?? ""}
      </p>

      {mode.type === "create" && (
        <div className="mt-6 border border-emerald-900 bg-cream/40 p-6">
          <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-ink">
            New address
          </h3>
          <AddressForm
            onDone={() => setMode({ type: "none" })}
            onSubmitAction={createAddress}
            submitLabel="Save address"
          />
        </div>
      )}

      {addresses.length === 0 && mode.type === "none" ? (
        <p className="mt-8 border border-dashed border-line px-6 py-12 text-center text-sm text-muted">
          No addresses saved yet. Add your first delivery address.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {addresses.map((address) =>
            mode.type === "edit" && mode.id === address.id ? (
              <li key={address.id} className="border border-emerald-900 bg-cream/40 p-6">
                <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-ink">
                  Edit address
                </h3>
                <AddressForm
                  initial={address}
                  onDone={() => setMode({ type: "none" })}
                  onSubmitAction={updateAddress}
                  submitLabel="Update address"
                />
              </li>
            ) : (
              <li
                key={address.id}
                className={cn("border p-5", address.isDefault ? "border-emerald-900" : "border-line")}
              >
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-ink">{address.label}</h3>
                  {address.isDefault && <Badge tone="new">Default</Badge>}
                </div>
                <address className="mt-2 text-sm not-italic leading-relaxed text-muted">
                  {address.fullName}
                  <br />
                  {address.phone}
                  <br />
                  {address.addressLine}
                  <br />
                  {address.district}, {address.division}
                  {address.postcode ? ` ${address.postcode}` : ""}
                </address>
                <div className="mt-4 flex flex-wrap gap-2">
                  {!address.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={pendingId === address.id}
                      disabled={pendingId === address.id}
                      onClick={() =>
                        run(address.id, () => setDefaultAddress(null, idFormData(address.id)))
                      }
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden /> Set default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setConfirmId(null);
                      setMode({ type: "edit", id: address.id });
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    loading={pendingId === address.id && confirmId === address.id}
                    disabled={pendingId === address.id}
                    onClick={() => {
                      if (confirmId === address.id) {
                        run(address.id, () => deleteAddress(null, idFormData(address.id)));
                      } else {
                        setConfirmId(address.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    {confirmId === address.id ? "Confirm delete?" : "Delete"}
                  </Button>
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------ address form ------------------------------ */

interface AddressFormValues {
  label: string;
  fullName: string;
  phone: string;
  division: string;
  district: string;
  addressLine: string;
  postcode: string;
  isDefault: boolean;
}

function AddressForm({
  initial,
  onDone,
  onSubmitAction,
  submitLabel,
}: {
  initial?: AddressRow;
  onDone: () => void;
  onSubmitAction: (prev: AuthFormState | null, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
}) {
  const [values, setValues] = useState<AddressFormValues>({
    label: initial?.label ?? "Home",
    fullName: initial?.fullName ?? "",
    phone: initial?.phone ?? "",
    division: initial?.division ?? "",
    district: initial?.district ?? "",
    addressLine: initial?.addressLine ?? "",
    postcode: initial?.postcode ?? "",
    isDefault: initial?.isDefault ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setField<K extends keyof AddressFormValues>(key: K, value: AddressFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function onDivisionChange(division: string) {
    const districts = districtsOf(division);
    setValues((v) => ({
      ...v,
      division,
      district: districts.includes(v.district) ? v.district : "",
    }));
    setErrors((prev) => ({ ...prev, division: "", district: "" }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setServerError(null);

    const parsed = addressSchema.safeParse({
      label: values.label,
      fullName: values.fullName,
      phone: values.phone,
      division: values.division,
      district: values.district,
      addressLine: values.addressLine,
      postcode: values.postcode,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      const first = parsed.error.issues[0]?.path[0];
      if (first) document.getElementById(`address-${String(first)}`)?.focus();
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const formData = new FormData();
      if (initial) formData.set("id", String(initial.id));
      formData.set("label", values.label);
      formData.set("fullName", values.fullName);
      formData.set("phone", values.phone);
      formData.set("division", values.division);
      formData.set("district", values.district);
      formData.set("addressLine", values.addressLine);
      formData.set("postcode", values.postcode);
      if (values.isDefault) formData.set("isDefault", "on");

      const res = await onSubmitAction(null, formData);
      if (res.ok) {
        onDone();
        return;
      }
      setServerError(res.error ?? "Could not save the address.");
      if (res.fieldErrors) setErrors(res.fieldErrors);
    } catch {
      setServerError("Could not save the address. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4" aria-label={submitLabel}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="address-label" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Label
          </label>
          <Input
            id="address-label"
            value={values.label}
            onChange={(e) => setField("label", e.target.value)}
            error={errors.label || undefined}
            placeholder="Home, Office…"
          />
        </div>
        <div>
          <label htmlFor="address-fullName" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Recipient name
          </label>
          <Input
            id="address-fullName"
            value={values.fullName}
            onChange={(e) => setField("fullName", e.target.value)}
            error={errors.fullName || undefined}
            autoComplete="name"
            placeholder="Zahid Hasan"
          />
        </div>
        <div>
          <label htmlFor="address-phone" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Phone (BD)
          </label>
          <Input
            id="address-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(e) => setField("phone", e.target.value)}
            error={errors.phone || undefined}
            placeholder="01XXXXXXXXX"
          />
        </div>
        <div>
          <label htmlFor="address-division" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Division
          </label>
          <Select
            id="address-division"
            value={values.division}
            onChange={(e) => onDivisionChange(e.target.value)}
            error={errors.division || undefined}
          >
            <option value="">Select division</option>
            {Object.keys(BD_DIVISIONS).map((division) => (
              <option key={division} value={division}>
                {division}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="address-district" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            District
          </label>
          <Select
            id="address-district"
            value={values.district}
            onChange={(e) => setField("district", e.target.value)}
            error={errors.district || undefined}
            disabled={!values.division}
          >
            <option value="">
              {values.division ? "Select district" : "Select division first"}
            </option>
            {districtsOf(values.division).map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="address-postcode" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Postcode (optional)
          </label>
          <Input
            id="address-postcode"
            inputMode="numeric"
            autoComplete="postal-code"
            value={values.postcode}
            onChange={(e) => setField("postcode", e.target.value)}
            error={errors.postcode || undefined}
            placeholder="1205"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address-addressLine" className="mb-1.5 block text-xs uppercase tracking-[0.14em] text-muted">
            Address line
          </label>
          <Textarea
            id="address-addressLine"
            autoComplete="street-address"
            value={values.addressLine}
            onChange={(e) => setField("addressLine", e.target.value)}
            error={errors.addressLine || undefined}
            placeholder="House / Road / Area, landmark details"
          />
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={values.isDefault}
          onChange={(e) => setField("isDefault", e.target.checked)}
          className="h-4 w-4 accent-emerald-900"
        />
        Set as default delivery address
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving} disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn("mt-3 text-sm", serverError ? "text-red-600" : "sr-only")}
      >
        {serverError ?? ""}
      </p>
    </form>
  );
}
