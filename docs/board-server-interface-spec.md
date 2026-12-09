# Board server interface specification (Trello and Wekan subsets)

Status: specification, 2026-12-09. Derived from the code that exists today: `scripts/lib/trello-provider.mjs`, `scripts/lib/wekan-provider.mjs` and `scripts/lib/board-sync.mjs`.

**Purpose.** A separate project will build a minimal board server. To be a drop-in target for career-ops, it only has to answer the HTTP calls the two providers make, with the shapes they read. This document lists those calls (section 3 for Trello, section 4 for Wekan), the behaviours the sync logic relies on (section 5), and the validation tests (sections 6 and 7).

**Scope and honesty.** This is a compatibility contract with *our providers*, not a clone of the real products. The Trello half describes calls that run in production against the real Trello. The Wekan half is our reading of Wekan's docs and has only been exercised against a fake (`tests/wekan-provider.test.mjs`), never a real server, so a server built to this document matches our provider, and may differ from real Wekan in details we did not observe.

## 1. How the pieces fit

```text
data/applications.md  ──►  board-sync.mjs (runSync)  ──►  provider (13 operations)  ──►  HTTP  ──►  board server
```

`runSync` never speaks HTTP. A provider translates 13 operations into HTTP calls. The new server therefore has two possible integration levels:

- **HTTP-compatible (this document):** implement the Wekan subset (section 4) and/or the Trello subset (section 3); the existing providers work unchanged.
- **Native provider (alternative, out of scope here):** skip HTTP and add a third provider implementing the 13 operations below. Simpler, but then nothing proves compatibility with the Trello/Wekan wire formats.

**Recommended order:** implement the **Wekan subset first**. It is smaller (11 calls, no labels, no custom fields) and its provider is already injectable. The Trello subset has 16 calls and needs the provider change in section 8.

### The 13 provider operations (what `runSync` needs)

| Operation | Meaning |
| --- | --- |
| `listColumns()` | `[{ id, name }]`: the board's lists |
| `listOpenCards()` | `[{ id, title, columnId, jobId, jobIdSource, lastActivity }]`: non-archived cards only |
| `getCard(id)` | `{ columnId, archived }`, or `null` if the card does not exist |
| `createCard({ columnId, title })` | returns the new card id |
| `moveCard(id, columnId)` | move to another list |
| `setDescription(id, text)` | replace the description |
| `setCardFields(id, { jobId, score, report })` | structured fields (Trello only; no-op on Wekan) |
| `tagScore(id, score)` | score label (Trello only; no-op on Wekan) |
| `listAttachments(id)` / `uploadAttachment(id, {fileName, data, mime})` / `deleteAttachment(cardId, attId)` | the DOCX CV on the card |
| `archiveCard(id)` / `deleteCard(id)` | archive (card leaves open listings) / hard delete |

`jobId` is the application number: read from the card title `#NUM - Company - Role`, or on Trello first from the JobID custom field.

## 2. Conventions used below

- `{board}` is the configured board id; ids are opaque strings, stable for the life of the object.
- "MUST" = the sync breaks without it. "SHOULD" = works without it but degrades (stated how).
- All text is UTF-8 and carries emoji, accents and `·` (list names such as `🗑️ Discarded`, titles such as `#1414 - Fondation Reine Paola - Assistant·e administratif·ve`).
- Dates are ISO 8601 strings.

## 3. Trello subset

Auth: every request carries `key=` and `token=` **as query parameters** (the "simple" mode). A wrong or missing pair MUST answer `401`. OAuth 1.0a signing (the optional second mode) is not required.

**Parameters travel in the query string even for `POST` and `PUT`** (except where a JSON body or multipart is stated). Requests send `Content-Type: application/json` even when they have no body, so a server must not reject an empty body.

**Responses:** any `2xx` that the provider parses MUST be valid JSON (use `{}` when there is nothing to return); an empty body makes the provider throw. Bodies of T7 and T8 are ignored.

