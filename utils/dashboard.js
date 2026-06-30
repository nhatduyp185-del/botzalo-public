// import http from 'http';
// import LicenseManager from './licenseManager.js';
// import antiNuke from './antiNuke.js';
// import antiFlood from './antiFlood.js';
// import antiRename from './antiRename.js';
// import moderation from './moderation.js';
// import ScheduleStore from './scheduleStore.js';
// import { getGroup } from './groupHelper.js';
// import fs from 'fs';
// import path from 'path';
// import { fileURLToPath } from 'url';

// const __dirname = path.dirname(fileURLToPath(import.meta.url));
// const groupsDataPath = path.join(__dirname, '../data/groups.json');

// function loadGroupsInfo() {
//   if (!fs.existsSync(groupsDataPath)) return {};
//   try {
//     return JSON.parse(fs.readFileSync(groupsDataPath, 'utf8'));
//   } catch {
//     return {};
//   }
// }

// // Danh sách mọi nhóm bot từng nhận diện được (kể cả chưa có license)
// function buildGroupList() {
//   const groupsInfo = loadGroupsInfo();
//   const activations = LicenseManager.listAll();

//   return Object.keys(groupsInfo).map((groupId) => {
//     const license = activations[groupId];
//     const daysLeft = license ? Math.max(0, Math.ceil((license.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))) : 0;

//     return {
//       groupId,
//       groupName: groupsInfo[groupId]?.name || groupId,
//       licenseTier: license?.tier || null,
//       licenseActive: license ? license.expiresAt > Date.now() : false,
//       daysLeft,
//       features: {
//         filter: moderation.getGroupConfig(groupId).filterEnabled,
//         antiLink: moderation.getGroupConfig(groupId).antiLinkEnabled,
//         antiSticker: moderation.getGroupConfig(groupId).antiStickerEnabled,
//         antiImage: moderation.getGroupConfig(groupId).antiImageEnabled,
//         antiNuke: antiNuke.getConfig(groupId).enabled,
//         antiFlood: antiFlood.getConfig(groupId).enabled,
//         antiRename: antiRename.getConfig(groupId).enabled
//       },
//       schedules: ScheduleStore.list(groupId).length
//     };
//   });
// }

// function buildStats() {
//   const activations = LicenseManager.listAll();
//   const groupsInfo = loadGroupsInfo();
//   const now = Date.now();

//   const rows = Object.entries(activations).map(([groupId, info]) => {
//     const daysLeft = Math.max(0, Math.ceil((info.expiresAt - now) / (24 * 60 * 60 * 1000)));
//     const active = info.expiresAt > now;
//     const groupName = groupsInfo[groupId]?.name || groupId;

//     return {
//       groupId,
//       groupName,
//       tier: info.tier,
//       active,
//       daysLeft,
//       expiresAt: info.expiresAt,
//       antiNuke: antiNuke.getConfig(groupId).enabled,
//       antiFlood: antiFlood.getConfig(groupId).enabled,
//       filter: moderation.getGroupConfig(groupId).filterEnabled,
//       schedules: ScheduleStore.list(groupId).length
//     };
//   });

//   const total = rows.length;
//   const activeCount = rows.filter((r) => r.active).length;
//   const expiringSoon = rows.filter((r) => r.active && r.daysLeft <= 3).length;
//   const expired = total - activeCount;

//   return { rows, summary: { total, activeCount, expiringSoon, expired } };
// }

// // Bật/tắt 1 tính năng cho 1 nhóm - CHỈ cập nhật file cấu hình local, KHÔNG gửi tin nhắn vào nhóm
// async function toggleFeature(api, groupId, feature, enabled) {
//   switch (feature) {
//     case 'filter':
//       moderation.setFilter(groupId, enabled);
//       return true;
//     case 'antiLink':
//       moderation.setAntiLink(groupId, enabled);
//       return true;
//     case 'antiSticker':
//       moderation.setAntiSticker(groupId, enabled);
//       return true;
//     case 'antiImage':
//       moderation.setAntiImage(groupId, enabled);
//       return true;
//     case 'antiNuke':
//       antiNuke.setEnabled(groupId, enabled);
//       return true;
//     case 'antiFlood':
//       antiFlood.setEnabled(groupId, enabled);
//       return true;
//     case 'antiRename':
//       antiRename.setEnabled(groupId, enabled);
//       if (enabled) {
//         // Cần lưu lại tên/avatar hiện tại làm baseline - gọi API Zalo, không gửi tin nhắn nào vào nhóm
//         try {
//           const group = await getGroup(api, groupId);
//           antiRename.setBaseline(groupId, group?.name, group?.fullAvt);
//         } catch (err) {
//           console.error('❌ Lỗi lấy thông tin nhóm cho antiRename baseline (qua dashboard):', err);
//         }
//       }
//       return true;
//     default:
//       return false;
//   }
// }

// function renderHTML(data) {
//   const { rows, summary } = data;

//   const rowsHTML = rows
//     .sort((a, b) => a.daysLeft - b.daysLeft)
//     .map(
//       (r) => `
//       <tr class="${!r.active ? 'expired' : r.daysLeft <= 3 ? 'warning' : ''}">
//         <td>${r.groupName}</td>
//         <td><code>${r.groupId}</code></td>
//         <td>${r.tier}</td>
//         <td>${r.active ? '✅ Active' : '❌ Hết hạn'}</td>
//         <td>${r.daysLeft} ngày</td>
//         <td>${new Date(r.expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
//         <td>${r.antiNuke ? '🛡️' : '—'} ${r.antiFlood ? '🌊' : '—'} ${r.filter ? '🚫' : '—'}</td>
//         <td>${r.schedules}</td>
//       </tr>`
//     )
//     .join('');

//   return `<!DOCTYPE html>
// <html lang="vi">
// <head>
// <meta charset="UTF-8">
// <title>Bot Rental Dashboard</title>
// <style>
//   body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; margin: 0; padding: 24px; }
//   h1 { font-size: 22px; margin-bottom: 4px; }
//   h2 { font-size: 17px; margin: 32px 0 12px; }
//   .sub { color: #999; font-size: 13px; margin-bottom: 24px; }
//   .cards { display: flex; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
//   .card { background: #1a1d27; border-radius: 10px; padding: 16px 22px; min-width: 140px; }
//   .card .num { font-size: 28px; font-weight: 700; }
//   .card .label { font-size: 12px; color: #999; margin-top: 4px; }
//   table { width: 100%; border-collapse: collapse; background: #1a1d27; border-radius: 10px; overflow: hidden; }
//   th, td { padding: 10px 14px; text-align: left; font-size: 13px; border-bottom: 1px solid #2a2d3a; }
//   th { background: #20232f; color: #aaa; font-weight: 600; }
//   tr.warning td { background: rgba(255, 193, 7, 0.08); }
//   tr.expired td { background: rgba(255, 60, 60, 0.08); color: #999; }
//   code { background: #2a2d3a; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
//   .tab-bar { display: flex; gap: 8px; margin-bottom: 20px; }
//   .tab-btn { background: #1a1d27; border: 1px solid #2a2d3a; color: #ccc; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; }
//   .tab-btn.active { background: #2563eb; border-color: #2563eb; color: #fff; }
//   .tab-content { display: none; }
//   .tab-content.active { display: block; }
//   .switch { position: relative; display: inline-block; width: 38px; height: 20px; vertical-align: middle; }
//   .switch input { opacity: 0; width: 0; height: 0; }
//   .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #444; transition: .2s; border-radius: 20px; }
//   .slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 3px; bottom: 3px; background-color: white; transition: .2s; border-radius: 50%; }
//   input:checked + .slider { background-color: #22c55e; }
//   input:checked + .slider:before { transform: translateX(18px); }
//   .feature-cell { display: flex; align-items: center; gap: 6px; font-size: 12px; }
//   .feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-top: 6px; }
//   .toast { position: fixed; bottom: 20px; right: 20px; background: #22c55e; color: #fff; padding: 10px 18px; border-radius: 8px; font-size: 13px; opacity: 0; transition: opacity .3s; }
//   .toast.show { opacity: 1; }
// </style>
// </head>
// <body>
//   <h1>📊 Bot Rental Dashboard</h1>
//   <div class="sub">${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</div>

