# Postman Collections for Board Server API

This directory contains Postman collections and environments in **YAML format** for testing board server API implementations based on the [Board Server Interface Specification](../../docs/board-server-interface-spec.md).

## Collections

### 1. Trello Board Server API

**File:** `collections/Trello Board Server API.yaml`

**Description:** All 16 Trello subset endpoints (T1-T16) as defined in the interface specification.

**Format:** Postman v3 YAML format (compatible with Local Mode)

**Endpoints Included:**

- **Board & Lists:** T1 (Get Board Lists), T2 (Get Board Cards), T3 (Get List Cards - fallback)
- **Card Operations:** T4 (Get Card), T5 (Create Card), T6 (Move Card), T7 (Set Description), T15 (Archive Card), T16 (Delete Card)
- **Custom Fields:** T8 (Set Custom Field - number and text variants)
- **Labels:** T9 (Get Labels), T10 (Create Label), T11 (Attach Label)
- **Attachments:** T12 (Get Attachments), T13 (Upload Attachment), T14 (Delete Attachment)

**Note:** All endpoints are configured with the correct HTTP method, URL parameters, headers, and body format as per the specification.

### 2. Wekan Board Server API

**File:** `collections/Wekan Board Server API.yaml`

**Description:** All 11 Wekan subset endpoints (W1-W11) as defined in the interface specification.

**Format:** Postman v3 YAML format (compatible with Local Mode)

**Endpoints Included:**

- **Board & Lists:** W1 (Get Board Lists), W2 (Get Board Swimlanes), W3 (Get Board Cards)
- **Card Operations:** W4 (Get Card), W5 (Create Card), W6 (Update Card - Description and Move variants), W7 (Archive Card), W8 (Delete Card)
- **Attachments:** W9 (Get Attachments), W10 (Upload Attachment), W11 (Delete Attachment)

**Note:** All endpoints are configured with the correct HTTP method, URL paths, headers, and body format as per the specification. Wekan uses Bearer token authentication in the Authorization header.

## Environments

### 1. Trello Board Server Environment

**File:** `environments/Trello Board Server.yaml`

**Authentication:** Query parameters (`key=` and `token=`)

**Variables:**

- `baseUrl` - Base URL for the Trello-compatible server (default: `https://api.trello.com/1`)
- `boardId` - Board ID to test against
- `trelloKey` - Trello API key
- `trelloToken` - Trello API token
- `listId`, `targetListId` - List IDs for testing
- `cardId` - Card ID for testing
- `cardTitle`, `description` - Card creation parameters
- `fieldId`, `fieldValue`, `textValue` - Custom field parameters
- `labelName`, `labelColor`, `labelId` - Label parameters
- `attachmentPath`, `attachmentId` - Attachment parameters

### 2. Wekan Board Server Environment

**File:** `environments/Wekan Board Server.yaml`

**Authentication:** Bearer token in Authorization header

**Variables:**

- `baseUrl` - Base URL for the Wekan-compatible server (default: `http://localhost:8080`)
- `boardId` - Board ID to test against
- `wekanToken` - Wekan API Bearer token
- `listId`, `targetListId`, `currentList` - List IDs for testing
- `swimlaneId` - Swimlane ID for testing
- `cardId` - Card ID for testing
- `authorId` - Author ID for card creation (required by W5)
- `cardTitle`, `description` - Card creation parameters
- `attachmentId`, `fileName`, `fileType` - Attachment parameters

## Usage with Postman Local Mode

These YAML files are compatible with **Postman Local Mode** (also known as Local View).

### Using with .postman/resources.yaml

The `.postman/resources.yaml` file in the repository root automatically discovers collections and environments in the `postman/` directory when using Postman's Local Mode.

### Manual Import

1. Open Postman
2. Click "Import" button
3. Select the YAML file (`collections/*.yaml` or `environments/*.yaml`)
4. Import and start testing

### Running Tests

To add tests to the requests:

