import {
  passwordMin,
  passwordMax,
  passwordRange,
} from "../lib/password-policy.mjs";
import env from "@next/env";
import pg from "pg";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../features/auth/password.mjs";

env.loadEnvConfig(process.cwd());

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("กรุณาตั้งค่า DATABASE_URL");
  if (!process.stdin.isTTY)
    throw new Error("กรุณารันใน Terminal แบบ interactive");

  let muted = false;
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) process.stdout.write(chunk, encoding);
      callback();
    },
  });
  const prompt = createInterface({
    input: process.stdin,
    output,
    terminal: true,
  });
  let username;
  let fullName;
  let password;
  let confirmation;
  try {
    username = (await prompt.question("Username: ")).trim();
    fullName = (await prompt.question("Full name: ")).trim();
    process.stdout.write(`Password (${passwordRange} characters, hidden): `);
    muted = true;
    password = await prompt.question("");
    process.stdout.write("\nConfirm password (hidden): ");
    confirmation = await prompt.question("");
  } finally {
    muted = false;
    process.stdout.write("\n");
    prompt.close();
  }

  if (!username || username.length > 50 || !fullName || fullName.length > 100) {
    throw new Error("Username ต้องยาว 1–50 ตัวอักษร และชื่อ 1–100 ตัวอักษร");
  }
  if (
    !password?.trim() ||
    password.length < passwordMin ||
    password.length > passwordMax ||
    password !== confirmation
  ) {
    throw new Error(
      `รหัสผ่านต้องยาว ${passwordRange} ตัวอักษร และตรงกับช่องยืนยัน`,
    );
  }

  if (/[\u0E00-\u0E7F]/u.test(password))
    throw new Error("รหัสผ่านต้องไม่มีอักขระภาษาไทยตามแบบฟอร์ม Login");

  const passwordHash = await hashPassword(password);
  password = undefined;
  confirmation = undefined;
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 10_000,
  });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Serialize this bootstrap command so two executions cannot create two initial admins.
      await client.query("SELECT pg_advisory_xact_lock(73192402)");
      const target = await client.query(
        "SELECT to_regclass('public.memo_document_images') IS NOT NULL AND to_regclass('public.assets') IS NULL AS ready",
      );
      if (!target.rows[0].ready)
        throw new Error("กรุณาตรวจ DATABASE_URL และ Migration ของ memo-tp");
      // Fail closed if RLS could hide an existing administrator.
      await client.query("SET LOCAL row_security = off");
      const existing = await client.query(
        "SELECT id FROM public.users WHERE role = 'ADMIN' LIMIT 1",
      );
      if (existing.rowCount)
        throw new Error("มี ADMIN แล้ว สคริปต์นี้ไม่แก้ไขหรือแทนที่บัญชีเดิม");
      const created = await client.query(
        "INSERT INTO public.users (username, password_hash, full_name, role, is_active) VALUES ($1, $2, $3, 'ADMIN', true) RETURNING id",
        [username, passwordHash, fullName],
      );
      const { id } = created.rows[0];
      await client.query(
        `INSERT INTO public.audit_logs
          (actor_id, actor_name, actor_role, action, entity_type, entity_id, after_data)
         VALUES ($1, $2, 'ADMIN', 'USER_CREATED', 'USER', $3, $4)`,
        [
          id,
          fullName,
          String(id),
          { username, role: "ADMIN", bootstrap: true },
        ],
      );
      await client.query("COMMIT");
      process.stdout.write("สร้าง ADMIN คนแรกสำเร็จ\n");
    } catch (error) {
      await client.query("ROLLBACK");
      // Only display our own errors, never raw database errors with query details.
      if (
        error instanceof Error &&
        (error.message.startsWith("มี ADMIN") ||
          error.message.startsWith("กรุณาตรวจ DATABASE_URL"))
      )
        throw error;
      throw new Error(
        "สร้างบัญชีไม่สำเร็จ ตรวจสอบการเชื่อมต่อ ตาราง users และชื่อผู้ใช้ซ้ำ",
      );
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const safeMessages = [
    "กรุณา",
    "Username",
    "รหัสผ่าน",
    "มี ADMIN",
    "สร้างบัญชีไม่สำเร็จ",
  ];
  const message = error instanceof Error ? error.message : "";
  process.stderr.write(
    `${safeMessages.some((prefix) => message.startsWith(prefix)) ? message : "ดำเนินการไม่สำเร็จ ตรวจสอบการเชื่อมต่อฐานข้อมูล"}\n`,
  );
  process.exitCode = 1;
});
