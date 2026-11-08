"use client";

import { useActionState, useRef } from "react";
import { Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { importProductsCsv, type CsvImportState } from "@/lib/actions/admin/products-csv";

const btn =
  "inline-flex items-center gap-2 border border-line bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-ink transition-colors hover:border-emerald-900 hover:text-emerald-900";

/** Products toolbar: CSV template download, catalog export and CSV import. */
export function ProductsCsvBar() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<CsvImportState | null, FormData>(
    importProductsCsv,
    null
  );

  return (
    <div className="mb-4 border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="mr-auto text-[11px] uppercase tracking-[0.14em] text-muted">
          Bulk upload via Excel / CSV
        </p>

        <a href="/admin/products/template" className={btn} download>
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden />
          Download template
        </a>
        <a href="/admin/products/export" className={btn} download>
          <Download className="h-3.5 w-3.5" aria-hidden />
          Export CSV
        </a>

        <form
          action={action}
          className="inline-flex"
          onSubmit={() => {
            // allow re-importing the same file after fixing errors
            if (inputRef.current) inputRef.current.dataset.submitted = "1";
          }}
        >
          <input
            ref={inputRef}
            type="file"
            name="file"
            accept=".csv,text/csv"
            required
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) e.currentTarget.form?.requestSubmit();
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={pending}
            className={`${btn} border-emerald-900 bg-emerald-900 text-white hover:bg-emerald-800 hover:text-white disabled:opacity-50`}
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Upload className="h-3.5 w-3.5" aria-hidden />}
            {pending ? "Importing…" : "Import CSV"}
          </button>
        </form>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        Fill the template in Excel (columns: name, sku, category, price…), save as <strong>CSV</strong>, then Import.
        Category = sub-category name (e.g. <em>Shoulder Bags</em>, <em>Neck Chains</em>). Separate multiple tags or
        image links with <strong>;</strong> in one cell. Rows with an existing <strong>SKU</strong> update that
        product; new SKUs are created.
      </p>

      {state ? (
        <div
          className={`mt-3 border px-4 py-3 text-sm ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
          role="status"
        >
          {state.error ? <p className="font-medium">{state.error}</p> : null}
          <p>
            {state.created ?? 0} product{state.created === 1 ? "" : "s"} created · {state.updated ?? 0} updated
          </p>
          {state.failed && state.failed.length > 0 ? (
            <ul className="mt-2 list-disc pl-5 text-xs">
              {state.failed.map((f) => (
                <li key={f.row}>
                  Row {f.row}: {f.reason}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
