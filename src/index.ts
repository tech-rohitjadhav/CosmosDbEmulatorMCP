#!/usr/bin/env node
/**
 * Azure Cosmos DB Emulator — MCP Server
 *
 * Exposes the following MCP tools:
 *
 * Account
 *   • cosmos_verify_connection   – Ping the emulator
 *   • cosmos_get_account_info    – Retrieve account metadata
 *
 * Databases
 *   • cosmos_list_databases      – List all databases
 *   • cosmos_create_database     – Create a database
 *   • cosmos_delete_database     – Delete a database
 *   • cosmos_get_database_info   – Get database details
 *
 * Containers
 *   • cosmos_list_containers     – List containers in a database
 *   • cosmos_create_container    – Create a container
 *   • cosmos_delete_container    – Delete a container
 *   • cosmos_get_container_info  – Get container details
 *
 * Items
 *   • cosmos_query_items         – Run a SQL query
 *   • cosmos_read_all_items      – Read all items in a container
 *   • cosmos_read_item           – Read a single item by id + partition key
 *   • cosmos_create_item         – Create a new item
 *   • cosmos_upsert_item         – Upsert an item
 *   • cosmos_delete_item         – Delete an item
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { getCosmosClient, verifyConnection } from "./cosmos-client";
import {
  createDatabase,
  deleteDatabase,
  getDatabaseInfo,
  listDatabases,
} from "./tools/database-tools";
import {
  createContainer,
  deleteContainer,
  getContainerInfo,
  listContainers,
} from "./tools/container-tools";
import {
  createItem,
  deleteItem,
  queryItems,
  readAllItems,
  readItem,
  upsertItem,
} from "./tools/item-tools";

// ---------------------------------------------------------------------------
// Server setup
// ---------------------------------------------------------------------------

const server = new McpServer({
  name: "cosmos-db-emulator-mcp",
  version: "1.0.0",
});

// ---------------------------------------------------------------------------
// Account tools
// ---------------------------------------------------------------------------

// @ts-ignore - suppress deep Zod type-instantiation warning
server.tool(
  "cosmos_verify_connection",
  "Verify that the Azure Cosmos DB Emulator is reachable. Returns true/false.",
  {
    endpoint: z
      .string()
      .optional()
      .describe("Emulator endpoint (default: https://localhost:8081)"),
    key: z
      .string()
      .optional()
      .describe("Emulator master key (default: well-known emulator key)"),
  },
  async ({ endpoint, key }) => {
    const reachable = await verifyConnection({ endpoint, key });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            reachable,
            message: reachable
              ? "Emulator is reachable."
              : "Emulator is NOT reachable.",
          }),
        },
      ],
    };
  },
);

server.tool(
  "cosmos_get_account_info",
  "Retrieve account-level metadata from the Azure Cosmos DB Emulator.",
  {
    endpoint: z.string().optional().describe("Emulator endpoint"),
    key: z.string().optional().describe("Emulator master key"),
  },
  async ({ endpoint, key }) => {
    try {
      const client = getCosmosClient({ endpoint, key });
      const accountInfo = await client.getDatabaseAccount();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ success: true, data: accountInfo }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: false,
              error: error instanceof Error ? error.message : String(error),
            }),
          },
        ],
      };
    }
  },
);

// ---------------------------------------------------------------------------
// Database tools
// ---------------------------------------------------------------------------

server.tool(
  "cosmos_list_databases",
  "List all databases in the Cosmos DB Emulator account.",
  {
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await listDatabases(client);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

// @ts-ignore - suppress deep Zod type-instantiation warning
server.tool(
  "cosmos_create_database",
  "Create a new database in the Cosmos DB Emulator (idempotent).",
  {
    id: z.string().describe("Database ID"),
    throughput: z
      .number()
      .optional()
      .describe("Provisioned throughput (RU/s) – shared across containers"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ id, throughput, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await createDatabase(client, { id, throughput });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_delete_database",
  "Delete a database from the Cosmos DB Emulator.",
  {
    id: z.string().describe("Database ID to delete"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ id, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await deleteDatabase(client, id);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_get_database_info",
  "Get metadata for a specific database.",
  {
    id: z.string().describe("Database ID"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ id, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await getDatabaseInfo(client, id);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

// ---------------------------------------------------------------------------
// Container tools
// ---------------------------------------------------------------------------

server.tool(
  "cosmos_list_containers",
  "List all containers inside a given database.",
  {
    databaseId: z.string().describe("Database ID"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await listContainers(client, databaseId);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_create_container",
  "Create a new container inside a database (idempotent).",
  {
    databaseId: z.string().describe("Database ID"),
    id: z.string().describe("Container ID"),
    partitionKeyPath: z
      .string()
      .describe('Partition key path, e.g. "/category"'),
    throughput: z.number().optional().describe("Provisioned throughput (RU/s)"),
    defaultTtl: z
      .number()
      .optional()
      .describe("Default item TTL in seconds (-1 = no expiry)"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({
    databaseId,
    id,
    partitionKeyPath,
    throughput,
    defaultTtl,
    endpoint,
    key,
  }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await createContainer(client, {
      databaseId,
      id,
      partitionKeyPath,
      throughput,
      defaultTtl,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_delete_container",
  "Delete a container from a database.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await deleteContainer(client, databaseId, containerId);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_get_container_info",
  "Get metadata for a specific container.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await getContainerInfo(client, databaseId, containerId);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

// ---------------------------------------------------------------------------
// Item tools
// ---------------------------------------------------------------------------

// @ts-ignore - suppress deep Zod type-instantiation warning
server.tool(
  "cosmos_query_items",
  "Execute a SQL query against a container and return matching items.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    query: z
      .string()
      .describe(
        'Cosmos DB SQL query, e.g. "SELECT * FROM c WHERE c.age > @age"',
      ),
    parameters: z
      .array(z.object({ name: z.string(), value: z.unknown() }))
      .optional()
      .describe('Query parameters, e.g. [{ "name": "@age", "value": 30 }]'),
    maxItemCount: z
      .number()
      .optional()
      .describe("Max number of items to return (default 100)"),
    continuationToken: z.string().optional(),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({
    databaseId,
    containerId,
    query,
    parameters,
    maxItemCount,
    continuationToken,
    endpoint,
    key,
  }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await queryItems(client, {
      databaseId,
      containerId,
      query,
      parameters: parameters as
        | Array<{ name: string; value: unknown }>
        | undefined,
      maxItemCount,
      continuationToken,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_read_all_items",
  "Read all items from a container (runs SELECT * FROM c).",
  {
    databaseId: z.string(),
    containerId: z.string(),
    maxItemCount: z
      .number()
      .optional()
      .describe("Max number of items to return (default 100)"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, maxItemCount, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await readAllItems(
      client,
      databaseId,
      containerId,
      maxItemCount,
    );
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_read_item",
  "Read a single item by its ID and partition key.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    itemId: z.string(),
    partitionKey: z.string(),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, itemId, partitionKey, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await readItem(client, {
      databaseId,
      containerId,
      itemId,
      partitionKey,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

// @ts-ignore - suppress deep Zod type-instantiation warning
server.tool(
  "cosmos_create_item",
  "Create a new item in a container. Fails if an item with the same ID already exists.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    item: z
      .record(z.unknown())
      .describe("The item object to create (must include 'id')"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, item, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await createItem(client, {
      databaseId,
      containerId,
      item: item as Record<string, unknown>,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_upsert_item",
  "Create or replace an item in a container (upsert).",
  {
    databaseId: z.string(),
    containerId: z.string(),
    item: z
      .record(z.unknown())
      .describe("The item object to upsert (must include 'id')"),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, item, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await upsertItem(client, {
      databaseId,
      containerId,
      item: item as Record<string, unknown>,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

server.tool(
  "cosmos_delete_item",
  "Delete an item from a container by its ID and partition key.",
  {
    databaseId: z.string(),
    containerId: z.string(),
    itemId: z.string(),
    partitionKey: z.string(),
    endpoint: z.string().optional(),
    key: z.string().optional(),
  },
  async ({ databaseId, containerId, itemId, partitionKey, endpoint, key }) => {
    const client = getCosmosClient({ endpoint, key });
    const result = await deleteItem(client, {
      databaseId,
      containerId,
      itemId,
      partitionKey,
    });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  },
);

// ---------------------------------------------------------------------------
// Start the server
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Cosmos DB Emulator MCP Server running on stdio.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
