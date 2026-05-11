/**
 * Minimal ambient type declarations for @azure/cosmos.
 *
 * The full @azure/cosmos v4 type tree causes TypeScript to exhaust the Node.js
 * heap during compilation. This lightweight shim exposes only the surface area
 * used by this project while keeping IntelliSense useful.
 *
 * At runtime the REAL package (with full functionality) is loaded – only the
 * TypeScript compiler sees these declarations.
 *
 * Exported as a MODULE (no `declare module` wrapper) so that tsconfig `paths`
 * redirect works correctly and TypeScript doesn't fall back to node_modules types.
 */

export interface CosmosClientOptions {
  endpoint: string;
  key?: string;
  agent?: import("https").Agent;
}

export interface DatabaseDefinition {
  id: string;
  _rid?: string;
  _self?: string;
  _etag?: string;
  _ts?: number;
}

export interface ContainerDefinition {
  id: string;
  partitionKey?: PartitionKeyDefinition | string;
  defaultTtl?: number;
  _rid?: string;
  _self?: string;
  _etag?: string;
  _ts?: number;
}

export interface PartitionKeyDefinition {
  paths: string[];
  kind?: PartitionKeyKind;
  version?: number;
}

export enum PartitionKeyKind {
  Hash = "Hash",
  Range = "Range",
  MultiHash = "MultiHash",
}

export type JSONValue =
  | string
  | number
  | boolean
  | null
  | JSONValue[]
  | { [key: string]: JSONValue };

export interface SqlParameter {
  name: string;
  value: JSONValue;
}

export interface SqlQuerySpec {
  query: string;
  parameters?: SqlParameter[];
}

export interface FeedOptions {
  maxItemCount?: number;
  continuationToken?: string;
  [key: string]: unknown;
}

export interface RequestOptions {
  offerThroughput?: number;
  [key: string]: unknown;
}

export interface FeedResponse<T> {
  resources: T[];
  continuationToken?: string;
}

export interface ItemResponse<T> {
  resource: T | undefined;
  statusCode: number;
}

export interface ContainerResponse {
  resource: ContainerDefinition | undefined;
  statusCode: number;
}

export interface DatabaseResponse {
  resource: DatabaseDefinition | undefined;
  statusCode: number;
}

export interface DatabaseCreateOptions {
  id: string;
  throughput?: number;
}

export interface QueryIterator<T> {
  fetchNext(): Promise<FeedResponse<T>>;
  fetchAll(): Promise<FeedResponse<T>>;
}

export interface Items {
  query<T = Record<string, unknown>>(
    query: string | SqlQuerySpec,
    options?: FeedOptions,
  ): QueryIterator<T>;
  upsert<T = Record<string, unknown>>(
    body: unknown,
    options?: RequestOptions,
  ): Promise<ItemResponse<T>>;
  create<T = Record<string, unknown>>(
    body: unknown,
    options?: RequestOptions,
  ): Promise<ItemResponse<T>>;
  readAll<T = Record<string, unknown>>(options?: FeedOptions): QueryIterator<T>;
}

export interface Item {
  read<T = Record<string, unknown>>(
    options?: RequestOptions,
  ): Promise<ItemResponse<T>>;
  delete(
    options?: RequestOptions,
  ): Promise<ItemResponse<Record<string, unknown>>>;
}

export interface Containers {
  readAll(options?: FeedOptions): QueryIterator<ContainerDefinition>;
  createIfNotExists(
    body: ContainerDefinition,
    options?: RequestOptions,
  ): Promise<ContainerResponse>;
}

export interface Container {
  read(options?: RequestOptions): Promise<ContainerResponse>;
  delete(options?: RequestOptions): Promise<ContainerResponse>;
  readonly items: Items;
  item(id: string, partitionKeyValue?: unknown): Item;
}

export interface Databases {
  readAll(options?: FeedOptions): QueryIterator<DatabaseDefinition>;
  createIfNotExists(
    body: DatabaseCreateOptions,
    options?: RequestOptions,
  ): Promise<DatabaseResponse>;
}

export interface Database {
  read(options?: RequestOptions): Promise<DatabaseResponse>;
  delete(options?: RequestOptions): Promise<DatabaseResponse>;
  readonly containers: Containers;
  container(id: string): Container;
}

export interface DatabaseAccount {
  consistencyPolicy?: unknown;
  writableLocations?: unknown[];
  readableLocations?: unknown[];
}

export class CosmosClient {
  constructor(options: CosmosClientOptions);
  getDatabaseAccount(): Promise<DatabaseAccount>;
  readonly databases: Databases;
  database(id: string): Database;
}
