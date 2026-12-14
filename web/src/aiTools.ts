import { RUNTIME_LIMITS, type RuntimeSchema, type RuntimeTool } from "@freeappstore/sdk";
import { loadItems } from "./storage";
import { CATEGORIES, isOnShoppingList, newItemId, STOCK_LEVELS, type PantryItem } from "./types";

export type Save = (items: PantryItem[]) => { ok: boolean; reason?: string };

/** Room for the relay's envelope and the paging fields around the items */
const ITEMS_BYTES = RUNTIME_LIMITS.maxResultBytes - 1024;
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

const out = (i: PantryItem) => ({
  id: i.id,
  name: i.name,
  category: i.category,
  stock: i.stock,
  quantity: i.quantity,
  note: i.note,
  need_to_buy: i.needToBuy,
  on_shopping_list: isOnShoppingList(i),
});

const ITEM: RuntimeSchema = { type: "string", maxLength: 200, description: "Item id from list_items, or its exact name." };
const FIELDS: Record<string, RuntimeSchema> = {
  category: { type: "string", enum: CATEGORIES },
  stock: { type: "string", enum: STOCK_LEVELS, description: "low and out items are always on the shopping list." },
  quantity: { type: "string", maxLength: 100, description: 'Free text, e.g. "2 cartons".' },
  note: { type: "string", maxLength: 500 },
  need_to_buy: { type: "boolean", description: "Put a well stocked item on the shopping list too." },
};

/** The fields an assistant passed, as item fields. The relay has checked them against the schema. */
function fields(a: Record<string, unknown>): Partial<PantryItem> {
  const { category, stock, quantity, note, need_to_buy: needToBuy } = a;
  return Object.fromEntries(Object.entries({ category, stock, quantity, note, needToBuy }).filter(([, v]) => v !== undefined));
}

function nameArg(value: unknown, items: PantryItem[], except?: string): string {
  const name = String(value).trim();
  if (!name) throw new Error("name must not be blank.");
  const same = items.find((i) => i.id !== except && i.name.trim().toLowerCase() === name.toLowerCase());
  if (same) throw new Error(`"${same.name}" is already in the pantry (id ${same.id}). Use update_item to change it.`);
  return name;
}

function find(items: PantryItem[], ref: unknown): PantryItem {
  const byId = items.find((i) => i.id === ref);
  if (byId) return byId;
  const name = String(ref).trim().toLowerCase();
  const named = items.filter((i) => i.name.trim().toLowerCase() === name);
  if (named.length > 1) throw new Error(`${named.length} items are called "${String(ref)}". Pass one of these ids: ${named.slice(0, 10).map((i) => `${i.id} (${i.category}, ${i.stock})`).join(", ")}.`);
  if (!named[0]) throw new Error(`There is no item "${String(ref)}". Call list_items to see the names and ids.`);
  return named[0];
}

/**
 * What a remote assistant can do. Every call starts from the saved items, so calls close together
 * build on each other. onChange gets a line for the activity log.
 */
