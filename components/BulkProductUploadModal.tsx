"use client";

import { useState, type ChangeEvent } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Upload,
  X,
} from "lucide-react";
import {
  buildBulkProductPreview,
  createBulkProductTemplate,
  readBulkImageFiles,
  readBulkProductTable,
  type BulkProductDraft,
} from "@/lib/bulkProducts";
import {

  mapProductRow,
  PRODUCT_SELECT,
  type ProductRow,
} from "@/lib/mapProducts";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { BulkImportResult } from "./StoreProvider";
import { useStore } from "./StoreProvider";

const FIELD =
  "block min-h-11 w-full rounded-sm border border-lh-border bg-white px-3 py-2.5 text-sm text-lh-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta";

export function BulkProductUploadModal({ onClose }: { onClose: () => void }) {
  const { importBulkProducts, products } = useStore();
  const [spreadsheet, setSpreadsheet] = useState<File | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [archive, setArchive] = useState<File | null>(null);
  const [preview, setPreview] = useState<BulkProductDraft[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectionError, setSelectionError] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0, sku: "" });
  const [result, setResult] = useState<BulkImportResult | null>(null);

  const resetReview = () => {
    setReviewed(false);
    setPreview([]);
    setValidationErrors([]);
    setSelectionError("");
    setResult(null);
  };

  const onSpreadsheet = (event: ChangeEvent<HTMLInputElement>) => {
    setSpreadsheet(event.target.files?.[0] ?? null);
    resetReview();
  };

  const onImages = (event: ChangeEvent<HTMLInputElement>) => {
    setImageFiles(Array.from(event.target.files ?? []));
    resetReview();
  };

  const onArchive = (event: ChangeEvent<HTMLInputElement>) => {
    setArchive(event.target.files?.[0] ?? null);
    resetReview();
  };

  const review = async () => {
    if (!spreadsheet) {
      setSelectionError("Choose a CSV or Excel spreadsheet first.");
      return;
    }
    setBusy(true);
    setSelectionError("");
    try {
      const [table, safeImages] = await Promise.all([
        readBulkProductTable(spreadsheet),
        readBulkImageFiles(imageFiles, archive),
      ]);
      const { data, error } = await getBrowserClient()
        .from("products")
        .select(PRODUCT_SELECT);
      if (error)
        throw new Error(`Could not check existing products: ${error.message}`);
      const catalog = data
        ? (data as unknown as ProductRow[]).map(mapProductRow)
        : products;
      const { products: drafts, errors } = buildBulkProductPreview(
        table,
        catalog,
        safeImages,
      );
      setPreview(drafts);
      setValidationErrors(errors);
      setReviewed(true);
    } catch (error) {
      setSelectionError(
        error instanceof Error
          ? error.message
          : "The files could not be reviewed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const startImport = async () => {
    const ready = preview.filter((product) => product.errors.length === 0);
    if (!ready.length) return;
    setBusy(true);
    setProgress({ completed: 0, total: ready.length, sku: "" });
    try {
      const summary = await importBulkProducts(
        ready,
        (completed, total, sku) => {
          setProgress({ completed, total, sku });
        },
      );
      setResult(summary);
    } catch (error) {
      setSelectionError(
        error instanceof Error
          ? error.message
          : "The import could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const readyCount = preview.filter(
    (product) => product.errors.length === 0,
  ).length;
  const skippedCount = preview.length - readyCount;
  const progressPercent = progress.total
    ? Math.round((progress.completed / progress.total) * 100)
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-upload-title"
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-lh-plum/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <section className="my-auto max-h-[94dvh] w-full max-w-5xl overflow-y-auto rounded-sm border border-lh-border bg-white shadow-2xl sm:max-h-[90vh]">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-lh-border bg-white px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-sm bg-lh-lavender text-lh-purple">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-lh-magenta">
                Product management
              </p>
              <h2
                id="bulk-upload-title"
                className="font-serif text-xl font-semibold text-lh-purple sm:text-2xl"
              >
                Bulk Product Upload
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close bulk product upload"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-lh-muted transition hover:bg-lh-lavender hover:text-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-6 p-4 sm:p-7">
          <p className="max-w-3xl text-sm leading-6 text-lh-muted">
            Add or update products by SKU. Use one spreadsheet row for each size
            and colour combination. Existing variants not included in the sheet
            keep their current stock.
          </p>

          {!result && (
            <div className="grid gap-4 md:grid-cols-3">
              <UploadField
                title="1. Product spreadsheet"
                description="CSV or Excel (.xlsx)"
                icon={<FileSpreadsheet className="h-5 w-5" />}
              >
                <input
                  type="file"
                  accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={onSpreadsheet}
                  disabled={busy}
                  className={FIELD}
                  aria-label="Choose a CSV or Excel product spreadsheet"
                />
                {spreadsheet && (
                  <p className="mt-2 truncate text-xs text-lh-purple">
                    {spreadsheet.name}
                  </p>
                )}
              </UploadField>
              <UploadField
                title="2. Product images"
                description="Optional; filenames should match each SKU"
                icon={<ImagePlus className="h-5 w-5" />}
              >
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  onChange={onImages}
                  disabled={busy}
                  className={FIELD}
                  aria-label="Choose product images"
                />
                <p className="mt-2 text-[10px] leading-4 text-lh-muted">
                  {imageFiles.length
                    ? `${imageFiles.length} image${imageFiles.length === 1 ? "" : "s"} selected`
                    : "JPEG, PNG or WebP"}
                </p>
              </UploadField>
              <UploadField
                title="3. Image ZIP archive"
                description="Optional; image basenames match SKUs"
                icon={<Upload className="h-5 w-5" />}
              >
                <input
                  type="file"
                  accept=".zip,application/zip"
                  onChange={onArchive}
                  disabled={busy}
                  className={FIELD}
                  aria-label="Choose a ZIP archive of product images"
                />
                {archive && (
                  <p className="mt-2 truncate text-xs text-lh-purple">
                    {archive.name}
                  </p>
                )}
              </UploadField>
            </div>
          )}

          {!result && (
            <div className="flex flex-col gap-3 border-y border-lh-border py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-lh-muted">
                Template columns: SKU (saved as product slug), name, category,
                price, size, colour, stock and optional product details.
              </p>
              <a
                href={`data:text/csv;charset=utf-8,${encodeURIComponent(createBulkProductTemplate())}`}
                download="lingerie-haven-product-upload-template.csv"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-sm border border-lh-purple px-4 text-[10px] font-bold uppercase tracking-wider text-lh-purple transition hover:bg-lh-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
              >
                <Download className="h-4 w-4" /> Download template
              </a>
            </div>
          )}

          {selectionError && <Notice>{selectionError}</Notice>}
          {validationErrors.length > 0 && (
            <Notice>
              <ul className="list-inside list-disc space-y-1">
                {validationErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </Notice>
          )}

          {reviewed && !result && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <SummaryPill label="Products" value={preview.length} />
                <SummaryPill label="Ready" value={readyCount} good />
                <SummaryPill
                  label="Needs correction"
                  value={skippedCount}
                  bad={skippedCount > 0}
                />
                <SummaryPill
                  label="Creates"
                  value={
                    preview.filter((item) => item.action === "create").length
                  }
                />
                <SummaryPill
                  label="Updates"
                  value={
                    preview.filter((item) => item.action === "update").length
                  }
                />
              </div>
              {preview.length > 0 && (
                <div className="overflow-x-auto rounded-sm border border-lh-border">
                  <table className="w-full min-w-[700px] text-left text-xs">
                    <thead className="bg-lh-lavender text-[9px] font-bold uppercase tracking-wider text-lh-purple">
                      <tr>
                        <th className="px-3 py-3">SKU / product</th>
                        <th className="px-3 py-3">Category</th>
                        <th className="px-3 py-3">Variants</th>
                        <th className="px-3 py-3">Image</th>
                        <th className="px-3 py-3">Action / validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lh-border">
                      {preview.map((item) => (
                        <tr
                          key={item.slug}
                          className={
                            item.errors.length ? "bg-lh-roseLight/30" : ""
                          }
                        >
                          <td className="px-3 py-3 align-top">
                            <strong className="block text-lh-purple">
                              {item.slug}
                            </strong>
                            <span className="mt-1 block max-w-56 truncate text-lh-muted">
                              {item.name}
                            </span>
                          </td>
                          <td className="px-3 py-3 align-top">
                            {item.category}
                            {item.subcategory ? ` · ${item.subcategory}` : ""}
                            <span className="mt-1 block font-mono">
                              {item.price_ngn.toLocaleString("en-NG")} NGN
                            </span>
                          </td>
                          <td className="px-3 py-3 align-top">
                            {item.variants.map((variant) => (
                              <span
                                key={`${variant.size}-${variant.color}`}
                                className="mr-1 mb-1 inline-block rounded-sm bg-lh-lavender px-2 py-1"
                              >
                                {variant.size}
                                {variant.color ? ` · ${variant.color}` : ""} (
                                {variant.stock})
                              </span>
                            ))}
                          </td>
                          <td className="px-3 py-3 align-top text-lh-muted">
                            {item.imageFile
                              ? item.imageFile.name
                              : item.action === "update"
                                ? "Keep current"
                                : "Placeholder"}
                          </td>
                          <td className="px-3 py-3 align-top">
                            <span
                              className={`font-bold uppercase ${item.action === "create" ? "text-lh-purple" : "text-lh-magenta"}`}
                            >
                              {item.action}
                            </span>
                            {item.errors.length > 0 && (
                              <ul className="mt-1 list-inside list-disc space-y-1 text-[10px] leading-4 text-lh-magenta">
                                {item.errors.map((error) => (
                                  <li key={error}>{error}</li>
                                ))}
                              </ul>
                            )}
                            {item.warnings.map((warning) => (
                              <p
                                key={warning}
                                className="mt-1 text-[10px] text-lh-muted"
                              >
                                {warning}
                              </p>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {readyCount > 0 && (
                <p className="text-xs text-lh-muted">
                  {skippedCount
                    ? `${skippedCount} product${skippedCount === 1 ? "" : "s"} with errors will be skipped. `
                    : ""}
                  Listed stock replaces stock only for the size/colour variants
                  in this file.
                </p>
              )}
            </div>
          )}

          {busy && progress.total > 0 && (
            <div aria-live="polite" className="space-y-2">
              <div className="flex justify-between gap-3 text-xs text-lh-muted">
                <span>
                  Importing {progress.sku ? `${progress.sku}…` : "products…"}
                </span>
                <span>
                  {progress.completed} / {progress.total}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Product import progress"
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-valuenow={progress.completed}
                className="h-2 overflow-hidden rounded-full bg-lh-lavender"
              >
                <div
                  className="h-full bg-lh-magenta transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-sm border border-lh-border bg-lh-lavender/60 p-4">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-lh-purple"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-semibold text-lh-purple">
                    Import finished
                  </h3>
                  <p className="mt-1 text-sm text-lh-muted">
                    {result.succeeded.length} succeeded · {result.failed.length}{" "}
                    failed
                    {skippedCount
                      ? ` · ${skippedCount} skipped during validation`
                      : ""}
                  </p>
                </div>
              </div>
              {result.failed.length > 0 && (
                <div className="rounded-sm border border-lh-roseBorder bg-lh-roseLight/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-lh-magenta">
                    Products not imported
                  </h3>
                  <ul className="mt-2 space-y-2 text-xs text-lh-ink">
                    {result.failed.map(({ sku, reason }) => (
                      <li key={sku}>
                        <strong>{sku}:</strong> {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <footer className="flex flex-col-reverse gap-2 border-t border-lh-border pt-4 sm:flex-row sm:justify-end">
            {result ? (
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-sm bg-lh-purple px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-lh-purpleDark"
              >
                Done
              </button>
            ) : reviewed ? (
              <>
                <button
                  type="button"
                  onClick={resetReview}
                  disabled={busy}
                  className="min-h-11 rounded-sm border border-lh-border px-5 text-xs font-bold uppercase tracking-wider text-lh-muted hover:bg-lh-lavender disabled:opacity-50"
                >
                  Change files
                </button>
                <button
                  type="button"
                  onClick={startImport}
                  disabled={busy || readyCount === 0}
                  className="min-h-11 rounded-sm bg-lh-magenta px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-lh-magentaHover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy
                    ? "Importing…"
                    : `Import ${readyCount} product${readyCount === 1 ? "" : "s"}`}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  className="min-h-11 rounded-sm border border-lh-border px-5 text-xs font-bold uppercase tracking-wider text-lh-muted hover:bg-lh-lavender disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={review}
                  disabled={busy}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-lh-purple px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-lh-purpleDark disabled:opacity-50"
                >
                  {busy ? "Reviewing…" : "Review products"}
                </button>
              </>
            )}
          </footer>
        </div>
      </section>
    </div>
  );
}

function UploadField({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-sm border border-lh-border bg-lh-lavender/30 p-4">
      <div className="mb-3 flex items-start gap-2.5 text-lh-purple">
        {icon}
        <div>
          <h3 className="text-xs font-bold">{title}</h3>
          <p className="mt-1 text-[10px] leading-4 text-lh-muted">
            {description}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-sm border border-lh-roseBorder bg-lh-roseLight/50 p-3 text-xs leading-5 text-lh-magenta"
    >
      {children}
    </div>
  );
}

function SummaryPill({
  label,
  value,
  good = false,
  bad = false,
}: {
  label: string;
  value: number;
  good?: boolean;
  bad?: boolean;
}) {
  return (
    <span
      className={`rounded-sm border px-3 py-2 text-[10px] font-bold uppercase tracking-wider ${
        good
          ? "border-lh-border bg-lh-lavender text-lh-purple"
          : bad
            ? "border-lh-roseBorder bg-lh-roseLight text-lh-magenta"
            : "border-lh-border bg-white text-lh-muted"
      }`}
    >
      {label}: {value}
    </span>
  );
}