//   <div class="tab-bar">
//     <button class="tab-btn active" onclick="showTab('license')">🔑 License</button>
//     <button class="tab-btn" onclick="showTab('groups')">👥 Nhóm bot đang ở (<span id="groupCount">...</span>)</button>
//   </div>

//   <div id="tab-license" class="tab-content active">
//     <div class="cards">
//       <div class="card"><div class="num">${summary.total}</div><div class="label">Tổng nhóm thuê</div></div>
//       <div class="card"><div class="num" style="color:#4ade80">${summary.activeCount}</div><div class="label">Đang hoạt động</div></div>
//       <div class="card"><div class="num" style="color:#fbbf24">${summary.expiringSoon}</div><div class="label">Sắp hết hạn (≤3 ngày)</div></div>
//       <div class="card"><div class="num" style="color:#f87171">${summary.expired}</div><div class="label">Đã hết hạn</div></div>
//     </div>

//     <table>
//       <thead>
//         <tr>
//           <th>Tên nhóm</th><th>ID nhóm</th><th>Gói</th><th>Trạng thái</th><th>Còn lại</th><th>Hết hạn lúc</th><th>Tính năng bật</th><th>Lịch hẹn giờ</th>
//         </tr>
//       </thead>
//       <tbody>
//         ${rowsHTML || '<tr><td colspan="8" style="text-align:center;color:#777">Chưa có nhóm nào được kích hoạt license.</td></tr>'}
//       </tbody>
//     </table>
//   </div>

//   <div id="tab-groups" class="tab-content">
//     <div id="groupsContainer" style="color:#777">Đang tải...</div>
//   </div>

//   <div id="toast" class="toast"></div>

//   <script>
//     function showTab(name) {
//       document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
//       document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
//       document.getElementById('tab-' + name).classList.add('active');
//       event.target.classList.add('active');
//       if (name === 'groups') loadGroups();
//     }

//     function showToast(msg) {
//       const t = document.getElementById('toast');
//       t.textContent = msg;
//       t.classList.add('show');
//       setTimeout(() => t.classList.remove('show'), 2000);
//     }

//     const FEATURE_LABELS = {
//       filter: '🚫 Filter',
//       antiLink: '🔗 Anti-link',
//       antiSticker: '😀 Anti-sticker',
//       antiImage: '🖼️ Anti-ảnh',
//       antiNuke: '🛡️ Anti-nuke',
//       antiFlood: '🌊 Anti-flood',
//       antiRename: '✏️ Anti-rename'
//     };

//     async function loadGroups() {
//       const res = await fetch('/api/groups');
//       const groups = await res.json();
//       document.getElementById('groupCount').textContent = groups.length;

//       const container = document.getElementById('groupsContainer');
//       if (groups.length === 0) {
//         container.innerHTML = '<p style="color:#777">Bot chưa nhận diện được nhóm nào (cần có người gửi tin nhắn trong nhóm trước).</p>';
//         return;
//       }

//       container.innerHTML = groups.map(g => \`
//         <div style="background:#1a1d27;border-radius:10px;padding:16px 20px;margin-bottom:12px;">
//           <div style="display:flex;justify-content:space-between;align-items:center;">
//             <div>
//               <div style="font-weight:600;">\${g.groupName}</div>
//               <div style="font-size:12px;color:#777;"><code>\${g.groupId}</code></div>
//             </div>
//             <div style="font-size:12px;color:\${g.licenseActive ? '#4ade80' : '#f87171'}">
//               \${g.licenseTier ? (g.licenseActive ? '✅ ' + g.licenseTier + ' (' + g.daysLeft + ' ngày)' : '❌ Hết hạn') : '⚠️ Chưa có license'}
//             </div>
//           </div>
//           <div class="feature-grid">
//             \${Object.keys(FEATURE_LABELS).map(key => \`
//               <div class="feature-cell">
//                 <label class="switch">
//                   <input type="checkbox" \${g.features[key] ? 'checked' : ''} onchange="toggleFeature('\${g.groupId}', '\${key}', this.checked)">
//                   <span class="slider"></span>
//                 </label>
//                 <span>\${FEATURE_LABELS[key]}</span>
//               </div>
//             \`).join('')}
//           </div>
//         </div>
//       \`).join('');
//     }

//     async function toggleFeature(groupId, feature, enabled) {
//       try {
//         const res = await fetch('/api/toggle', {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({ groupId, feature, enabled })
//         });
//         const data = await res.json();
//         if (data.ok) {
//           showToast((enabled ? 'Đã bật ' : 'Đã tắt ') + FEATURE_LABELS[feature] + ' (không gửi tin vào nhóm)');
//         } else {
//           showToast('❌ Lỗi: ' + (data.error || 'không xác định'));
//         }
//       } catch (err) {
//         showToast('❌ Lỗi kết nối tới bot');
//       }
//     }

//     loadGroups();
//   </script>
// </body>
// </html>`;
// }

// let server = null;
// let apiRef = null;

// function start(api, port = 3939) {
//   if (server) return;
//   apiRef = api;

//   server = http.createServer(async (req, res) => {
//     if (req.method === 'GET' && (req.url === '/' || req.url === '/dashboard')) {
//       const data = buildStats();
//       res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
//       res.end(renderHTML(data));
//       return;
//     }

//     if (req.method === 'GET' && req.url === '/api/stats') {
//       const data = buildStats();
//       res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
//       res.end(JSON.stringify(data));
//       return;
//     }

//     if (req.method === 'GET' && req.url === '/api/groups') {
//       const groups = buildGroupList();
//       res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
//       res.end(JSON.stringify(groups));
//       return;
//     }

//     if (req.method === 'POST' && req.url === '/api/toggle') {
//       let body = '';
//       req.on('data', (chunk) => (body += chunk));
//       req.on('end', async () => {
//         try {
//           const { groupId, feature, enabled } = JSON.parse(body);
//           if (!groupId || !feature) {
//             res.writeHead(400, { 'Content-Type': 'application/json' });
//             return res.end(JSON.stringify({ ok: false, error: 'Thiếu groupId hoặc feature' }));
//           }

