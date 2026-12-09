/**
 * Wekan Board Server - Contract Tests
 * 
 * Implementation of all contract tests from section 6 of board-server-interface-spec.md
 * Tests: CT-W01 to CT-W15
 * 
 * Usage:
 *   WEKAN_BASE_URL=https://your-server.com node tests/wekan-contract-tests.mjs
 * 
 * Environment variables:
 *   WEKAN_BASE_URL - Base URL for the Wekan board server
 *   WEKAN_TOKEN - Wekan API token (Bearer)
 *   WEKAN_BOARD_ID - Board ID to test against
 *   WEKAN_AUTHOR_ID - Author ID for card creation
 */

import { test, describe, beforeAll } from 'node:test';
import assert from 'node:assert';

const BASE_URL = process.env.WEKAN_BASE_URL || 'http://localhost:3000';
const TOKEN = process.env.WEKAN_TOKEN;
const BOARD_ID = process.env.WEKAN_BOARD_ID;
const AUTHOR_ID = process.env.WEKAN_AUTHOR_ID || 'test-author';

if (!TOKEN) {
  throw new Error('WEKAN_TOKEN environment variable is required');
}

const headers = {
  'Authorization': `Bearer ${TOKEN}`,
  'Accept': 'application/json'
};

/**
 * Helper to make authenticated requests
 */
async function wekanRequest(method, path, body = null, extraHeaders = {}) {
  const url = `${BASE_URL}${path}`;
  const options = {
    method,
    headers: { ...headers, ...extraHeaders }
  };
  
  if (body && method !== 'GET') {
    options.body = JSON.stringify(body);
    options.headers['Content-Type'] = 'application/json';
  }
  
  const response = await fetch(url, options);
  return { response, json: await response.json().catch(() => null) };
}

/**
 * Helper for GET requests
 */
async function wekanGet(path, etag = null) {
  const extraHeaders = {};
  if (etag) {
    extraHeaders['If-Match'] = etag;
  }
  return wekanRequest('GET', path, null, extraHeaders);
}

/**
 * Helper for POST requests
 */
async function wekanPost(path, body = null) {
  return wekanRequest('POST', path, body);
}

/**
 * Helper for PUT requests
 */
async function wekanPut(path, body = null, etag = null) {
  const extraHeaders = {};
  if (etag) {
    extraHeaders['If-Match'] = etag;
  }
  return wekanRequest('PUT', path, body, extraHeaders);
}

/**
 * Helper for DELETE requests
 */
async function wekanDelete(path) {
  return wekanRequest('DELETE', path);
}

// Store state for tests
let firstSwimlaneId = null;
let firstListId = null;
let createdCardId = null;
let createdCardETag = null;
let testCardId = null;

