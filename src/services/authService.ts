// src/services/authService.ts
import { apiClient } from "./apiClient";

const AUTH_BASE = "/api/auth";

/** ====== DTOs (theo BE của bạn) ====== */
export type SignInRequest = {
  email: string;
  password: string;
};

export type SignUpRequest = {
  fullName: string;
  email: string;
  password: string;
};

export type AuthResponse = {
  userId: number; // BE dùng Long -> FE dùng number
  email: string;
  fullName: string;
  token: string;
  role: string;
};

export type ForgotPasswordRequest = {
  email: string;
};

// Nếu cần type cho lỗi Map response (test-google hoặc lỗi khác)
export type ApiMapResponse = Record<string, any>;

export const authService = {
  /**
   * POST /api/auth/signin
   * body: { email, password }
   * resp: AuthResponse
   */
  async signIn(payload: SignInRequest) {
    const res = await apiClient.post<AuthResponse>(`${AUTH_BASE}/signin`, payload);
    return res.data;
  },

  /**
   * POST /api/auth/forgot-password
   * body: { email }
   * resp: string message
   */
  async forgotPassword(emailOrPayload: string | ForgotPasswordRequest) {
    const payload =
      typeof emailOrPayload === "string"
        ? { email: emailOrPayload }
        : emailOrPayload;

    const res = await apiClient.post<string>(`${AUTH_BASE}/forgot-password`, payload);
    return res.data;
  },
};

export default authService;
