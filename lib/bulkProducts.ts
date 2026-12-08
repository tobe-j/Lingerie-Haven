import Papa from "papaparse";
import { AsyncUnzipInflate, Unzip } from "fflate";
import { CATEGORY_META } from "./data";
import {
  BRA_BANDS,
  BRA_CUPS,
  isBraSubcategory,
  isLingerieNonBra,
  sortSizes,
  STANDARD_SIZES,
} from "./sizes";
import type { Product, ProductVariant } from "./types";

export const BULK_PRODUCT_HEADERS = [
  "sku",
  "name",
  "brand",
  "category",
  "subcategory",
  "price_ngn",
  "badge",
  "active",
  "size",
  "color",
  "stock",
  "image_filename",
] as const;

const REQUIRED_HEADERS = [
  "sku",
  "name",
  "category",
  "price_ngn",
  "size",
  "stock",
];
const MAX_SHEET_BYTES = 10 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 500;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 100 * 1024 * 1024;
const MAX_DATABASE_INTEGER = 2_147_483_647;
const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export interface BulkProductDraft {
  slug: string;
  name: string;
  brand: string | null;
  category: string;
  subcategory: string;
  price_ngn: number;
  badge: string | null;
  active?: boolean;
  imageFile?: File;
  variants: ProductVariant[];
  action: "create" | "update";
  errors: string[];
  warnings: string[];
  sourceRows: number[];
}

export interface BulkProductTable {
  rows: unknown[][];
  firstRow: number;
}

const text = (value: unknown) =>
  value === null || value === undefined
    ? ""
    : typeof value === "string"
      ? value.trim()
      : String(value).trim();

const headerKey = (value: unknown) => {
  const key = text(value)
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (key === "slug" || key === "sku_(product_slug)") return "sku";
  if (key === "price") return "price_ngn";
  if (key === "colour") return "color";
  return key;
};

export async function readBulkProductTable(
  file: File,
): Promise<BulkProductTable> {
  if (file.size === 0 || file.size > MAX_SHEET_BYTES) {
    throw new Error("Choose a non-empty spreadsheet smaller than 10 MB.");
  }
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "csv") {
    const parsed = Papa.parse<string[]>(await file.text(), {
      skipEmptyLines: "greedy",
    });
    const fatal = parsed.errors.find(
      (error) => error.type === "Quotes" || error.type === "Delimiter",
    );
    if (fatal)
      throw new Error(
        `Could not read the CSV near row ${(fatal.row ?? 0) + 1}: ${fatal.message}`,
      );
    return { rows: parsed.data, firstRow: 1 };
  }
  if (extension === "xlsx") {
    const { default: readXlsxFile } = await import("read-excel-file/browser");
    const sheets = await readXlsxFile(file);
    const sheet = sheets.find(
      (candidate) =>
        candidate.data.length > 0 &&
        candidate.data[0].some((cell) => headerKey(cell) === "sku"),
    );
    if (!sheet)
      throw new Error("The workbook needs a worksheet with a SKU column.");
    return { rows: sheet.data, firstRow: 1 };
  }
  throw new Error("Choose a .csv or .xlsx spreadsheet.");
}

