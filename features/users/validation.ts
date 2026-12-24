import { z } from "zod";
import { noThaiMessage, noThaiPattern } from "@/lib/password-input";

const id = z.int32().positive();
const password = z.string().max(128).regex(noThaiPattern, noThaiMessage);
const newPassword = password.min(12, "รหัสผ่านต้องมีอย่างน้อย 12 ตัวอักษร")
  .refine((value) => value.trim().length > 0, "กรุณากรอกรหัสผ่าน");

export const userSchema = z.object({
  id: id.nullable(),
  username: z.string().trim().min(1, "กรุณากรอกชื่อผู้ใช้").max(50),
  fullName: z.string().trim().min(1, "กรุณากรอกชื่อและนามสกุล").max(100),
  role: z.enum(["ADMIN", "IT"]),
  isActive: z.boolean(),
  password: password,
}).superRefine((fields, ctx) => {
  if (fields.id === null && !newPassword.safeParse(fields.password).success)
    ctx.addIssue({ code: "custom", path: ["password"], message: "กรุณากรอกรหัสผ่าน 12–128 ตัวอักษร" });
  if (fields.id !== null && fields.password)
    ctx.addIssue({ code: "custom", path: ["password"], message: "ใช้เมนูเปลี่ยนรหัสผ่าน" });
});

export const passwordSchema = z.object({
  targetId: id,
  currentPassword: password.min(1, "กรุณายืนยันรหัสผ่านของคุณ"),
  newPassword,
  confirmPassword: z.string().max(128),
}).refine((v) => v.newPassword === v.confirmPassword, {
  message: "รหัสผ่านใหม่ไม่ตรงกัน", path: ["confirmPassword"],
});
