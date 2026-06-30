import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const groupDataPath = path.join(__dirname, '../data/groups.json');

class GroupScanner {
    // Thay vì truyền api, ta truyền cả 'message' để lấy data có sẵn
    // static async scanAndSave(api, threadId, message) {
    //     try {
    //         // Lấy thông tin nhóm từ thuộc tính của message nếu có
    //         const groupName = message.data?.threadName || "Nhóm chat";
            
    //         // Nếu không lấy được danh sách member từ message, ta dùng tạm tên nhóm
    //         // để bot vẫn chạy được mà không bị crash
    //         const groupData = {
    //             name: groupName,
    //             members: [] // Zalo hạn chế lấy danh sách member qua API trực tiếp để tránh bị block
    //         };

    //         let db = fs.existsSync(groupDataPath) ? JSON.parse(fs.readFileSync(groupDataPath, 'utf8')) : {};
            
    //         // Chỉ ghi nếu chưa có để tránh ghi đè dữ liệu cũ
    //         if (!db[threadId]) {
    //             db[threadId] = groupData;
    //             fs.writeFileSync(groupDataPath, JSON.stringify(db, null, 2));
    //         }
            
    //         console.log(`✅ Đã nhận diện nhóm: ${groupName}`);
    //     } catch (e) { 
    //         console.error("Lỗi tự động nhận diện:", e); 
    //     }
    // }
    // Sửa trong utils/groupScanner.js
        static async scanAndSave(api, threadId, message) {
            try {
                // Zalo thường gửi tên nhóm qua event hoặc message.data
                const groupName = message.data?.threadName || "Nhóm-" + threadId.slice(-4); 
                let db = fs.existsSync(groupDataPath) ? JSON.parse(fs.readFileSync(groupDataPath, 'utf8')) : {};
                
                if (!db[threadId]) {
                    db[threadId] = { name: groupName, members: [] };
                    fs.writeFileSync(groupDataPath, JSON.stringify(db, null, 2));
                    console.log(`✅ Đã nhận diện nhóm mới: ${groupName}`);
                }
            } catch (e) { 
                console.error("Lỗi tự động nhận diện nhóm:", e); 
            }
        }
}
export default GroupScanner;