export function buildBulkProductPreview(
  table: BulkProductTable,
  catalog: Product[],
  imageFiles: File[] = [],
): { products: BulkProductDraft[]; errors: string[] } {
  if (table.rows.length < 2)
    return {
      products: [],
      errors: ["The spreadsheet has a header row but no product rows."],
    };
  const headers = table.rows[0].map(headerKey);
  const duplicateHeaders = headers.filter(
    (header, index) => header && headers.indexOf(header) !== index,
  );
  const errors: string[] = [];
  if (duplicateHeaders.length)
    errors.push(
      `Duplicate columns: ${Array.from(new Set(duplicateHeaders)).join(", ")}.`,
    );
  const missingHeaders = REQUIRED_HEADERS.filter(
    (header) => !headers.includes(header),
  );
  if (missingHeaders.length)
    errors.push(`Missing required columns: ${missingHeaders.join(", ")}.`);
  if (errors.length) return { products: [], errors };

  const existingBySku = new Map(
    catalog.map((product) => [product.slug.toLowerCase(), product]),
  );
  const imageIndex = indexImages(imageFiles);
  const groups = new Map<
    string,
    BulkProductDraft & {
      identity: string;
      variantKeys: Set<string>;
      imageName?: string;
    }
  >();

  for (const [index, row] of table.rows.slice(1).entries()) {
    const rowNumber = index + table.firstRow + 1;
    if (row.every((value) => text(value) === "")) continue;
    const record = Object.fromEntries(
      headers.map((header, cell) => [header, row[cell] ?? ""]),
    );
    const sku = text(record.sku).toLowerCase();
    const rowErrors: string[] = [];
    if (
      row.length > headers.length &&
      row.slice(headers.length).some((value) => text(value) !== "")
    ) {
      rowErrors.push("This row contains values beyond the last column header.");
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sku) || sku.length > 120) {
      rowErrors.push(
        "SKU must be a lowercase slug using letters, numbers, and hyphens.",
      );
    }

    const name = text(record.name);
    const category = text(record.category);
    const categoryMeta = CATEGORY_META[category];
    const subcategory = text(record.subcategory);
    const price = parseInteger(record.price_ngn);
    const sizeInput = text(record.size);
    const size = normalizeSize(category, subcategory, sizeInput);
    const color = text(record.color).toLowerCase();
    const stock = parseInteger(record.stock);
    const brand = text(record.brand) || null;
    const badge = text(record.badge) || null;
    const active = parseActive(record.active);
    const imageName = text(record.image_filename);

    if (!name || name.length > 160)
      rowErrors.push("Name is required and must be 160 characters or fewer.");
    if (!categoryMeta) rowErrors.push(`Unknown category "${category}".`);
    if (categoryMeta?.subcategories.length) {
      if (!subcategory)
        rowErrors.push("A subcategory is required for this category.");
      else if (!categoryMeta.subcategories.includes(subcategory))
        rowErrors.push(`Invalid subcategory "${subcategory}".`);
    } else if (subcategory) {
      rowErrors.push(`Category "${category}" does not use a subcategory.`);
    }
    if (price === null || price < 1 || price > MAX_DATABASE_INTEGER) {
      rowErrors.push(
        "Price must be a positive whole number in NGN within the database range.",
      );
    }
    if (!size)
      rowErrors.push(
        `Size "${sizeInput}" is not valid for ${category}${subcategory ? ` / ${subcategory}` : ""}.`,
      );
    if (stock === null || stock < 0 || stock > MAX_DATABASE_INTEGER) {
      rowErrors.push(
        "Stock must be a whole number within the database range and at least zero.",
      );
    }
    if (color.length > 40 || /[\u0000-\u001f]/.test(color))
      rowErrors.push("Colour must be 40 characters or fewer.");
    if (brand && brand.length > 120)
      rowErrors.push("Brand must be 120 characters or fewer.");
    if (badge && badge.length > 60)
      rowErrors.push("Badge must be 60 characters or fewer.");
    if (active === null)
      rowErrors.push("Active must be true/false, yes/no, or 1/0.");

    if (!sku) continue;
    let group = groups.get(sku);
    const common = JSON.stringify([
      name,
      brand,
      category,
      subcategory,
      price,
      badge,
      active,
      imageName,
    ]);
    if (!group) {
      const existing = existingBySku.get(sku);
      group = {
        slug: sku,
        name,
        brand,
        category,
        subcategory,
        price_ngn: price ?? 0,
        badge,
        ...(active === undefined || active === null ? {} : { active }),
        action: existing ? "update" : "create",
        errors: [],
        warnings: [],
        sourceRows: [],
        variants: [],
        identity: common,
        variantKeys: new Set<string>(),
        ...(imageName ? { imageName } : {}),
      };
      groups.set(sku, group);
    } else if (group.identity !== common) {
      rowErrors.push(
        "Rows for the same SKU must have identical product details.",
      );
    }

    group.sourceRows.push(rowNumber);
    group.errors.push(
      ...rowErrors.map((message) => `Row ${rowNumber}: ${message}`),
    );
    if (size && color.length <= 40) {
      const variantKey = `${size.toLowerCase()}\u0000${color}`;
      if (group.variantKeys.has(variantKey)) {
        group.errors.push(
          `Row ${rowNumber}: Duplicate size/colour variant for SKU "${sku}".`,
        );
      } else {
        group.variantKeys.add(variantKey);
        if (stock !== null && stock >= 0 && stock <= MAX_DATABASE_INTEGER) {
          group.variants.push({ size, color, stock });
        }
      }
    }
  }

  const products = Array.from(groups.values()).map((group) => {
    if (group.variants.length > 120) {
      group.errors.push(
        `SKU "${group.slug}" has more than 120 variants; split it into smaller products.`,
      );
    }
    const imageKey = (
      group.imageName ? basenameWithoutExtension(group.imageName) : group.slug
    ).toLowerCase();
    const matches = imageIndex.get(imageKey) ?? [];
    if (matches.length > 1)
      group.errors.push(`More than one image matches SKU "${group.slug}".`);
    else if (matches.length === 1) group.imageFile = matches[0];
    else if (!existingBySku.get(group.slug)?.image)
      group.warnings.push(
        "No matching image; a category placeholder will be used.",
      );

    const draft: BulkProductDraft = {
      slug: group.slug,
      name: group.name,
      brand: group.brand,
      category: group.category,
      subcategory: group.subcategory,
      price_ngn: group.price_ngn,
      badge: group.badge,
      ...(group.active === undefined ? {} : { active: group.active }),
      ...(group.imageFile ? { imageFile: group.imageFile } : {}),
      variants: group.variants,
      action: group.action,
      errors: group.errors,
      warnings: group.warnings,
      sourceRows: group.sourceRows,
    };
    const sizeOrder = sortSizes(draft.variants.map((variant) => variant.size));
    draft.variants.sort(
      (a, b) =>
        sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size) ||
        a.color.localeCompare(b.color),
    );
    return draft;
  });

  if (!products.length) errors.push("No valid product rows were found.");
  return { products, errors };
}

