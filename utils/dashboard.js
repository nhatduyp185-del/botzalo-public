import http from 'http';
import LicenseManager from './licenseManager.js';
import antiNuke from './antiNuke.js';
import antiFlood from './antiFlood.js';
import moderation from './moderation.js';
import ScheduleStore from './scheduleStore.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const groupsDataPath = path.join(__dirname, '../data/groups.json');

function loadGroupsInfo() {
  if (!fs.existsSync(groupsDataPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(groupsDataPath, 'utf8'));
  } catch {
    return {};
  }
}

function buildStats() {
  const activations = LicenseManager.listAll();
  const groupsInfo = loadGroupsInfo();
  const now = Date.now();

  const rows = Object.entries(activations).map(([groupId, info]) => {
    const daysLeft = Math.max(0, Math.ceil((info.expiresAt - now) / (24 * 60 * 60 * 1000)));
    const active = info.expiresAt > now;
    const groupName = groupsInfo[groupId]?.name || groupId;

    return {
      groupId,
      groupName,
      tier: info.tier,
      active,
      daysLeft,
      expiresAt: info.expiresAt,
      antiNuke: antiNuke.getConfig(groupId).enabled,
      antiFlood: antiFlood.getConfig(groupId).enabled,
      filter: moderation.getGroupConfig(groupId).filterEnabled,
      schedules: ScheduleStore.list(groupId).length
    };
  });

  const total = rows.length;
  const activeCount = rows.filter((r) => r.active).length;
  const expiringSoon = rows.filter((r) => r.active && r.daysLeft <= 3).length;
  const expired = total - activeCount;

  return { rows, summary: { total, activeCount, expiringSoon, expired } };
}

function renderHTML(data) {
  const { rows, summary } = data;

  const rowsHTML = rows
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .map(
      (r) => `
      <tr class="${!r.active ? 'expired' : r.daysLeft <= 3 ? 'warning' : ''}">
        <td>${r.groupName}</td>
        <td><code>${r.groupId}</code></td>
        <td>${r.tier}</td>
        <td>${r.active ? '✅ Active' : '❌ Hết hạn'}</td>
        <td>${r.daysLeft} ngày</td>
        <td>${new Date(r.expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
        <td>${r.antiNuke ? '🛡️' : '—'} ${r.antiFlood ? '🌊' : '—'} ${r.filter ? '🚫' : '—'}</td>
        <td>${r.schedules}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Bot Rental Dashboard</title>
<meta http-equiv="refresh" content="15">
<style>
  body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; margin: 0; padding: 24px; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .sub { color: #999; font-size: 13px; margin-bottom: 24px; }
  .cards { display: flex; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
  .card { background: #1a1d27; border-radius: 10px; padding: 16px 22px; min-width: 140px; }
  .card .num { font-size: 28px; font-weight: 700; }
  .card .label { font-size: 12px; color: #999; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; background: #1a1d27; border-radius: 10px; overflow: hidden; }
  th, td { padding: 10px 14px; text-align: left; font-size: 13px; border-bottom: 1px solid #2a2d3a; }
  th { background: #20232f; color: #aaa; font-weight: 600; }
  tr.warning td { background: rgba(255, 193, 7, 0.08); }
  tr.expired td { background: rgba(255, 60, 60, 0.08); color: #999; }
  code { background: #2a2d3a; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
</style>
</head>
<body>
  <h1>📊 Bot Rental Dashboard</h1>
  <div class="sub">Tự làm mới mỗi 15 giây · ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</div>

  <div class="cards">
    <div class="card"><div class="num">${summary.total}</div><div class="label">Tổng nhóm thuê</div></div>
    <div class="card"><div class="num" style="color:#4ade80">${summary.activeCount}</div><div class="label">Đang hoạt động</div></div>
    <div class="card"><div class="num" style="color:#fbbf24">${summary.expiringSoon}</div><div class="label">Sắp hết hạn (≤3 ngày)</div></div>
    <div class="card"><div class="num" style="color:#f87171">${summary.expired}</div><div class="label">Đã hết hạn</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Tên nhóm</th><th>ID nhóm</th><th>Gói</th><th>Trạng thái</th><th>Còn lại</th><th>Hết hạn lúc</th><th>Tính năng bật</th><th>Lịch hẹn giờ</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHTML || '<tr><td colspan="8" style="text-align:center;color:#777">Chưa có nhóm nào được kích hoạt license.</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;
}

let server = null;

function start(port = 3939) {
  if (server) return;

  server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/dashboard') {
      const data = buildStats();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderHTML(data));
      return;
    }

    if (req.url === '/api/stats') {
      const data = buildStats();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`📊 Dashboard đang chạy tại: http://localhost:${port}`);
  });
}

function stop() {
  if (server) {
    server.close();
    server = null;
  }
}

export default { start, stop };