| ID | Request | Behaviour and response the provider reads |
| --- | --- | --- |
| T1 | `GET /boards/{board}/lists` | array of `{ id, name }` |
| T2 | `GET /boards/{board}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems` | array of **non-archived** cards `{ id, name, idList, dateLastActivity, customFieldItems: [{ idCustomField, value: { number? , text? } }] }`. Extra fields are fine; `fields` may be ignored |
| T3 | `GET /lists/{list}/cards` with the same query | **optional fallback**, used only if T2 fails; cards without `idList` are accepted |
| T4 | `GET /cards/{id}?fields=idList,closed` | `{ idList, closed }`. Unknown id: `404`. **Archived cards MUST stay readable** (`closed: true`). Any non-2xx is treated as "card missing" |
| T5 | `POST /cards?idList=&name=` | create; returns `{ id }`; unknown list: `4xx` |
| T6 | `PUT /cards/{id}/idList?value={list}` | move; JSON body in the answer |
| T7 | `PUT /cards/{id}/desc` JSON `{ "value": "<text>" }` | replace the description. MUST accept at least **16 384 characters** (the provider caps there) |
| T8 | `PUT /cards/{id}/customField/{fieldId}/item` JSON `{ "value": { "number": "109" } }` or `{ "text": "..." }` | store the value. The provider sends three hardcoded field ids (JobID, Score, Rapport; see `CUSTOM_FIELDS` in `trello-provider.mjs`): accept **any** field id. **SHOULD** return stored values in T2 `customFieldItems` (`idCustomField`, `value`), else identity falls back to the `#NUM -` title. The three PUTs for one card arrive **in parallel** |
| T9 | `GET /boards/{board}/labels` | array of `{ id, name, color }` |
| T10 | `POST /boards/{board}/labels?name=&color=` | create; returns `{ id }`. Names look like `Score: 4/5`; colors used: `green`, `yellow`, `orange`, `red` |
| T11 | `POST /cards/{id}/idLabels?value={labelId}` | attach. Sent again on **every** push, so a repeat MUST succeed |
| T12 | `GET /cards/{id}/attachments?fields=id,name` | array of `{ id, name }` |
| T13 | `POST /cards/{id}/attachments` multipart, part `file` (filename + DOCX content type) | store; returns `{ id }`. Two attachments with the **same file name** MUST coexist (replacement uploads first, deletes second) |
| T14 | `DELETE /cards/{id}/attachments/{attId}` | removes only that attachment |
| T15 | `PUT /cards/{id}?closed=true` | archive: the card leaves T2/T3, stays readable by T4 |
| T16 | `DELETE /cards/{id}` | hard delete (duplicate cleanup) |

`429` handling: the provider retries up to 6 times, waiting 12 s, 24 s, 36 s… A server MAY rate-limit; it is not required to.

## 4. Wekan subset

Auth: `Authorization: Bearer <token>` on every request, `Accept: application/json`. The token is minted out of band (the providers never call a login endpoint). Wrong token MUST answer `401` with a **JSON** body (never an HTML page: the provider reports an HTML answer as "a proxy or firewall is blocking API clients").

Errors: JSON with one of `error`, `message`, `reason`, `code`; the provider shows it. `{card}` = card id, `{list}` = list id.

| ID | Request | Behaviour and response the provider reads |
| --- | --- | --- |
| W1 | `GET /api/boards/{board}/lists` | array of `{ _id, title }` |
| W2 | `GET /api/boards/{board}/swimlanes` | array of `{ _id }`, at least one. Called only when no swimlane id is configured; the first is used |
| W3 | `GET /api/boards/{board}/cards` | array of **active** cards `{ _id, title, listId, swimlaneId, dateLastActivity }` (`boardId` welcome) |
| W4 | `GET /api/cards/{card}` | `{ listId, swimlaneId, archived, boardId? }`. Unknown id: `404`. **Archived cards MUST stay readable.** A card of another board SHOULD carry its `boardId` (the provider treats a different one as missing). Header `ETag: "<revision>"` is optional but, if sent, drives W6 |
| W5 | `POST /api/boards/{board}/lists/{list}/cards` JSON `{ title, authorId, swimlaneId }` | create; returns `{ _id }`; missing `title`, `authorId` or `swimlaneId`: `400` |
| W6 | `PUT /api/boards/{board}/lists/{currentList}/cards/{card}` JSON `{ listId }` or `{ description }`, header `If-Match: <ETag>` when W4 sent one | update; returns JSON. The URL list MUST be the card's **current** list, else `404`. A stale `If-Match`: `412` (the provider re-reads and retries **once**). Missing `If-Match` MAY be answered `428`. Writing without the header must work if the server sends no ETag |
| W7 | `POST /api/boards/{board}/lists/{list}/cards/{card}/archive` | archive: the card leaves W3, stays readable by W4 with `archived: true` |
| W8 | `DELETE /api/boards/{board}/lists/{list}/cards/{card}` JSON body `{ authorId }` | hard delete; missing `authorId`: `400`. **A DELETE carries a JSON body** |
| W9 | `GET /api/attachment/list/{board}/{swimlane}/{list}/{card}` | `{ attachments: [{ attachmentId, fileName }] }`; the path must match the card's current placement, else an empty list. Soft-deleted attachments are not listed |
| W10 | `POST /api/attachment/upload?boardId=&swimlaneId=&listId=&cardId=&fileName=&fileType=` | **raw** file body, `Content-Type` = `fileType`, never JSON. Returns `{ attachmentId }`. Same file name twice on one card MUST coexist. Missing parameter: `400` |
| W11 | `DELETE /api/attachment/delete/{attachmentId}` | soft delete: no longer listed by W9 |