//           const ok = await toggleFeature(apiRef, groupId, feature, !!enabled);
//           res.writeHead(200, { 'Content-Type': 'application/json' });
//           res.end(JSON.stringify({ ok }));
//         } catch (err) {
//           res.writeHead(500, { 'Content-Type': 'application/json' });
//           res.end(JSON.stringify({ ok: false, error: err.message }));
//         }
//       });
//       return;
//     }

//     res.writeHead(404, { 'Content-Type': 'text/plain' });
//     res.end('Not found');
//   });
  
//   server.listen(port, '127.0.0.1', () => {
//     console.log(`📊 Dashboard đang chạy tại: http://localhost:${port}`);
//   });
// }

// function stop() {
//   if (server) {
//     server.close();
//     server = null;
//   }
// }

// export default { start, stop };

// import http from 'http';
// import LicenseManager from './licenseManager.js';
// import antiNuke from './antiNuke.js';
// import antiFlood from './antiFlood.js';
// import antiRename from './antiRename.js';
// import moderation from './moderation.js';
// import ScheduleStore from './scheduleStore.js';
// import { getGroup } from './groupHelper.js';
// import fs from 'fs';
// import path from 'path';
// import { fileURLToPath } from 'url';
// import querystring from 'querystring';

// const __dirname = path.dirname(fileURLToPath(import.meta.url));
// const groupsDataPath = path.join(__dirname, '../data/groups.json');

// // Lấy mật khẩu từ biến môi trường, mặc định là nhatduy123
// const ADMIN_PASSWORD = process.env.DASHBOARD_PASSWORD || 'nhatduy123';
// const SESSION_TOKEN = 'bot_admin_session_valid';

// function loadGroupsInfo() {
//   if (!fs.existsSync(groupsDataPath)) return {};
//   try {
//     return JSON.parse(fs.readFileSync(groupsDataPath, 'utf8'));
//   } catch {
//     return {};
//   }
// }

// function buildGroupList() {
//   const groupsInfo = loadGroupsInfo();
//   const activations = LicenseManager.listAll();

//   return Object.keys(groupsInfo).map((groupId) => {
//     const license = activations[groupId];
//     const daysLeft = license ? Math.max(0, Math.ceil((license.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))) : 0;

//     return {
//       groupId,
//       groupName: groupsInfo[groupId]?.name || groupId,
//       licenseTier: license?.tier || null,
//       licenseActive: license ? license.expiresAt > Date.now() : false,
//       daysLeft,
//       features: {
//         filter: moderation.getGroupConfig(groupId).filterEnabled,
//         antiLink: moderation.getGroupConfig(groupId).antiLinkEnabled,
//         antiSticker: moderation.getGroupConfig(groupId).antiStickerEnabled,
//         antiImage: moderation.getGroupConfig(groupId).antiImageEnabled,
//         antiNuke: antiNuke.getConfig(groupId).enabled,
//         antiFlood: antiFlood.getConfig(groupId).enabled,
//         antiRename: antiRename.getConfig(groupId).enabled
//       },
//       schedules: ScheduleStore.list(groupId).length
//     };
//   });
// }

// function buildStats() {
//   const activations = LicenseManager.listAll();
//   const groupsInfo = loadGroupsInfo();
//   const now = Date.now();

//   const rows = Object.entries(activations).map(([groupId, info]) => {
//     const daysLeft = Math.max(0, Math.ceil((info.expiresAt - now) / (24 * 60 * 60 * 1000)));
//     const active = info.expiresAt > now;
//     const groupName = groupsInfo[groupId]?.name || groupId;

//     return {
//       groupId,
//       groupName,
//       tier: info.tier,
//       active,
//       daysLeft,
//       expiresAt: info.expiresAt,
//       antiNuke: antiNuke.getConfig(groupId).enabled,
//       antiFlood: antiFlood.getConfig(groupId).enabled,
//       filter: moderation.getGroupConfig(groupId).filterEnabled,
//       schedules: ScheduleStore.list(groupId).length
//     };
//   });

//   const total = rows.length;
//   const activeCount = rows.filter((r) => r.active).length;
//   const expiringSoon = rows.filter((r) => r.active && r.daysLeft <= 3).length;
//   const expired = total - activeCount;

//   return { rows, summary: { total, activeCount, expiringSoon, expired } };
// }

// async function toggleFeature(api, groupId, feature, enabled) {
//   switch (feature) {
//     case 'filter':
//       moderation.setFilter(groupId, enabled);
//       return true;
//     case 'antiLink':
//       moderation.setAntiLink(groupId, enabled);
//       return true;
//     case 'antiSticker':
//       moderation.setAntiSticker(groupId, enabled);
//       return true;
//     case 'antiImage':
//       moderation.setAntiImage(groupId, enabled);
//       return true;
//     case 'antiNuke':
//       antiNuke.setEnabled(groupId, enabled);
//       return true;
//     case 'antiFlood':
//       antiFlood.setEnabled(groupId, enabled);
//       return true;
//     case 'antiRename':
//       antiRename.setEnabled(groupId, enabled);
//       if (enabled) {
//         try {
//           const group = await getGroup(api, groupId);
//           antiRename.setBaseline(groupId, group?.name, group?.fullAvt);
//         } catch (err) {
//           console.error('❌ Lỗi lấy thông tin nhóm cho antiRename baseline:', err);
//         }
//       }
//       return true;
//     default:
//       return false;
//   }
// }

// function renderLogin(errorMsg = '') {
//   return `<!DOCTYPE html>
// <html lang="vi">
// <head>
// <meta charset="UTF-8">
// <meta name="viewport" content="width=device-width, initial-scale=1.0">
// <title>Admin Login - Bot Dashboard</title>
// <style>
//   body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
//   .login-box { background: #1a1d27; padding: 40px; border-radius: 12px; width: 100%; max-width: 340px; box-shadow: 0 4px 20px rgba(0,0,0,0.5); text-align: center; }
//   h2 { margin-top: 0; margin-bottom: 24px; color: #fff; }
//   input[type="password"] { width: 100%; padding: 12px; margin-bottom: 20px; background: #2a2d3a; border: 1px solid #3a3d4a; color: #fff; border-radius: 8px; box-sizing: border-box; font-size: 14px; }
//   button { width: 100%; padding: 12px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: 600; transition: 0.2s; }
//   button:hover { background: #1d4ed8; }
//   .error { color: #f87171; font-size: 13px; margin-bottom: 16px; }
// </style>
// </head>
// <body>
//   <div class="login-box">
//     <h2>🔐 Bot Admin</h2>
//     ${errorMsg ? `<div class="error">${errorMsg}</div>` : ''}
//     <form method="POST" action="/login">
//       <input type="password" name="password" placeholder="Nhập mật khẩu quản trị..." required autofocus>
//       <button type="submit">Đăng Nhập</button>
//     </form>
//   </div>
// </body>
// </html>`;
// }

// function renderHTML(data) {
//   const { rows, summary } = data;

