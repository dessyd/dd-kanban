# Contract Tests

This directory contains automated test suites for validating board server implementations against the [Board Server Interface Specification](../docs/board-server-interface-spec.md).

## Test Suites

| File | API | Tests | Description |
|------|-----|-------|-------------|
| [trello-contract-tests.mjs](./trello-contract-tests.mjs) | Trello | CT-T01 to CT-T15 | All Trello contract tests from Section 6 |
| [wekan-contract-tests.mjs](./wekan-contract-tests.mjs) | Wekan | CT-W01 to CT-W15 | All Wekan contract tests from Section 6 |

## Quick Start

### Trello Tests

```bash
# Install dependencies
npm install

# Run Trello contract tests
TRELLO_BASE_URL=https://your-server.com \
  TRELLO_KEY=your_key \
  TRELLO_TOKEN=your_token \
  TRELLO_BOARD_ID=your_board_id \
  node tests/trello-contract-tests.mjs
```

### Wekan Tests

```bash
# Install dependencies
npm install

# Run Wekan contract tests
WEKAN_BASE_URL=https://your-server.com \
  WEKAN_TOKEN=your_bearer_token \
  WEKAN_BOARD_ID=your_board_id \
  node tests/wekan-contract-tests.mjs
```

## Environment Variables

### Trello

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TRELLO_BASE_URL` | No | `https://api.trello.com/1` | Base URL for the board server |
| `TRELLO_KEY` | Yes | - | Trello API key (query parameter) |
| `TRELLO_TOKEN` | Yes | - | Trello API token (query parameter) |
| `TRELLO_BOARD_ID` | Yes | - | Board ID to test against |

### Wekan

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `WEKAN_BASE_URL` | No | `http://localhost:3000` | Base URL for the Wekan server |
| `WEKAN_TOKEN` | Yes | - | Wekan bearer token |
| `WEKAN_BOARD_ID` | Yes | - | Board ID to test against |
| `WEKAN_AUTHOR_ID` | No | `test-author` | Author ID for card creation |

## Test Structure

Each test file implements all contract tests from Section 6 of the specification:

### Trello Contract Tests (CT-T01 to CT-T15)

| Test ID | Description |
|---------|-------------|
| CT-T01 | GET T1 with wrong token returns 401 |
| CT-T02 | GET T1 returns 8 lists with correct names |
| CT-T03 | Create card (T5), GET T2 shows it |
| CT-T04 | GET T4 returns idList and closed |
| CT-T05 | PUT T6 moves card, T4/T2 show new list, dateLastActivity moves |
| CT-T06 | PUT T7 with 16,384 characters round-trips |
| CT-T07 | Three parallel PUT T8 with custom fields |
| CT-T08 | PUT T8 with unknown field id returns 200 |
| CT-T09 | POST T10 creates label, POST T11 attaches it (idempotent) |
| CT-T10 | POST T13 uploads, GET T12 lists attachment |
| CT-T11 | Same filename twice coexist, DELETE T14 removes first |
| CT-T12 | PUT T15 archives, card gone from T2/T3, T4 shows closed:true |
| CT-T13 | DELETE T16 hard deletes, T4 returns 404 |
| CT-T14 | All 2xx responses have valid JSON |
| CT-T15 | POST/PUT with query params and empty body accepted |

### Wekan Contract Tests (CT-W01 to CT-W15)

| Test ID | Description |
|---------|-------------|
| CT-W01 | GET W1 with wrong token returns 401 with JSON body |
| CT-W02 | GET W1/W2 return 8 lists and at least 1 swimlane |
| CT-W03 | POST W5 without authorId/swimlaneId returns 400, complete returns 200 |
| CT-W04 | GET W3 shows cards with listId, swimlaneId, dateLastActivity |
| CT-W05 | GET W4 returns listId, swimlaneId, archived; unknown returns 404; ETag changes |
| CT-W06 | PUT W6 with current ETag stores description (16,384 chars) |
| CT-W07 | PUT W6 with old ETag returns 412 |
| CT-W08 | PUT W6 with wrong list in URL returns 404 |
| CT-W09 | PUT W6 with right URL moves card, W4/W3 show new list, dateLastActivity moves |
| CT-W10 | POST W10 raw upload, GET W9 with correct placement returns attachment |
| CT-W11 | POST W10 with JSON content type returns 400 |
| CT-W12 | Upload same filename twice, DELETE W11 first removes only first from W9 |
| CT-W13 | POST W7 archives, card gone from W3, W4 shows archived:true |
| CT-W14 | DELETE W8 without body returns 400, with authorId returns 200, W4 returns 404 |
| CT-W15 | All errors have JSON body with error/message/reason/code |

## Test Requirements

### Board Setup

Before running tests, ensure your board has:

1. **8 lists** with exact names (case-insensitive, emoji included):
   - 🔍 Spotted
   - 📤 Applied
   - 📩 Responded
   - 📞 Interview
   - 🤝 Offer
   - ✅ Accepted
   - ❌ Rejected
   - 🗑️ Discarded

2. **At least 1 swimlane** (Wekan only)

3. **Valid credentials** for authentication

### Server Compatibility

The server must implement:
- All endpoints from the respective API (T1-T16 for Trello, W1-W11 for Wekan)
- Correct authentication mechanisms
- All behaviors from Section 5 (B1-B8)

## Running Tests with npm

Add a `package.json` to run tests more easily:

```json
{
  "name": "dd-kanban-tests",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "test:trello": "TRELLO_BASE_URL=${TRELLO_BASE_URL} TRELLO_KEY=${TRELLO_KEY} TRELLO_TOKEN=${TRELLO_TOKEN} TRELLO_BOARD_ID=${TRELLO_BOARD_ID} node tests/trello-contract-tests.mjs",
    "test:wekan": "WEKAN_BASE_URL=${WEKAN_BASE_URL} WEKAN_TOKEN=${WEKAN_TOKEN} WEKAN_BOARD_ID=${WEKAN_BOARD_ID} node tests/wekan-contract-tests.mjs",
    "test": "npm run test:trello && npm run test:wekan"
  }
}
```

Then run:
```bash
npm run test:trello
npm run test:wekan
```

## Integration with Postman

The Postman collections in [`../postman/collections/`](../postman/collections/) include:

1. **Trello Board Server API - With Tests.yaml** - All Trello endpoints with embedded test scripts
2. **Wekan Board Server API - With Tests.yaml** - All Wekan endpoints with embedded test scripts

### Running Tests in Postman

1. Import the collection into Postman
2. Set up the environment variables:
   - For Trello: `baseUrl`, `boardId`, `trelloKey`, `trelloToken`
   - For Wekan: `baseUrl`, `boardId`, `token`
3. Run the collection using Postman's Collection Runner
4. All test scripts will execute automatically

### Test Script Examples (Postman)

Each request in the Postman collections includes test scripts that verify:
- Status codes
- Response body structure
- Required fields
- JSON validity
- Contract-specific requirements

Example test from Trello collection:
```javascript
pm.test("CT-T02: Returns array of lists", function() {
  const json = pm.response.json();
  pm.expect(json).to.be.an('array').and.to.have.lengthOf.at.least(8);
});
```

## Test Coverage

These tests cover **100% of the contract tests** from Section 6 and validate all **behavior requirements** from Section 5 of the interface specification.

## Reporting Issues

If a test fails, check:
1. Your server implementation against the spec
2. Environment variables are set correctly
3. Board is configured with the required lists
4. Authentication credentials are valid

## License

MIT
