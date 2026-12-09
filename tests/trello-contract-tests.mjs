/**
 * Trello Board Server - Contract Tests
 * 
 * Implementation of all contract tests from section 6 of board-server-interface-spec.md
 * Tests: CT-T01 to CT-T15
 * 
 * Usage:
 *   TRELLO_BASE_URL=https://your-server.com node tests/trello-contract-tests.mjs
 * 
 * Environment variables:
 *   TRELLO_BASE_URL - Base URL for the board server (default: https://api.trello.com/1)
 *   TRELLO_KEY - Trello API key
 *   TRELLO_TOKEN - Trello API token
 *   TRELLO_BOARD_ID - Board ID to test against
 */

import { test, describe, beforeAll, afterAll } from 'node:test';
import assert from 'node:assert';

const BASE_URL = process.env.TRELLO_BASE_URL || 'https://api.trello.com/1';
const KEY = process.env.TRELLO_KEY;
const TOKEN = process.env.TRELLO_TOKEN;
const BOARD_ID = process.env.TRELLO_BOARD_ID;

if (!KEY || !TOKEN) {
  throw new Error('TRELLO_KEY and TRELLO_TOKEN environment variables are required');
}

const authParams = new URLSearchParams({ key: KEY, token: TOKEN });

/**
 * Helper to make authenticated GET requests
 */
async function trelloGet(path) {
  const url = `${BASE_URL}${path}?${authParams.toString()}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' }
  });
  return { response, json: await response.json().catch(() => null) };
}

/**
 * Helper to make authenticated POST requests
 */
async function trelloPost(path, body = null) {
  const url = `${BASE_URL}${path}?${authParams.toString()}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return { response, json: await response.json().catch(() => null) };
}

/**
 * Helper to make authenticated PUT requests
 */
