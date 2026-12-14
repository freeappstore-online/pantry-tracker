// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
// Not a public export: the hosted relay's own checks, so the tools stay accepted after SDK upgrades.
import { validateRuntimeArgs, validateRuntimeTools } from "../node_modules/@freeappstore/sdk/dist/runtime-protocol.js";
import { buildTools } from "./aiTools";
import { loadItems, saveItems, STORAGE_KEY } from "./storage";
import type { PantryItem } from "./types";

const item = (over: Partial<PantryItem>): PantryItem => ({
  id: "a", name: "Oat milk", category: "fridge", stock: "full", quantity: "", note: "", needToBuy: false, updatedAt: 1, ...over,
});
const log = vi.fn();
let tools = buildTools(saveItems, log);

const call = async (name: string, args: Record<string, unknown> = {}): Promise<any> => {
  const tool = tools.find((t) => t.name === name)!;
  expect(validateRuntimeArgs(tool.inputSchema, args)).toBe(true);
  return tool.handler(args, { signal: new AbortController().signal, deadline: Date.now() + 1000 });
};

beforeEach(() => {
  localStorage.clear();
  log.mockClear();
  tools = buildTools(saveItems, log);
});

describe("assistant tools", () => {
  it("fit the hosted relay's contract, and only listing is read-only and only deleting destructive", () => {
    expect(validateRuntimeTools(tools.map(({ handler: _, ...def }) => def))).toBe(true);
    expect(tools.filter((t) => t.readOnly).map((t) => t.name)).toEqual(["list_items"]);
    expect(tools.filter((t) => t.destructive).map((t) => t.name)).toEqual(["delete_item"]);
  });

  it("list and filter, with low and out items on the shopping list", async () => {
    saveItems([item({}), item({ id: "b", name: "Rice", category: "pantry", stock: "low" }), item({ id: "c", name: "Eggs", needToBuy: true })]);
    expect((await call("list_items")).total).toBe(3);
    expect((await call("list_items", { shopping_list: true })).items.map((i: any) => i.id)).toEqual(["b", "c"]);
    expect((await call("list_items", { query: " MILK ", category: "fridge" })).items).toMatchObject([{ id: "a", stock: "full" }]);
  });

  it("page through a pantry larger than one result carries", async () => {
    saveItems(Array.from({ length: 200 }, (_, n) => item({ id: `i${n}`, name: `Item ${n}`, note: "é".repeat(80) })));
    const ids: string[] = [];
    for (let offset: number | undefined = 0; offset !== undefined; ) {
      const page: any = await call("list_items", { offset });
      expect(new TextEncoder().encode(JSON.stringify(page)).length).toBeLessThan(12 * 1024);
      ids.push(...page.items.map((i: any) => i.id));
      offset = page.next_offset;
    }
    expect(new Set(ids).size).toBe(200);
  });

  it("calls close together build on each other", async () => {
    await Promise.all([call("add_item", { name: "Milk", stock: "low" }), call("add_item", { name: "Bread", need_to_buy: true })]);
    expect(loadItems()).toMatchObject([{ name: "Milk", stock: "low", category: "pantry" }, { name: "Bread", needToBuy: true }]);
    expect(log).toHaveBeenCalledTimes(2);
  });

  it("update only what was passed, by name or id", async () => {
    saveItems([item({ quantity: "2 cartons", note: "barista" })]);
    expect((await call("update_item", { item: "oat MILK", stock: "out" })).updated).toMatchObject({ stock: "out", quantity: "2 cartons", note: "barista", on_shopping_list: true });
    expect((await call("update_item", { item: "a", need_to_buy: false })).note).toMatch(/mark_restocked/);
    expect((await call("mark_restocked", { item: "a" })).updated).toMatchObject({ stock: "full", on_shopping_list: false });
    expect((await call("update_item", { item: "a", name: "Oat Milk" })).updated.name).toBe("Oat Milk");
    expect((await call("delete_item", { item: "a" })).deleted.id).toBe("a");
    expect(loadItems()).toEqual([]);
  });

  it("explain what went wrong and change nothing", async () => {
    saveItems([item({}), item({ id: "b", name: "Rice" }), item({ id: "c", name: "rice" })]);
    const before = localStorage.getItem(STORAGE_KEY);
    expect((await call("add_item", { name: "oat milk" })).error).toMatch(/already in the pantry \(id a\)/);
    expect((await call("update_item", { item: "b", name: "Oat milk" })).error).toMatch(/already/);
    expect((await call("add_item", { name: "  " })).error).toMatch(/blank/);
    expect((await call("mark_restocked", { item: "Tofu" })).error).toMatch(/list_items/);
    expect((await call("delete_item", { item: "Rice" })).error).toMatch(/b \(fridge, full\), c/);
    tools = buildTools(() => ({ ok: false, reason: "full" }), log);
    expect((await call("delete_item", { item: "a" })).error).toMatch(/Nothing was changed.*full/);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
    expect(log).not.toHaveBeenCalled();
  });
});

describe("loadItems", () => {
  it("keeps the readable items when one is not", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([item({}), { id: "broken" }, null, item({ id: "b" })]));
    expect(loadItems().map((i) => i.id)).toEqual(["a", "b"]);
  });
});
