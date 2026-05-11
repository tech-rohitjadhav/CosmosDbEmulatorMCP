/**
 * Tests for database-tools.ts
 *
 * All Cosmos DB calls are mocked – no live emulator required.
 */

import { CosmosClient } from "@azure/cosmos";
import {
  createDatabase,
  deleteDatabase,
  getDatabaseInfo,
  listDatabases,
} from "../src/tools/database-tools";

// ---------------------------------------------------------------------------
// Helpers / types
// ---------------------------------------------------------------------------

type MockClient = {
  databases: {
    readAll: jest.Mock;
    createIfNotExists: jest.Mock;
  };
  database: jest.Mock;
};

function buildMockClient(): MockClient {
  return {
    databases: {
      readAll: jest.fn(),
      createIfNotExists: jest.fn(),
    },
    database: jest.fn(),
  };
}

// ---------------------------------------------------------------------------
// listDatabases
// ---------------------------------------------------------------------------

describe("listDatabases", () => {
  it("returns a list of databases on success", async () => {
    const mockClient = buildMockClient();
    const mockDbs = [
      { id: "db1", _rid: "r1", _self: "s1", _etag: "e1", _ts: 1 },
      { id: "db2", _rid: "r2", _self: "s2", _etag: "e2", _ts: 2 },
    ];
    mockClient.databases.readAll.mockReturnValueOnce({
      fetchAll: jest.fn().mockResolvedValueOnce({ resources: mockDbs }),
    });

    const result = await listDatabases(mockClient as unknown as CosmosClient);

    expect(result.success).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect((result.data as unknown[]).length).toBe(2);
    expect(result.message).toContain("2 database");
  });

  it("returns an empty array when no databases exist", async () => {
    const mockClient = buildMockClient();
    mockClient.databases.readAll.mockReturnValueOnce({
      fetchAll: jest.fn().mockResolvedValueOnce({ resources: [] }),
    });

    const result = await listDatabases(mockClient as unknown as CosmosClient);

    expect(result.success).toBe(true);
    expect((result.data as unknown[]).length).toBe(0);
    expect(result.message).toContain("0 database");
  });

  it("returns success:false on error", async () => {
    const mockClient = buildMockClient();
    mockClient.databases.readAll.mockReturnValueOnce({
      fetchAll: jest.fn().mockRejectedValueOnce(new Error("Network error")),
    });

    const result = await listDatabases(mockClient as unknown as CosmosClient);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Network error");
  });
});

// ---------------------------------------------------------------------------
// createDatabase
// ---------------------------------------------------------------------------

describe("createDatabase", () => {
  it("creates a database and returns its info", async () => {
    const mockClient = buildMockClient();
    const mockDb = {
      id: "mydb",
      _rid: "r1",
      _self: "s1",
      _etag: "e1",
      _ts: 100,
    };
    mockClient.databases.createIfNotExists.mockResolvedValueOnce({
      resource: mockDb,
    });

    const result = await createDatabase(mockClient as unknown as CosmosClient, {
      id: "mydb",
    });

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("mydb");
    expect(result.message).toContain("mydb");
  });

  it("passes throughput when provided", async () => {
    const mockClient = buildMockClient();
    const mockDb = {
      id: "mydb",
      _rid: "r1",
      _self: "s1",
      _etag: "e1",
      _ts: 100,
    };
    mockClient.databases.createIfNotExists.mockResolvedValueOnce({
      resource: mockDb,
    });

    await createDatabase(mockClient as unknown as CosmosClient, {
      id: "mydb",
      throughput: 400,
    });

    const callArgs = mockClient.databases.createIfNotExists.mock.calls[0][0];
    expect(callArgs.throughput).toBe(400);
  });

  it("returns success:false on error", async () => {
    const mockClient = buildMockClient();
    mockClient.databases.createIfNotExists.mockRejectedValueOnce(
      new Error("Conflict"),
    );

    const result = await createDatabase(mockClient as unknown as CosmosClient, {
      id: "bad",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Conflict");
  });
});

// ---------------------------------------------------------------------------
// deleteDatabase
// ---------------------------------------------------------------------------

describe("deleteDatabase", () => {
  it("deletes a database successfully", async () => {
    const mockClient = buildMockClient();
    const mockDelete = jest.fn().mockResolvedValueOnce({});
    mockClient.database.mockReturnValueOnce({ delete: mockDelete });

    const result = await deleteDatabase(
      mockClient as unknown as CosmosClient,
      "mydb",
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain("mydb");
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("returns success:false when database not found", async () => {
    const mockClient = buildMockClient();
    const mockDelete = jest.fn().mockRejectedValueOnce(new Error("NotFound"));
    mockClient.database.mockReturnValueOnce({ delete: mockDelete });

    const result = await deleteDatabase(
      mockClient as unknown as CosmosClient,
      "ghost",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("NotFound");
  });
});

// ---------------------------------------------------------------------------
// getDatabaseInfo
// ---------------------------------------------------------------------------

describe("getDatabaseInfo", () => {
  it("returns database info on success", async () => {
    const mockClient = buildMockClient();
    const mockDb = {
      id: "mydb",
      _rid: "r1",
      _self: "s1",
      _etag: "e1",
      _ts: 100,
    };
    const mockRead = jest.fn().mockResolvedValueOnce({ resource: mockDb });
    mockClient.database.mockReturnValueOnce({ read: mockRead });

    const result = await getDatabaseInfo(
      mockClient as unknown as CosmosClient,
      "mydb",
    );

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("mydb");
  });

  it("returns success:false when database not found", async () => {
    const mockClient = buildMockClient();
    const mockRead = jest.fn().mockRejectedValueOnce(new Error("NotFound"));
    mockClient.database.mockReturnValueOnce({ read: mockRead });

    const result = await getDatabaseInfo(
      mockClient as unknown as CosmosClient,
      "ghost",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("NotFound");
  });
});
