# สถาปัตยกรรมระบบ

Next.js App Router ใช้ React และ TypeScript แยกงานตาม Feature หน้า Server อ่านข้อมูลผ่าน queries ส่วน Client ดูแลการโต้ตอบ เช่น Tiptap, ลากผู้ลงนามและแสดงกราฟ ใช้ Tailwind CSS v4 และชุด UI ใน `components`

```mermaid
flowchart TD
  B[Browser] --> P[App Router / Server Components]
  B --> A[Server Actions]
  B --> R[Image Route Handlers]
  P --> G[Session and role checks]
  A --> G
  R --> G
  G --> Q[Feature queries]
  G --> S[Services and document permissions]
  G --> I[Image access and storage]
  Q --> D[(PostgreSQL via Drizzle)]
  S --> D
  I --> D
  I --> O[Supabase private bucket]
```

## จุดเริ่มอ่านโค้ด

| ตำแหน่ง | ความรับผิดชอบ |
|---|---|
| `app/(auth)` และ `features/auth` | Login, Session และการตรวจบทบาท |
| `app/(dashboard)` | Layout และหน้าภายใน ใช้ Suspense สำหรับส่วนที่รอข้อมูลตามคำขอ |
| `features/users` | บัญชีและการเปลี่ยนสิทธิ์ |
| `features/memos` | แบบฟอร์ม รายการ สิทธิ์ เอกสาร ผู้ลงนามและรูป |
| `app/(print)`, `features/memos/page-layout.ts` และ `memo.css` | หน้าพิมพ์แยกจาก Sidebar การแบ่งหน้าและรูปแบบกระดาษ |
| `features/dashboard` และ `features/audit-logs` | สรุปการออกเลขและประวัติกิจกรรม |
| `db/schema` และ `db/migrations` | โครงสร้าง PostgreSQL และประวัติ SQL |

## จากร่างสู่เลขเอกสาร

1. [actions.ts](../features/memos/actions.ts) รับคำขอที่ Server ส่งงานเอกสารไป [memo-service.ts](../features/memos/services/memo-service.ts) การบันทึกร่างเก็บข้อมูลเอกสารและความสัมพันธ์รูปโดยยังไม่เพิ่ม Counter
2. เมื่อออกเอกสาร Service ล็อกแถวใน Transaction ตรวจสิทธิ์และสถานะ คำขอซ้ำที่มีสิทธิ์สำหรับฉบับที่ออกแล้วใช้เลขเดิม ร่างต้องผ่านการตรวจ revision และเนื้อหา
3. [memo-number.ts](../features/memos/services/memo-number.ts) ใช้เวลาออกครั้งเดียวแปลงเป็นเดือนและปี พ.ศ. ที่กรุงเทพฯ เพิ่ม Counter ด้วย INSERT ON CONFLICT และคืนเลขให้ Transaction เดิม
4. บันทึกสถานะ ISSUED พร้อมข้อมูลออกเลขและ Audit หาก Transaction ล้มเหลว การเพิ่ม Counter ในครั้งนั้นจะถูกย้อนกลับด้วย การยกเลิกภายหลังเป็นอีก Transaction ที่รักษาเลขเดิม

## รูปภาพ

`POST /api/memos/images` รับไฟล์และสร้างข้อมูลรูป อ่านผ่าน `GET /api/memos/images/[id]` หลังตรวจสิทธิ์ เก็บไฟล์จริงใน Storage ส่วน PostgreSQL เก็บ key และการอ้างอิง การเขียน Storage อยู่นอก Transaction ของ PostgreSQL จึงต้องตรวจรูปที่ไม่มีการอ้างอิงแยกต่างหาก ดู [คู่มือรูปภาพ](printing.md)

## การอ่านรายงาน

[Dashboard](../features/dashboard/queries.ts) นับเอกสารที่มีเวลาออกและยังไม่ลบ รวมฉบับยกเลิกไว้ในยอดออก และแสดงยอดยกเลิกแยกอีกครั้ง ห้ามนำสองยอดมาบวกกัน การ์ดวันนี้ เดือนนี้และปีนี้อิง Asia/Bangkok ตัวเลือกปีเปลี่ยนเฉพาะกราฟ 12 เดือน รายการล่าสุดแสดงสูงสุด 6 ฉบับตามเวลาออก

`/audit-logs` สำหรับ ADMIN ใช้กรองเหตุการณ์และช่วงวันที่ ดูผู้ดำเนินการและรายละเอียดที่ระบบเลือกเก็บ หน้าละ 20 รายการ ประวัติรายเอกสารอยู่ที่ `/memos/[id]` ใช้ตรวจลำดับเหตุการณ์ ระบบไม่ได้เก็บทุกเวอร์ชันสำหรับกู้ข้อความย้อนหลัง

## วงจรรูปและการลองใหม่ใน Phase 9

`memo_images.file_key` เก็บสถานะชั่วคราวโดยไม่เปลี่ยน Schema ไฟล์จริงใน Bucket อยู่ใต้ `memos/` เสมอ

| ค่าในฐาน | ความหมาย |
|---|---|
| `uploading/memos/…` | จองแถวก่อนส่งไฟล์ไป Storage ยังอ่านหรือแนบไม่ได้ |
| `memos/…` | อัปโหลดสำเร็จ อ่านและแนบตามสิทธิ์ |
| `deleting/memos/…` | ตัดออกจากการใช้งานแล้ว รอลบไฟล์และแถว |

การบันทึกร่างล็อกแถวรูปด้วย FOR SHARE ขณะที่การเก็บกวาดเลือกแถวด้วย FOR UPDATE SKIP LOCKED แล้วตรวจการอ้างอิงซ้ำก่อนเปลี่ยนสถานะ การลบใน Storage เริ่มหลัง commit เท่านั้น หากลบไฟล์หรือลบแถวไม่สำเร็จ งานตามเวลาจะลองใหม่ด้วย key เดิม ห้ามนำชื่อไฟล์ UUID กลับมาใช้ซ้ำ

การล้างหลังคำขอผ่าน `after` ทำงานเฉพาะกิจกรรมที่เกี่ยวข้อง งานตามเวลาผ่าน `POST /api/maintenance/cleanup` ช่วยตามเก็บงานค้างทั้งระบบ รวมถึงบัญชีที่ไม่กลับมาใช้งาน ดู [วิธีเปิดงานตามเวลา](production.md)
