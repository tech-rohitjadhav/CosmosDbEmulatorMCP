/**
 * Tests for cosmos-client.ts
 *
 * These tests mock the CosmosClient so they run without a live emulator.
 */

import { CosmosClient } from "@azure/cosmos";
import {
  EMULATOR_DEFAULT_ENDPOINT,
  EMULATOR_DEFAULT_KEY,
  getCosmosClient,
  resetCosmosClient,
  verifyConnection,
} from "../src/cosmos-client";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

jest.mock("@azure/cosmos");

const MockedCosmosClient = CosmosClient as jest.MockedClass<
  typeof CosmosClient
>;

beforeEach(() => {
  resetCosmosClient();
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// getCosmosClient
// ---------------------------------------------------------------------------

describe("getCosmosClient", () => {
  it("returns a CosmosClient instance with default emulator settings", () => {
    const client = getCosmosClient();
    expect(MockedCosmosClient).toHaveBeenCalledTimes(1);
    const ctorArgs = MockedCosmosClient.mock.calls[0][0];
    expect(ctorArgs.endpoint).toBe(EMULATOR_DEFAULT_ENDPOINT);
    expect(ctorArgs.key).toBe(EMULATOR_DEFAULT_KEY);
    expect(client).toBeInstanceOf(CosmosClient);
  });

  it("accepts custom endpoint and key", () => {
    const custom = { endpoint: "https://myhost:8081", key: "mykey" };
    getCosmosClient(custom);
    const ctorArgs = MockedCosmosClient.mock.calls[0][0];
    expect(ctorArgs.endpoint).toBe(custom.endpoint);
    expect(ctorArgs.key).toBe(custom.key);
  });

  it("returns the same singleton when called twice with identical config", () => {
    const c1 = getCosmosClient();
    const c2 = getCosmosClient();
    expect(c1).toBe(c2);
    expect(MockedCosmosClient).toHaveBeenCalledTimes(1);
  });

  it("creates a new client when endpoint changes", () => {
    getCosmosClient({ endpoint: "https://localhost:8081" });
    getCosmosClient({ endpoint: "https://remotehost:8081" });
    expect(MockedCosmosClient).toHaveBeenCalledTimes(2);
  });

  it("creates a new client when key changes", () => {
    getCosmosClient({ key: "key1" });
    getCosmosClient({ key: "key2" });
    expect(MockedCosmosClient).toHaveBeenCalledTimes(2);
  });

  it("uses COSMOS_ENDPOINT env variable when no endpoint provided", () => {
    process.env.COSMOS_ENDPOINT = "https://envhost:8081";
    getCosmosClient();
    const ctorArgs = MockedCosmosClient.mock.calls[0][0];
    expect(ctorArgs.endpoint).toBe("https://envhost:8081");
    delete process.env.COSMOS_ENDPOINT;
  });

  it("uses COSMOS_KEY env variable when no key provided", () => {
    process.env.COSMOS_KEY = "envkey";
    getCosmosClient();
    const ctorArgs = MockedCosmosClient.mock.calls[0][0];
    expect(ctorArgs.key).toBe("envkey");
    delete process.env.COSMOS_KEY;
  });
});

// ---------------------------------------------------------------------------
// resetCosmosClient
// ---------------------------------------------------------------------------

describe("resetCosmosClient", () => {
  it("forces a new client to be created after reset", () => {
    getCosmosClient();
    resetCosmosClient();
    getCosmosClient();
    expect(MockedCosmosClient).toHaveBeenCalledTimes(2);
  });
});

// ---------------------------------------------------------------------------
// verifyConnection
// ---------------------------------------------------------------------------

describe("verifyConnection", () => {
  it("returns true when getDatabaseAccount resolves", async () => {
    MockedCosmosClient.prototype.getDatabaseAccount = jest
      .fn()
      .mockResolvedValueOnce({});
    const result = await verifyConnection();
    expect(result).toBe(true);
  });

  it("returns false when getDatabaseAccount throws", async () => {
    MockedCosmosClient.prototype.getDatabaseAccount = jest
      .fn()
      .mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const result = await verifyConnection();
    expect(result).toBe(false);
  });
});
