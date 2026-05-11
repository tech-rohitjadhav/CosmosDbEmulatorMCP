/**
 * Tests for container-tools.ts
 *
 * All Cosmos DB calls are mocked – no live emulator required.
 */

import { CosmosClient } from "@azure/cosmos";
import {
  createContainer,
  deleteContainer,
  getContainerInfo,
  listContainers,
} from "../src/tools/container-tools";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildMockContainer(overrides: Record<string, jest.Mock> = {}) {
  return {
    delete: jest.fn().mockResolvedValue({}),
    read: jest.fn(),
    ...overrides,
  };
}

function buildMockDatabase(containersMock?: object, containerMock?: object) {
  return {
    containers: containersMock ?? {
      readAll: jest.fn(),
      createIfNotExists: jest.fn(),
    },
    container: jest.fn().mockReturnValue(containerMock ?? buildMockContainer()),
  };
}

function buildMockClient(dbMock?: object): { database: jest.Mock } {
  return {
    database: jest.fn().mockReturnValue(dbMock ?? buildMockDatabase()),
  };
}

// Sample container resource returned by the SDK
const sampleContainerResource = {
  id: "items",
  partitionKey: { paths: ["/category"], kind: "Hash" },
  defaultTtl: undefined,
  _rid: "r1",
  _self: "s1",
  _etag: "e1",
  _ts: 1,
};

// ---------------------------------------------------------------------------
// listContainers
// ---------------------------------------------------------------------------

describe("listContainers", () => {
  it("returns a list of containers on success", async () => {
    const containers = [
      sampleContainerResource,
      { ...sampleContainerResource, id: "orders" },
    ];
    const dbMock = buildMockDatabase({
      readAll: jest.fn().mockReturnValueOnce({
        fetchAll: jest.fn().mockResolvedValueOnce({ resources: containers }),
      }),
      createIfNotExists: jest.fn(),
    });
    const client = buildMockClient(dbMock);

    const result = await listContainers(
      client as unknown as CosmosClient,
      "mydb",
    );

    expect(result.success).toBe(true);
    expect((result.data as unknown[]).length).toBe(2);
    expect(result.message).toContain("2 container");
  });

  it("returns an empty array when no containers exist", async () => {
    const dbMock = buildMockDatabase({
      readAll: jest.fn().mockReturnValueOnce({
        fetchAll: jest.fn().mockResolvedValueOnce({ resources: [] }),
      }),
      createIfNotExists: jest.fn(),
    });
    const client = buildMockClient(dbMock);

    const result = await listContainers(
      client as unknown as CosmosClient,
      "mydb",
    );

    expect(result.success).toBe(true);
    expect((result.data as unknown[]).length).toBe(0);
  });

  it("returns success:false on error", async () => {
    const dbMock = buildMockDatabase({
      readAll: jest.fn().mockReturnValueOnce({
        fetchAll: jest.fn().mockRejectedValueOnce(new Error("Unauthorized")),
      }),
      createIfNotExists: jest.fn(),
    });
    const client = buildMockClient(dbMock);

    const result = await listContainers(
      client as unknown as CosmosClient,
      "mydb",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});

// ---------------------------------------------------------------------------
// createContainer
// ---------------------------------------------------------------------------

describe("createContainer", () => {
  it("creates a container and returns its info", async () => {
    const dbMock = buildMockDatabase({
      readAll: jest.fn(),
      createIfNotExists: jest
        .fn()
        .mockResolvedValueOnce({ resource: sampleContainerResource }),
    });
    const client = buildMockClient(dbMock);

    const result = await createContainer(client as unknown as CosmosClient, {
      databaseId: "mydb",
      id: "items",
      partitionKeyPath: "/category",
    });

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("items");
    expect(result.message).toContain("items");
  });

  it("passes throughput option when provided", async () => {
    const createIfNotExists = jest
      .fn()
      .mockResolvedValueOnce({ resource: sampleContainerResource });
    const dbMock = buildMockDatabase({
      readAll: jest.fn(),
      createIfNotExists,
    });
    const client = buildMockClient(dbMock);

    await createContainer(client as unknown as CosmosClient, {
      databaseId: "mydb",
      id: "items",
      partitionKeyPath: "/category",
      throughput: 400,
    });

    // Second argument to createIfNotExists should include offerThroughput
    const secondArg = createIfNotExists.mock.calls[0][1];
    expect(secondArg.offerThroughput).toBe(400);
  });

  it("returns success:false on error", async () => {
    const dbMock = buildMockDatabase({
      readAll: jest.fn(),
      createIfNotExists: jest.fn().mockRejectedValueOnce(new Error("Conflict")),
    });
    const client = buildMockClient(dbMock);

    const result = await createContainer(client as unknown as CosmosClient, {
      databaseId: "mydb",
      id: "items",
      partitionKeyPath: "/id",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Conflict");
  });
});

// ---------------------------------------------------------------------------
// deleteContainer
// ---------------------------------------------------------------------------

describe("deleteContainer", () => {
  it("deletes a container successfully", async () => {
    const deleteMock = jest.fn().mockResolvedValueOnce({});
    const containerMock = buildMockContainer({ delete: deleteMock });
    const dbMock = buildMockDatabase(undefined, containerMock);
    const client = buildMockClient(dbMock);

    const result = await deleteContainer(
      client as unknown as CosmosClient,
      "mydb",
      "items",
    );

    expect(result.success).toBe(true);
    expect(result.message).toContain("items");
    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it("returns success:false when container not found", async () => {
    const deleteMock = jest.fn().mockRejectedValueOnce(new Error("NotFound"));
    const containerMock = buildMockContainer({ delete: deleteMock });
    const dbMock = buildMockDatabase(undefined, containerMock);
    const client = buildMockClient(dbMock);

    const result = await deleteContainer(
      client as unknown as CosmosClient,
      "mydb",
      "ghost",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("NotFound");
  });
});

// ---------------------------------------------------------------------------
// getContainerInfo
// ---------------------------------------------------------------------------

describe("getContainerInfo", () => {
  it("returns container info on success", async () => {
    const readMock = jest
      .fn()
      .mockResolvedValueOnce({ resource: sampleContainerResource });
    const containerMock = buildMockContainer({ read: readMock });
    const dbMock = buildMockDatabase(undefined, containerMock);
    const client = buildMockClient(dbMock);

    const result = await getContainerInfo(
      client as unknown as CosmosClient,
      "mydb",
      "items",
    );

    expect(result.success).toBe(true);
    expect((result.data as { id: string }).id).toBe("items");
  });

  it("returns success:false when container not found", async () => {
    const readMock = jest.fn().mockRejectedValueOnce(new Error("NotFound"));
    const containerMock = buildMockContainer({ read: readMock });
    const dbMock = buildMockDatabase(undefined, containerMock);
    const client = buildMockClient(dbMock);

    const result = await getContainerInfo(
      client as unknown as CosmosClient,
      "mydb",
      "ghost",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("NotFound");
  });
});