//   const rowsHTML = rows
//     .sort((a, b) => a.daysLeft - b.daysLeft)
//     .map(
//       (r) => `
//       <tr class="${!r.active ? 'expired' : r.daysLeft <= 3 ? 'warning' : ''}">
//         <td>${r.groupName}</td>
//         <td><code>${r.groupId}</code></td>
//         <td>${r.tier}</td>
//         <td>${r.active ? '✅ Active' : '❌ Hết hạn'}</td>
//         <td>${r.daysLeft} ngày</td>
//         <td>${new Date(r.expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
//         <td>${r.antiNuke ? '🛡️' : '—'} ${r.antiFlood ? '🌊' : '—'} ${r.filter ? '🚫' : '—'}</td>
//         <td>${r.schedules}</td>
//       </tr>`
//     )
//     .join('');

//   return `<!DOCTYPE html>
// <html lang="vi">
// <head>
// <meta charset="UTF-8">
// <meta name="viewport" content="width=device-width, initial-scale=1.0">
// <title>Bot Rental Dashboard</title>
// <style>
//   body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; margin: 0; padding: 20px; }
//   .header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; margin-bottom: 20px; }
//   h1 { font-size: 22px; margin: 0; }
//   .sub { color: #999; font-size: 13px; margin-top: 4px; }
//   .logout-btn { background: #ef4444; color: white; padding: 6px 14px; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500; }
//   .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; margin-bottom: 28px; }
//   .card { background: #1a1d27; border-radius: 10px; padding: 16px; }
//   .card .num { font-size: 28px; font-weight: 700; }
//   .card .label { font-size: 12px; color: #999; margin-top: 4px; line-height: 1.4; }
//   .table-responsive { width: 100%; overflow-x: auto; background: #1a1d27; border-radius: 10px; }
//   table { width: 100%; border-collapse: collapse; min-width: 700px; }
//   th, td { padding: 12px 14px; text-align: left; font-size: 13px; border-bottom: 1px solid #2a2d3a; white-space: nowrap; }
//   th { background: #20232f; color: #aaa; font-weight: 600; }
//   tr.warning td { background: rgba(255, 193, 7, 0.08); }
//   tr.expired td { background: rgba(255, 60, 60, 0.08); color: #999; }
//   code { background: #2a2d3a; padding: 3px 6px; border-radius: 4px; font-size: 12px; }
//   .tab-bar { display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto; padding-bottom: 4px; }
//   .tab-btn { background: #1a1d27; border: 1px solid #2a2d3a; color: #ccc; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; white-space: nowrap; }
//   .tab-btn.active { background: #2563eb; border-color: #2563eb; color: #fff; }
//   .tab-content { display: none; }
//   .tab-content.active { display: block; }
//   .switch { position: relative; display: inline-block; width: 36px; height: 20px; vertical-align: middle; }
//   .switch input { opacity: 0; width: 0; height: 0; }
//   .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #444; transition: .2s; border-radius: 20px; }
//   .slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 3px; bottom: 3px; background-color: white; transition: .2s; border-radius: 50%; }
//   input:checked + .slider { background-color: #22c55e; }
//   input:checked + .slider:before { transform: translateX(16px); }
//   .feature-cell { display: flex; align-items: center; gap: 8px; font-size: 13px; }
//   .feature-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; margin-top: 10px; }
//   .toast { position: fixed; bottom: 20px; right: 20px; background: #22c55e; color: #fff; padding: 12px 20px; border-radius: 8px; font-size: 13px; opacity: 0; transition: opacity .3s; z-index: 1000; box-shadow: 0 4px 12px rgba(0,0,0,0.2); }
//   .toast.show { opacity: 1; }
  
//   @media (max-width: 600px) {
//     .header { flex-direction: column; align-items: flex-start; gap: 12px; }
//     .logout-btn { align-self: flex-start; }
//     .feature-grid { grid-template-columns: repeat(2, 1fr); }
//   }
// </style>
// </head>
// <body>
//   <div class="header">
//     <div>
//       <h1>📊 Bot Rental Dashboard</h1>
//       <div class="sub">${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</div>
//     </div>
//     <a href="/logout" class="logout-btn">Đăng xuất</a>
//   </div>

//   <div class="tab-bar">
//     <button class="tab-btn active" onclick="showTab('license')">🔑 License</button>
//     <button class="tab-btn" onclick="showTab('groups')">👥 Nhóm bot đang ở (<span id="groupCount">...</span>)</button>
//   </div>

//   <div id="tab-license" class="tab-content active">
//     <div class="cards">
//       <div class="card"><div class="num">${summary.total}</div><div class="label">Tổng nhóm thuê</div></div>
//       <div class="card"><div class="num" style="color:#4ade80">${summary.activeCount}</div><div class="label">Đang hoạt động</div></div>
//       <div class="card"><div class="num" style="color:#fbbf24">${summary.expiringSoon}</div><div class="label">Sắp hết hạn (≤3 ngày)</div></div>
//       <div class="card"><div class="num" style="color:#f87171">${summary.expired}</div><div class="label">Đã hết hạn</div></div>
//     </div>

//     <div class="table-responsive">
//       <table>
//         <thead>
//           <tr>
//             <th>Tên nhóm</th><th>ID nhóm</th><th>Gói</th><th>Trạng thái</th><th>Còn lại</th><th>Hết hạn lúc</th><th>Tính năng bật</th><th>Lịch hẹn giờ</th>
//           </tr>
//         </thead>
//         <tbody>
//           ${rowsHTML || '<tr><td colspan="8" style="text-align:center;color:#777;padding:20px;">Chưa có nhóm nào được kích hoạt license.</td></tr>'}
//         </tbody>
//       </table>
//     </div>
//   </div>

//   <div id="tab-groups" class="tab-content">
//     <div id="groupsContainer" style="color:#777">Đang tải...</div>
//   </div>

//   <div id="toast" class="toast"></div>

//   <script>
//     function showTab(name) {
//       document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
//       document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
//       document.getElementById('tab-' + name).classList.add('active');
//       event.target.classList.add('active');
//       if (name === 'groups') loadGroups();
//     }

//     function showToast(msg) {
//       const t = document.getElementById('toast');
//       t.textContent = msg;
//       t.classList.add('show');
//       setTimeout(() => t.classList.remove('show'), 3000);
//     }

//     const FEATURE_LABELS = {
//       filter: '🚫 Filter',
//       antiLink: '🔗 Anti-link',
//       antiSticker: '😀 Anti-sticker',
//       antiImage: '🖼️ Anti-ảnh',
//       antiNuke: '🛡️ Anti-nuke',
//       antiFlood: '🌊 Anti-flood',
//       antiRename: '✏️ Anti-rename'
//     };

//     async function loadGroups() {
//       try {
//         const res = await fetch('/api/groups');
//         if (res.status === 401) { window.location.reload(); return; }
//         const groups = await res.json();
//         document.getElementById('groupCount').textContent = groups.length;

//         const container = document.getElementById('groupsContainer');
//         if (groups.length === 0) {
//           container.innerHTML = '<p style="color:#777;text-align:center;padding:20px;">Bot chưa nhận diện được nhóm nào.</p>';
//           return;
//         }