export function buildTools(save: Save, onChange: (summary: string) => void): RuntimeTool[] {
  const commit = (items: PantryItem[], summary: string) => {
    const result = save(items);
    if (!result.ok) throw new Error(`Nothing was changed: the app could not save (${result.reason ?? "storage unavailable"}).`);
    onChange(summary);
  };
  const change = (ref: unknown, patch: (item: PantryItem, items: PantryItem[]) => Partial<PantryItem>, verb: string) => {
    const items = loadItems();
    const item = find(items, ref);
    const next = { ...item, ...patch(item, items), updatedAt: Date.now() };
    commit(items.map((i) => (i.id === item.id ? next : i)), `${verb} "${next.name}"`);
    return next;
  };

  const tools: RuntimeTool[] = [
    {
      name: "list_items",
      description: "List or search the pantry, fridge and freezer. All filters are optional. If next_offset is returned, call again with it for the rest.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", maxLength: 100, description: "Part of the name." },
          category: FIELDS.category!,
          stock: { type: "string", enum: STOCK_LEVELS },
          shopping_list: { type: "boolean", description: "true: only items to buy (flagged, low or out)." },
          offset: { type: "integer", minimum: 0 },
        },
        additionalProperties: false,
      },
      readOnly: true,
      destructive: false,
      handler: ({ query, category, stock, shopping_list, offset }) => {
        const q = String(query ?? "").trim().toLowerCase();
        const found = loadItems().filter(
          (i) =>
            i.name.toLowerCase().includes(q) &&
            (category === undefined || i.category === category) &&
            (stock === undefined || i.stock === stock) &&
            (shopping_list === undefined || isOnShoppingList(i) === shopping_list)
        );
        const start = Number(offset ?? 0);
        const items: ReturnType<typeof out>[] = [];
        let size = 0;
        for (const item of found.slice(start).map(out)) {
          size += bytes(item) + 1;
          if (items.length > 0 && size > ITEMS_BYTES) break;
          items.push(item);
        }
        const next = start + items.length;
        return { total: found.length, items, ...(next < found.length ? { next_offset: next } : {}) };
      },
    },
    {
      name: "add_item",
      description: "Add an item. Defaults: category pantry, stock full. Fails if the name is already there.",
      inputSchema: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: 100 }, ...FIELDS }, required: ["name"], additionalProperties: false },
      readOnly: false,
      destructive: false,
      handler: (a) => {
        const items = loadItems();
        const item: PantryItem = { id: newItemId(), name: nameArg(a.name, items), category: "pantry", stock: "full", quantity: "", note: "", needToBuy: false, ...fields(a), updatedAt: Date.now() };
        commit([...items, item], `Added "${item.name}"`);
        return { added: out(item) };
      },
    },
    {
      name: "update_item",
      description: "Change an item's stock level, quantity, note, category, name or shopping list flag. Only the fields passed change.",
      inputSchema: { type: "object", properties: { item: ITEM, name: { type: "string", minLength: 1, maxLength: 100, description: "New name." }, ...FIELDS }, required: ["item"], additionalProperties: false },
      readOnly: false,
      destructive: false,
      handler: (a) => {
        const next = change(a.item, (item, items) => ({ ...fields(a), ...(a.name === undefined ? {} : { name: nameArg(a.name, items, item.id) }) }), "Updated");
        const stillListed = a.need_to_buy === false && isOnShoppingList(next);
        return { updated: out(next), ...(stillListed ? { note: `Still on the shopping list because its stock is ${next.stock}. mark_restocked takes it off.` } : {}) };
      },
    },
    {
      name: "mark_restocked",
      description: "An item was bought: sets its stock to full and takes it off the shopping list.",
      inputSchema: { type: "object", properties: { item: ITEM }, required: ["item"], additionalProperties: false },
      readOnly: false,
      destructive: false,
      handler: (a) => ({ updated: out(change(a.item, () => ({ stock: "full", needToBuy: false }), "Restocked")) }),
    },
    {
      name: "delete_item",
      description: "Delete an item for good. For something that has run out, use update_item with stock out instead.",
      inputSchema: { type: "object", properties: { item: ITEM }, required: ["item"], additionalProperties: false },
      readOnly: false,
      destructive: true,
      handler: (a) => {
        const items = loadItems();
        const item = find(items, a.item);
        commit(items.filter((i) => i.id !== item.id), `Deleted "${item.name}"`);
        return { deleted: out(item) };
      },
    },
  ];

  // The relay hides the message of a thrown error, so instructions go back as an { error } result
  return tools.map((t) => ({
    ...t,
    handler: (args, context) => {
      if (context.signal.aborted) return { error: "Stopped before it ran." };
      try {
        return t.handler(args, context);
      } catch (e) {
        return { error: e instanceof Error ? e.message : String(e) };
      }
    },
  }));
}
