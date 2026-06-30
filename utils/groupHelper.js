import permission from "./permission.js";

// Kiểm tra 1 uid có phải là chủ nhóm hoặc phó nhóm (admin) không
// Owner / Bot Admin (cấu hình ở cấp bot) luôn được coi như có quyền, ở bất kỳ nhóm nào
export async function isGroupAdmin(api, groupId, uid) {
  if (permission.isBotManager(uid)) return true;

  const info = await api.getGroupInfo(groupId);
  const group = info?.gridInfoMap?.[groupId];
  if (!group) return false;

  if (group.creatorId === uid) return true;
  if (Array.isArray(group.adminIds) && group.adminIds.includes(uid)) return true;

  return false;
}

export async function getGroup(api, groupId) {
  const info = await api.getGroupInfo(groupId);
  return info?.gridInfoMap?.[groupId] || null;
}
