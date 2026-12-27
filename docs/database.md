# ฐานข้อมูล memo-tp

Schema อยู่ใน [db/schema/index.ts](../db/schema/index.ts) มี 9 ตารางและ 2 Enum คือ `user_role` และ `memo_status`

## การติดตั้งฐานใหม่เท่านั้น

1. ทำตาม [คู่มือติดตั้ง](setup.md) ก่อน ตรวจว่า DATABASE_URL ชี้ไปยัง PostgreSQL ของ Supabase Project ใหม่ที่ว่างและสิทธิ์รองรับ DDL
2. อ่าน [0000_initial_memo.sql](../db/migrations/0000_initial_memo.sql) พร้อม Metadata ใน `db/migrations/meta` มี Migration ตั้งต้นแล้วจึงข้ามการ generate
3. ผู้ดูแลรัน `npm.cmd run db:migrate` จากโฟลเดอร์ memo-tp เมื่อปลายทางถูกต้อง หากมี Schema อยู่แล้วให้เทียบประวัติก่อนดำเนินการ ห้ามใช้ initial migration ทับฐานเดิม
4. รัน `npm.cmd run admin:create` ใน Terminal แบบ interactive กรอก Username 1–50 ตัวอักษร ชื่อ 1–100 ตัวอักษร และรหัสผ่าน 8–20 ตัวอักษรที่ไม่มีอักขระไทย 2 ครั้ง รหัสผ่านจะไม่แสดงบนจอ

สคริปต์ตรวจตารางเฉพาะของระบบเพื่อช่วยลดโอกาสใช้ฐานผิด แต่ไม่ยืนยันตัวตนของโครงการ ต้องตรวจ Project ด้วยตนเองก่อน Migration และก่อนสร้างบัญชี สคริปต์ใช้ transaction advisory lock สำหรับการรันพร้อมกัน ตรวจ ADMIN รวมบัญชีปิดใช้งาน และบันทึก USER_CREATED ใน Transaction เดียวกัน หากมี ADMIN แล้วจะไม่เปลี่ยนบัญชีเดิม

## ขอบเขตการเข้าถึง

เปิด RLS ทุกตารางโดยไม่มีนโยบายให้ Client ตารางทั้งหมดใช้ผ่าน Server เท่านั้น เลือกบทบาท PostgreSQL ที่มีสิทธิ์ตามงานและเข้าถึงข้อมูลได้ภายใต้ RLS บัญชีสร้าง ADMIN ต้องเป็นเจ้าของตารางที่ไม่ถูกบังคับ RLS หรือมี BYPASSRLS เพื่อมองเห็น ADMIN เดิมทั้งหมดและเขียน users กับ audit_logs ได้ อย่าเปิดสิทธิ์ anon หรือ authenticated เพื่อแก้ข้อผิดพลาดการเข้าถึง

ใช้ DATABASE_URL กับ PostgreSQL ส่วน SUPABASE_URL และ SUPABASE_SECRET_KEY ใช้กับ Storage

## การเปลี่ยน Schema ในอนาคต

เมื่อเปลี่ยน Schema จริงจึงใช้ `npm.cmd run db:generate -- --name change_name` โดยแทน change_name ด้วยชื่อการเปลี่ยนแปลง ตรวจ SQL, Metadata, RLS และผลต่อข้อมูลเดิมก่อนนำไปใช้กับฐานทดสอบแยก เก็บ SQL และ Metadata คู่กัน

## ความสัมพันธ์ตาม Foreign Key

```mermaid
erDiagram
    users ||--o{ sessions : user_id
    users ||--o{ memo_documents : created_by_id
    users ||--o{ memo_documents : updated_by_id
    users |o--o{ memo_documents : issued_by_id
    users |o--o{ memo_documents : cancelled_by_id
    users |o--o{ memo_documents : deleted_by_id
    users ||--o{ memo_images : uploaded_by_id
    users ||--o{ memo_signers : created_by_id
    users ||--o{ audit_logs : actor_id
    memo_number_counters |o--o{ memo_documents : period_key
    memo_documents ||--o{ memo_document_images : memo_id
    memo_images ||--o{ memo_document_images : image_id
    login_attempts {
        timestamptz window_started_at
    }
```

