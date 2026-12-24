# Deploy และตรวจรับ Phase 9

ใช้กับ memo-tp เท่านั้น เอกสารนี้เป็นขั้นตอนสำหรับผู้ดูแล ยังไม่มีผลรับรองสภาพแวดล้อมจริง

## 1. ก่อนปล่อยรุ่น

1. ใช้ [คู่มือติดตั้ง](setup.md) และตรวจ Project ของ PostgreSQL กับ Private Bucket `memo-images` ให้ตรงกัน ตรวจ SSL, RLS ทั้ง 9 ตาราง และสิทธิ์ role ของ Server โดยไม่เปิดสิทธิ์ให้ client ตรวจว่าบัญชีสำหรับแอปมีสิทธิ์ UPDATE และ DELETE ใน memo_images และ DELETE ใน sessions กับ login_attempts
2. แยกข้อมูลทดลองกับข้อมูลจริง จดเลขที่แจกจ่ายล่าสุด ตรวจ Counter รายเดือนและ [สำรองฐานกับไฟล์](backup-recovery.md) รุ่นนี้ไม่มี Migration หรือแพ็กเกจใหม่ ไม่ต้องสร้าง ADMIN ซ้ำ
3. ตรวจ Hosting ว่ารองรับ Next.js บน Node.js, Route Handlers และ `after` ใช้ HTTPS ส่ง host, protocol และ Origin ที่ถูกต้องจาก Proxy ที่ควบคุมได้ ห้าม cache หน้าภายในหรือ API ข้ามผู้ใช้
4. จำกัดการเข้าถึงตามเครือข่ายของแผนก ใช้ rate limit ที่ Proxy สำหรับ POST หน้า Login, Upload และ CSP Report ตามปริมาณงานจริง กำหนดเพดาน Upload รองรับ 4 MiB บวก multipart อีก 64 KiB ส่วน Server Actions ใช้เพดาน 3 MB ตาม next.config.ts
5. ตรวจขนาด Pool สูงสุด 5 connections ต่อ Pool คูณจำนวน process และ instance รวมช่วงสลับรุ่น เผื่อโควตาสำหรับงานดูแลระบบ ตรวจว่า PostgreSQL รองรับ transaction และ row locks

## 2. ตัวเลือกเพิ่มเติม

| ตัวแปรฝั่ง Server | ผลและค่าเริ่มต้น |
|---|---|
| `MEMO_MAINTENANCE_SECRET` | สุ่มด้วย Secret Manager อย่างน้อย 32 ไบต์ แล้วเก็บเป็นข้อความ เช่น Base64 แยกตาม environment ห้ามใช้ Secret ของ Supabase ซ้ำ หากไม่ตั้งหรือสั้นกว่า 32 ตัวอักษร endpoint จะตอบ 404 |
| `MEMO_PG_STARTUP_TIMEOUTS` | ตั้ง `true` เฉพาะ endpoint ที่รองรับ PostgreSQL startup parameters เพื่อใช้ statement_timeout 30 วินาที และ lock_timeout 5 วินาที ค่าเริ่มต้นใช้ค่าของฐาน หากใช้ pooler ที่ไม่รองรับ ให้ตั้งที่ role ของแอปผ่านผู้ดูแลฐานแทน |
| `MEMO_HSTS` | ตั้ง `true` ก่อน build เมื่อ HTTPS ทำงานครบทั้งโดเมนและ Proxy ไม่ได้ส่ง HSTS อยู่แล้ว อายุเริ่มต้น 1 วัน ไม่รวม subdomain และไม่ preload |

เก็บ Secret ใน Server Secret Manager ห้ามใส่ใน URL, client, log หรือ Git เปลี่ยนค่าตอน runtime แล้วให้เริ่ม process ใหม่ การตั้งค่า Headers ใน next.config.ts ต้อง build ใหม่

## 3. เปิดใช้งาน

- ผู้ดูแลตรวจ `npm.cmd run typecheck`, `npm.cmd run lint` และ `npm.cmd run build` บนเครื่อง build จากรุ่นเดียวกับที่จะ Deploy ใช้ `npm.cmd run start` เมื่อลง Node.js เอง ตั้ง process manager ให้เริ่มใหม่เมื่อ process หยุด และให้เวลาจบงานหลังตอบคำขอ
- สลับรุ่นโดยหยุดรับคำขอเขียนชั่วคราว รอ request และงานรูปของรุ่นเก่าจบก่อนเปิดรุ่นใหม่ หลีกเลี่ยงการให้สองรุ่นเขียนพร้อมกัน เนื่องจากรุ่นเก่าไม่รู้จักสถานะรูปชั่วคราว
- ตรวจ Headers บน URL จริง รุ่น Production ส่ง DENY, nosniff, Referrer-Policy และ Permissions-Policy รวมถึง CSP ที่บังคับเฉพาะ frame-ancestors, object-src และ base-uri ส่วนข้อจำกัดเพิ่มอยู่ใน Report-Only และยังอนุญาต inline script/style ตรวจ Browser Console ก่อนปรับเข้มขึ้น
- `POST /api/csp-report` รับ application/csp-report ส่ง 204 และบันทึกเฉพาะสัญญาณรับรายงานสูงสุดหนึ่งครั้งต่อนาทีต่อ process ไม่เก็บ URL หรือเนื้อหารายงาน จำกัดขนาดและความถี่ที่ Proxy เนื่องจากผู้ส่งไม่ได้ยืนยันตัวตน