export async function readBulkImageFiles(
  imageFiles: File[],
  archive?: File | null,
): Promise<File[]> {
  const selected = imageFiles.map((file) => normalizeImageFile(file));
  if (selected.length > MAX_ARCHIVE_ENTRIES)
    throw new Error("Choose no more than 500 product images.");
  let totalSize = selected.reduce((total, file) => total + file.size, 0);
  if (
    selected.some((file) => file.size > MAX_IMAGE_BYTES) ||
    totalSize > MAX_TOTAL_IMAGE_BYTES
  ) {
    throw new Error(
      "Each image must be 10 MB or smaller, and total image size must be under 100 MB.",
    );
  }
  for (const file of selected) {
    if (!(await isSupportedImage(file)))
      throw new Error(
        `"${file.name}" is not a supported JPEG, PNG, or WebP image.`,
      );
  }

  if (archive) {
    if (archive.size === 0 || archive.size > MAX_ARCHIVE_BYTES) {
      throw new Error("Choose a non-empty ZIP archive smaller than 25 MB.");
    }
    const extracted = await extractArchiveImages(archive);
    if (selected.length + extracted.length > MAX_ARCHIVE_ENTRIES)
      throw new Error("The archive contains too many images.");
    totalSize += extracted.reduce((total, file) => total + file.size, 0);
    if (totalSize > MAX_TOTAL_IMAGE_BYTES)
      throw new Error("Total image size must be under 100 MB.");
    selected.push(...extracted);
  }
  return selected;
}

export function createBulkProductTemplate(): string {
  return `\uFEFF${Papa.unparse({ fields: [...BULK_PRODUCT_HEADERS], data: [] })}`;
}

