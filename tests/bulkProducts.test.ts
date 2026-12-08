import { describe, expect, it } from "vitest";
import {
  buildBulkProductPreview,
  createBulkProductTemplate,
  readBulkProductTable,
  type BulkProductTable,
} from "@/lib/bulkProducts";
import type { Product } from "@/lib/types";

const existingProduct: Product = {
  id: "product-1",
  slug: "lace-bra",
  name: "Lace Bra",
  category: "Lingerie",
  subcategory: "Bras",
  price: 25000,
  stock: 2,
  badge: "",
  sizes: ["34B"],
  variants: [{ size: "34B", color: "black", stock: 2 }],
  image: "/existing.jpg",
};

const table = (rows: unknown[][]): BulkProductTable => ({ rows, firstRow: 1 });
const headers = [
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
];

describe("bulk product imports", () => {
  it("parses CSV data and exports a spreadsheet template with database-mapped fields", async () => {
    const file = new File(
      [
        '\uFEFFsku,name,category,subcategory,price_ngn,size,color,stock\nlace-bra,"Lace, Bra",Lingerie,Bras,25000,34B,black,4',
      ],
      "products.csv",
      { type: "text/csv" },
    );
    const parsed = await readBulkProductTable(file);

    expect(parsed.rows[1]).toEqual([
      "lace-bra",
      "Lace, Bra",
      "Lingerie",
      "Bras",
      "25000",
      "34B",
      "black",
      "4",
    ]);
    expect(createBulkProductTemplate()).toContain(
      "sku,name,brand,category,subcategory,price_ngn",
    );
    expect(createBulkProductTemplate()).toContain(
      "size,color,stock,image_filename",
    );
  });

  it("groups size/colour rows by SKU, marks updates, and preserves distinct variants", () => {
    const result = buildBulkProductPreview(
      table([
        headers,
        [
          "lace-bra",
          "Lace Bra",
          "LH",
          "Lingerie",
          "Bras",
          26000,
          "",
          "",
          "34B",
          "black",
          4,
          "",
        ],
        [
          "lace-bra",
          "Lace Bra",
          "LH",
          "Lingerie",
          "Bras",
          26000,
          "",
          "",
          "34B",
          "ivory",
          3,
          "",
        ],
      ]),
      [existingProduct],
    );

    expect(result.errors).toEqual([]);
    expect(result.products).toHaveLength(1);
    expect(result.products[0]).toMatchObject({
      slug: "lace-bra",
      action: "update",
      variants: [
        { size: "34B", color: "black", stock: 4 },
        { size: "34B", color: "ivory", stock: 3 },
      ],
      errors: [],
    });
  });

  it("associates an uploaded image whose basename matches the SKU", () => {
    const image = new File(["image"], "new-bra.webp", { type: "image/webp" });
    const result = buildBulkProductPreview(
      table([
        headers,
        [
          "new-bra",
          "New Bra",
          "",
          "Lingerie",
          "Bras",
          25000,
          "",
          "",
          "34B",
          "",
          2,
          "",
        ],
      ]),
      [],
      [image],
    );

    expect(result.products[0].imageFile).toBe(image);
    expect(result.products[0].warnings).toEqual([]);
  });

  it("reports repeated variants and invalid fields instead of silently importing them", () => {
    const result = buildBulkProductPreview(
      table([
        headers,
        [
          "new-bra",
          "New Bra",
          "",
          "Lingerie",
          "Bras",
          "25000",
          "",
          "",
          "34B",
          "black",
          "2",
          "",
        ],
        [
          "new-bra",
          "New Bra",
          "",
          "Lingerie",
          "Bras",
          "25000",
          "",
          "",
          "34B",
          "black",
          "-1",
          "",
        ],
      ]),
      [],
    );

    expect(result.products[0].errors).toContain(
      'Row 3: Duplicate size/colour variant for SKU "new-bra".',
    );
    expect(result.products[0].errors).toContain(
      "Row 3: Stock must be a whole number within the database range and at least zero.",
    );
  });

  it("blocks sheets missing required columns and conflicting product details", () => {
    const missingColumn = buildBulkProductPreview(
      table([
        ["sku", "name"],
        ["one", "One"],
      ]),
      [],
    );
    expect(missingColumn.errors[0]).toContain(
      "Missing required columns: category, price_ngn, size, stock.",
    );

    const conflicts = buildBulkProductPreview(
      table([
        headers,
        [
          "new-bra",
          "First Name",
          "",
          "Lingerie",
          "Bras",
          25000,
          "",
          "",
          "34B",
          "",
          1,
          "",
        ],
        [
          "new-bra",
          "Different Name",
          "",
          "Lingerie",
          "Bras",
          25000,
          "",
          "",
          "34C",
          "",
          1,
          "",
        ],
      ]),
      [],
    );
    expect(conflicts.products[0].errors).toContain(
      "Row 3: Rows for the same SKU must have identical product details.",
    );
  });
});