//         container.innerHTML = groups.map(g => \`
//           <div style="background:#1a1d27;border-radius:10px;padding:16px;margin-bottom:12px;border-left:4px solid \${g.licenseActive ? '#4ade80' : '#f87171'}">
//             <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
//               <div>
//                 <div style="font-weight:600;font-size:15px;margin-bottom:4px;">\${g.groupName}</div>
//                 <div style="font-size:12px;color:#777;"><code>\${g.groupId}</code></div>
//               </div>
//               <div style="font-size:12px;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.05);color:\${g.licenseActive ? '#4ade80' : '#f87171'}">
//                 \${g.licenseTier ? (g.licenseActive ? '✅ ' + g.licenseTier + ' (' + g.daysLeft + ' ngày)' : '❌ Hết hạn') : '⚠️ Chưa có license'}
//               </div>
//             </div>
//             <div style="height:1px;background:#2a2d3a;margin:12px 0;"></div>
//             <div class="feature-grid">
//               \${Object.keys(FEATURE_LABELS).map(key => \`
//                 <div class="feature-cell">
//                   <label class="switch">
//                     <input type="checkbox" \${g.features[key] ? 'checked' : ''} onchange="toggleFeature('\${g.groupId}', '\${key}', this.checked)">
//                     <span class="slider"></span>
//                   </label>
//                   <span>\${FEATURE_LABELS[key]}</span>
//                 </div>
//               \`).join('')}
//             </div>
//           </div>
//         \`).join('');
//       } catch (e) {
//         showToast('❌ Lỗi kết nối tải danh sách nhóm');
//       }
//     }

//     async function toggleFeature(groupId, feature, enabled) {
//       try {
//         const res = await fetch('/api/toggle', {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({ groupId, feature, enabled })
//         });
//         if (res.status === 401) { window.location.reload(); return; }
//         const data = await res.json();
//         if (data.ok) {
//           showToast((enabled ? '✅ Đã bật ' : '❌ Đã tắt ') + FEATURE_LABELS[feature]);
//         } else {
//           showToast('❌ Lỗi: ' + (data.error || 'không xác định'));
//         }
//       } catch (err) {
//         showToast('❌ Lỗi kết nối tới bot');
//       }
//     }
//   </script>
// </body>
// </html>`;
// }

// function checkAuth(req) {
//   const cookies = req.headers.cookie || '';
//   return cookies.includes(`session=${SESSION_TOKEN}`);
// }

// let server = null;
// let apiRef = null;

// function start(api, port = 3939) {
//   if (server) return;
//   apiRef = api;

//   server = http.createServer(async (req, res) => {
//     // 1. Quản lý Đăng nhập / Đăng xuất
//     if (req.method === 'GET' && req.url === '/login') {
//       if (checkAuth(req)) {
//         res.writeHead(302, { Location: '/' });
//         return res.end();
//       }
//       res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
//       return res.end(renderLogin());
//     }

//     if (req.method === 'POST' && req.url === '/login') {
//       let body = '';
//       req.on('data', chunk => body += chunk);
//       req.on('end', () => {
//         const parsed = querystring.parse(body);
//         if (parsed.password === ADMIN_PASSWORD) {
//           res.writeHead(302, {
//             'Set-Cookie': `session=${SESSION_TOKEN}; Path=/; HttpOnly; Max-Age=86400`,
//             Location: '/'
//           });
//           res.end();
//         } else {
//           res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
//           res.end(renderLogin('Mật khẩu không chính xác!'));
//         }
//       });
//       return;
//     }

//     if (req.method === 'GET' && req.url === '/logout') {
//       res.writeHead(302, {
//         'Set-Cookie': `session=; Path=/; HttpOnly; Max-Age=0`,
//         Location: '/login'
//       });
//       return res.end();
//     }

//     // 2. Kiểm tra xác thực cho các route còn lại
//     if (!checkAuth(req)) {
//       if (req.url.startsWith('/api/')) {
//         res.writeHead(401, { 'Content-Type': 'application/json' });
//         return res.end(JSON.stringify({ error: 'Unauthorized' }));
//       }
//       res.writeHead(302, { Location: '/login' });
//       return res.end();
//     }

//     // 3. Xử lý các Route của Dashboard
//     if (req.method === 'GET' && (req.url === '/' || req.url === '/dashboard')) {
//       const data = buildStats();
//       res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
//       return res.end(renderHTML(data));
//     }

//     if (req.method === 'GET' && req.url === '/api/stats') {
//       const data = buildStats();
//       res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
//       return res.end(JSON.stringify(data));
//     }

//     if (req.method === 'GET' && req.url === '/api/groups') {
//       const groups = buildGroupList();
//       res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
//       return res.end(JSON.stringify(groups));
//     }

//     if (req.method === 'POST' && req.url === '/api/toggle') {
//       let body = '';
//       req.on('data', (chunk) => (body += chunk));
//       req.on('end', async () => {
//         try {
//           const { groupId, feature, enabled } = JSON.parse(body);
//           if (!groupId || !feature) {
//             res.writeHead(400, { 'Content-Type': 'application/json' });
//             return res.end(JSON.stringify({ ok: false, error: 'Thiếu groupId hoặc feature' }));
//           }

//           const ok = await toggleFeature(apiRef, groupId, feature, !!enabled);
//           res.writeHead(200, { 'Content-Type': 'application/json' });
//           res.end(JSON.stringify({ ok }));
//         } catch (err) {
//           res.writeHead(500, { 'Content-Type': 'application/json' });
//           res.end(JSON.stringify({ ok: false, error: err.message }));
//         }
//       });
//       return;
//     }

//     res.writeHead(404, { 'Content-Type': 'text/plain' });
//     res.end('Not found');
//   });

//   // Chú ý: Đổi sang 0.0.0.0 để Cloudflare Tunnel hoặc thiết bị khác trong mạng LAN có thể kết nối được
//   server.listen(port, '0.0.0.0', () => {
//     console.log(`📊 Dashboard đang chạy tại: http://localhost:${port} (Hỗ trợ Cloudflare Tunnel)`);
//     console.log(`🔑 Truy cập Dashboard cần mật khẩu (đặt tại DASHBOARD_PASSWORD trong .env)`);
//   });
// }

// function stop() {
//   if (server) {
//     server.close();
//     server = null;
//   }
// }

// export default { start, stop };

import http from 'http';
import LicenseManager from './licenseManager.js';
import antiNuke from './antiNuke.js';
import antiFlood from './antiFlood.js';
import antiRename from './antiRename.js';
import moderation from './moderation.js';
import ScheduleStore from './scheduleStore.js';
import { getGroup } from './groupHelper.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import querystring from 'querystring';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const groupsDataPath = path.join(__dirname, '../data/groups.json');

// Lấy mật khẩu từ biến môi trường, mặc định là admin123
const ADMIN_PASSWORD = process.env.DASHBOARD_PASSWORD || 'admin123';
const SESSION_TOKEN = 'bot_admin_session_valid';

function loadGroupsInfo() {
  if (!fs.existsSync(groupsDataPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(groupsDataPath, 'utf8'));
  } catch {
    return {};
  }
}

