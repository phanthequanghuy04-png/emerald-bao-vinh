/**
 * Tiện ích dùng chung: tìm kiếm không dấu (tiếng Việt), lọc lô đất,
 * ẩn password_hash khi trả user ra ngoài.
 * Bám đúng mẫu camping-shop server/src/utils.js.
 */
function removeDiacritics(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function matchesQuery(lot, q) {
  if (!q) return true;
  const needle = removeDiacritics(q.trim());
  if (!needle) return true;
  const haystack = removeDiacritics(
    `${lot.code ?? ''} ${lot.group ?? ''} ${lot.direction ?? ''} ${lot.description ?? ''}`,
  );
  return needle.split(/\s+/).every((word) => haystack.includes(word));
}

function applyLotFilters(list, { q, group, status }) {
  let out = [...list];
  if (group) out = out.filter((l) => l.group === group);
  if (status) out = out.filter((l) => l.status === status);
  if (q) out = out.filter((lot) => matchesQuery(lot, q));
  return out;
}

function normalizeRole(role) {
  return role === 'customer' ? 'user' : role;
}

function publicUser(user) {
  if (!user) return null;
  const { password_hash: _password_hash, ...rest } = user;
  // Role cu 'customer' (neu con sot trong DB) coi nhu 'user'.
  rest.role = normalizeRole(rest.role);
  // username mac dinh = SDT (schema v2); admin goc co username 'admin'.
  if (!rest.username) rest.username = rest.phone || null;
  return rest;
}

module.exports = { removeDiacritics, matchesQuery, applyLotFilters, publicUser, normalizeRole };
