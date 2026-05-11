# Azure Cosmos DB Emulator MCP Server

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that exposes Azure Cosmos DB Emulator operations as AI-callable tools.

## Features

- **Account** – Verify connection, get account metadata
- **Databases** – List, create, delete, and inspect databases
- **Containers** – List, create, delete, and inspect containers
- **Items** – Query with SQL, read all, read single item, create, upsert, delete

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org) ≥ 18
- [Azure Cosmos DB Emulator](https://learn.microsoft.com/azure/cosmos-db/local-emulator) installed and running

### Install & Build

```bash
npm install
npm run build
```

### Run the MCP Server

```bash
npm start
```

The server communicates over **stdio** (standard MCP transport). Configure your MCP client (e.g., VS Code Copilot, or any MCP host) to launch the server process.

## Project Structure

```
CosmosDbEmulatorMCP/
├── src/
│   ├── index.ts             # MCP server entry point – registers all tools
│   ├── cosmos-client.ts     # Singleton CosmosClient factory
│   ├── types.ts             # Shared TypeScript interfaces
│   └── tools/
│       ├── database-tools.ts   # Database CRUD operations
│       ├── container-tools.ts  # Container CRUD operations
│       └── item-tools.ts       # Item query/CRUD operations
├── tests/
│   ├── cosmos-client.test.ts
│   ├── database-tools.test.ts
│   ├── container-tools.test.ts
│   └── item-tools.test.ts
├── docs/
│   ├── README.md    ← this file
│   ├── setup.md     # Detailed setup instructions
│   └── api.md       # Full tool reference
├── package.json
└── tsconfig.json
```

## Running Tests

```bash
npm test               # run all tests
npm run test:coverage  # run with coverage report
```

## Documentation

| Document             | Description                  |
| -------------------- | ---------------------------- |
| [setup.md](setup.md) | Full environment setup guide |
| [api.md](api.md)     | Complete tool API reference  |

## Environment Variables

| Variable          | Default                   | Description         |
| ----------------- | ------------------------- | ------------------- |
| `COSMOS_ENDPOINT` | `https://localhost:8081`  | Emulator endpoint   |
| `COSMOS_KEY`      | (well-known emulator key) | Emulator master key |

## Available MCP Tools

### Account

| Tool                       | Description                                                                | Required Parameters |
| -------------------------- | -------------------------------------------------------------------------- | ------------------- |
| `cosmos_verify_connection` | Verify that the Azure Cosmos DB Emulator is reachable. Returns true/false. | _(none)_            |
| `cosmos_get_account_info`  | Retrieve account-level metadata from the Azure Cosmos DB Emulator.         | _(none)_            |

> Both account tools accept optional `endpoint` and `key` parameters to override defaults.

### Databases

| Tool                       | Description                                                   | Required Parameters |
| -------------------------- | ------------------------------------------------------------- | ------------------- |
| `cosmos_list_databases`    | List all databases in the Cosmos DB Emulator account.         | _(none)_            |
| `cosmos_create_database`   | Create a new database (idempotent – safe to call repeatedly). | `id`                |
| `cosmos_delete_database`   | Delete a database from the Cosmos DB Emulator.                | `id`                |
| `cosmos_get_database_info` | Get metadata for a specific database.                         | `id`                |

Optional parameters for all database tools: `endpoint`, `key`, `throughput` (create only).

### Containers

| Tool                        | Description                                            | Required Parameters                    |
| --------------------------- | ------------------------------------------------------ | -------------------------------------- |
| `cosmos_list_containers`    | List all containers inside a given database.           | `databaseId`                           |
| `cosmos_create_container`   | Create a new container inside a database (idempotent). | `databaseId`, `id`, `partitionKeyPath` |
| `cosmos_delete_container`   | Delete a container from a database.                    | `databaseId`, `containerId`            |
| `cosmos_get_container_info` | Get metadata for a specific container.                 | `databaseId`, `containerId`            |

Optional parameters for container tools: `endpoint`, `key`, `throughput`, `defaultTtl` (create only).

### Items

| Tool                    | Description                                                                         | Required Parameters                                   |
| ----------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `cosmos_query_items`    | Execute a SQL query against a container and return matching items.                  | `databaseId`, `containerId`, `query`                  |
| `cosmos_read_all_items` | Read all items from a container (runs `SELECT * FROM c`).                           | `databaseId`, `containerId`                           |
| `cosmos_read_item`      | Read a single item by its ID and partition key.                                     | `databaseId`, `containerId`, `itemId`, `partitionKey` |
| `cosmos_create_item`    | Create a new item in a container. Fails if an item with the same ID already exists. | `databaseId`, `containerId`, `item`                   |
| `cosmos_upsert_item`    | Create or replace an item in a container (upsert).                                  | `databaseId`, `containerId`, `item`                   |
| `cosmos_delete_item`    | Delete an item from a container by its ID and partition key.                        | `databaseId`, `containerId`, `itemId`, `partitionKey` |

Optional parameters for item tools: `endpoint`, `key`, `maxItemCount` (query/read-all), `parameters` (query), `continuationToken` (query).

#### SQL Query Example

```json
{
  "databaseId": "MyDatabase",
  "containerId": "MyContainer",
  "query": "SELECT * FROM c WHERE c.category = @category AND c.price > @price",
  "parameters": [
    { "name": "@category", "value": "electronics" },
    { "name": "@price", "value": 100 }
  ],
  "maxItemCount": 50
}
```

## License

MIT
