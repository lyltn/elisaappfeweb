// src/services/userService.ts
import { apiClient } from "./apiClient";

/**
 * Vì BE trả về Spring Page<UserResponse> cho /learners, /learners/search
 * -> FE khai báo đúng cấu trúc Page.
 */
export type SpringPage<T> = {
  content: T[];
  pageable?: any;
  totalPages: number;
  totalElements: number;
  last: boolean;
  size: number;
  number: number; // current page index
  sort?: any;
  numberOfElements: number;
  first: boolean;
  empty: boolean;
};

export type UserRequest = {
  fullName: string;
  email: string;
  password: string;
  gender: string;
  dateOfBirth: string; // LocalDate -> "YYYY-MM-DD"
  avatarImage: string;
  joinDate: string; // LocalDate -> "YYYY-MM-DD"
  role: string;
  userStatus: number;
  userName: string;
};

export type UserResponse = {
  userId: number;
  fullName: string;
  email: string;
  gender: string;
  dateOfBirth: string; // "YYYY-MM-DD"
  avatarImage: string;
  joinDate: string; // "YYYY-MM-DD"
  role: string;
  userStatus: number;
  userName: string;
};

export type EnglishUserProfileRequest = {
  userId: number; // bạn đang update-profile không có path id, thường sẽ dùng userId trong body
  fullName?: string;
  gender?: string;
  dateOfBirth?: string;
  userName?: string;
  avatarImage?: string;
  // Nếu DTO của bạn có thêm field nào thì add vào đây
};

export type ChangePasswordRequest = {
  email: string;
  oldPassword: string;
  newPassword: string;
};

// Các response dạng Map<String,Object> từ freeze/unfreeze/bulk-freeze/status
export type ApiMapResponse = Record<string, any>;

const USERS_BASE = "/api/users";

export const userService = {
  /**
   * GET /api/users/learners?page=&size=
   */
  async getAllLearners(page = 0, size = 5) {
    const res = await apiClient.get<SpringPage<UserResponse>>(
      `${USERS_BASE}/learners`,
      { params: { page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/users/learners/search?keyword=&page=&size=
   */
  async searchLearners(keyword: string, page = 0, size = 5) {
    const res = await apiClient.get<SpringPage<UserResponse>>(
      `${USERS_BASE}/learners/search`,
      { params: { keyword, page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/users/{id}
   */
  async getUserById(id: number) {
    const res = await apiClient.get<UserResponse>(`${USERS_BASE}/${id}`);
    return res.data;
  },

  /**
   * POST /api/users
   */
  async createUser(payload: Partial<UserRequest>) {
    // BE yêu cầu UserRequest đầy đủ, nhưng FE có thể gửi Partial khi form chưa có đủ field.
    const res = await apiClient.post<UserResponse>(`${USERS_BASE}`, payload);
    return res.data;
  },

  /**
   * PUT /api/users/{id}
   */
  async updateUser(id: number, payload: Partial<UserRequest>) {
    const res = await apiClient.put<UserResponse>(`${USERS_BASE}/${id}`, payload);
    return res.data;
  },

  /**
   * PUT /api/users/update-profile
   */
  async updateUserProfile(payload: EnglishUserProfileRequest) {
    const res = await apiClient.put<UserResponse>(
      `${USERS_BASE}/update-profile`,
      payload
    );
    return res.data;
  },

  /**
   * POST /api/users/update-avatar/{id}
   * multipart/form-data, key = "file"
   */
  async updateAvatarUser(id: number, file: File) {
    const form = new FormData();
    form.append("file", file);

    const res = await apiClient.post<UserResponse>(
      `${USERS_BASE}/update-avatar/${id}`,
      form,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return res.data;
  },

  /**
   * DELETE /api/users/{id}
   */
  async deleteUser(id: number) {
    await apiClient.delete(`${USERS_BASE}/${id}`);
    return true;
  },

  /**
   * POST /api/users/{id}/freeze
   */
  async freezeUser(id: number) {
    const res = await apiClient.post<ApiMapResponse>(`${USERS_BASE}/${id}/freeze`);
    return res.data;
  },

  /**
   * POST /api/users/{id}/unfreeze
   */
  async unfreezeUser(id: number) {
    const res = await apiClient.post<ApiMapResponse>(
      `${USERS_BASE}/${id}/unfreeze`
    );
    return res.data;
  },

  /**
   * GET /api/users/{id}/status
   */
  async getUserStatus(id: number) {
    const res = await apiClient.get<ApiMapResponse>(`${USERS_BASE}/${id}/status`);
    return res.data;
  },

  /**
   * POST /api/users/bulk-freeze
   * body: { userIds: number[] }
   */
  async bulkFreezeUsers(userIds: number[]) {
    const res = await apiClient.post<ApiMapResponse>(
      `${USERS_BASE}/bulk-freeze`,
      { userIds }
    );
    return res.data;
  },

  /**
   * GET /api/users/email/{email}
   */
  async getUserByEmail(email: string) {
    const res = await apiClient.get<UserResponse>(`${USERS_BASE}/email/${email}`);
    return res.data;
  },

  /**
   * POST /api/users/change-password
   */
  async changePassword(payload: ChangePasswordRequest) {
    // BE trả string "Đổi mật khẩu thành công" hoặc message lỗi
    const res = await apiClient.post<string>(`${USERS_BASE}/change-password`, payload);
    return res.data;
  },

  /**
   * GET /api/users/admin/test
   */
  async testAdminEndpoint() {
    const res = await apiClient.get<ApiMapResponse>(`${USERS_BASE}/admin/test`);
    return res.data;
  },
};

export default userService;