## 5. Behaviours the sync logic relies on (both servers)

| ID | Requirement | Why |
| --- | --- | --- |
| B1 | Archived cards are absent from the open listing (T2/W3) and present, flagged archived, in the by-id read (T4/W4) | A Discarded card is archived after 7 days; the next run must not recreate it, and the pull phase reads only open cards |
| B2 | `dateLastActivity` advances on every write to a card | Duplicate cleanup keeps the most recently active card |
| B3 | The board has 8 lists named as in `ref/states.yml` (`trello_list`): `🔍 Spotted`, `📤 Applied`, `📩 Responded`, `📞 Interview`, `🤝 Offer`, `✅ Accepted`, `❌ Rejected`, `🗑️ Discarded`. Matching is case-insensitive with an emoji-less fallback | Status ⟷ list mapping; a card in a list is that status |
| B4 | Descriptions of at least 16 384 characters round-trip exactly (Unicode, newlines, markdown) | Reports are pushed whole (up to about 10 000 characters) |
| B5 | Attachments of at least 5 MB are accepted | DOCX CVs are well under 1 MB today |
| B6 | Concurrent requests on different cards do not interfere: up to 4 cards in parallel (Trello), 2 (Wekan) | Push batching. On Trello, the 3 custom-field PUTs of one card are also concurrent and must all land |
| B7 | Ids are stable and opaque; a deleted card's id is never reused | The card map in `config/.*-card-map.json` outlives the server's state |
| B8 | Reads are side-effect free; a repeated T11 or a repeated move to the same list is harmless | Retries and re-runs |

## 6. Validation tests: contract level

Each test is a plain HTTP exchange; any language can run it. Setup: a board with the 8 lists of B3, a valid token, empty otherwise.

### Trello contract tests

| ID | Given / When | Then |
| --- | --- | --- |
| CT-T01 | `GET T1` with a wrong token | `401` |
| CT-T02 | `GET T1` | 8 lists, names byte-identical to B3 (emoji included) |
| CT-T03 | create a card (T5), `GET T2` | the card is listed with `id`, `name`, `idList`, an ISO `dateLastActivity` |
| CT-T04 | `GET T4` on it | `{ idList, closed: false }`; on an unknown id: `404` |
| CT-T05 | `PUT T6` to another list | T4 shows the new list; T2 shows it in the new list; `dateLastActivity` moved forward |
| CT-T06 | `PUT T7` with 16 384 characters (emoji, newlines) | `200`; the same text is read back (see note) |
| CT-T07 | the three `PUT T8` in parallel with `{number:"109"}`, `{number:"4"}`, `{text:"reports/109-acme.md"}` | three `200`; T2 `customFieldItems` carries the three values |
| CT-T08 | `PUT T8` with an unknown field id | `200` (any id accepted) |
| CT-T09 | `POST T10` `Score: 4/5` green, then `GET T9` | label listed once; `POST T11` twice on the same card both `200` |
| CT-T10 | `POST T13` (multipart `file`), `GET T12` | one attachment with the right name |
| CT-T11 | upload a second file with the **same name**, then `DELETE T14` on the first id | both coexisted; only the first is gone |
| CT-T12 | `PUT T15` | gone from T2 and T3; T4 answers `closed: true` |
| CT-T13 | `DELETE T16` | T4 answers `404` |
| CT-T14 | any `2xx` answer of T1-T6, T9-T12, T14-T16 | body is valid JSON (`{}` allowed) |
| CT-T15 | a `POST`/`PUT` with params in the query and an empty body, `Content-Type: application/json` | accepted |

