# MCP Tool API Reference

All tools return a JSON object serialised as text. The top-level schema is:

```json
{
  "success": true | false,
  "data": <object | array>,
  "message": "<human-readable string>",
  "error": "<error message when success = false>"
}
```

---

## Account Tools

### `cosmos_verify_connection`

Pings the emulator to check whether it is reachable.

| Parameter  | Type   | Required | Default                  | Description       |
| ---------- | ------ | -------- | ------------------------ | ----------------- |
| `endpoint` | string | No       | `https://localhost:8081` | Emulator endpoint |
| `key`      | string | No       | (emulator default key)   | Master key        |

**Response**

```json
{ "reachable": true, "message": "Emulator is reachable." }
```

---

### `cosmos_get_account_info`

Returns account-level metadata (consistency policy, read/write locations, etc.).

| Parameter  | Type   | Required | Description       |
| ---------- | ------ | -------- | ----------------- |
| `endpoint` | string | No       | Emulator endpoint |
| `key`      | string | No       | Master key        |

---

## Database Tools

### `cosmos_list_databases`

Lists all databases in the account.

| Parameter  | Type   | Required | Description       |
| ---------- | ------ | -------- | ----------------- |
| `endpoint` | string | No       | Emulator endpoint |
| `key`      | string | No       | Master key        |

**Response `data`** – array of `DatabaseInfo`:

```json
[{ "id": "mydb", "_rid": "...", "_self": "...", "_etag": "...", "_ts": 1234 }]
```

---

### `cosmos_create_database`

Creates a database. Idempotent – returns the existing database if it already exists.

| Parameter    | Type   | Required | Description             |
| ------------ | ------ | -------- | ----------------------- |
| `id`         | string | **Yes**  | Database name           |
| `throughput` | number | No       | Shared provisioned RU/s |
| `endpoint`   | string | No       | Emulator endpoint       |
| `key`        | string | No       | Master key              |

---

### `cosmos_delete_database`

Deletes a database and all its containers and items.

| Parameter  | Type   | Required | Description           |
| ---------- | ------ | -------- | --------------------- |
| `id`       | string | **Yes**  | Database ID to delete |
| `endpoint` | string | No       | Emulator endpoint     |
| `key`      | string | No       | Master key            |

---

### `cosmos_get_database_info`

Returns metadata for a single database.

| Parameter  | Type   | Required | Description       |
| ---------- | ------ | -------- | ----------------- |
| `id`       | string | **Yes**  | Database ID       |
| `endpoint` | string | No       | Emulator endpoint |
| `key`      | string | No       | Master key        |

---

## Container Tools

### `cosmos_list_containers`

Lists all containers inside a database.

| Parameter    | Type   | Required | Description       |
| ------------ | ------ | -------- | ----------------- |
| `databaseId` | string | **Yes**  | Database ID       |
| `endpoint`   | string | No       | Emulator endpoint |
| `key`        | string | No       | Master key        |

**Response `data`** – array of `ContainerInfo`:

```json
[
  {
    "id": "items",
    "partitionKey": { "paths": ["/category"], "kind": "Hash" },
    "defaultTtl": null
  }
]
```

---

### `cosmos_create_container`

Creates a container. Idempotent.

| Parameter          | Type   | Required | Description                                         |
| ------------------ | ------ | -------- | --------------------------------------------------- |
| `databaseId`       | string | **Yes**  | Parent database ID                                  |
| `id`               | string | **Yes**  | Container name                                      |
| `partitionKeyPath` | string | **Yes**  | Partition key path (e.g. `"/category"`)             |
| `throughput`       | number | No       | Dedicated provisioned RU/s                          |
| `defaultTtl`       | number | No       | Default item TTL in seconds (`-1` = no auto-delete) |
| `endpoint`         | string | No       | Emulator endpoint                                   |
| `key`              | string | No       | Master key                                          |

---

### `cosmos_delete_container`

Deletes a container and all its items.

| Parameter     | Type   | Required | Description            |
| ------------- | ------ | -------- | ---------------------- |
| `databaseId`  | string | **Yes**  | Database ID            |
| `containerId` | string | **Yes**  | Container ID to delete |
| `endpoint`    | string | No       | Emulator endpoint      |
| `key`         | string | No       | Master key             |

---

### `cosmos_get_container_info`

Returns metadata for a single container.

| Parameter     | Type   | Required | Description       |
| ------------- | ------ | -------- | ----------------- |
| `databaseId`  | string | **Yes**  | Database ID       |
| `containerId` | string | **Yes**  | Container ID      |
| `endpoint`    | string | No       | Emulator endpoint |
| `key`         | string | No       | Master key        |