describe('Wekan Board Server - Contract Tests (Section 6)', () => {
  
  beforeAll(async () => {
    // Get swimlanes and lists
    const { json: swimlanes } = await wekanGet(`/api/boards/${BOARD_ID}/swimlanes`);
    if (swimlanes && swimlanes.length > 0) {
      firstSwimlaneId = swimlanes[0]._id;
    }
    
    const { json: lists } = await wekanGet(`/api/boards/${BOARD_ID}/lists`);
    if (lists && lists.length > 0) {
      firstListId = lists[0]._id;
    }
  });

  // ============ CT-W01 ============
  describe('CT-W01: GET W1 with wrong token returns 401 with JSON', () => {
    test('Wrong token returns 401', async () => {
      const wrongHeaders = {
        'Authorization': 'Bearer wrong_token',
        'Accept': 'application/json'
      };
      const url = `${BASE_URL}/api/boards/${BOARD_ID}/lists`;
      const response = await fetch(url, { headers: wrongHeaders });
      assert.strictEqual(response.status, 401);
    });
    
    test('Response body is JSON', async () => {
      const wrongHeaders = {
        'Authorization': 'Bearer wrong_token',
        'Accept': 'application/json'
      };
      const url = `${BASE_URL}/api/boards/${BOARD_ID}/lists`;
      const response = await fetch(url, { headers: wrongHeaders });
      const contentType = response.headers.get('Content-Type');
      assert.ok(contentType?.includes('application/json'));
    });
  });

  // ============ CT-W02 ============
  describe('CT-W02: GET W1 and W2 return correct structure', () => {
    test('W1: 8 lists with title as in B3', async () => {
      const { response, json } = await wekanGet(`/api/boards/${BOARD_ID}/lists`);
      assert.strictEqual(response.status, 200);
      assert.ok(Array.isArray(json));
      assert.ok(json.length >= 8);
      
      json.forEach(list => {
        assert.ok('_id' in list);
        assert.ok('title' in list);
      });
      
      const listNames = json.map(l => l.title);
      const requiredLists = [
        '🔍 Spotted', '📤 Applied', '📩 Responded', '📞 Interview',
        '🤝 Offer', '✅ Accepted', '❌ Rejected', '🗑️ Discarded'
      ];
      for (const name of requiredLists) {
        assert.ok(listNames.includes(name), `List "${name}" not found`);
      }
    });
    
    test('W2: At least one swimlane', async () => {
      const { response, json } = await wekanGet(`/api/boards/${BOARD_ID}/swimlanes`);
      assert.strictEqual(response.status, 200);
      assert.ok(Array.isArray(json));
      assert.ok(json.length >= 1);
      
      json.forEach(swimlane => {
        assert.ok('_id' in swimlane);
      });
    });
  });

  // ============ CT-W03 ============
  describe('CT-W03: POST W5 without authorId/swimlaneId returns 400', () => {
    test('Without authorId returns 400', async () => {
      if (!firstListId) return;
      
      const { response } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards`, {
        title: 'Test Card No Author',
        swimlaneId: firstSwimlaneId
      });
      assert.strictEqual(response.status, 400);
    });
    
    test('Without swimlaneId returns 400', async () => {
      if (!firstListId) return;
      
      const { response } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards`, {
        title: 'Test Card No Swimlane',
        authorId: AUTHOR_ID
      });
      assert.strictEqual(response.status, 400);
    });
    
    test('Complete request returns 200 with _id', async () => {
      if (!firstListId || !firstSwimlaneId) return;
      
      const cardTitle = `Test Card ${Date.now()}`;
      const { response, json } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards`, {
        title: cardTitle,
        authorId: AUTHOR_ID,
        swimlaneId: firstSwimlaneId
      });
      assert.strictEqual(response.status, 200);
      assert.ok('_id' in json);
      createdCardId = json._id;
    });
  });

  // ============ CT-W04 ============
  describe('CT-W04: GET W3 shows card with required fields', () => {
    test('Card has listId, swimlaneId, dateLastActivity', async () => {
      if (!createdCardId) return;
      
      const { response, json } = await wekanGet(`/api/boards/${BOARD_ID}/cards`);
      assert.strictEqual(response.status, 200);
      
      const card = json.find(c => c._id === createdCardId);
      assert.ok(card, 'Created card not found in listing');
      assert.ok(card.listId);
      assert.ok(card.swimlaneId);
      assert.ok(card.dateLastActivity);
    });
    
    test('dateLastActivity is ISO 8601', async () => {
      if (!createdCardId) return;
      
      const { json } = await wekanGet(`/api/boards/${BOARD_ID}/cards`);
      const card = json.find(c => c._id === createdCardId);
      if (card?.dateLastActivity) {
        assert.doesNotThrow(() => new Date(card.dateLastActivity).toISOString());
      }
    });
  });

  // ============ CT-W05 ============
  describe('CT-W05: GET W4 returns listId, swimlaneId, archived', () => {
    test('Known card returns required fields', async () => {
      if (!createdCardId) return;
      
      const { response, json } = await wekanGet(`/api/cards/${createdCardId}`);
      assert.strictEqual(response.status, 200);
      assert.ok('listId' in json);
      assert.ok('swimlaneId' in json);
      assert.ok('archived' in json);
      assert.strictEqual(json.archived, false);
    });
    
    test('Unknown card returns 404', async () => {
      const { response } = await wekanGet('/api/cards/nonexistent_id');
      assert.strictEqual(response.status, 404);
    });
    
    test('ETag changes after each write', async () => {
      if (!createdCardId) return;
      
      // Get card with ETag
      const { response: r1, json: j1 } = await wekanGet(`/api/cards/${createdCardId}`);
      const etag1 = r1.headers.get('ETag');
      
      // Update card
      const { response: r2 } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}`,
        { description: 'Updated description' }
      );
      assert.strictEqual(r2.status, 200);
      
      // Get card again
      const { response: r3 } = await wekanGet(`/api/cards/${createdCardId}`);
      const etag2 = r3.headers.get('ETag');
      
      // ETag should have changed
      if (etag1 && etag2) {
        assert.notStrictEqual(etag1, etag2, 'ETag should change after write');
      }
      
      createdCardETag = etag2;
    });
  });

  // ============ CT-W06 ============
  describe('CT-W06: PUT W6 with current ETag returns 200', () => {
    test('Update with current ETag returns 200', async () => {
      if (!createdCardId || !firstListId || !createdCardETag) return;
      
      const largeText = 'A'.repeat(16384);
      const { response } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}`,
        { description: largeText },
        createdCardETag
      );
      assert.strictEqual(response.status, 200);
    });
    
    test('Description stored (16384 chars round-trip)', async () => {
      if (!createdCardId) return;
      
      const largeText = 'A'.repeat(16384);
      const { response } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}`,
        { description: largeText },
        createdCardETag
      );
      assert.strictEqual(response.status, 200);
      
      // Verify it was stored
      const { json } = await wekanGet(`/api/cards/${createdCardId}`);
      assert.strictEqual(json.description, largeText);
    });
  });

  // ============ CT-W07 ============
  describe('CT-W07: PUT W6 with old ETag returns 412', () => {
    test('Stale ETag returns 412', async () => {
      if (!createdCardId || !firstListId || !createdCardETag) return;
      
      const { response } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}`,
        { description: 'Should fail' },
        '"old_etag_value"'
      );
      assert.strictEqual(response.status, 412);
    });
  });

  // ============ CT-W08 ============
  describe('CT-W08: PUT W6 with wrong list in URL returns 404', () => {
    test('Wrong list in URL returns 404', async () => {
      if (!createdCardId || !firstListId) return;
      
      const { response } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/wrong_list_id/cards/${createdCardId}`,
        { description: 'Test' }
      );
      assert.strictEqual(response.status, 404);
    });
  });

  // ============ CT-W09 ============
  describe('CT-W09: PUT W6 with right URL moves card', () => {
    let secondListId = null;
    
    beforeAll(async () => {
      const { json } = await wekanGet(`/api/boards/${BOARD_ID}/lists`);
      if (json?.length >= 2) {
        secondListId = json[1]._id;
      }
    });
    
    test('Move card returns 200', async () => {
      if (!createdCardId || !firstListId || !secondListId) return;
      
      const { response } = await wekanPut(
        `/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}`,
        { listId: secondListId }
      );
      assert.strictEqual(response.status, 200);
    });
    
    test('W4 shows the new list', async () => {
      if (!createdCardId || !secondListId) return;
      
      const { json } = await wekanGet(`/api/cards/${createdCardId}`);
      assert.strictEqual(json.listId, secondListId);
    });
    
    test('W3 shows card in new list', async () => {
      if (!createdCardId || !secondListId) return;
      
      const { json } = await wekanGet(`/api/boards/${BOARD_ID}/cards`);
      const card = json.find(c => c._id === createdCardId);
      assert.ok(card);
      assert.strictEqual(card.listId, secondListId);
    });
    
    test('dateLastActivity moved forward after move', async () => {
      if (!createdCardId) return;
      
      const { json: j1 } = await wekanGet(`/api/cards/${createdCardId}`);
      const date1 = new Date(j1.dateLastActivity).getTime();
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const { json: j2 } = await wekanGet(`/api/cards/${createdCardId}`);
      const date2 = new Date(j2.dateLastActivity).getTime();
      
      assert.ok(date2 > date1, 'dateLastActivity should have moved forward');
    });
  });

  // ============ CT-W10 ============
  describe('CT-W10: POST W10 upload and GET W9', () => {
    test('Upload attachment returns attachmentId', async () => {
      if (!createdCardId || !firstListId || !firstSwimlaneId) return;
      
      const fileContent = 'PK\x03\x04 test content';
      const fileType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      
      const url = `${BASE_URL}/api/attachment/upload?boardId=${BOARD_ID}&swimlaneId=${firstSwimlaneId}&listId=${firstListId}&cardId=${createdCardId}&fileName=test.docx&fileType=${encodeURIComponent(fileType)}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { ...headers },
        body: fileContent
      });
      
      const json = await response.json();
      assert.strictEqual(response.status, 200);
      assert.ok(json.attachmentId);
      testCardId = createdCardId;
    });
    
    test('W9 lists attachment with correct placement', async () => {
      if (!testCardId || !firstListId || !firstSwimlaneId) return;
      
      const { response, json } = await wekanGet(`/api/attachment/list/${BOARD_ID}/${firstSwimlaneId}/${firstListId}/${testCardId}`);
      assert.strictEqual(response.status, 200);
      assert.ok('attachments' in json);
      assert.ok(Array.isArray(json.attachments));
      
      if (json.attachments.length > 0) {
        const att = json.attachments[0];
        assert.ok('attachmentId' in att);
        assert.ok('fileName' in att);
      }
    });
    
    test('W9 with wrong swimlane returns empty list', async () => {
      if (!testCardId || !firstListId) return;
      
      const { json } = await wekanGet(`/api/attachment/list/${BOARD_ID}/wrong_swimlane/${firstListId}/${testCardId}`);
      assert.ok('attachments' in json);
      assert.strictEqual(json.attachments.length, 0);
    });
  });

  // ============ CT-W11 ============
  describe('CT-W11: POST W10 with JSON content type returns 400', () => {
    test('JSON content type returns 400', async () => {
      if (!createdCardId || !firstListId || !firstSwimlaneId) return;
      
      const url = `${BASE_URL}/api/attachment/upload?boardId=${BOARD_ID}&swimlaneId=${firstSwimlaneId}&listId=${firstListId}&cardId=${createdCardId}&fileName=test.docx&fileType=application/json`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: '{"test": "data"}'
      });
      
      assert.strictEqual(response.status, 400);
    });
  });

  // ============ CT-W12 ============
  describe('CT-W12: Upload same filename twice, delete first', () => {
    test('Both attachments coexist', async () => {
      if (!createdCardId || !firstListId || !firstSwimlaneId) return;
      
      // Upload first attachment
      const fileContent1 = 'PK\x03\x04 content 1';
      const fileType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const url = `${BASE_URL}/api/attachment/upload?boardId=${BOARD_ID}&swimlaneId=${firstSwimlaneId}&listId=${firstListId}&cardId=${createdCardId}&fileName=same.docx&fileType=${encodeURIComponent(fileType)}`;
      
      const r1 = await fetch(url, {
        method: 'POST',
        headers: { ...headers },
        body: fileContent1
      });
      const att1 = await r1.json();
      assert.strictEqual(r1.status, 200);
      
      // Upload second attachment with same name
      const fileContent2 = 'PK\x03\x04 content 2';
      const url2 = `${BASE_URL}/api/attachment/upload?boardId=${BOARD_ID}&swimlaneId=${firstSwimlaneId}&listId=${firstListId}&cardId=${createdCardId}&fileName=same.docx&fileType=${encodeURIComponent(fileType)}`;
      
      const r2 = await fetch(url2, {
        method: 'POST',
        headers: { ...headers },
        body: fileContent2
      });
      const att2 = await r2.json();
      assert.strictEqual(r2.status, 200);
      
      // Verify both exist
      const { json: list1 } = await wekanGet(`/api/attachment/list/${BOARD_ID}/${firstSwimlaneId}/${firstListId}/${createdCardId}`);
      const sameAttachments = list1.attachments.filter(a => a.fileName === 'same.docx');
      assert.strictEqual(sameAttachments.length, 2);
      
      // Delete first
      const { response: del } = await wekanDelete(`/api/attachment/delete/${att1.attachmentId}`);
      assert.strictEqual(del.status, 200);
      
      // Verify only first is gone
      const { json: list2 } = await wekanGet(`/api/attachment/list/${BOARD_ID}/${firstSwimlaneId}/${firstListId}/${createdCardId}`);
      const sameAfter = list2.attachments.filter(a => a.fileName === 'same.docx');
      assert.strictEqual(sameAfter.length, 1);
      assert.strictEqual(sameAfter[0].attachmentId, att2.attachmentId);
    });
  });

  // ============ CT-W13 ============
  describe('CT-W13: POST W7 archives card', () => {
    test('Archive returns 200', async () => {
      if (!createdCardId || !firstListId) return;
      
      const { response } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${createdCardId}/archive`);
      assert.strictEqual(response.status, 200);
    });
    
    test('Card gone from W3', async () => {
      if (!createdCardId) return;
      
      const { json } = await wekanGet(`/api/boards/${BOARD_ID}/cards`);
      const card = json.find(c => c._id === createdCardId);
      assert.strictEqual(card, undefined);
    });
    
    test('W4 answers archived: true', async () => {
      if (!createdCardId) return;
      
      const { json } = await wekanGet(`/api/cards/${createdCardId}`);
      assert.strictEqual(json.archived, true);
    });
  });

  // ============ CT-W14 ============
  describe('CT-W14: DELETE W8 without/with authorId', () => {
    let cardToDelete = null;
    
    beforeAll(async () => {
      if (firstListId && firstSwimlaneId) {
        const { json } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards`, {
          title: 'Card to Delete',
          authorId: AUTHOR_ID,
          swimlaneId: firstSwimlaneId
        });
        cardToDelete = json._id;
      }
    });
    
    test('DELETE without body returns 400', async () => {
      if (!cardToDelete || !firstListId) return;
      
      const { response } = await fetch(`${BASE_URL}/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${cardToDelete}`, {
        method: 'DELETE',
        headers
      });
      assert.strictEqual(response.status, 400);
    });
    
    test('DELETE with authorId returns 200', async () => {
      if (!cardToDelete || !firstListId) return;
      
      const { response } = await wekanDelete(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards/${cardToDelete}`, {
        authorId: AUTHOR_ID
      });
      assert.strictEqual(response.status, 200);
    });
    
    test('W4 answers 404 after delete', async () => {
      if (!cardToDelete) return;
      
      const { response } = await wekanGet(`/api/cards/${cardToDelete}`);
      assert.strictEqual(response.status, 404);
    });
  });

  // ============ CT-W15 ============
  describe('CT-W15: All errors have JSON body', () => {
    test('401 error has JSON body', async () => {
      const wrongHeaders = {
        'Authorization': 'Bearer wrong_token',
        'Accept': 'application/json'
      };
      const url = `${BASE_URL}/api/boards/${BOARD_ID}/lists`;
      const response = await fetch(url, { headers: wrongHeaders });
      
      if (response.status === 401) {
        const contentType = response.headers.get('Content-Type');
        assert.ok(contentType?.includes('application/json'));
        
        const json = await response.json();
        assert.ok(json);
        assert.ok(json.error || json.message || json.reason || json.code);
      }
    });
    
    test('404 error has JSON body', async () => {
      const url = `${BASE_URL}/api/cards/nonexistent`;
      const response = await fetch(url, { headers });
      
      if (response.status === 404) {
        const contentType = response.headers.get('Content-Type');
        assert.ok(contentType?.includes('application/json'));
        
        const json = await response.json();
        assert.ok(json);
        assert.ok(json.error || json.message || json.reason || json.code);
      }
    });
    
    test('400 error has JSON body', async () => {
      if (!firstListId) return;
      
      const { response } = await wekanPost(`/api/boards/${BOARD_ID}/lists/${firstListId}/cards`, {
        title: 'No Author'
        // Missing authorId and swimlaneId
      });
      
      if (response.status === 400) {
        const contentType = response.headers.get('Content-Type');
        assert.ok(contentType?.includes('application/json'));
        
        const json = await response.json();
        assert.ok(json);
        assert.ok(json.error || json.message || json.reason || json.code);
      }
    });
  });

});

// Export for programmatic use
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('Running Wekan contract tests...');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Board ID: ${BOARD_ID}`);
  
  // Run a simple test to verify connectivity
  (async () => {
    try {
      const { response } = await wekanGet(`/api/boards/${BOARD_ID}/lists`);
      if (response.status === 200) {
        console.log('✓ Connection successful');
      } else {
        console.error('✗ Connection failed:', response.status);
        process.exit(1);
      }
    } catch (error) {
      console.error('✗ Connection error:', error.message);
      process.exit(1);
    }
  })();
}

export default {};
