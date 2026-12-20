import { TColumn, isFieldKey } from "./fake-data";

export type TSchema = { name: string; columns: TColumn[]; builtin?: boolean };

export const SCHEMAS_KEY = "latebro:fake-data-schemas";

export const BUILTIN_SCHEMAS: TSchema[] = [
  {
    name: "User",
    builtin: true,
    columns: [
      { name: "id", type: "uuid" },
      { name: "first_name", type: "first_name" },
      { name: "last_name", type: "last_name" },
      { name: "email", type: "email" },
      { name: "username", type: "username" },
      { name: "phone", type: "phone" },
      { name: "birth_date", type: "birthdate" },
      { name: "active", type: "boolean" },
    ],
  },
  {
    name: "Company",
    builtin: true,
    columns: [
      { name: "id", type: "uuid" },
      { name: "name", type: "company" },
      { name: "tagline", type: "catch_phrase" },
      { name: "website", type: "url" },
      { name: "email", type: "email" },
      { name: "phone", type: "phone" },
      { name: "city", type: "city" },
      { name: "country", type: "country" },
    ],
  },
  {
    name: "Order",
    builtin: true,
    columns: [
      { name: "order_id", type: "uuid" },
      { name: "customer", type: "name" },
      { name: "email", type: "email" },
      { name: "product", type: "product_name" },
      { name: "quantity", type: "integer" },
      { name: "price", type: "price" },
      { name: "currency", type: "currency_code" },
      { name: "ordered_at", type: "date" },
      { name: "paid", type: "boolean" },
    ],
  },
  {
    name: "Address book",
    builtin: true,
    columns: [
      { name: "name", type: "name" },
      { name: "email", type: "email" },
      { name: "phone", type: "phone" },
      { name: "street", type: "street" },
      { name: "city", type: "city" },
      { name: "state", type: "state" },
      { name: "postcode", type: "postcode" },
      { name: "country", type: "country" },
    ],
  },
];

/** Reads saved schemas, ignoring anything malformed. */
export const loadSavedSchemas = (): TSchema[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(SCHEMAS_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s.name === "string" && Array.isArray(s.columns))
      .map((s) => ({
        name: s.name as string,
        columns: (s.columns as unknown[])
          .filter(
            (c): c is TColumn =>
              !!c &&
              typeof (c as TColumn).name === "string" &&
              isFieldKey((c as TColumn).type)
          )
          .map((c) => ({ name: c.name, type: c.type })),
      }))
      .filter((s) => s.columns.length > 0);
  } catch {
    return [];
  }
};

export const saveSchemas = (schemas: TSchema[]) => {
  try {
    localStorage.setItem(
      SCHEMAS_KEY,
      JSON.stringify(schemas.map(({ name, columns }) => ({ name, columns })))
    );
  } catch {
    /* storage unavailable or full: schemas just won't persist */
  }
};
