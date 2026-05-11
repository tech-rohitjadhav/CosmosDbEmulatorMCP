/**
 * Tests for item-tools.ts
 *
 * All Cosmos DB calls are mocked – no live emulator required.
 */

import { CosmosClient } from "@azure/cosmos";
import {
  createItem,
  deleteItem,
  queryItems,
  readAllItems,
  readItem,
  upsertItem,
} from "../src/tools/item-tools";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildItemsMock(overrides: Record<string, jest.Mock> = {}) {
  return {
    query: jest.fn(),
    upsert: jest.fn(),
    create: jest.fn(),
    ...overrides,
  };
}

function buildItemMock(overrides: Record<string, jest.Mock> = {}) {
  return {
    read: jest.fn(),
    delete: jest.fn(),
    ...overrides,
  };
}

function buildMockClient(
  items?: ReturnType<typeof buildItemsMock>,
  item?: ReturnType<typeof buildItemMock>,
): { database: jest.Mock } {
  return {
    database: jest.fn().mockReturnValue({
      container: jest.fn().mockReturnValue({
        items: items ?? buildItemsMock(),
        item: jest.fn().mockReturnValue(item ?? buildItemMock()),
      }),
    }),
  };
}

// ---------------------------------------------------------------------------
// queryItems
// ---------------------------------------------------------------------------

describe("queryItems", () => {
  it("returns items from a successful query", async () => {
    const mockItems = [
      { id: "1", name: "Alice", category: "A" },
      { id: "2", name: "Bob", category: "B" },
    ];
    const itemsMock = buildItemsMock({
      query: jest.fn().mockReturnValueOnce({
        fetchNext: jest.fn().mockResolvedValueOnce({
          resources: mockItems,
          continuationToken: null,
        }),
      }),
    });
    const client = buildMockClient(itemsMock);

    const result = await queryItems(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      query: "SELECT * FROM c",
    });

    expect(result.success).toBe(true);
    const data = result.data as { items: unknown[]; count: number };
    expect(data.items.length).toBe(2);
    expect(data.count).toBe(2);
  });

  it("passes query parameters correctly", async () => {
    const queryMock = jest.fn().mockReturnValueOnce({
      fetchNext: jest
        .fn()
        .mockResolvedValueOnce({ resources: [], continuationToken: null }),
    });
    const itemsMock = buildItemsMock({ query: queryMock });
    const client = buildMockClient(itemsMock);

    await queryItems(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      query: "SELECT * FROM c WHERE c.age > @age",
      parameters: [{ name: "@age", value: 30 }],
    });

    const querySpec = queryMock.mock.calls[0][0];
    expect(querySpec.parameters).toEqual([{ name: "@age", value: 30 }]);
  });

  it("returns continuationToken when paging", async () => {
    const itemsMock = buildItemsMock({
      query: jest.fn().mockReturnValueOnce({
        fetchNext: jest.fn().mockResolvedValueOnce({
          resources: [{ id: "1" }],
          continuationToken: "token-abc",
        }),
      }),
    });
    const client = buildMockClient(itemsMock);

    const result = await queryItems(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      query: "SELECT * FROM c",
      maxItemCount: 1,
    });

    expect(result.success).toBe(true);
    const data = result.data as { continuationToken: string };
    expect(data.continuationToken).toBe("token-abc");
  });

  it("returns success:false on error", async () => {
    const itemsMock = buildItemsMock({
      query: jest.fn().mockReturnValueOnce({
        fetchNext: jest.fn().mockRejectedValueOnce(new Error("Bad query")),
      }),
    });
    const client = buildMockClient(itemsMock);

    const result = await queryItems(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      query: "INVALID",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Bad query");
  });
});

// ---------------------------------------------------------------------------
// readAllItems
// ---------------------------------------------------------------------------

describe("readAllItems", () => {
  it("calls queryItems with SELECT * FROM c", async () => {
    const itemsMock = buildItemsMock({
      query: jest.fn().mockReturnValueOnce({
        fetchNext: jest
          .fn()
          .mockResolvedValueOnce({ resources: [], continuationToken: null }),
      }),
    });
    const client = buildMockClient(itemsMock);

    const result = await readAllItems(
      client as unknown as CosmosClient,
      "db",
      "items",
    );

    expect(result.success).toBe(true);
    const querySpec = itemsMock.query.mock.calls[0][0];
    expect(querySpec.query).toBe("SELECT * FROM c");
  });
});

