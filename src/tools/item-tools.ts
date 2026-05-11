/**
 * Item (document) management tools for the Cosmos DB Emulator MCP Server
 */

import { CosmosClient } from "@azure/cosmos";
import type { SqlParameter } from "@azure/cosmos";
import {
  DeleteItemRequest,
  ItemResult,
  McpToolResponse,
  QueryOptions,
  ReadItemRequest,
  UpsertItemRequest,
} from "../types";

/**
 * Executes a SQL query against a container and returns matching items.
 */
export async function queryItems(
  client: CosmosClient,
  options: QueryOptions,
): Promise<McpToolResponse> {
  try {
    const querySpec = {
      query: options.query,
      parameters: (options.parameters ?? []) as SqlParameter[],
    };

    const feedOptions = {
      maxItemCount: options.maxItemCount ?? 100,
      continuationToken: options.continuationToken,
    };

    const queryIterator = client
      .database(options.databaseId)
      .container(options.containerId)
      .items.query(querySpec, feedOptions);

    const { resources, continuationToken } = await queryIterator.fetchNext();

    return {
      success: true,
      data: {
        items: resources as ItemResult[],
        continuationToken: continuationToken ?? null,
        count: resources.length,
      },
      message: `Query returned ${resources.length} item(s).`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Reads all items from a container (up to maxItemCount).
 */
export async function readAllItems(
  client: CosmosClient,
  databaseId: string,
  containerId: string,
  maxItemCount = 100,
): Promise<McpToolResponse> {
  return queryItems(client, {
    databaseId,
    containerId,
    query: "SELECT * FROM c",
    maxItemCount,
  });
}

/**
 * Reads a single item by its ID and partition key.
 */
export async function readItem(
  client: CosmosClient,
  request: ReadItemRequest,
): Promise<McpToolResponse> {
  try {
    const { resource: item } = await client
      .database(request.databaseId)
      .container(request.containerId)
      .item(request.itemId, request.partitionKey)
      .read();

    if (!item) {
      return {
        success: false,
        error: `Item '${request.itemId}' not found.`,
      };
    }

    return {
      success: true,
      data: item as ItemResult,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Creates or replaces an item in a container (upsert).
 */
export async function upsertItem(
  client: CosmosClient,
  request: UpsertItemRequest,
): Promise<McpToolResponse> {
  try {
    const { resource: item } = await client
      .database(request.databaseId)
      .container(request.containerId)
      .items.upsert(request.item);

    return {
      success: true,
      data: item as ItemResult,
      message: `Item '${item?.id}' upserted successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Creates a new item in a container (fails if the ID already exists).
 */
export async function createItem(
  client: CosmosClient,
  request: UpsertItemRequest,
): Promise<McpToolResponse> {
  try {
    const { resource: item } = await client
      .database(request.databaseId)
      .container(request.containerId)
      .items.create(request.item);

    return {
      success: true,
      data: item as ItemResult,
      message: `Item '${item?.id}' created successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Deletes an item by its ID and partition key.
 */
export async function deleteItem(
  client: CosmosClient,
  request: DeleteItemRequest,
): Promise<McpToolResponse> {
  try {
    await client
      .database(request.databaseId)
      .container(request.containerId)
      .item(request.itemId, request.partitionKey)
      .delete();

    return {
      success: true,
      message: `Item '${request.itemId}' deleted successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
