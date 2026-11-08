/**
 * Shared CSV helpers for the admin products import/export.
 * Plain module (no "use server") so route handlers and actions can both use it.
 */

export const PRODUCT_CSV_COLUMNS = [
  "name",
  "sku",
  "slug",
  "category",
  "brand",
  "gender",
  "price",
  "comparePrice",
  "stock",
  "description",
  "tags",
  "images",
  "isActive",
  "isFeatured",
  "isBestSeller",
] as const;

export type ProductCsvRow = Record<(typeof PRODUCT_CSV_COLUMNS)[number], string>;

/** Escape one CSV cell (RFC-4180 style: quote when needed, double the quotes). */
export function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/** Serialize rows using PRODUCT_CSV_COLUMNS as the header. */
export function productsToCsv(rows: ProductCsvRow[]): string {
  const header = PRODUCT_CSV_COLUMNS.join(",");
  const body = rows.map((r) => PRODUCT_CSV_COLUMNS.map((c) => csvEscape(r[c] ?? "")).join(",")).join("\n");
  return `${header}\n${body}\n`;
}

/** The downloadable template with two example rows. */
export function productsTemplateCsv(): string {
  return productsToCsv([
    {
      name: "Example Quilted Shoulder Bag",
      sku: "ZV-B-901",
      slug: "",
      category: "Shoulder Bags",
      brand: "Zevar Signature",
      gender: "women",
      price: "5450",
      comparePrice: "7000",
      stock: "12",
      description: "Write the full product description here.",
      tags: "bags;leather;gift",
      images: "/products/bag-01.webp;/products/bag-02.webp",
      isActive: "true",
      isFeatured: "false",
      isBestSeller: "false",
    },
    {
      name: "Example Steel Chain Bracelet (Men)",
      sku: "ZV-M-901",
      slug: "",
      category: "mens-bracelets",
      brand: "",
      gender: "men",
      price: "1450",
      comparePrice: "",
      stock: "20",
      description: "",
      tags: "",
      images: "",
      isActive: "true",
      isFeatured: "",
      isBestSeller: "",
    },
  ]);
}

/**
 * Minimal quoted-CSV parser: handles "quoted,cells", "" escapes, CRLF and
 * newlines inside quotes. Returns rows of raw cells (BOM stripped).
 */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    if (row.length > 1 || row[0] !== "") rows.push(row);
  }
  return rows;
}

/** Turn parsed cells into row objects keyed by the header row. */
export function csvRowsToObjects(rows: string[][]): { headers: string[]; rows: Record<string, string>[] } {
  if (rows.length === 0) return { headers: [], rows: [] };
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const out: Record<string, string>[] = [];
  for (let i = 1; i < rows.length; i++) {
    const obj: Record<string, string> = {};
    headers.forEach((h, ci) => {
      obj[h] = (rows[i][ci] ?? "").trim();
    });
    out.push(obj);
  }
  return { headers, rows: out };
}

/** Parse an integer cell that may contain thousand separators ("1,250"). */
export function csvInt(value: string): number | null {
  const cleaned = value.replace(/[, ৳]/g, "");
  if (cleaned === "") return null;
  const n = Number.parseInt(cleaned, 10);
  return Number.isFinite(n) ? n : null;
}

/** Parse a yes/no style cell; null when blank. */
export function csvBool(value: string): boolean | null {
  const v = value.trim().toLowerCase();
  if (["true", "yes", "1", "y"].includes(v)) return true;
  if (["false", "no", "0", "n"].includes(v)) return false;
  return null;
}