Note on CT-T06: no provider call reads a description back, so the test needs one more read. Use `GET /cards/{id}?fields=desc` (the call used to verify the 4 000-character fix on card #443) and treat it as a test-only requirement.

### Wekan contract tests

| ID | Given / When | Then |
| --- | --- | --- |
| CT-W01 | `GET W1` with a wrong token | `401`, JSON body |
| CT-W02 | `GET W1`, `GET W2` | 8 lists with `title` as in B3; at least one swimlane |
| CT-W03 | `POST W5` without `authorId`, then without `swimlaneId`, then complete | `400`, `400`, `200` with `_id` |
| CT-W04 | `GET W3` | the card with `listId`, `swimlaneId`, ISO `dateLastActivity` |
| CT-W05 | `GET W4` | `listId`, `swimlaneId`, `archived: false`; unknown id `404`; if an `ETag` is sent, it changes after each write |
| CT-W06 | `PUT W6` `{ description }` with the current `ETag` | `200`; description stored (16 384 characters round-trip, B4) |
| CT-W07 | `PUT W6` with an **old** `ETag` | `412`, card unchanged |
| CT-W08 | `PUT W6` `{ listId }` through a URL naming the **wrong** list | `404`, card unchanged |
| CT-W09 | `PUT W6` `{ listId }` through the right URL | W4 and W3 show the new list; `dateLastActivity` moved forward |
| CT-W10 | `POST W10` raw body, then `GET W9` with the card's real placement | one attachment `{ attachmentId, fileName }`; with a wrong swimlane or list the list is empty |
| CT-W11 | `POST W10` with a JSON content type | `400` |
| CT-W12 | upload the same file name twice, `DELETE W11` the first | both coexisted; only the first is gone from W9 |
| CT-W13 | `POST W7` | gone from W3; W4 answers `archived: true` |
| CT-W14 | `DELETE W8` without a body, then with `{ authorId }` | `400`, then `200`; W4 answers `404` |
| CT-W15 | any error | JSON body with `error`/`message`/`reason`/`code`, never HTML |

## 7. Validation tests: end to end

These run the real `runSync` through the real provider against the new server, on a temp repo root (data, reports, output, config directories). They mirror the scenarios already covered with fakes in `tests/board-sync.test.mjs` and `tests/wekan-provider.test.mjs`, which are the executable reference for the expected outcomes.

| ID | Scenario | Expected |
| --- | --- | --- |
| E2E-01 | A new `Evaluated` row with a report and a DOCX | a card titled `#NUM - Company - Role` in the Evaluated list; description has the status line and the report; one attachment with the DOCX |
| E2E-02 | Run again with nothing changed | no write request at all |
| E2E-03 | The user moves the card to Applied on the board; run | the tracker row becomes `Applied`; nothing pushed back |
| E2E-04 | The user moves an `Applied` card back to Spotted; run | tracker updated, and the run warns that a card was pulled backward out of an active list |
| E2E-05 | Regenerate the DOCX with new content; run | exactly one live attachment with the new content; the new file was uploaded **before** the old one was deleted |
| E2E-06 | Two cards with the same job number | the most recently active survives, the other is deleted |
| E2E-07 | A `Discarded` row older than 7 days with a card; run | the card is archived; no new card is created for old `Discarded` rows; the next run does not recreate it |
| E2E-08 | Make one card's create fail (kill the server mid-run or return `500` for one title) | the other cards still sync; the failed row is retried on the next run |
| E2E-09 | `--dry-run` against the server | reads happen, no write request, no change to `applications.md` or the state files |
| E2E-10 | 12 rows pushed in one run | all 12 cards correct (exercises B6) |
| E2E-11 | (Wekan) change the board id, keep the old state files | cards of the old board are ignored, new cards are created (needs `boardId` in W4) |

Pass criterion: all contract tests (section 6) and all end-to-end scenarios (section 7) for the subset(s) the server claims to support.

## 8. Gaps to close in this repository before the new server can be tested end to end

1. **`trello-provider.mjs` cannot be pointed elsewhere.** `TRELLO_API_BASE` is a constant and `createTrelloProvider()` reads its secrets from the Keychain inside. Needed: accept an optional `{ baseUrl, key, token, boardId, fetch }` (defaults unchanged). Until then, the Trello subset can only be validated by the contract tests of section 6.
2. **No test runs against an external server.** `tests/wekan-provider.test.mjs` uses an in-process fake `fetch`. Parametrizing it to also accept a base URL (and sharing its scenarios with `tests/board-sync.test.mjs`) would turn sections 6 and 7 into runnable checks; not done.
3. **T4/W4 do not read the description back.** CT-T06 and CT-W06 need a read of the description, which no provider call performs today.
4. **Wekan fidelity is unverified** (see "Scope and honesty"): the first real Wekan check (`docs/wekan-provider.md`, staged live check) should run before the new server's Wekan subset is treated as a faithful clone.

## 9. Out of scope for the server

Users, teams and permissions beyond one token; the Trello OAuth 1.0a mode; webhooks; Butler or Wekan rules and automations; search; checklists, comments, members, due dates; the `POST /users/login` and `/api/createtoken` endpoints; real-time (DDP) sync; the web UI. None is called by the providers or the sync.
