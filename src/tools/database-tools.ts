/**
 * Database management tools for the Cosmos DB Emulator MCP Server
 */

import { CosmosClient } from "@azure/cosmos";
import { CreateDatabaseRequest, DatabaseInfo, McpToolResponse } from "../types";

/**
 * Lists all databases in the Cosmos DB account.
 */
export async function listDatabases(
  client: CosmosClient,
): Promise<McpToolResponse> {
  try {
    const { resources } = await client.databases.readAll().fetchAll();
    const databases: DatabaseInfo[] = resources.map((db) => ({
      id: db.id,
      _rid: db._rid,
      _self: db._self,
      _etag: db._etag,
      _ts: db._ts,
    }));

    return {
      success: true,
      data: databases,
      message: `Found ${databases.length} database(s).`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Creates a new database (or returns the existing one if it already exists).
 */
export async function createDatabase(
  client: CosmosClient,
  request: CreateDatabaseRequest,
): Promise<McpToolResponse> {
  try {
    const { resource: db } = await client.databases.createIfNotExists({
      id: request.id,
      ...(request.throughput ? { throughput: request.throughput } : {}),
    });

    return {
      success: true,
      data: {
        id: db!.id,
        _rid: db!._rid,
        _self: db!._self,
        _etag: db!._etag,
        _ts: db!._ts,
      } as DatabaseInfo,
      message: `Database '${request.id}' created or already exists.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Deletes a database by its ID.
 */
export async function deleteDatabase(
  client: CosmosClient,
  databaseId: string,
): Promise<McpToolResponse> {
  try {
    await client.database(databaseId).delete();
    return {
      success: true,
      message: `Database '${databaseId}' deleted successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Gets detailed information about a specific database.
 */
export async function getDatabaseInfo(
  client: CosmosClient,
  databaseId: string,
): Promise<McpToolResponse> {
  try {
    const { resource: db } = await client.database(databaseId).read();
    return {
      success: true,
      data: {
        id: db!.id,
        _rid: db!._rid,
        _self: db!._self,
        _etag: db!._etag,
        _ts: db!._ts,
      } as DatabaseInfo,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
