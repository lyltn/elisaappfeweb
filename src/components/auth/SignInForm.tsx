// src/components/auth/SignInForm.tsx
import React, { useState } from "react";
import { useNavigate } from "react-router";
import { EyeCloseIcon, EyeIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";
import authService, { SignInRequest } from "../../services/authService";

export default function SignInForm() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const emailTrim = email.trim();
    const passwordTrim = password.trim();

    if (!emailTrim || !passwordTrim) {
      setErrorMsg("Vui lòng nhập email và mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const payload: SignInRequest = { email: emailTrim, password: passwordTrim };
      const data = await authService.signIn(payload);

      // ✅ CHỈ CHO ADMIN
      if (data?.role !== "ADMIN") {
        setErrorMsg("Tài khoản không có quyền ADMIN. Không thể đăng nhập.");
        return;
      }

      // Lưu token + user
      localStorage.setItem("accessToken", data.token);
      localStorage.setItem(
        "authUser",
        JSON.stringify({
          userId: data.userId,
          email: data.email,
          fullName: data.fullName,
          role: data.role,
        })
      );

      setSuccessMsg("Đăng nhập thành công!");
      navigate("/home", { replace: true });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        "Đăng nhập thất bại. Vui lòng thử lại.";
      setErrorMsg(typeof msg === "string" ? msg : "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (loading) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const emailTrim = email.trim();
    if (!emailTrim) {
      setErrorMsg("Vui lòng nhập email trước khi bấm “Quên mật khẩu”.");
      return;
    }

    setLoading(true);
    try {
      const msg = await authService.forgotPassword(emailTrim);
      setSuccessMsg(
        typeof msg === "string" ? msg : "Đã gửi email đặt lại mật khẩu."
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message ||
        "Gửi yêu cầu quên mật khẩu thất bại.";
      setErrorMsg(
        typeof msg === "string" ? msg : "Gửi yêu cầu quên mật khẩu thất bại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      <div className="w-full max-w-md pt-10 mx-auto" />

      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Đăng nhập
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Vui lòng nhập email và mật khẩu để đăng nhập!
            </p>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-200">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSignIn}>
            <div className="space-y-6">
              <div>
                <Label>
                  Email <span className="text-error-500">*</span>
                </Label>
                <Input
                  placeholder="Nhập email (vd: info@gmail.com)"
                  value={email}
                  onChange={(e: any) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <Label>
                  Mật khẩu <span className="text-error-500">*</span>
                </Label>

                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(e: any) => setPassword(e.target.value)}
                  />

                  <span
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    role="button"
                    tabIndex={0}
                  >
                    {showPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                    )}
                  </span>
                </div>
              </div>

              <div>
                <Button className="w-full" size="sm" disabled={loading}>
                  {loading ? "Đang xử lý..." : "Đăng nhập"}
                </Button>
              </div>
            </div>
          </form>

          {/* ADMIN only đã check ở handleSignIn */}
        </div>
      </div>
    </div>
  );
}
