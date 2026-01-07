// src/services/documentListService.ts
import { apiClient } from "./apiClient";

/** Spring Page<T> */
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

export type DocumentListRequest = {
  userId: number;
  title: string;
  description: string;
  type: string;
  createdAt?: string; // LocalDateTime -> ISO string (optional)
  isPublic: number; // 0/1
  items?: any[]; // nếu bạn có DocumentItemRequest type riêng thì thay vào
};

export type DocumentListResponse = {
  listId: number;
  userId: number;
  fullName: string;
  avatarImage: string;
  title: string;
  description: string;
  type: string;
  createdAt: string; // LocalDateTime -> ISO string
  isPublic: number;
};

/** grouped endpoint trả về Map<String, List<DocumentListResponse>> */
export type GroupedDocumentListResponse = Record<string, DocumentListResponse[]>;

const LIST_BASE = "/api/document-lists";

export const documentListService = {
  /**
   * GET /api/document-lists/public?page=&size=
   */
  async getPublicLists(page = 0, size = 8) {
    const res = await apiClient.get<SpringPage<DocumentListResponse>>(
      `${LIST_BASE}/public`,
      { params: { page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/grouped
   * -> Map<type, List<DocumentListResponse>>
   */
  async getGroupedByType() {
    const res = await apiClient.get<GroupedDocumentListResponse>(
      `${LIST_BASE}/grouped`
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/type/{type}?isPublic=0
   */
  async getByTypeAndPublic(type: string, isPublic = 0) {
    const res = await apiClient.get<DocumentListResponse[]>(
      `${LIST_BASE}/type/${encodeURIComponent(type)}`,
      { params: { isPublic } }
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/user/{userId}
   */
  async getByUser(userId: number) {
    const res = await apiClient.get<DocumentListResponse[]>(
      `${LIST_BASE}/user/${userId}`
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/{id}
   */
  async getById(id: number) {
    const res = await apiClient.get<DocumentListResponse>(`${LIST_BASE}/${id}`);
    return res.data;
  },

  /**
   * POST /api/document-lists
   */
  async create(payload: Partial<DocumentListRequest>) {
    const res = await apiClient.post<DocumentListResponse>(`${LIST_BASE}`, payload);
    return res.data;
  },

  /**
   * PUT /api/document-lists/{id}
   */
  async update(id: number, payload: Partial<DocumentListRequest>) {
    const res = await apiClient.put<DocumentListResponse>(
      `${LIST_BASE}/${id}`,
      payload
    );
    return res.data;
  },

  /**
   * DELETE /api/document-lists/{id}
   */
  async delete(id: number) {
    await apiClient.delete(`${LIST_BASE}/${id}`);
    return true;
  },

  /**
   * GET /api/document-lists/public/paged?keyword=&page=&size=
   * Lưu ý: Controller dùng PageableDefault, FE vẫn truyền page/size được
   */
  async getPublicPaged(keyword = "", page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentListResponse>>(
      `${LIST_BASE}/public/paged`,
      { params: { keyword, page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/user/{userId}/paged?page=&size=
   */
  async getByUserPaged(userId: number, page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentListResponse>>(
      `${LIST_BASE}/user/${userId}/paged`,
      { params: { page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/search?keyword=&page=&size=
   */
  async searchPublicByTitleOrType(keyword: string, page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentListResponse>>(
      `${LIST_BASE}/search`,
      { params: { keyword, page, size } }
    );
    return res.data;
  },

  /**
   * PATCH /api/document-lists/{id}/visibility
   * Response: 204 No Content
   */
  async toggleVisibility(id: number) {
    await apiClient.patch(`${LIST_BASE}/${id}/visibility`);
    return true;
  },

  /**
   * GET /api/document-lists/favorited/{userId}
   */
  async getFavoritedByUser(userId: number) {
    const res = await apiClient.get<DocumentListResponse[]>(
      `${LIST_BASE}/favorited/${userId}`
    );
    return res.data;
  },

  /**
   * GET /api/document-lists/user/{userId}/unassigned
   */
  async getUnassignedByUser(userId: number) {
    const res = await apiClient.get<DocumentListResponse[]>(
      `${LIST_BASE}/user/${userId}/unassigned`
    );
    return res.data;
  },
};

export default documentListService;
