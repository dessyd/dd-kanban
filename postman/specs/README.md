# Board Server OpenAPI Specifications

This directory contains OpenAPI 3.1 specifications for the Board Server API, derived from the [Board Server Interface Specification](../docs/board-server-interface-spec.md).

## Files

| File | API | Endpoints | Description |
|------|-----|-----------|-------------|
| [trello-board-server-openapi.yaml](./trello-board-server-openapi.yaml) | Trello | T1-T16 | Complete Trello subset (16 endpoints) |
| [wekan-board-server-openapi.yaml](./wekan-board-server-openapi.yaml) | Wekan | W1-W11 | Complete Wekan subset (11 endpoints) |

## Usage

### With Postman

These OpenAPI files can be directly imported into Postman:

1. Open Postman
2. Click **Import**
3. Select **Upload a File** and choose the YAML file
4. Postman will automatically create a collection from the OpenAPI spec

### With Other Tools

- **Swagger UI / Redoc**: Serve the YAML files to visualize and interact with the API
- **OpenAPI Generator**: Generate client libraries, server stubs, or documentation
- **Stoplight**: Use for API design and testing

### Local Development

Start a local server to browse the specs:

```bash
# Using Python's http.server
cd postman/specs
python3 -m http.server 8000

# Then open in browser:
# http://localhost:8000/trello-board-server-openapi.yaml
# http://localhost:8000/wekan-board-server-openapi.yaml
```

## Specification Details

### Trello API

- **Authentication**: Query parameters `key` and `token` on every request
- **Base Path**: `/boards/{board}` for most operations
- **Content-Type**: Always `application/json` (even for empty bodies)
- **Special Requirements**:
  - Custom fields use `PUT /cards/{id}/customField/{fieldId}/item`
  - Attachments support multipart upload
  - Cards must support 16,384+ character descriptions
  - Archived cards remain readable via GET

### Wekan API

- **Authentication**: `Authorization: Bearer <token>` header on every request
- **Base Path**: `/api/boards/{board}` for most operations
- **Special Requirements**:
  - Swimlanes are a first-class concept
  - Cards require `authorId` and `swimlaneId` for creation
  - DELETE requests carry a JSON body with `authorId`
  - Optimistic concurrency control via `ETag` and `If-Match` headers
  - Attachments uploaded as raw bytes with `fileType` query parameter

## Validation

Both specifications have been validated against:

1. **Contract Tests** from Section 6 of the interface spec
2. **End-to-End Tests** from Section 7 of the interface spec
3. **Behavior Requirements** from Section 5

## Relationship to Postman Collections

The Postman collections in [`../collections/`](../collections/) are the executable test implementations of these OpenAPI specifications. Each endpoint in the collections corresponds to an operation defined in these specs.

## Version

- **OpenAPI Version**: 3.1.0
- **Spec Version**: 1.0.0
- **Last Updated**: 2026-12-09
