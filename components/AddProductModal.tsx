"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { CATEGORY_META } from "@/lib/data";
import {
  BRA_BANDS,
  BRA_CUPS,
  isBraSubcategory,
  isLingerieNonBra,
  sortSizes,
  STANDARD_SIZES,
} from "@/lib/sizes";
import { Icon } from "./Icon";
import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";

const CATEGORIES = [
  "Lingerie",
  "Shapewear",
  "Nightwear",
  "Swimwear",
  "Men’s wear",
  "Bath and Body",
  "Kids wear",
  "Accessories",
];

const FIELD =
  "w-full min-h-11 border border-lh-border bg-white px-3 py-2.5 text-sm text-lh-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm";
const LABEL =
  "block text-[10px] uppercase tracking-[0.14em] text-lh-muted font-bold mb-1.5";
const UPLOAD_PROMPT = "Choose image file from computer or phone";

function AddProductForm() {
  const { addProduct, closeModal, showToast, backend } = useStore();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Lingerie");
  const [subcategory, setSubcategory] = useState("Bras");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [badge, setBadge] = useState("");
  const [brand, setBrand] = useState("");
  const [sizes, setSizes] = useState<string[]>([]);
  const [colorInput, setColorInput] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [fileLabel, setFileLabel] = useState(UPLOAD_PROMPT);

  const subs = CATEGORY_META[category]?.subcategories ?? [];

  const sizeOptionsFor = (cat: string, sub: string) =>
    isLingerieNonBra(cat, sub)
      ? STANDARD_SIZES
      : (CATEGORY_META[cat]?.sizes ?? []);

  const defaultSizes = (cat: string, sub: string) =>
    isBraSubcategory(cat, sub)
      ? []
      : isLingerieNonBra(cat, sub)
        ? STANDARD_SIZES
        : sizeOptionsFor(cat, sub).slice(0, 5);

  const onCategoryChange = (value: string) => {
    setCategory(value);
    const nextSub = (CATEGORY_META[value]?.subcategories ?? [])[0] ?? "";
    setSubcategory(nextSub);
    setSizes(defaultSizes(value, nextSub));
  };

  const onSubcategoryChange = (value: string) => {
    setSubcategory(value);
    setSizes(defaultSizes(category, value));
  };

  const toggleSize = (size: string) =>
    setSizes((current) =>
      current.includes(size)
        ? current.filter((x) => x !== size)
        : [...current, size],
    );

  const isBra = isBraSubcategory(category, subcategory);

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageDataUrl(
        typeof ev.target?.result === "string" ? ev.target.result : null,
      );
      setFileLabel(file.name);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (sizes.length === 0) {
      showToast("Select at least one size");
      return;
    }
    const colors = Array.from(
      new Set(
        colorInput
          .split(",")
          .map((color) => color.trim().toLowerCase())
          .filter(Boolean),
      ),
    );
    if (colors.some((color) => color.length > 40)) {
      showToast("Colour names must be 40 characters or fewer");
      return;
    }
    setSaving(true);
    addProduct({
      name,
      category,
      subcategory,
      price: Number(price),
      stock: Number(stock),
      badge,
      brand,
      sizes: sortSizes(sizes),
      colors,
      imageDataUrl,
      imageFile,
    }).finally(() => setSaving(false));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-product-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-lh-plum/70 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="my-auto max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-sm border border-lh-border bg-white p-4 shadow-2xl sm:max-h-[90vh] sm:p-8">
        <div className="flex justify-between items-center pb-4 border-b border-lh-border">
          <h3
            id="add-product-title"
            className="serif-title text-2xl font-semibold text-lh-purple"
          >
            Add a Product
          </h3>
          <button
            onClick={() => closeModal("addProduct")}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center text-lh-muted hover:text-lh-purple focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 mt-6 text-xs">
          <div>
            <label className={LABEL} htmlFor="product-title">
              Product Title
            </label>
            <input
              id="product-title"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={FIELD}
              placeholder="e.g. Lace Balconette Bra"
            />
          </div>

          <div>
            <label className={LABEL} htmlFor="product-brand">
              Brand
            </label>
            <input
              id="product-brand"
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className={FIELD}
              placeholder="Brand or maker (optional)"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={LABEL} htmlFor="product-category">
                Category
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => onCategoryChange(e.target.value)}
                className={FIELD}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL} htmlFor="product-subcategory">
                Subcategory
              </label>
              <select
                id="product-subcategory"
                value={subcategory}
                onChange={(e) => onSubcategoryChange(e.target.value)}
                disabled={subs.length === 0}
                className={FIELD}
              >
                {subs.length > 0 ? (
                  subs.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))
                ) : (
                  <option value="">General (No Subcategory)</option>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={LABEL} htmlFor="product-price">
                Price (₦)
              </label>
              <input
                id="product-price"
                type="number"
                required
                min={1000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={FIELD}
                placeholder="35000"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="product-stock">
                {backend === "supabase" ? "Stock / Size" : "Stock"}
              </label>
              <input
                id="product-stock"
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className={FIELD}
                placeholder="12"
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="product-badge">
                Short Product Label (Optional)
              </label>
              <input
                id="product-badge"
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className={FIELD}
                placeholder="e.g. New arrival"
              />
            </div>
          </div>

          <div>
            <label className={LABEL} htmlFor="product-colors">
              Colours (Optional)
            </label>
            <input
              id="product-colors"
              type="text"
              value={colorInput}
              onChange={(e) => setColorInput(e.target.value)}
              className={FIELD}
              placeholder="e.g. black, ivory, plum"
            />
            <p className="mt-1 text-[10px] text-lh-muted">
              Separate colours with commas. The stock amount above applies to every size and colour combination.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={LABEL + " mb-0"}>
                {isBra ? "Available Bra Sizes" : "Available Sizes"}
              </label>
              <span className="text-lh-muted">{sizes.length} selected</span>
            </div>
            {isBra ? (
              <div className="border border-lh-border rounded-sm p-3 overflow-x-auto">
                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `auto repeat(${BRA_CUPS.length}, minmax(2.75rem, 1fr))`,
                  }}
                >
                  <span />
                  {BRA_CUPS.map((cup) => (
                    <span
                      key={cup}
                      className="text-center text-[10px] font-bold text-lh-muted uppercase"
                    >
                      {cup}
                    </span>
                  ))}
                  {BRA_BANDS.map((band) => (
                    <div key={band} className="contents">
                      <span className="text-[10px] font-bold text-lh-muted self-center pr-1">
                        {band}
                      </span>
                      {BRA_CUPS.map((cup) => {
                        const size = `${band}${cup}`;
                        const on = sizes.includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleSize(size)}
                            className={`min-h-10 px-1 py-1.5 text-[10px] font-bold uppercase rounded-sm border transition ${
                              on
                                ? "bg-lh-magenta border-lh-magenta text-white"
                                : "bg-lh-lavender/50 border-lh-border text-lh-purple hover:border-lh-magenta"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sizeOptionsFor(category, subcategory).map((size) => {
                  const on = sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSize(size)}
                      className={`min-h-11 px-3 py-1.5 text-[10px] font-bold uppercase rounded-sm border transition ${
                        on
                          ? "bg-lh-magenta border-lh-magenta text-white"
                          : "bg-lh-lavender/50 border-lh-border text-lh-purple hover:border-lh-magenta"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
            {isBra && sizes.length > 0 && (
              <p className="mt-2 text-lh-muted">
                {sortSizes(sizes).join(", ")}
              </p>
            )}
          </div>

          <div>
            <label className={LABEL} htmlFor="product-image">
              Select Product Image From Device
            </label>
            <div className="border-2 border-dashed border-lh-purple/30 bg-lh-lavender/50 p-4 text-center cursor-pointer hover:border-lh-magenta transition-colors relative rounded-sm">
              <input
                type="file"
                id="product-image"
                accept="image/*"
                onChange={onFile}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Icon
                name="upload"
                className="w-6 h-6 mx-auto text-lh-purple mb-1"
              />
              <span className="text-lh-muted block font-medium">
                {fileLabel}
              </span>
            </div>
            {imageDataUrl && (
              <div className="mt-3">
                <SafeImg
                  src={imageDataUrl}
                  alt="Product Preview"
                  className="w-20 h-24 object-cover border border-lh-border rounded-sm"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-12 py-3.5 bg-lh-purple text-white uppercase tracking-widest font-bold hover:bg-lh-purpleDark transition-colors mt-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta focus-visible:ring-offset-2"
          >
            {saving ? "Saving…" : "Publish to Storefront"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AddProductModal() {
  const { modals } = useStore();
  // Mounted only while open, so the form resets every time (the original reset it after each save).
  return modals.addProduct ? <AddProductForm /> : null;
}