`login_attempts` แยกจาก users เพื่อรองรับชื่อที่ไม่มีบัญชี รายชื่อผู้ลงนามในเอกสารเป็น Snapshot จึงไม่ผูก FK กับรายชื่อกลาง ส่วน `audit_logs.entity_id` รองรับหลายชนิดเอนทิตีจึงไม่ใช่ FK

| ตาราง | หน้าที่ |
|---|---|
| users | Username ไม่ซ้ำ บทบาท ADMIN หรือ IT ใช้ is_active ปิดบัญชี |
| sessions | เก็บเฉพาะ hash ของ Token และวันหมดอายุ |
| login_attempts | นับตาม hash ของ Username รองรับชื่อที่ไม่มีบัญชี |
| memo_documents | เอกสาร UUID เนื้อหา Tiptap JSON และ Snapshot ผู้ลงนามสูงสุด 24 คน |
| memo_number_counters | หนึ่งแถวต่อ IN-TP-IT-พ.ศ./MM เก็บเลขล่าสุด |
| memo_signers | รายชื่อและตำแหน่งที่เปิดใช้งานต้องไม่ซ้ำกัน |
| memo_images | Object key ไม่ซ้ำ JPEG, PNG หรือ WebP ขนาด 1–4,194,304 ไบต์ |
| memo_document_images | คู่ memo_id และ image_id ห้ามซ้ำ ห้ามลบรูปที่ถูกอ้างอิง |
| audit_logs | entity_id แบบ text รองรับ UUID และเลขบัญชี เก็บเฉพาะข้อมูลที่จำเป็น |

## กฎที่ Service ต้องรักษา

- ทุกเวลาใช้ timestamptz คำนวณปี พ.ศ. และเดือนจาก issued_at ตาม Asia/Bangkok
- ตอนสร้างระบุ created_by_id และ updated_by_id ทุกครั้งที่แก้ไขต้องปรับ updated_at และ revision พร้อมตรวจ revision เดิม
- DRAFT ไม่มีเลข เมื่อออกให้ล็อกเอกสาร ตรวจเจ้าของและสถานะ เพิ่ม Counter แบบ UPSERT แล้วบันทึก ISSUED และ Audit ใน Transaction เดียวกัน ส่งซ้ำต้องไม่ใช้เลขเพิ่ม เลขเริ่ม 001 และ 1000 ต้องไม่ถูกตัด
- CANCELLED ต้องระบุผู้ยกเลิก เวลา และเหตุผล เก็บเลขและข้อมูลออกเดิม ลบแบบ Soft Delete เฉพาะ DRAFT หรือ CANCELLED รักษา Counter และความสัมพันธ์รูป
- สร้าง URL รูปจาก /api/memos/images/{id} ปรับความสัมพันธ์พร้อมบันทึกเอกสาร ตรวจสิทธิ์ก่อนอ่านและตรวจการอ้างอิงก่อน Cleanup
- Check ตรวจความสอดคล้องของข้อมูลในแถว ไม่ได้ล็อกการเปลี่ยนแปลงข้ามสถานะด้วยตัวเอง ต้องบังคับสิทธิ์ การคงเลข วันที่ และผู้ออกเดิมเมื่อแก้ไข ISSUED และการห้ามลด Counter ใน Service


## ดัชนีที่ใช้ค้นหาและป้องกันข้อมูลซ้ำ

- `memo_documents` บังคับเลขเอกสารไม่ซ้ำและคู่ `period_key, running_number` ไม่ซ้ำ ใช้ดัชนีสถานะกับเวลาออก ผู้สร้างกับเวลาแก้ไข และเวลาออกหรือแก้ไขคู่กับ id สำหรับรายการ
- `memo_signers_active_unique` เปรียบเทียบชื่อและตำแหน่งหลังตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็ก เฉพาะรายการที่ใช้งาน
- `memo_images` มีดัชนีผู้ส่งกับเวลาและดัชนีอายุรูป ตารางเชื่อมค้นย้อนด้วย image_id การลบเอกสารแบบ Soft Delete ไม่เรียก ON DELETE CASCADE
- `audit_logs` ค้นด้วยเอนทิตี ผู้ดำเนินการ หรือ action คู่กับเวลา และมีดัชนีเวลาโดยตรง
- `sessions` ค้นตามผู้ใช้และวันหมดอายุ ส่วน `login_attempts` มีดัชนีเวลาเริ่มช่วงนับ