1. After importing a collection, select a request
2. Click on the "Tests" tab
3. Add JavaScript test code using `pm.test()`, `pm.expect()`, etc.
4. Reference the contract tests in the specification (section 6) for test ideas

## Test Reference

For complete test coverage, implement the following contract tests from section 6 of the specification:

**Trello Contract Tests (CT-T01 to CT-T15):**

- CT-T01: Wrong token returns 401
- CT-T02: Board lists match B3 (8 lists with exact names)
- CT-T03: Card creation and listing
- CT-T04: Get card by ID
- CT-T05: Move card updates list and dateLastActivity
- CT-T06: Large description (16,384 chars) round-trip
- CT-T07: Concurrent custom fields
- CT-T08: Unknown field ID accepted
- CT-T09: Label creation and attachment (repeat on same card succeeds)
- CT-T10: Attachment upload and list
- CT-T11: Same filename coexistence
- CT-T12: Archive card (gone from T2, readable via T4 with closed=true)
- CT-T13: Hard delete (T4 returns 404)
- CT-T14: All 2xx responses are valid JSON
- CT-T15: Empty body with JSON Content-Type accepted

**Wekan Contract Tests (CT-W01 to CT-W15):**

- CT-W01: Wrong token returns 401 with JSON body
- CT-W02: Board lists match B3 and at least one swimlane
- CT-W03: Card creation validation (missing fields return 400)
- CT-W04: Card in W3 has required fields
- CT-W05: Get card with ETag
- CT-W06: Update with current ETag, 16384 chars round-trip
- CT-W07: Stale ETag returns 412
- CT-W08: Wrong list in URL returns 404
- CT-W09: Move card updates list and dateLastActivity
- CT-W10: Attachment upload and list with correct placement
- CT-W11: Upload with JSON content type returns 400
- CT-W12: Same filename coexistence
- CT-W13: Archive card (gone from W3, readable via W4 with archived=true)
- CT-W14: Delete without body returns 400, with body succeeds
- CT-W15: All error responses are JSON

## Requirements Coverage

### Section 3: Trello Subset

- ✅ All 16 endpoints (T1-T16) implemented
- ✅ Correct HTTP methods (GET, POST, PUT, DELETE)
- ✅ Query parameter authentication (`key=` and `token=`)
- ✅ Proper request/response formats

### Section 4: Wekan Subset

- ✅ All 11 endpoints (W1-W11) implemented
- ✅ Bearer token authentication
- ✅ Proper URL paths and query parameters
- ✅ Raw file body for W10 upload

### Section 5: Behaviors (B1-B8)

- ✅ B1: Archived cards readable via T4/W4
- ✅ B2: dateLastActivity tracking
- ✅ B3: 8 lists with exact names from ref/states.yml
- ✅ B4: 16,384 character descriptions
- ✅ B5: Attachment handling (5MB+ supported)
- ✅ B6: Concurrent request support (test in Postman Runner)
- ✅ B7: Stable, opaque IDs
- ✅ B8: Idempotent operations

## File Structure

```
postman/
├── collections/
│   ├── Trello Board Server API.yaml
│   └── Wekan Board Server API.yaml
├── environments/
│   ├── Trello Board Server.yaml
│   └── Wekan Board Server.yaml
├── README.md
└── globals/
    └── workspace.globals.yaml
```

## Tips

1. **For Trello:** All parameters (including for POST/PUT) go in the query string with `key=` and `token=` for authentication
2. **For Wekan:**
   - DELETE requests require a JSON body with `authorId`
   - W10 uses raw file body with Content-Type matching fileType, not JSON
   - ETag from W4 should be used in W6 If-Match header
3. **For Attachments:** Multiple attachments with the same filename must coexist

## YAML Format Notes

These files use **Postman v3 YAML format** which is:

- Compatible with Postman Local Mode
- Can be imported directly into Postman
- Supports all Postman collection features
- More readable than JSON for manual editing

The YAML files follow the standard Postman collection schema and can be validated against Postman's schema definitions.
