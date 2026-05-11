# Docker

This MCP server can be packaged as a Docker image and launched directly from
an `mcp.json` config.

> **Important:** the MCP protocol used here is **stdio**, so the container must
> be started with `-i` (interactive STDIN). Do **not** use `-d` / detached
> mode and do **not** publish any ports.

---

## 1. Build the image

> The Dockerfile copies a **prebuilt `dist/`** into the image instead of
> running `tsc` inside the container. This avoids npm-registry TLS failures
> that happen behind corporate proxies (e.g. Zscaler / Netskope). Always run
> the local build first.

From the repo root:

```powershell
npm install         # once
npm run build       # produces dist/  (uses tsc)
# If `npm run build` runs out of memory on your machine, use the esbuild
# fallback instead — it produces the same dist/ output in ~100 ms:
#   npm run build:fast
docker build -t rajadhav/cosmos-db-emulator-mcp:1.0.0 `
             -t rajadhav/cosmos-db-emulator-mcp:latest .
```

Quick local sanity check (it should print MCP server startup on stderr and
wait for stdin):

```powershell
docker run --rm -i rajadhav/cosmos-db-emulator-mcp:1.0.0
```

Press Ctrl+C to exit.

---

## 2. Make the repository private to your organization

Docker Hub does not have a "visible only to my org" flag for _public_ images.
The supported way to restrict pulls to org members is:

1. On Docker Hub, open your **organization** (not your personal account).
2. Create the repository **`cosmos-db-emulator-mcp`** and set
   **Visibility = Private**.
3. Under **Organizations → Teams**, create / pick a team and grant it
   **Read** (pull) or **Read & Write** (push) access to that repository.
4. Add the users who should be allowed to pull to that team.

Anyone not in the team — even when logged in to Docker Hub — will get
`pull access denied` when they try `docker pull`. That is exactly the
"only my org users, only when logged in" behavior you asked for.

> Private repositories require a paid Docker Hub plan (Team / Business) once
> you exceed the free private-repo quota.

---

## 3. Push to Docker Hub

You said you are already logged in (`docker login`). If not:

```powershell
docker login   # use a Personal Access Token, not your password
```

Then push both tags:

```powershell
docker push rajadhav/cosmos-db-emulator-mcp:1.0.0
docker push rajadhav/cosmos-db-emulator-mcp:latest
```

### (Recommended) Multi-arch build for Apple Silicon + Linux/Windows users

```powershell
docker buildx create --use --name mcp-builder 2>$null
docker buildx build `
  --platform linux/amd64,linux/arm64 `
  -t rajadhav/cosmos-db-emulator-mcp:1.0.0 `
  -t rajadhav/cosmos-db-emulator-mcp:latest `
  --push .
```

---

## 4. Consumer setup — `mcp.json`

End users only need Docker installed and to be `docker login`ed with an
account that belongs to your organization team.

> **Cosmos DB Emulator networking:** the emulator runs on the user's host at
> `https://localhost:8081`. From inside a container, `localhost` is the
> container itself, so use `host.docker.internal` instead. This works on
> Docker Desktop for Windows and macOS out of the box; on Linux add
> `--add-host=host.docker.internal:host-gateway`.

### VS Code / Claude Desktop / Cursor `mcp.json`

```json
{
  "mcpServers": {
    "cosmos-db-emulator": {
      "command": "docker",
      "args": [
        "run",
        "--rm",
        "-i",
        "-e",
        "COSMOS_ENDPOINT=https://host.docker.internal:8081",
        "rajadhav/cosmos-db-emulator-mcp:latest"
      ]
    }
  }
}
```

Linux users (no Docker Desktop) need one extra arg:

```json
"args": [
  "run", "--rm", "-i",
  "--add-host=host.docker.internal:host-gateway",
  "-e", "COSMOS_ENDPOINT=https://host.docker.internal:8081",
  "rajadhav/cosmos-db-emulator-mcp:latest"
]
```

### Optional environment variables

| Variable          | Default                        | Purpose                                |
| ----------------- | ------------------------------ | -------------------------------------- |
| `COSMOS_ENDPOINT` | `https://localhost:8081`       | Emulator URL reachable from container  |
| `COSMOS_KEY`      | Well-known emulator master key | Override only for non-emulator targets |

---

## 5. First-time pull on a user's machine

```powershell
docker login                                          # org credentials / PAT
docker pull rajadhav/cosmos-db-emulator-mcp:latest
```

After that, the MCP client (VS Code, Claude Desktop, etc.) will spawn the
container automatically each time the server is needed.