// ---------------------------------------------------------------------------
// readItem
// ---------------------------------------------------------------------------

describe("readItem", () => {
  it("reads a single item successfully", async () => {
    const mockDoc = { id: "1", name: "Alice", category: "A" };
    const itemMock = buildItemMock({
      read: jest.fn().mockResolvedValueOnce({ resource: mockDoc }),
    });
    const client = buildMockClient(undefined, itemMock);

    const result = await readItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      itemId: "1",
      partitionKey: "A",
    });

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("1");
  });

  it("returns success:false when item not found (null resource)", async () => {
    const itemMock = buildItemMock({
      read: jest.fn().mockResolvedValueOnce({ resource: undefined }),
    });
    const client = buildMockClient(undefined, itemMock);

    const result = await readItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      itemId: "ghost",
      partitionKey: "A",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("ghost");
  });

  it("returns success:false on network error", async () => {
    const itemMock = buildItemMock({
      read: jest.fn().mockRejectedValueOnce(new Error("Timeout")),
    });
    const client = buildMockClient(undefined, itemMock);

    const result = await readItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      itemId: "1",
      partitionKey: "A",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Timeout");
  });
});

// ---------------------------------------------------------------------------
// upsertItem
// ---------------------------------------------------------------------------

describe("upsertItem", () => {
  it("upserts an item and returns it", async () => {
    const mockDoc = { id: "1", name: "Alice" };
    const itemsMock = buildItemsMock({
      upsert: jest.fn().mockResolvedValueOnce({ resource: mockDoc }),
    });
    const client = buildMockClient(itemsMock);

    const result = await upsertItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      item: { id: "1", name: "Alice" },
    });

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("1");
    expect(result.message).toContain("1");
  });

  it("returns success:false on error", async () => {
    const itemsMock = buildItemsMock({
      upsert: jest.fn().mockRejectedValueOnce(new Error("Forbidden")),
    });
    const client = buildMockClient(itemsMock);

    const result = await upsertItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      item: { id: "1" },
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
  });
});

// ---------------------------------------------------------------------------
// createItem
// ---------------------------------------------------------------------------

describe("createItem", () => {
  it("creates a new item and returns it", async () => {
    const mockDoc = { id: "new1", name: "Charlie" };
    const itemsMock = buildItemsMock({
      create: jest.fn().mockResolvedValueOnce({ resource: mockDoc }),
    });
    const client = buildMockClient(itemsMock);

    const result = await createItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      item: { id: "new1", name: "Charlie" },
    });

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("new1");
  });

  it("returns success:false when item already exists", async () => {
    const itemsMock = buildItemsMock({
      create: jest.fn().mockRejectedValueOnce(new Error("Conflict")),
    });
    const client = buildMockClient(itemsMock);

    const result = await createItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      item: { id: "dup" },
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Conflict");
  });
});

// ---------------------------------------------------------------------------
// deleteItem
// ---------------------------------------------------------------------------

describe("deleteItem", () => {
  it("deletes an item successfully", async () => {
    const deleteMock = jest.fn().mockResolvedValueOnce({});
    const itemMock = buildItemMock({ delete: deleteMock });
    const client = buildMockClient(undefined, itemMock);

    const result = await deleteItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      itemId: "1",
      partitionKey: "A",
    });

    expect(result.success).toBe(true);
    expect(result.message).toContain("1");
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it("returns success:false when item not found", async () => {
    const deleteMock = jest.fn().mockRejectedValueOnce(new Error("NotFound"));
    const itemMock = buildItemMock({ delete: deleteMock });
    const client = buildMockClient(undefined, itemMock);

    const result = await deleteItem(client as unknown as CosmosClient, {
      databaseId: "db",
      containerId: "items",
      itemId: "ghost",
      partitionKey: "A",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("NotFound");
  });
});