function buildGroupList() {
  const groupsInfo = loadGroupsInfo();
  const activations = LicenseManager.listAll();

  return Object.keys(groupsInfo).map((groupId) => {
    const license = activations[groupId];
    const daysLeft = license ? Math.max(0, Math.ceil((license.expiresAt - Date.now()) / (24 * 60 * 60 * 1000))) : 0;

    return {
      groupId,
      groupName: groupsInfo[groupId]?.name || groupId,
      licenseTier: license?.tier || null,
      licenseActive: license ? license.expiresAt > Date.now() : false,
      daysLeft,
      features: {
        filter: moderation.getGroupConfig(groupId).filterEnabled,
        antiLink: moderation.getGroupConfig(groupId).antiLinkEnabled,
        antiSticker: moderation.getGroupConfig(groupId).antiStickerEnabled,
        antiImage: moderation.getGroupConfig(groupId).antiImageEnabled,
        antiNuke: antiNuke.getConfig(groupId).enabled,
        antiFlood: antiFlood.getConfig(groupId).enabled,
        antiRename: antiRename.getConfig(groupId).enabled
      },
      schedules: ScheduleStore.list(groupId).length
    };
  });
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

async function toggleFeature(api, groupId, feature, enabled) {
  switch (feature) {
    case 'filter':
      moderation.setFilter(groupId, enabled);
      return true;
    case 'antiLink':
      moderation.setAntiLink(groupId, enabled);
      return true;
    case 'antiSticker':
      moderation.setAntiSticker(groupId, enabled);
      return true;
    case 'antiImage':
      moderation.setAntiImage(groupId, enabled);
      return true;
    case 'antiNuke':
      antiNuke.setEnabled(groupId, enabled);
      return true;
    case 'antiFlood':
      antiFlood.setEnabled(groupId, enabled);
      return true;
    case 'antiRename':
      antiRename.setEnabled(groupId, enabled);
      if (enabled) {
        try {
          const group = await getGroup(api, groupId);
          antiRename.setBaseline(groupId, group?.name, group?.fullAvt);
        } catch (err) {
          console.error('❌ Lỗi lấy thông tin nhóm cho antiRename baseline:', err);
        }
      }
      return true;
    default:
      return false;
  }
}

function renderLogin(errorMsg = '') {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Admin Login - Bot Dashboard</title>
<style>
  body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
  .login-box { background: #1a1d27; padding: 40px; border-radius: 12px; width: 100%; max-width: 340px; box-shadow: 0 4px 20px rgba(0,0,0,0.5); text-align: center; }
  h2 { margin-top: 0; margin-bottom: 24px; color: #fff; }
  input[type="password"] { width: 100%; padding: 12px; margin-bottom: 20px; background: #2a2d3a; border: 1px solid #3a3d4a; color: #fff; border-radius: 8px; box-sizing: border-box; font-size: 14px; }
  button { width: 100%; padding: 12px; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: 600; transition: 0.2s; }
  button:hover { background: #1d4ed8; }
  .error { color: #f87171; font-size: 13px; margin-bottom: 16px; }
</style>
</head>
<body>
  <div class="login-box">
    <h2>🔐 Bot Admin</h2>
    ${errorMsg ? `<div class="error">${errorMsg}</div>` : ''}
    <form method="POST" action="/login">
      <input type="password" name="password" placeholder="Nhập mật khẩu quản trị..." required autofocus>
      <button type="submit">Đăng Nhập</button>
    </form>
  </div>
</body>
</html>`;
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
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Bot Rental Dashboard</title>
<style>
  body { font-family: -apple-system, Segoe UI, Arial, sans-serif; background: #0f1117; color: #e6e6e6; margin: 0; padding: 20px; }
  .header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; margin-bottom: 20px; }
  h1 { font-size: 22px; margin: 0; }
  .sub { color: #999; font-size: 13px; margin-top: 4px; }
  .logout-btn { background: #ef4444; color: white; padding: 6px 14px; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; margin-bottom: 28px; }
  .card { background: #1a1d27; border-radius: 10px; padding: 16px; }
  .card .num { font-size: 28px; font-weight: 700; }
  .card .label { font-size: 12px; color: #999; margin-top: 4px; line-height: 1.4; }
  .table-responsive { width: 100%; overflow-x: auto; background: #1a1d27; border-radius: 10px; }
  table { width: 100%; border-collapse: collapse; min-width: 700px; }
  th, td { padding: 12px 14px; text-align: left; font-size: 13px; border-bottom: 1px solid #2a2d3a; white-space: nowrap; }
  th { background: #20232f; color: #aaa; font-weight: 600; }
  tr.warning td { background: rgba(255, 193, 7, 0.08); }
  tr.expired td { background: rgba(255, 60, 60, 0.08); color: #999; }
  code { background: #2a2d3a; padding: 3px 6px; border-radius: 4px; font-size: 12px; }
  .tab-bar { display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto; padding-bottom: 4px; }
  .tab-btn { background: #1a1d27; border: 1px solid #2a2d3a; color: #ccc; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; white-space: nowrap; }
  .tab-btn.active { background: #2563eb; border-color: #2563eb; color: #fff; }
  .tab-content { display: none; }
  .tab-content.active { display: block; }
  .switch { position: relative; display: inline-block; width: 36px; height: 20px; vertical-align: middle; }
  .switch input { opacity: 0; width: 0; height: 0; }
  .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #444; transition: .2s; border-radius: 20px; }
  .slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 3px; bottom: 3px; background-color: white; transition: .2s; border-radius: 50%; }
  input:checked + .slider { background-color: #22c55e; }
  input:checked + .slider:before { transform: translateX(16px); }
  .feature-cell { display: flex; align-items: center; gap: 8px; font-size: 13px; }
  .feature-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; margin-top: 10px; }
  .toast { position: fixed; bottom: 20px; right: 20px; background: #22c55e; color: #fff; padding: 12px 20px; border-radius: 8px; font-size: 13px; opacity: 0; transition: opacity .3s; z-index: 1000; box-shadow: 0 4px 12px rgba(0,0,0,0.2); }
  .toast.show { opacity: 1; }
  
  .form-section { background: #1a1d27; padding: 20px; border-radius: 10px; margin-bottom: 24px; border: 1px solid #2a2d3a; }
  .form-section h3 { margin-top: 0; margin-bottom: 8px; font-size: 16px; color: #fff; display: flex; align-items: center; gap: 8px; }
  .form-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-end; }
  .form-group { flex: 1; min-width: 180px; }
  .form-group label { display: block; font-size: 12px; color: #aaa; margin-bottom: 6px; }
  .form-control { width: 100%; padding: 10px; background: #2a2d3a; border: 1px solid #3a3d4a; color: #fff; border-radius: 6px; box-sizing: border-box; font-size: 13px; }
  .form-control:focus { border-color: #2563eb; outline: none; }
  .btn-submit { padding: 10px 20px; background: #22c55e; color: #fff; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; transition: 0.2s; white-space: nowrap; }
  .btn-submit:hover { background: #16a34a; }
  .btn-primary { background: #2563eb; }
  .btn-primary:hover { background: #1d4ed8; }
  
  .key-result-box { display: none; margin-top: 16px; padding: 16px; background: rgba(34, 197, 94, 0.1); border: 1px dashed #22c55e; border-radius: 8px; text-align: center; }
  .generated-key { font-size: 20px; color: #4ade80; font-family: monospace; font-weight: bold; letter-spacing: 1px; user-select: all; cursor: pointer; background: rgba(0,0,0,0.2); padding: 4px 12px; border-radius: 6px; display: inline-block; margin-bottom: 8px; }
  .key-hint { font-size: 12px; color: #aaa; }

  @media (max-width: 600px) {
    .header { flex-direction: column; align-items: flex-start; gap: 12px; }
    .logout-btn { align-self: flex-start; }
    .feature-grid { grid-template-columns: repeat(2, 1fr); }
    .form-row { flex-direction: column; align-items: stretch; }
    .form-group { width: 100%; }
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>📊 Bot Rental Dashboard</h1>
      <div class="sub">${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</div>
    </div>
    <a href="/logout" class="logout-btn">Đăng xuất</a>
  </div>

  <div class="tab-bar">
    <button class="tab-btn active" onclick="showTab('license')">🔑 License</button>
    <button class="tab-btn" onclick="showTab('groups')">👥 Nhóm bot đang ở (<span id="groupCount">...</span>)</button>
    <button class="tab-btn" onclick="showTab('broadcast')">📢 Gửi thông báo</button>
  </div>

  <div id="tab-license" class="tab-content active">
    <div class="form-section">
      <h3>🔑 Tạo Key Bản Quyền (Mã Kích Hoạt)</h3>
      <p style="font-size: 13px; color: #999; margin-bottom: 16px;">Chọn Gói và Số ngày để tạo Key ngẫu nhiên. Gửi mã này cho khách hàng để họ tự kích hoạt bot trong nhóm của họ.</p>
      
      <form id="licenseForm" onsubmit="handleGenerateKey(event)" class="form-row">
        <div class="form-group">
          <label>Gói bản quyền (Tier)</label>
          <select id="licTier" class="form-control">
            <option value="VIP">VIP Package</option>
            <option value="Standard">Standard Package</option>
            <option value="Basic">Basic Package</option>
          </select>
        </div>
        <div class="form-group">
          <label>Thời hạn sử dụng</label>
          <select id="licDays" class="form-control">
            <option value="30">1 Tháng (30 ngày)</option>
            <option value="90">3 Tháng (90 ngày)</option>
            <option value="180">6 Tháng (180 ngày)</option>
            <option value="365">1 Năm (365 ngày)</option>
            <option value="3">Dùng thử (3 ngày)</option>
          </select>
        </div>
        <div>
          <button type="submit" class="btn-submit">⚡ Tạo Key Mới</button>
        </div>
      </form>

      <div id="keyResult" class="key-result-box">
        <div class="generated-key" id="theKeyText" onclick="copyKey()">...</div>
        <div class="key-hint">👆 Click vào mã để Copy. Gửi mã này cho khách hàng.</div>
      </div>
    </div>

    <div class="cards">
      <div class="card"><div class="num">${summary.total}</div><div class="label">Tổng nhóm thuê</div></div>
      <div class="card"><div class="num" style="color:#4ade80">${summary.activeCount}</div><div class="label">Đang hoạt động</div></div>
      <div class="card"><div class="num" style="color:#fbbf24">${summary.expiringSoon}</div><div class="label">Sắp hết hạn (≤3 ngày)</div></div>
      <div class="card"><div class="num" style="color:#f87171">${summary.expired}</div><div class="label">Đã hết hạn</div></div>
    </div>

    <div class="table-responsive">
      <table>
        <thead>
          <tr>
            <th>Tên nhóm</th><th>ID nhóm</th><th>Gói</th><th>Trạng thái</th><th>Còn lại</th><th>Hết hạn lúc</th><th>Tính năng bật</th><th>Lịch hẹn giờ</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHTML || '<tr><td colspan="8" style="text-align:center;color:#777;padding:20px;">Chưa có nhóm nào được kích hoạt license.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>

  <div id="tab-groups" class="tab-content">
    <div id="groupsContainer" style="color:#777">Đang tải...</div>
  </div>

  <div id="tab-broadcast" class="tab-content">
    <div class="form-section">
      <h3>📢 Gửi thông báo hàng loạt đến các nhóm thuê</h3>
      <p style="font-size: 13px; color: #999; margin-bottom: 16px; line-height: 1.5;">
        Hệ thống sẽ quét toàn bộ các nhóm <strong>đang còn hạn sử dụng (Active)</strong> và tiến hành gửi nội dung này vào nhóm chat.
      </p>
      <div style="margin-bottom: 16px;">
        <textarea id="broadcastContent" class="form-control" rows="6" placeholder="Nhập nội dung thông báo hệ thống hoặc tin nhắn bảo trì..."></textarea>
      </div>
      <button type="button" id="btnSendBroadcast" onclick="handleSendBroadcast()" class="btn-submit btn-primary">🚀 Tiến hành gửi tất cả nhóm</button>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <script>
    function showTab(name) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
      document.getElementById('tab-' + name).classList.add('active');
      if (event && event.target) event.target.classList.add('active');
      if (name === 'groups') loadGroups();
    }

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 3000);
    }

    const FEATURE_LABELS = {
      filter: '🚫 Filter',
      antiLink: '🔗 Anti-link',
      antiSticker: '😀 Anti-sticker',
      antiImage: '🖼️ Anti-ảnh',
      antiNuke: '🛡️ Anti-nuke',
      antiFlood: '🌊 Anti-flood',
      antiRename: '✏️ Anti-rename'
    };

    async function loadGroups() {
      try {
        const res = await fetch('/api/groups');
        if (res.status === 401) { window.location.reload(); return; }
        const groups = await res.json();
        document.getElementById('groupCount').textContent = groups.length;

        const container = document.getElementById('groupsContainer');
        if (groups.length === 0) {
          container.innerHTML = '<p style="color:#777;text-align:center;padding:20px;">Bot chưa nhận diện được nhóm nào.</p>';
          return;
        }

        container.innerHTML = groups.map(g => \`
          <div style="background:#1a1d27;border-radius:10px;padding:16px;margin-bottom:12px;border-left:4px solid \${g.licenseActive ? '#4ade80' : '#f87171'}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
              <div>
                <div style="font-weight:600;font-size:15px;margin-bottom:4px;">\${g.groupName}</div>
                <div style="font-size:12px;color:#777;"><code>\${g.groupId}</code></div>
              </div>
              <div style="font-size:12px;padding:4px 8px;border-radius:4px;background:rgba(255,255,255,0.05);color:\${g.licenseActive ? '#4ade80' : '#f87171'}">
                \${g.licenseTier ? (g.licenseActive ? '✅ ' + g.licenseTier + ' (' + g.daysLeft + ' ngày)' : '❌ Hết hạn') : '⚠️ Chưa có license'}
              </div>
            </div>
            <div style="height:1px;background:#2a2d3a;margin:12px 0;"></div>
            <div class="feature-grid">
              \${Object.keys(FEATURE_LABELS).map(key => \`
                <div class="feature-cell">
                  <label class="switch">
                    <input type="checkbox" \${g.features[key] ? 'checked' : ''} onchange="toggleFeature('\${g.groupId}', '\${key}', this.checked)">
                    <span class="slider"></span>
                  </label>
                  <span>\${FEATURE_LABELS[key]}</span>
                </div>
              \`).join('')}
            </div>
          </div>
        \`).join('');
      } catch (e) {
        showToast('❌ Lỗi kết nối tải danh sách nhóm');
      }
    }

    async function toggleFeature(groupId, feature, enabled) {
      try {
        const res = await fetch('/api/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ groupId, feature, enabled })
        });
        if (res.status === 401) { window.location.reload(); return; }
        const data = await res.json();
        if (data.ok) {
          showToast((enabled ? '✅ Đã bật ' : '❌ Đã tắt ') + FEATURE_LABELS[feature]);
        } else {
          showToast('❌ Lỗi: ' + (data.error || 'không xác định'));
        }
      } catch (err) {
        showToast('❌ Lỗi kết nối tới bot');
      }
    }

    // Xử lý Gọi API Tạo Key mới
    async function handleGenerateKey(e) {
      e.preventDefault();
      const tier = document.getElementById('licTier').value;
      const days = document.getElementById('licDays').value;

      try {
        const res = await fetch('/api/license/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tier, days })
        });
        if (res.status === 401) { window.location.reload(); return; }
        const data = await res.json();
        
        if (data.ok) {
          // Hiển thị khung chứa Key
          document.getElementById('keyResult').style.display = 'block';
          document.getElementById('theKeyText').textContent = data.key;
          showToast('✅ Đã tạo Key thành công!');
        } else {
          showToast('❌ Lỗi: ' + (data.error || 'không rõ'));
        }
      } catch (err) {
        showToast('❌ Lỗi gửi yêu cầu lên hệ thống');
      }
    }

    // Click vào Key để Copy
    function copyKey() {
      const text = document.getElementById('theKeyText').textContent;
      navigator.clipboard.writeText(text).then(() => {
        showToast('📋 Đã copy Mã Key vào bộ nhớ tạm!');
      });
    }

    async function handleSendBroadcast() {
      const content = document.getElementById('broadcastContent').value.trim();
      if (!content) {
        showToast('⚠️ Vui lòng nhập nội dung trước khi gửi thông báo!');
        return;
      }
      if (!confirm('Xác nhận gửi tin nhắn này đến TẤT CẢ các nhóm còn hạn sử dụng?')) return;

      const btn = document.getElementById('btnSendBroadcast');
      btn.disabled = true;
      btn.textContent = '⏳ Đang tiến hành gửi bài...';

      try {
        const res = await fetch('/api/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: content })
        });
        if (res.status === 401) { window.location.reload(); return; }
        const data = await res.json();
        if (data.ok) {
          showToast(\`📢 Hoàn tất! Đã gửi thành công \${data.success}/\${data.total} nhóm.\`);
          document.getElementById('broadcastContent').value = '';
        } else {
          showToast('❌ Thao tác thất bại: ' + (data.error || 'Lỗi không xác định'));
        }
      } catch (e) {
        showToast('❌ Không thể kết nối API gửi thông báo');
      } finally {
        btn.disabled = false;
        btn.textContent = '🚀 Tiến hành gửi tất cả nhóm';
      }
    }
  </script>
</body>
</html>`;
}

function checkAuth(req) {
  const cookies = req.headers.cookie || '';
  return cookies.includes(`session=${SESSION_TOKEN}`);
}

let server = null;
let apiRef = null;

function start(api, port = 3939) {
  if (server) return;
  apiRef = api;

  server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/login') {
      if (checkAuth(req)) {
        res.writeHead(302, { Location: '/' });
        return res.end();
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(renderLogin());
    }

    if (req.method === 'POST' && req.url === '/login') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        const parsed = querystring.parse(body);
        if (parsed.password === ADMIN_PASSWORD) {
          res.writeHead(302, {
            'Set-Cookie': `session=${SESSION_TOKEN}; Path=/; HttpOnly; Max-Age=86400`,
            Location: '/'
          });
          res.end();
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderLogin('Mật khẩu không chính xác!'));
        }
      });
      return;
    }

    if (req.method === 'GET' && req.url === '/logout') {
      res.writeHead(302, {
        'Set-Cookie': `session=; Path=/; HttpOnly; Max-Age=0`,
        Location: '/login'
      });
      return res.end();
    }

    if (!checkAuth(req)) {
      if (req.url.startsWith('/api/')) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Unauthorized' }));
      }
      res.writeHead(302, { Location: '/login' });
      return res.end();
    }

    if (req.method === 'GET' && (req.url === '/' || req.url === '/dashboard')) {
      const data = buildStats();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(renderHTML(data));
    }

    if (req.method === 'GET' && req.url === '/api/stats') {
      const data = buildStats();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(data));
    }

    if (req.method === 'GET' && req.url === '/api/groups') {
      const groups = buildGroupList();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(groups));
    }

    if (req.method === 'POST' && req.url === '/api/toggle') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', async () => {
        try {
          const { groupId, feature, enabled } = JSON.parse(body);
          if (!groupId || !feature) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ ok: false, error: 'Thiếu groupId hoặc feature' }));
          }

          const ok = await toggleFeature(apiRef, groupId, feature, !!enabled);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err.message }));
        }
      });
      return;
    }

    // --- API TẠO KEY BẢN QUYỀN MỚI ---
    if (req.method === 'POST' && req.url === '/api/license/create') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          const { tier, days } = JSON.parse(body);
          if (!tier || !days) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ ok: false, error: 'Thiếu thông tin gói hoặc số ngày' }));
          }

          // Dùng hàm createKey trong file licenseManager.js cũ của bạn
          const newKey = LicenseManager.createKey(tier, parseInt(days));

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, key: newKey }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err.message }));
        }
      });
      return;
    }

    if (req.method === 'POST' && req.url === '/api/broadcast') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const { message } = JSON.parse(body);
          if (!message) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ ok: false, error: 'Nội dung trống' }));
          }

          const activations = LicenseManager.listAll();
          const activeGroupIds = Object.keys(activations).filter(groupId => activations[groupId].expiresAt > Date.now());

          let successCount = 0;
          for (const groupId of activeGroupIds) {
            try {
              if (apiRef && typeof apiRef.sendMessage === 'function') {
                await apiRef.sendMessage(message, groupId, 1);
                successCount++;
              }
            } catch (sendErr) {
              console.error(`⚠️ Thất bại gửi thông báo tới nhóm ${groupId}:`, sendErr.message || sendErr);
            }
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, success: successCount, total: activeGroupIds.length }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err.message }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`📊 Dashboard đang chạy tại: http://localhost:${port} (Hỗ trợ Cloudflare Tunnel)`);
  });
}

function stop() {
  if (server) {
    server.close();
    server = null;
  }
}

export default { start, stop };