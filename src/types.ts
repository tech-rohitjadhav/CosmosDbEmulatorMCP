/**
 * Shared types for the Cosmos DB Emulator MCP Server
 */

export interface CosmosConfig {
  endpoint: string;
  key: string;
  /** Disable TLS verification for the emulator's self-signed certificate */
  disableSslVerification?: boolean;
}

export interface DatabaseInfo {
  id: string;
  _rid?: string;
  _self?: string;
  _etag?: string;
  _ts?: number;
}

export interface ContainerInfo {
  id: string;
  partitionKey: PartitionKeyConfig;
  throughput?: number;
  defaultTtl?: number;
  _rid?: string;
  _self?: string;
  _etag?: string;
  _ts?: number;
}

export interface PartitionKeyConfig {
  paths: string[];
  kind?: "Hash" | "Range" | "MultiHash";
  version?: number;
}

export interface ItemResult {
  id: string;
  [key: string]: unknown;
}

export interface QueryOptions {
  databaseId: string;
  containerId: string;
  query: string;
  parameters?: Array<{ name: string; value: unknown }>;
  maxItemCount?: number;
  continuationToken?: string;
}

export interface CreateDatabaseRequest {
  id: string;
  throughput?: number;
}

export interface CreateContainerRequest {
  databaseId: string;
  id: string;
  partitionKeyPath: string;
  throughput?: number;
  defaultTtl?: number;
}

export interface UpsertItemRequest {
  databaseId: string;
  containerId: string;
  item: Record<string, unknown>;
}

export interface ReadItemRequest {
  databaseId: string;
  containerId: string;
  itemId: string;
  partitionKey: string;
}

export interface DeleteItemRequest {
  databaseId: string;
  containerId: string;
  itemId: string;
  partitionKey: string;
}

export interface McpToolResponse {
  success: boolean;
  data?: unknown;
  error?: string;
  message?: string;
}
