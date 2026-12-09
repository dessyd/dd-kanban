# dd-kanban

Board Server API specifications, Postman collections, and validation tests for Trello and Wekan compatibility. Enables drop-in replacement of Trello/Wekan with a minimal board server for career-ops synchronization.

## Quick Start

### Postman Collections

Import the Postman collections from [`postman/collections/`](postman/collections/):
- **Trello Board Server API** - 16 endpoints (T1-T16)
- **Wekan Board Server API** - 11 endpoints (W1-W11)

**Format:** Postman Collection v3 YAML (compatible with Postman CLI)

### OpenAPI Specifications

OpenAPI 3.1 specs available in [`postman/specs/`](postman/specs/):
- [`trello-board-server-openapi.yaml`](postman/specs/trello-board-server-openapi.yaml)
- [`wekan-board-server-openapi.yaml`](postman/specs/wekan-board-server-openapi.yaml)

### Interface Specification

Full contract details in [`docs/board-server-interface-spec.md`](docs/board-server-interface-spec.md)

## Postman Workspace

**Workspace ID:** `98b2cb78-5794-4900-a888-af1f64f29467`  
**Workspace URL:** [https://go.postman.co/workspace/98b2cb78-5794-4900-a888-af1f64f29467](https://go.postman.co/workspace/98b2cb78-5794-4900-a888-af1f64f29467)

## GitHub Actions

The workflow [`.github/workflows/postman-publish.yml`](.github/workflows/postman-publish.yml) automatically:
1. Validates both collections on push to `main`
2. Imports collections to Postman workspace (if secrets configured)

### Required Secrets

| Secret | Value | Required |
|--------|-------|----------|
| `POSTMAN_API_KEY` | Your Postman API key | ✅ Yes |
| `POSTMAN_WORKSPACE_ID` | `98b2cb78-5794-4900-a888-af1f64f29467` | ✅ Yes |

**Setup:** See [`.github/SETUP.md`](.github/SETUP.md) for detailed instructions

## Documentation

- [Board Server Interface Specification](docs/board-server-interface-spec.md)
- [Postman Collections README](postman/README.md)
- [OpenAPI Specifications README](postman/specs/README.md)
- [GitHub Setup Guide](.github/SETUP.md)

---

**Note:** Collections are in **Postman Collection v3 YAML** format (not OpenAPI). This enables proper validation with Postman CLI and import to Postman workspace.