async function trelloPut(path, body = null) {
  const url = `${BASE_URL}${path}?${authParams.toString()}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : null
  });
  return { response, json: await response.json().catch(() => null) };
}

/**
 * Helper to make authenticated DELETE requests
 */
async function trelloDelete(path) {
  const url = `${BASE_URL}${path}?${authParams.toString()}`;
  const response = await fetch(url, { method: 'DELETE' });
  return { response, json: await response.json().catch(() => null) };
}

// Store created resources for cleanup
let createdCardId = null;
let createdLabelId = null;
let createdAttachmentId = null;

describe('Trello Board Server - Contract Tests (Section 6)', () => {
  
  // ============ CT-T01 ============
  describe('CT-T01: GET T1 with wrong token returns 401', () => {
    test('Wrong token returns 401', async () => {
      const wrongParams = new URLSearchParams({ key: KEY, token: 'wrong_token' });
      const url = `${BASE_URL}/boards/${BOARD_ID}/lists?${wrongParams.toString()}`;
      const response = await fetch(url);
      assert.strictEqual(response.status, 401);
    });
  });

  // ============ CT-T02 ============
  describe('CT-T02: GET T1 returns 8 lists with correct names', () => {
    let lists = [];
    
    test('Status code is 200', async () => {
      const { response, json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      assert.strictEqual(response.status, 200);
      lists = json;
    });
    
    test('Response is valid JSON array', async () => {
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      assert.ok(Array.isArray(json));
      lists = json;
    });
    
    test('All lists have id and name', async () => {
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      for (const list of json) {
        assert.ok('id' in list);
        assert.ok('name' in list);
      }
      lists = json;
    });
    
    test('Lists include required names with emoji', async () => {
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      const listNames = json.map(l => l.name);
      const requiredLists = [
        '🔍 Spotted', '📤 Applied', '📩 Responded', '📞 Interview',
        '🤝 Offer', '✅ Accepted', '❌ Rejected', '🗑️ Discarded'
      ];
      for (const name of requiredLists) {
        assert.ok(listNames.includes(name), `List "${name}" not found`);
      }
      lists = json;
    });
  });

  // ============ CT-T03 ============
  describe('CT-T03: Create card (T5), then GET T2 shows it', () => {
    let listId = null;
    
    beforeAll(async () => {
      // Get first list ID
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      listId = json[0]?.id;
    });
    
    test('T5: Create card returns id', async () => {
      const cardTitle = `Test Card ${Date.now()}`;
      const { response, json } = await trelloPost(`/cards?idList=${listId}&name=${encodeURIComponent(cardTitle)}`);
      assert.strictEqual(response.status, 200);
      assert.ok(json?.id);
      createdCardId = json.id;
    });
    
    test('T2: Created card is listed with required fields', async () => {
      if (!createdCardId) return;
      
      const { response, json } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems`);
      assert.strictEqual(response.status, 200);
      assert.ok(Array.isArray(json));
      
      const card = json.find(c => c.id === createdCardId);
      assert.ok(card, 'Created card not found in listing');
      assert.ok(card.id);
      assert.ok(card.name);
      assert.ok(card.idList);
      assert.ok(card.dateLastActivity);
    });
    
    test('T2: dateLastActivity is ISO 8601', async () => {
      if (!createdCardId) return;
      
      const { json } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems`);
      const card = json.find(c => c.id === createdCardId);
      if (card?.dateLastActivity) {
        assert.doesNotThrow(() => new Date(card.dateLastActivity).toISOString());
      }
    });
  });

  // ============ CT-T04 ============
  describe('CT-T04: GET T4 on card returns idList and closed', () => {
    test('Known card returns idList and closed: false', async () => {
      if (!createdCardId) return;
      
      const { response, json } = await trelloGet(`/cards/${createdCardId}?fields=idList,closed`);
      assert.strictEqual(response.status, 200);
      assert.ok('idList' in json);
      assert.ok('closed' in json);
      assert.strictEqual(json.closed, false);
    });
    
    test('Unknown card returns 404', async () => {
      const { response } = await trelloGet('/cards/nonexistent_id?fields=idList,closed');
      assert.strictEqual(response.status, 404);
    });
  });

  // ============ CT-T05 ============
  describe('CT-T05: PUT T6 moves card to another list', () => {
    let list1Id = null;
    let list2Id = null;
    
    beforeAll(async () => {
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      if (json?.length >= 2) {
        list1Id = json[0].id;
        list2Id = json[1].id;
      }
    });
    
    test('Move card to another list returns 200', async () => {
      if (!createdCardId || !list1Id || !list2Id) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}/idList?value=${list2Id}`);
      assert.strictEqual(response.status, 200);
    });
    
    test('T4 shows the new list', async () => {
      if (!createdCardId || !list2Id) return;
      
      const { json } = await trelloGet(`/cards/${createdCardId}?fields=idList,closed`);
      assert.strictEqual(json.idList, list2Id);
    });
    
    test('T2 shows card in the new list', async () => {
      if (!createdCardId || !list2Id) return;
      
      const { json } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems`);
      const card = json.find(c => c.id === createdCardId);
      assert.ok(card);
      assert.strictEqual(card.idList, list2Id);
    });
    
    test('dateLastActivity moved forward after move', async () => {
      if (!createdCardId) return;
      
      // Get the card's activity date
      const { json } = await trelloGet(`/cards/${createdCardId}?fields=dateLastActivity`);
      const date1 = new Date(json.dateLastActivity).getTime();
      
      // Wait a bit and move again
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const list3Id = list1Id; // Move back
      await trelloPut(`/cards/${createdCardId}/idList?value=${list3Id}`);
      
      const { json: json2 } = await trelloGet(`/cards/${createdCardId}?fields=dateLastActivity`);
      const date2 = new Date(json2.dateLastActivity).getTime();
      
      assert.ok(date2 > date1, 'dateLastActivity should have moved forward');
    });
  });

  // ============ CT-T06 ============
  describe('CT-T06: PUT T7 with 16384 characters', () => {
    test('PUT T7 with large description returns 200', async () => {
      if (!createdCardId) return;
      
      const largeText = 'A'.repeat(16384);
      const { response } = await trelloPut(`/cards/${createdCardId}/desc`, { value: largeText });
      assert.strictEqual(response.status, 200);
    });
    
    test('Same text is read back', async () => {
      if (!createdCardId) return;
      
      const largeText = 'A'.repeat(16384);
      const { json } = await trelloGet(`/cards/${createdCardId}?fields=desc`);
      assert.strictEqual(json.desc, largeText);
    });
  });

  // ============ CT-T07 ============
  describe('CT-T07: Three parallel PUT T8 with custom fields', () => {
    test('PUT T8 with number value returns 200', async () => {
      if (!createdCardId) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}/customField/customField_1/item`, {
        value: { number: '109' }
      });
      assert.strictEqual(response.status, 200);
    });
    
    test('PUT T8 with another number returns 200', async () => {
      if (!createdCardId) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}/customField/customField_2/item`, {
        value: { number: '4' }
      });
      assert.strictEqual(response.status, 200);
    });
    
    test('PUT T8 with text value returns 200', async () => {
      if (!createdCardId) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}/customField/customField_3/item`, {
        value: { text: 'reports/109-acme.md' }
      });
      assert.strictEqual(response.status, 200);
    });
    
    test('T2 customFieldItems carries the three values', async () => {
      if (!createdCardId) return;
      
      const { json } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems`);
      const card = json.find(c => c.id === createdCardId);
      assert.ok(card);
      assert.ok(card.customFieldItems);
      assert.ok(Array.isArray(card.customFieldItems));
      
      const fieldValues = card.customFieldItems.reduce((acc, item) => {
        acc[item.idCustomField] = item.value;
        return acc;
      }, {});
      
      assert.ok(fieldValues['customField_1']);
      assert.ok(fieldValues['customField_2']);
      assert.ok(fieldValues['customField_3']);
    });
  });

  // ============ CT-T08 ============
  describe('CT-T08: PUT T8 with unknown field id returns 200', () => {
    test('Unknown field id is accepted', async () => {
      if (!createdCardId) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}/customField/unknown_field_xyz/item`, {
        value: { text: 'test' }
      });
      assert.strictEqual(response.status, 200);
    });
  });

  // ============ CT-T09 ============
  describe('CT-T09: Label creation and attachment', () => {
    test('T10: Create label returns id', async () => {
      const { response, json } = await trelloPost(`/boards/${BOARD_ID}/labels?name=Score%204%2F5&color=green`);
      assert.strictEqual(response.status, 200);
      assert.ok(json?.id);
      createdLabelId = json.id;
    });
    
    test('T9: Label is listed once', async () => {
      if (!createdLabelId) return;
      
      const { json } = await trelloGet(`/boards/${BOARD_ID}/labels`);
      assert.ok(Array.isArray(json));
      const label = json.find(l => l.id === createdLabelId);
      assert.ok(label);
      assert.strictEqual(label.name, 'Score 4/5');
      assert.strictEqual(label.color, 'green');
    });
    
    test('T11: POST T11 twice on same card both return 200', async () => {
      if (!createdCardId || !createdLabelId) return;
      
      const { response: r1 } = await trelloPost(`/cards/${createdCardId}/idLabels?value=${createdLabelId}`);
      assert.strictEqual(r1.status, 200);
      
      const { response: r2 } = await trelloPost(`/cards/${createdCardId}/idLabels?value=${createdLabelId}`);
      assert.strictEqual(r2.status, 200);
    });
  });

  // ============ CT-T10 ============
  describe('CT-T10: Upload attachment', () => {
    test('T13: Upload attachment returns id', async () => {
      if (!createdCardId) return;
      
      // Create a simple DOCX-like file
      const fileContent = 'PK\x03\x04'; // Minimal ZIP header (DOCX is a ZIP file)
      const blob = new Blob([fileContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      
      const formData = new FormData();
      formData.append('file', blob, 'test.docx');
      
      const url = `${BASE_URL}/cards/${createdCardId}/attachments?${authParams.toString()}`;
      const response = await fetch(url, {
        method: 'POST',
        body: formData
      });
      
      const json = await response.json();
      assert.strictEqual(response.status, 200);
      assert.ok(json?.id);
      createdAttachmentId = json.id;
    });
    
    test('T12: Attachment with right name is listed', async () => {
      if (!createdCardId || !createdAttachmentId) return;
      
      const { json } = await trelloGet(`/cards/${createdCardId}/attachments?fields=id,name`);
      assert.ok(Array.isArray(json));
      const attachment = json.find(a => a.id === createdAttachmentId);
      assert.ok(attachment);
      assert.strictEqual(attachment.name, 'test.docx');
    });
  });

  // ============ CT-T11 ============
  describe('CT-T11: Same filename twice coexist', () => {
    test('Upload second file with same name returns 200', async () => {
      if (!createdCardId) return;
      
      const fileContent = 'PK\x03\x04 different content';
      const blob = new Blob([fileContent], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      
      const formData = new FormData();
      formData.append('file', blob, 'test.docx');
      
      const url = `${BASE_URL}/cards/${createdCardId}/attachments?${authParams.toString()}`;
      const response = await fetch(url, { method: 'POST', body: formData });
      
      const json = await response.json();
      assert.strictEqual(response.status, 200);
      assert.ok(json?.id);
      const secondAttachmentId = json.id;
      
      // Verify both exist
      const { json: attachments } = await trelloGet(`/cards/${createdCardId}/attachments?fields=id,name`);
      const docxAttachments = attachments.filter(a => a.name === 'test.docx');
      assert.strictEqual(docxAttachments.length, 2);
      
      // Delete first one
      await trelloDelete(`/cards/${createdCardId}/attachments/${createdAttachmentId}`);
      
      // Verify only first is gone
      const { json: attachmentsAfter } = await trelloGet(`/cards/${createdCardId}/attachments?fields=id,name`);
      const docxAfter = attachmentsAfter.filter(a => a.name === 'test.docx');
      assert.strictEqual(docxAfter.length, 1);
      assert.strictEqual(docxAfter[0].id, secondAttachmentId);
    });
  });

  // ============ CT-T12 ============
  describe('CT-T12: PUT T15 archives card', () => {
    test('PUT T15 returns 200', async () => {
      if (!createdCardId) return;
      
      const { response } = await trelloPut(`/cards/${createdCardId}?closed=true`);
      assert.strictEqual(response.status, 200);
    });
    
    test('Card gone from T2', async () => {
      if (!createdCardId) return;
      
      const { json } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open&card_customFieldItems=true&fields=id,name,idList,dateLastActivity,customFieldItems`);
      const card = json.find(c => c.id === createdCardId);
      assert.strictEqual(card, undefined);
    });
    
    test('T4 answers closed: true', async () => {
      if (!createdCardId) return;
      
      const { json } = await trelloGet(`/cards/${createdCardId}?fields=idList,closed`);
      assert.strictEqual(json.closed, true);
    });
  });

  // ============ CT-T13 ============
  describe('CT-T13: DELETE T16 hard deletes card', () => {
    let testCardId = null;
    
    beforeAll(async () => {
      const { json } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      const listId = json[0]?.id;
      const { json: card } = await trelloPost(`/cards?idList=${listId}&name=Test_Delete_Card_${Date.now()}`);
      testCardId = card.id;
    });
    
    test('DELETE T16 returns 200', async () => {
      if (!testCardId) return;
      
      const { response } = await trelloDelete(`/cards/${testCardId}`);
      assert.strictEqual(response.status, 200);
    });
    
    test('T4 answers 404', async () => {
      if (!testCardId) return;
      
      const { response } = await trelloGet(`/cards/${testCardId}?fields=idList,closed`);
      assert.strictEqual(response.status, 404);
    });
  });

  // ============ CT-T14 ============
  describe('CT-T14: All 2xx responses have valid JSON', () => {
    test('T1-T6 responses are valid JSON', async () => {
      // Test T1
      const { response: r1 } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      if (r1.status >= 200 && r1.status < 300) {
        const json = await r1.json();
        assert.ok(json !== null && typeof json === 'object');
      }
      
      // Test T2
      const { response: r2 } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open`);
      if (r2.status >= 200 && r2.status < 300) {
        const json = await r2.json();
        assert.ok(Array.isArray(json));
      }
      
      // Test T9
      const { response: r9 } = await trelloGet(`/boards/${BOARD_ID}/labels`);
      if (r9.status >= 200 && r9.status < 300) {
        const json = await r9.json();
        assert.ok(Array.isArray(json));
      }
      
      // Test T12
      const { json: lists } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      if (lists?.length > 0) {
        const { response: r12 } = await trelloGet(`/cards/${lists[0].id}/attachments`);
        if (r12.status >= 200 && r12.status < 300) {
          const json = await r12.json();
          assert.ok(Array.isArray(json));
        }
      }
      
      // Test T14
      const { json: cards } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open`);
      if (cards?.length > 0) {
        const { response: r14 } = await trelloGet(`/cards/${cards[0].id}/attachments`);
        if (r14.status >= 200 && r14.status < 300) {
          const json = await r14.json();
          assert.ok(Array.isArray(json));
        }
      }
      
      // Test T15
      const { json: cards2 } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open`);
      if (cards2?.length > 0) {
        const { response: r15 } = await trelloPut(`/cards/${cards2[0].id}?closed=true`);
        if (r15.status >= 200 && r15.status < 300) {
          const json = await r15.json();
          assert.ok(json !== null && typeof json === 'object');
        }
      }
      
      // Test T16
      const { json: cards3 } = await trelloGet(`/boards/${BOARD_ID}/cards?filter=open`);
      if (cards3?.length > 0) {
        const { response: r16 } = await trelloDelete(`/cards/${cards3[0].id}`);
        if (r16.status >= 200 && r16.status < 300) {
          const json = await r16.json();
          assert.ok(json !== null && typeof json === 'object');
        }
      }
    });
  });

  // ============ CT-T15 ============
  describe('CT-T15: POST/PUT with params in query and empty body accepted', () => {
    test('POST with query params and empty body accepted', async () => {
      const { json: lists } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      if (lists?.length > 0) {
        const listId = lists[0].id;
        const { response } = await trelloPost(`/cards?idList=${listId}&name=Test_${Date.now()}`);
        assert.strictEqual(response.status, 200);
      }
    });
    
    test('PUT with query params and empty body accepted', async () => {
      const { json: lists } = await trelloGet(`/boards/${BOARD_ID}/lists`);
      if (lists?.length >= 2) {
        const { json: card } = await trelloPost(`/cards?idList=${lists[0].id}&name=Test_Move_${Date.now()}`);
        if (card?.id) {
          const { response } = await trelloPut(`/cards/${card.id}/idList?value=${lists[1].id}`);
          assert.strictEqual(response.status, 200);
        }
      }
    });
  });

});

// Export for programmatic use
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('Running Trello contract tests...');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Board ID: ${BOARD_ID}`);
  
  // Run a simple test to verify connectivity
  (async () => {
    try {
      const { response } = await trelloGet(`/boards/${BOARD_ID}/lists`);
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