## 4. Health และการแจ้งเตือน

ให้ระบบ Monitor เรียก `GET /api/health` ผ่านเส้นทางภายในทุก 60 วินาที เริ่มแจ้งเตือนเมื่อผิดพลาด 3 รอบติดกัน ปรับให้สอดคล้องกับเครือข่าย ตั้ง timeout ที่ Monitor ด้วย

- 200 และ `ok` เมื่อ query SELECT 1 ผ่าน ยืนยันเฉพาะการเข้าถึงฐาน ไม่ครอบคลุม Schema, Storage และการออกเลข
- 503 และ `unavailable` เมื่อ query ล้มเหลว เก็บ X-Request-Id ไว้ค้น Log กรณีเริ่ม process ไม่ได้อาจเป็น 5xx จาก Hosting หรือเชื่อมต่อไม่ได้ อย่าใช้ฐานล่มเป็นเงื่อนไข restart แบบวนซ้ำ
- ส่ง stdout/stderr ไปยังระบบ Log ที่จำกัดสิทธิ์ ตั้งแจ้งเตือนสำหรับ `database.pool`, `memo.issue`, `image.upload`, `image.download` และ `maintenance.*` ตรวจเวลาและ requestId ของเหตุการณ์ ข้อผิดพลาดการบันทึก Memo ที่ไม่คาดคิดมีรหัสอ้างอิงให้ผู้ใช้แจ้งได้
- ปิดการบันทึก Authorization, Cookie, request body และค่าเชื่อมต่อที่ Proxy และ Hosting ด้วย Audit Log ภายในแอปแยกจาก Log การทำงาน

## 5. ตั้งเวลาเก็บกวาด

ตั้ง Scheduler ฝั่ง Server ให้ส่ง HTTPS POST ไป `/api/maintenance/cleanup` ทุกชั่วโมงแบบไม่ซ้อนรอบ ส่ง `Authorization: Bearer <secret>` จาก Secret Manager โดยตรง ไม่ต้องส่ง body หรือ Cookie จำกัดต้นทางให้เหลือ Scheduler และให้เวลาเพียงพอสำหรับ Storage timeout 30 วินาทีรวมเวลาเชื่อมฐาน

| ผล | ความหมาย |
|---|---|
| 200 | สำเร็จ ดูจำนวน sessions, attempts และ images ที่ลบในรอบนี้ |
| 403 / 404 | ตรวจ Bearer หรือการตั้งค่า Secret |
| 503 | บางงานล้มเหลว งานอื่นอาจสำเร็จแล้ว ค้นรหัสใน failures แก้สาเหตุและลองใหม่ |

ต่อรอบลบ Session หมดอายุและช่วงนับ Login ที่เริ่มเกิน 24 ชั่วโมง อย่างละไม่เกิน 1,000 แถว รูปสูงสุด 50 รายการ โดยจัดการคิวรอลบก่อนรอบคัดเลือกรูปใหม่ หากเต็มเพดานต่อเนื่องให้เพิ่มความถี่และตรวจงานค้าง ไม่มีการลบเอกสาร Counter หรือ Audit Log ระบบไม่เพิ่ม Audit Log เมื่อเข้าสู่ระบบสำเร็จ ออกจากระบบ หรือขอพิมพ์เอกสาร ประวัติเดิมยังอยู่ และยังบันทึกการเข้าสู่ระบบไม่สำเร็จเมื่อระบุบัญชีได้

## 6. รายการตรวจรับสำหรับผู้ดูแลในระบบทดสอบแยก

- [ ] ตรวจ Login, Session, role, การออกเลขพร้อมกันและ PDF ตาม [รายการเดิม](acceptance-checklist.md) ไม่ออกเลขทดลองใน Production
- [ ] เพิ่มรูป ลากย้าย และวางซ้ำได้ถึง 30 จุด รูปที่ 31 ถูกปฏิเสธ ตรวจร่างและ Preview รวมถึงการทำสำเนาและรูปที่ใช้ร่วมกัน
- [ ] ตรวจ Health, CSP, HTTPS, การอัปโหลดผ่าน Proxy และการค้น Log ด้วยรหัสอ้างอิง
- [ ] ตรวจสิทธิ์ Scheduler ทั้งเปิดและปิด ตรวจการเก็บกวาดเฉพาะรายการเข้าเกณฑ์ ลองซ้ำหลัง Storage กลับมา และตรวจว่ารูปในเอกสารยังแสดงครบ
- [ ] ซ้อมกู้คืนและยืนยันตัวเลขก่อนเปิดใช้งาน เก็บผลและผู้อนุมัติในบันทึกการปล่อยรุ่น
