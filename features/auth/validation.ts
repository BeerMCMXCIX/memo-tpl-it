import { z } from "zod";
import { noThaiMessage, noThaiPattern } from "@/lib/password-input";

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อผู้ใช้")
    .max(50, "ชื่อผู้ใช้ยาวเกินไป"),
  password: z
    .string()
    .min(1, "กรุณากรอกรหัสผ่าน")
    .max(128, "รหัสผ่านยาวเกินไป")
    .regex(noThaiPattern, noThaiMessage),
});

export type LoginValues = z.infer<typeof loginSchema>;