---

## Item Tools

### `cosmos_query_items`

Executes a [Cosmos DB SQL query](https://learn.microsoft.com/azure/cosmos-db/nosql/query/getting-started) and returns matching items.

| Parameter           | Type   | Required | Description                              |
| ------------------- | ------ | -------- | ---------------------------------------- |
| `databaseId`        | string | **Yes**  | Database ID                              |
| `containerId`       | string | **Yes**  | Container ID                             |
| `query`             | string | **Yes**  | SQL query string                         |
| `parameters`        | array  | No       | `[{ "name": "@var", "value": <value> }]` |
| `maxItemCount`      | number | No       | Max results per page (default 100)       |
| `continuationToken` | string | No       | Resume paging from a previous token      |
| `endpoint`          | string | No       | Emulator endpoint                        |
| `key`               | string | No       | Master key                               |

**Example**

```json
{
  "query": "SELECT * FROM c WHERE c.age > @age",
  "parameters": [{ "name": "@age", "value": 30 }]
}
```

**Response `data`**

```json
{
  "items": [...],
  "count": 5,
  "continuationToken": null
}
```

---

### `cosmos_read_all_items`

Convenience wrapper that runs `SELECT * FROM c` against a container.

| Parameter      | Type   | Required | Description               |
| -------------- | ------ | -------- | ------------------------- |
| `databaseId`   | string | **Yes**  | Database ID               |
| `containerId`  | string | **Yes**  | Container ID              |
| `maxItemCount` | number | No       | Max results (default 100) |
| `endpoint`     | string | No       | Emulator endpoint         |
| `key`          | string | No       | Master key                |

---

### `cosmos_read_item`

Reads a single item by its `id` and partition key (point read – cheapest at 1 RU).

| Parameter      | Type   | Required | Description                |
| -------------- | ------ | -------- | -------------------------- |
| `databaseId`   | string | **Yes**  | Database ID                |
| `containerId`  | string | **Yes**  | Container ID               |
| `itemId`       | string | **Yes**  | Item `id` field value      |
| `partitionKey` | string | **Yes**  | Item's partition key value |
| `endpoint`     | string | No       | Emulator endpoint          |
| `key`          | string | No       | Master key                 |

---

### `cosmos_create_item`

Creates a **new** item. Fails with a `Conflict` error if the `id` already exists.

| Parameter     | Type   | Required | Description                       |
| ------------- | ------ | -------- | --------------------------------- |
| `databaseId`  | string | **Yes**  | Database ID                       |
| `containerId` | string | **Yes**  | Container ID                      |
| `item`        | object | **Yes**  | JSON object (must include `"id"`) |
| `endpoint`    | string | No       | Emulator endpoint                 |
| `key`         | string | No       | Master key                        |

**Example item**

```json
{
  "id": "user-001",
  "name": "Alice",
  "category": "premium",
  "age": 32
}
```

---

### `cosmos_upsert_item`

Creates or replaces an item (upsert). Safe to call repeatedly with the same `id`.

| Parameter     | Type   | Required | Description                       |
| ------------- | ------ | -------- | --------------------------------- |
| `databaseId`  | string | **Yes**  | Database ID                       |
| `containerId` | string | **Yes**  | Container ID                      |
| `item`        | object | **Yes**  | JSON object (must include `"id"`) |
| `endpoint`    | string | No       | Emulator endpoint                 |
| `key`         | string | No       | Master key                        |

---

### `cosmos_delete_item`

Deletes a single item by its `id` and partition key.

| Parameter      | Type   | Required | Description                |
| -------------- | ------ | -------- | -------------------------- |
| `databaseId`   | string | **Yes**  | Database ID                |
| `containerId`  | string | **Yes**  | Container ID               |
| `itemId`       | string | **Yes**  | Item `id` field value      |
| `partitionKey` | string | **Yes**  | Item's partition key value |
| `endpoint`     | string | No       | Emulator endpoint          |
| `key`          | string | No       | Master key                 |

---

## Error Handling

All tools return `{ "success": false, "error": "<message>" }` on failure.
Common error messages:

| Error               | Cause                                                   |
| ------------------- | ------------------------------------------------------- |
| `ECONNREFUSED`      | Emulator is not running                                 |
| `Unauthorized`      | Wrong master key                                        |
| `NotFound (404)`    | Database / container / item does not exist              |
| `Conflict (409)`    | Item with same `id` already exists (use upsert instead) |
| `Bad Request (400)` | Malformed SQL query or invalid request body             |
