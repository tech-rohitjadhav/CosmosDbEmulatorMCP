/**
 * Azure Cosmos DB Emulator Client
 *
 * Default emulator settings:
 *   Endpoint : https://localhost:8081
 *   Account Key: C2y6yDjf5/R+ob0N8A7Cgv30VRDJIWEHLM+4QDU5DE2nQ9nDuVTqobD4b8mGGyPMbIZnqyMsEcaGQy67XIw/Jw==
 *
 * The emulator uses a self-signed TLS certificate, so SSL verification
 * must be disabled when connecting locally.
 */

import { CosmosClient } from "@azure/cosmos";
import * as https from "https";
import { CosmosConfig } from "./types";

/** Well-known master key shipped with every Cosmos DB Emulator installation */
export const EMULATOR_DEFAULT_KEY =
  "C2y6yDjf5/R+ob0N8A7Cgv30VRDJIWEHLM+4QDU5DE2nQ9nDuVTqobD4b8mGGyPMbIZnqyMsEcaGQy67XIw/Jw==";

/** Default endpoint used by the Cosmos DB Emulator */
export const EMULATOR_DEFAULT_ENDPOINT = "https://localhost:8081";

let _client: CosmosClient | null = null;
let _currentConfig: CosmosConfig | null = null;

/**
 * Returns a singleton CosmosClient configured for the emulator.
 * The client is re-created whenever the configuration changes.
 */
export function getCosmosClient(config?: Partial<CosmosConfig>): CosmosClient {
  const resolvedConfig: CosmosConfig = {
    endpoint:
      config?.endpoint ??
      process.env.COSMOS_ENDPOINT ??
      EMULATOR_DEFAULT_ENDPOINT,
    key: config?.key ?? process.env.COSMOS_KEY ?? EMULATOR_DEFAULT_KEY,
    disableSslVerification: config?.disableSslVerification ?? true,
  };

  const configChanged =
    !_client ||
    !_currentConfig ||
    _currentConfig.endpoint !== resolvedConfig.endpoint ||
    _currentConfig.key !== resolvedConfig.key;

  if (configChanged) {
    const agent = resolvedConfig.disableSslVerification
      ? new https.Agent({ rejectUnauthorized: false })
      : undefined;

    _client = new CosmosClient({
      endpoint: resolvedConfig.endpoint,
      key: resolvedConfig.key,
      agent,
    });

    _currentConfig = resolvedConfig;
  }

  return _client!;
}

/**
 * Resets the singleton client (useful in tests or after configuration updates).
 */
export function resetCosmosClient(): void {
  _client = null;
  _currentConfig = null;
}

/**
 * Verifies that the emulator is reachable by fetching the account information.
 */
export async function verifyConnection(
  config?: Partial<CosmosConfig>,
): Promise<boolean> {
  try {
    const client = getCosmosClient(config);
    await client.getDatabaseAccount();
    return true;
  } catch {
    return false;
  }
}