function parseInteger(value: unknown): number | null {
  if (typeof value === "number")
    return Number.isSafeInteger(value) ? value : null;
  const cleaned = text(value).replace(/,/g, "");
  if (!/^-?\d+$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseActive(value: unknown): boolean | null | undefined {
  const raw = text(value).toLowerCase();
  if (!raw) return undefined;
  if (value === true || ["true", "yes", "1"].includes(raw)) return true;
  if (value === false || ["false", "no", "0"].includes(raw)) return false;
  return null;
}

function normalizeSize(
  category: string,
  subcategory: string,
  value: string,
): string | null {
  if (!value) return null;
  let allowed: string[] = [];
  if (isBraSubcategory(category, subcategory)) {
    allowed = BRA_BANDS.flatMap((band) =>
      BRA_CUPS.map((cup) => `${band}${cup}`),
    );
  } else if (isLingerieNonBra(category, subcategory)) {
    allowed = STANDARD_SIZES;
  } else {
    allowed = CATEGORY_META[category]?.sizes ?? [];
  }
  return (
    allowed.find((size) => size.toLowerCase() === value.toLowerCase()) ?? null
  );
}

function indexImages(files: File[]): Map<string, File[]> {
  const result = new Map<string, File[]>();
  for (const file of files) {
    const key = basenameWithoutExtension(file.name).toLowerCase();
    result.set(key, [...(result.get(key) ?? []), file]);
  }
  return result;
}

function basenameWithoutExtension(value: string): string {
  const basename = value.replace(/\\/g, "/").split("/").pop() ?? "";
  return basename.replace(/\.[^.]+$/, "");
}

async function isSupportedImage(file: File): Promise<boolean> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const expectedType = IMAGE_TYPES[extension];
  if (!expectedType || file.size === 0 || file.size > MAX_IMAGE_BYTES)
    return false;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (extension === "jpg" || extension === "jpeg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (extension === "png")
    return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  return (
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}

function normalizeImageFile(file: File): File {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = IMAGE_TYPES[extension];
  return type && file.type !== type
    ? new File([file], file.name, { type })
    : file;
}

async function extractArchiveImages(archive: File): Promise<File[]> {
  const compressed = new Uint8Array(await archive.arrayBuffer());
  return new Promise((resolve, reject) => {
    let entries = 0;
    let extractedBytes = 0;
    let failed = false;
    const tasks: Promise<File | null>[] = [];
    const unzip = new Unzip((entry) => {
      entries += 1;
      if (entries > MAX_ARCHIVE_ENTRIES) {
        failed = true;
        reject(new Error("The ZIP archive contains too many files."));
        return;
      }
      const path = entry.name.replace(/\\/g, "/");
      if (failed) return;
      if (
        path.startsWith("/") ||
        path.split("/").some((part) => part === "..")
      ) {
        failed = true;
        reject(new Error("The ZIP archive contains an unsafe file path."));
        return;
      }
      const name = path.split("/").pop() ?? "";
      const extension = name.split(".").pop()?.toLowerCase() ?? "";
      if (!IMAGE_TYPES[extension]) return;
      if ((entry.originalSize ?? 0) > MAX_IMAGE_BYTES) {
        failed = true;
        reject(new Error(`An image in the ZIP archive exceeds 10 MB: ${name}`));
        return;
      }

      tasks.push(
        new Promise((resolveFile, rejectFile) => {
          const chunks: Uint8Array[] = [];
          let fileBytes = 0;
          entry.ondata = (error, chunk, final) => {
            if (error) {
              failed = true;
              rejectFile(
                new Error(`Could not extract "${name}" from the ZIP archive.`),
              );
              return;
            }
            fileBytes += chunk.length;
            extractedBytes += chunk.length;
            if (
              fileBytes > MAX_IMAGE_BYTES ||
              extractedBytes > MAX_TOTAL_IMAGE_BYTES
            ) {
              failed = true;
              entry.terminate();
              rejectFile(
                new Error("The ZIP archive exceeds the image size limits."),
              );
              return;
            }
            chunks.push(chunk);
            if (final) {
              const content = new Uint8Array(fileBytes);
              let offset = 0;
              for (const part of chunks) {
                content.set(part, offset);
                offset += part.length;
              }
              const file = new File([content], name, {
                type: IMAGE_TYPES[extension],
              });
              void isSupportedImage(file).then((supported) =>
                supported
                  ? resolveFile(file)
                  : rejectFile(
                      new Error(`"${name}" is not a valid image file.`),
                    ),
              );
            }
          };
          try {
            entry.start();
          } catch {
            failed = true;
            rejectFile(
              new Error(`Could not decompress "${name}" from the ZIP archive.`),
            );
          }
        }),
      );
    });
    unzip.register(AsyncUnzipInflate);
    try {
      unzip.push(compressed, true);
    } catch {
      reject(
        new Error(
          "The ZIP archive is invalid or uses an unsupported compression method.",
        ),
      );
      return;
    }
    void Promise.all(tasks)
      .then((files) => {
        if (!failed)
          resolve(files.filter((file): file is File => Boolean(file)));
      })
      .catch(reject);
  });
}
