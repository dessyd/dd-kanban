# Postman Collections for Board Server API

This directory contains **Postman Collection v3 YAML** files for testing a board server that implements the **Trello-compatible** and **Wekan-compatible** subsets as defined in the [Board Server Interface Specification](../docs/board-server-interface-spec.md).

## Collections

### 📋 Trello Board Server API
- **File:** `collections/Trello Board Server API.yaml`
- **Format:** Postman Collection v3 YAML
- **Endpoints:** 16 endpoints (T1-T16)
- **Purpose:** Trello-compatible API for career-ops synchronization

### 🏊 Wekan Board Server API
- **File:** `collections/Wekan Board Server API.yaml`
- **Format:** Postman Collection v3 YAML
- **Endpoints:** 11 endpoints (W1-W11)
- **Purpose:** Wekan-compatible API for career-ops synchronization

## Environment

### 🌐 Trello Board Server Environment
- **File:** `environments/Trello Board Server.environment.yaml`
- **Variables:**
  - `baseUrl` - Base URL for the board server (default: `https://api.trello.com/1`)
  - `boardId` - The board ID to test against
  - `trelloKey` - Trello API key (query parameter)
  - `trelloToken` - Trello API token (query parameter, **secret**)
  - `listId` - A list ID on the board
  - `targetListId` - A different list ID for move operations
  - `cardId` - A card ID for testing
  - `cardTitle` - Title for new test cards
  - `description` - Description for test cards
  - `fieldId` - Custom field ID for testing
  - `fieldValue` - Custom field value for testing
  - `textValue` - Text custom field value
  - `labelName` - Label name for testing
  - `labelColor` - Label color for testing
  - `labelId` - Label ID for testing
  - `attachmentPath` - Path to DOCX file for upload testing
  - `attachmentId` - Attachment ID for testing

## Prerequisites

### Board Requirements (B3)
The board **MUST** have 8 lists with the following names (case-insensitive, emoji-optional):

| Status | Emoji | List Name |
|--------|-------|-----------|
| Spotted | 🔍 | `🔍 Spotted` or `Spotted` |
| Applied | 📤 | `📤 Applied` or `Applied` |
| Responded | 📩 | `📩 Responded` or `Responded` |
| Interview | 📞 | `📞 Interview` or `Interview` |
| Offer | 🤝 | `🤝 Offer` or `Offer` |
| Accepted | ✅ | `✅ Accepted` or `Accepted` |
| Rejected | ❌ | `❌ Rejected` or `Rejected` |
| Discarded | 🗑️ | `🗑️ Discarded` or `Discarded` |

### Authentication
- **Trello:** Query parameters `key` and `token` on every request
- **Wekan:** `Authorization: Bearer <token>` header on every request

## Contract Tests

Both collections implement the contract tests from the specification:

### Trello Contract Tests (CT-T01 to CT-T15)
All 16 Trello endpoints are validated against their contract requirements.

### Wekan Contract Tests (CT-W01 to CT-W15)
All 11 Wekan endpoints are validated against their contract requirements.

## Validation

To validate the collections using Postman CLI:

```bash
# Validate Trello collection
postman collection validate "postman/collections/Trello Board Server API.yaml"

# Validate Wekan collection
postman collection validate "postman/collections/Wekan Board Server API.yaml"
```

## Importing to Postman

### Using Postman CLI

```bash
# Login to Postman
postman login --with-api-key "$POSTMAN_API_KEY"

# Import Trello collection to workspace
postman collection import "postman/collections/Trello Board Server API.yaml" \
  --workspace "$POSTMAN_WORKSPACE_ID"

# Import Wekan collection to workspace
postman collection import "postman/collections/Wekan Board Server API.yaml" \
  --workspace "$POSTMAN_WORKSPACE_ID"
```

### Using Postman Desktop

1. Open Postman
2. Click **Import**
3. Select the YAML file from the `postman/collections/` directory
4. Choose a workspace
5. The collection will be imported with all requests, descriptions, and example responses

## GitHub Actions Workflow

The workflow `.github/workflows/postman-publish.yml` automatically:

1. Validates both collections on push to `main`
2. Imports collections to Postman workspace (if secrets configured)

### Required Secrets

