"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { loginSchema, type LoginValues } from "../validation";
import { login } from "../actions";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const inputClassName =
  "h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base md:text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 aria-invalid:border-red-500 aria-invalid:focus:ring-red-500/15";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    const toastId = toast.loading("กำลังเข้าสู่ระบบ…");
    try {
      const result = await login(values);
      if ("error" in result) {
        toast.dismiss(toastId);
        setError("root.server", { message: result.error });
        return;
      }
      toast.success("เข้าสู่ระบบสำเร็จ", { id: toastId, duration: 5000 });
      window.location.replace("/dashboard");
    } catch {
      toast.dismiss(toastId);
      setError("root.server", {
        message: "เชื่อมต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง",
      });
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
    >
      <div>
        <label
          htmlFor="username"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          ชื่อผู้ใช้
        </label>
        <div className="relative">
          <UserRound
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-4 size-4 text-slate-400"
          />
          <Input
            {...register("username")}
            id="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            placeholder="กรอกชื่อผู้ใช้ของคุณ"
            aria-invalid={Boolean(errors.username)}
            aria-describedby={errors.username ? "username-error" : undefined}
            className={inputClassName}
          />
        </div>
        {errors.username && (
          <p
            id="username-error"
            role="alert"
            className="mt-2 text-xs text-red-700"
          >
            {errors.username.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          รหัสผ่าน
        </label>
        <div className="relative">
          <LockKeyhole
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-4 size-4 text-slate-400"
          />
          <Input
            {...register("password")}
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="กรอกรหัสผ่านของคุณ"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={`${inputClassName} pr-14`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            aria-controls="password"
            aria-pressed={showPassword}
            className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p
            id="password-error"
            role="alert"
            className="mt-2 text-xs text-red-700"
          >
            {errors.password.message}
          </p>
        )}
      </div>

      {errors.root?.server?.message && (
        <p
          role="alert"
          className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errors.root.server.message}
        </p>
      )}
      <Button
        type="submit"
        disabled={isSubmitting}
        aria-busy={isSubmitting}
        className="h-12 w-full rounded-xl bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 focus-visible:ring-teal-600/30"
      >
        {isSubmitting ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}{" "}
        <ArrowRight aria-hidden="true" className="ml-2 size-4" />
      </Button>
      <noscript>
        <p className="text-sm text-amber-800">
          กรุณาเปิดใช้งาน JavaScript เพื่อใช้แบบฟอร์มเข้าสู่ระบบ
        </p>
      </noscript>
    </form>
  );
}
