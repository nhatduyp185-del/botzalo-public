#!/usr/bin/env node
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const command = process.argv[2];

if (command === "start") {
  // Chạy index.js ở thư mục gốc project (lùi 1 cấp từ bin/)
  await import(`file://${path.join(__dirname, "..", "index.js")}`);
} else {
  console.log(`Cách dùng: zalo start

Lệnh "start" sẽ khởi động bot Zalo.`);
}