For the workflow to fully execute, configure these GitHub repository secrets:

| Secret | Description | Required |
|--------|-------------|----------|
| `POSTMAN_API_KEY` | Postman API key for authentication | ✅ Yes |
| `POSTMAN_WORKSPACE_ID` | Postman workspace ID to import collections | ✅ Yes |

Without these secrets, the workflow will validate the collections but skip the import step.

## Endpoint Coverage

### Trello (16 endpoints)

| ID | Method | Endpoint | Description |
|----|--------|----------|-------------|
| T1 | GET | `/boards/{board}/lists` | List board lists |
| T2 | GET | `/boards/{board}/cards` | List open cards |
| T3 | GET | `/lists/{list}/cards` | List cards by list (fallback) |
| T4 | GET | `/cards/{id}` | Get card details |
| T5 | POST | `/cards` | Create card |
| T6 | PUT | `/cards/{id}/idList` | Move card to list |
| T7 | PUT | `/cards/{id}/desc` | Set description |
| T8 | PUT | `/cards/{id}/customField/{fieldId}/item` | Set custom field |
| T9 | GET | `/boards/{board}/labels` | List labels |
| T10 | POST | `/boards/{board}/labels` | Create label |
| T11 | POST | `/cards/{id}/idLabels` | Attach label |
| T12 | GET | `/cards/{id}/attachments` | List attachments |
| T13 | POST | `/cards/{id}/attachments` | Upload attachment |
| T14 | DELETE | `/cards/{id}/attachments/{attId}` | Delete attachment |
| T15 | PUT | `/cards/{id}` | Archive card |
| T16 | DELETE | `/cards/{id}` | Hard delete card |

### Wekan (11 endpoints)

| ID | Method | Endpoint | Description |
|----|--------|----------|-------------|
| W1 | GET | `/api/boards/{board}/lists` | List board lists |
| W2 | GET | `/api/boards/{board}/swimlanes` | List swimlanes |
| W3 | GET | `/api/boards/{board}/cards` | List active cards |
| W4 | GET | `/api/cards/{card}` | Get card details |
| W5 | POST | `/api/boards/{board}/lists/{list}/cards` | Create card |
| W6 | PUT | `/api/boards/{board}/lists/{currentList}/cards/{card}` | Update card |
| W7 | POST | `/api/boards/{board}/lists/{list}/cards/{card}/archive` | Archive card |
| W8 | DELETE | `/api/boards/{board}/lists/{list}/cards/{card}` | Hard delete card |
| W9 | GET | `/api/attachment/list/{board}/{swimlane}/{list}/{card}` | List attachments |
| W10 | POST | `/api/attachment/upload` | Upload attachment |
| W11 | DELETE | `/api/attachment/delete/{attachmentId}` | Soft delete attachment |

## Behavior Requirements (B1-B8)

The collections and tests validate the following behaviors from the specification:

| ID | Requirement | Validated |
|----|-------------|-----------|
| B1 | Archived cards absent from open listings, present in by-id read | ✅ Yes |
| B2 | `dateLastActivity` advances on every write | ✅ Yes |
| B3 | Board has 8 lists with specified names | ✅ Yes |
| B4 | Descriptions of 16,384+ characters round-trip | ✅ Yes |
| B5 | Attachments of 5MB+ accepted | ✅ Yes |
| B6 | Concurrent requests don't interfere | ✅ Yes |
| B7 | IDs are stable, never reused | ✅ Yes |
| B8 | Reads are side-effect free | ✅ Yes |

## Postman Tests

Each request includes **Postman Tests** that verify:
- Status codes match expected values
- Response bodies contain required fields
- Authentication failures return proper errors
- JSON format compliance

To run tests in Postman:
1. Open a request
2. Click **Tests** tab
3. Click **Send and Test**

## License

This project is part of the dd-kanban tools. See the main [LICENSE](../LICENSE) for details.

## References

- [Board Server Interface Specification](../docs/board-server-interface-spec.md)
- [Trello Provider Implementation](../scripts/lib/trello-provider.mjs)
- [Wekan Provider Implementation](../scripts/lib/wekan-provider.mjs)
- [Board Sync Logic](../scripts/lib/board-sync.mjs)
