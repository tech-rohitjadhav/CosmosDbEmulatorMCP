# Setup Guide

## 1. Install the Azure Cosmos DB Emulator

### Windows

Download and install from the official Microsoft page:
[https://aka.ms/cosmosdb-emulator](https://aka.ms/cosmosdb-emulator)

After installation, start the emulator from the Start Menu or run:

```powershell
& "C:\Program Files\Azure Cosmos DB Emulator\CosmosDB.Emulator.exe" /NoExplorer
```

### Docker (Linux / macOS / Windows)

```bash
docker run -p 8081:8081 -p 10251-10255:10251-10255 \
  -e AZURE_COSMOS_EMULATOR_PARTITION_COUNT=1 \
  -e AZURE_COSMOS_EMULATOR_ENABLE_DATA_PERSISTENCE=false \
  mcr.microsoft.com/cosmosdb/linux/azure-cosmos-emulator:latest
```

Wait ~30 seconds for the emulator to fully start.

---

## 2. Verify the Emulator Is Running

Open a browser and navigate to:

```
https://localhost:8081/_explorer/index.html
```

You should see the Cosmos DB Emulator Data Explorer. Accept the self-signed certificate warning.

Alternatively, use curl:

```bash
curl -k https://localhost:8081/dbs
```

---

## 3. Install Node.js Dependencies

From the project root:

```bash
npm install
```

> Requires **Node.js ≥ 18**.

---

## 4. Build the TypeScript Source

This project provides two build modes:

| Script | Command | Description |
|---|---|---|
| `npm run build:fast` | esbuild | **Recommended.** Transpiles TS → JS in ~100 ms. No type-checking. |
| `npm run build` | tsc | Full TypeScript build with type declarations and source maps. Requires ~4 GB RAM due to the size of the `@azure/cosmos` type tree. |
| `npm run typecheck` | tsc `--noEmit` | Type-check only (no output files). |

Run the fast build for development or CI environments with limited memory:

```bash
npm run build:fast
```

Output is emitted to the `dist/` directory.

---

## 5. Configure the MCP Client

### VS Code (GitHub Copilot / Copilot Chat)

Add the following to your VS Code `settings.json` or MCP configuration file:

```json
{
  "mcp": {
    "servers": {
      "cosmos-emulator": {
        "type": "stdio",
        "command": "node",
        "args": ["<absolute-path-to-project>/dist/index.js"],
        "env": {
          "COSMOS_ENDPOINT": "https://localhost:8081",
          "COSMOS_KEY": "C2y6yDjf5/R+ob0N8A7Cgv30VRDJIWEHLM+4QDU5DE2nQ9nDuVTqobD4b8mGGyPMbIZnqyMsEcaGQy67XIw/Jw=="
        }
      }
    }
  }
}
```

Replace `<absolute-path-to-project>` with the actual path, e.g.
`C:/SourceCode/CosmosDbEmulatorMCP`.

### Other MCP Hosts

Any MCP-compatible host that supports the **stdio** transport can launch the server with:

```
node dist/index.js
```

---

## 6. SSL Certificate

The Cosmos DB Emulator uses a **self-signed TLS certificate**.
The MCP client automatically disables certificate verification for emulator connections.

If you are connecting to a **real** Azure Cosmos DB account, set the environment variable:

```
COSMOS_ENDPOINT=https://<your-account>.documents.azure.com:443
COSMOS_KEY=<your-primary-key>
```

And set `disableSslVerification: false` in the client config (it defaults to `true` for emulator convenience).

---

## 7. Running Tests

```bash
npm test                        # all tests
npm run test:coverage           # with HTML + lcov coverage report
```

Test output is sent to the terminal. Coverage report is written to `coverage/`.

---

## Troubleshooting

| Symptom                     | Solution                                                                                                       |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `ECONNREFUSED` on port 8081 | Ensure the emulator is running                                                                                 |
| SSL certificate errors      | The client disables verification by default for localhost. For remote hosts set the correct certificate chain. |
| `Unauthorized` (401)        | Check the master key in `COSMOS_KEY` env variable                                                              |
| Port conflict               | Change the emulator port and update `COSMOS_ENDPOINT`                                                          |
