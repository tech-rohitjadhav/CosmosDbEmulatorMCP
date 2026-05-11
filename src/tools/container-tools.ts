/**
 * Container management tools for the Cosmos DB Emulator MCP Server
 */

import { CosmosClient, PartitionKeyKind } from "@azure/cosmos";
import {
  ContainerInfo,
  CreateContainerRequest,
  McpToolResponse,
} from "../types";

/**
 * Lists all containers within a specific database.
 */
export async function listContainers(
  client: CosmosClient,
  databaseId: string,
): Promise<McpToolResponse> {
  try {
    const { resources } = await client
      .database(databaseId)
      .containers.readAll()
      .fetchAll();
    const containers: ContainerInfo[] = resources.map((c) => ({
      id: c.id,
      partitionKey: c.partitionKey as ContainerInfo["partitionKey"],
      defaultTtl: c.defaultTtl,
      _rid: c._rid,
      _self: c._self,
      _etag: c._etag,
      _ts: c._ts,
    }));

    return {
      success: true,
      data: containers,
      message: `Found ${containers.length} container(s) in database '${databaseId}'.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Creates a new container (or returns the existing one) in the specified database.
 */
export async function createContainer(
  client: CosmosClient,
  request: CreateContainerRequest,
): Promise<McpToolResponse> {
  try {
    const containerDef = {
      id: request.id,
      partitionKey: {
        paths: [request.partitionKeyPath],
        kind: PartitionKeyKind.Hash,
      },
      ...(request.defaultTtl !== undefined
        ? { defaultTtl: request.defaultTtl }
        : {}),
    };

    const throughput = request.throughput;
    const { resource: container } = await client
      .database(request.databaseId)
      .containers.createIfNotExists(
        containerDef,
        throughput ? { offerThroughput: throughput } : undefined,
      );

    return {
      success: true,
      data: {
        id: container!.id,
        partitionKey: container!.partitionKey,
        defaultTtl: container!.defaultTtl,
        _rid: container!._rid,
        _self: container!._self,
        _etag: container!._etag,
        _ts: container!._ts,
      } as ContainerInfo,
      message: `Container '${request.id}' created or already exists in database '${request.databaseId}'.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Deletes a container from the specified database.
 */
export async function deleteContainer(
  client: CosmosClient,
  databaseId: string,
  containerId: string,
): Promise<McpToolResponse> {
  try {
    await client.database(databaseId).container(containerId).delete();
    return {
      success: true,
      message: `Container '${containerId}' deleted from database '${databaseId}'.`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Gets detailed information about a specific container.
 */
export async function getContainerInfo(
  client: CosmosClient,
  databaseId: string,
  containerId: string,
): Promise<McpToolResponse> {
  try {
    const { resource: container } = await client
      .database(databaseId)
      .container(containerId)
      .read();

    return {
      success: true,
      data: {
        id: container!.id,
        partitionKey: container!.partitionKey,
        defaultTtl: container!.defaultTtl,
        _rid: container!._rid,
        _self: container!._self,
        _etag: container!._etag,
        _ts: container!._ts,
      } as ContainerInfo,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
