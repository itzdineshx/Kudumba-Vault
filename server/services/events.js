// In-memory Server-Sent Events (SSE) hub keyed by userId and familyId
const clientsByUser = new Map(); // userId -> Set<res>
const clientsByFamily = new Map(); // familyId -> Set<res>

export function addSseClient(userId, familyId, res) {
  if (userId) {
    if (!clientsByUser.has(userId)) clientsByUser.set(userId, new Set());
    clientsByUser.get(userId).add(res);
  }
  if (familyId) {
    if (!clientsByFamily.has(familyId)) clientsByFamily.set(familyId, new Set());
    clientsByFamily.get(familyId).add(res);
  }
}

export function removeSseClient(userId, familyId, res) {
  if (userId && clientsByUser.has(userId)) {
    clientsByUser.get(userId).delete(res);
    if (clientsByUser.get(userId).size === 0) clientsByUser.delete(userId);
  }
  if (familyId && clientsByFamily.has(familyId)) {
    clientsByFamily.get(familyId).delete(res);
    if (clientsByFamily.get(familyId).size === 0) clientsByFamily.delete(familyId);
  }
}

function sendEvent(res, event, payload) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Ignore closed socket writes
  }
}

export function emitToUser(userId, event, payload = {}) {
  const set = clientsByUser.get(String(userId));
  if (!set) return;
  for (const res of set) sendEvent(res, event, payload);
}

export function emitToFamily(familyId, event, payload = {}) {
  const set = clientsByFamily.get(String(familyId));
  if (!set) return;
  for (const res of set) sendEvent(res, event, payload);
}
