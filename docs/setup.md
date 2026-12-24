# ติดตั้งและดูแล memo-tp

## เลือกขั้นตอนตามสภาพแวดล้อม

| สถานการณ์ | ทำอะไร |
|---|---|
| เข้าระบบได้แล้วและมี ADMIN | ใช้งานต่อได้ทันที หากต้องการตรวจรับให้เตรียมระบบทดสอบแยก |
| เครื่องใหม่ที่เชื่อมฐาน memo-tp เดิม | ติดตั้งแพ็กเกจ ตั้ง Environment ของฐานและ Storage ที่ตรงกัน แล้วเปิด Server |
| Supabase Project ว่างสำหรับ memo-tp | เตรียมเครื่องและ Environment สร้าง Bucket แล้วทำขั้นตอนฐานใหม่ใน [คู่มือฐานข้อมูล](database.md) ก่อนเปิด Server |

ใช้เฉพาะโฟลเดอร์และบริการของ memo-tp ห้ามคัดลอกค่าเชื่อมต่อ หรือใช้ฐานข้อมูลและ Bucket ของ inventory-tp แม้เป็นการทดลอง

## เครื่องใหม่

ใช้ Node.js LTS ที่รองรับ Next.js 16 (ขั้นต่ำ 20.9) และ npm คำสั่งทั้งหมดในคู่มือนี้สำหรับผู้ดูแลรันเองใน PowerShell

```powershell
Set-Location -LiteralPath 'H:\projects\memo-tp'
npm.cmd ci
```

ใช้เมื่อเตรียมเครื่องจาก `package-lock.json` เพราะ `ci` ติดตั้งชุดแพ็กเกจใหม่แทน `node_modules` ที่มีอยู่ เตรียมการเข้าถึง registry และ Google Fonts สำหรับ Geist ที่โหลดผ่าน `next/font/google` ระหว่างพัฒนาและ build

## Environment ฝั่ง Server

สร้าง `.env.local` จาก `.env.example` เฉพาะเมื่อยังไม่มีไฟล์ กรอกค่าเองและตรวจตัวแปรระดับ shell หรือ hosting ที่อาจกำหนดค่าทับ ห้าม commit ไฟล์จริง ใส่ Secret ในคำสั่ง หรือเปิดเผยผ่าน `NEXT_PUBLIC_`

| ตัวแปร | วิธีตั้ง |
|---|---|
| `DATABASE_URL` | PostgreSQL ของ memo-tp ตรวจ Project และสิทธิ์ของ role ก่อนเชื่อม |
| `SUPABASE_URL` | URL ของ Supabase Project เดียวกับฐาน |
| `SUPABASE_SECRET_KEY` | Secret ฝั่ง Server สำหรับเข้าถึง Storage ของ Project นั้น |
| `APP_URL` | URL ของแอปให้ตรงกับ protocol, host และ port ที่ใช้งาน |
| `SESSION_COOKIE_NAME` | ตั้งชื่อแยกตามระบบและสภาพแวดล้อม โดยเฉพาะเมื่อใช้ localhost ร่วมกัน |
| `SESSION_TTL_HOURS` | อายุ Session เป็นชั่วโมง ค่าเริ่มต้น 8 |

สร้าง Private Bucket `memo-images` ใน Supabase Storage จำกัด 4 MB ต่อไฟล์และอนุญาตเฉพาะ `image/jpeg`, `image/png`, `image/webp` การทำ SQL Migration ไม่สร้าง Bucket ให้ หลังเปลี่ยน Environment ให้เริ่ม Server ใหม่

## เปิดใช้งาน

- พัฒนาในเครื่อง ใช้ `npm.cmd run dev` เปิด URL ที่ Terminal แสดง แล้วไป `/login`
- สำหรับ deployment ตั้ง Environment บน Server ใช้ HTTPS เพื่อรองรับ Secure Cookie เมื่อ build ผ่านแล้วจึงใช้ `npm.cmd run start` สำหรับ Node.js Server
- ก่อนเปลี่ยน Schema ของระบบที่มีข้อมูล ให้สำรองฐานและวางแผนกู้คืนไฟล์ Storage ให้สอดคล้องกับข้อมูลรูปในฐาน

## เมื่อพบปัญหา

| อาการ | จุดที่ควรตรวจ |
|---|---|
| เข้าระบบแล้วกลับหน้า Login | ตรวจ HTTPS, ชื่อ Cookie ซ้ำ, อายุ Session และสถานะบัญชี |
| ตารางไม่พบหรือไม่มีสิทธิ์ | ตรวจปลายทางจริง ประวัติ Migration และ role ตาม [ข้อกำหนด RLS](database.md) |
| บันทึกข้อความได้แต่อัปโหลดไม่ได้ | ตรวจ Project ของ Storage, ชื่อ Bucket, Secret, ชนิดและขนาดไฟล์ รวมถึง Origin ที่ Server รับผ่าน reverse proxy |
| บันทึกทับร่างไม่ได้ | เก็บข้อความที่ยังไม่ได้บันทึกไว้ก่อน แล้วเปิดฉบับล่าสุดเพื่อตรวจ revision |
| PDF ตัดหน้าไม่ตรง | ตรวจฟอนต์ การโหลดรูป และค่าหน้าพิมพ์ตาม [คู่มือ](printing.md) |

เมื่อแจ้งปัญหาให้ระบุเวลาไทย หน้าที่เปิด บทบาทและขั้นตอน โดยปิดบังข้อมูลส่วนบุคคล Cookie และค่าเชื่อมต่อทั้งหมด

## สำหรับ Production

ดู [ขั้นตอน Deploy และการตั้งค่าตัวเลือก Phase 9](production.md) สำหรับ `MEMO_MAINTENANCE_SECRET`, `MEMO_PG_STARTUP_TIMEOUTS` และ `MEMO_HSTS` ส่วนการสำรองฐานและ Bucket ให้ทำตาม [แผนกู้คืน](backup-recovery.md)
