// src/services/documentReportService.ts
import { apiClient } from "./apiClient";

/**
 * Spring Page<T> (giống userService của bạn)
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

export type DocumentReportRequest = {
  userId: number; // BE Long
  listId: number; // BE Long
  reason: string;
};

export type DocumentReportResponse = {
  reportId: number; // BE Long
  userId: number;
  userName: string;
  fullName?: string;
  listId: number;
  listTitle?: string;
  reason: string;
  reportDate: string; // LocalDateTime -> string ISO
};

const REPORTS_BASE = "/api/document-reports";

export const documentReportService = {
  /**
   * GET /api/document-reports
   * Non-paginated: List<DocumentReportResponse>
   */
  async getAllReports() {
    const res = await apiClient.get<DocumentReportResponse[]>(`${REPORTS_BASE}`);
    return res.data;
  },

  /**
   * GET /api/document-reports/{id}
   */
  async getReportById(id: number) {
    const res = await apiClient.get<DocumentReportResponse>(`${REPORTS_BASE}/${id}`);
    return res.data;
  },

  /**
   * POST /api/document-reports
   */
  async createReport(payload: DocumentReportRequest) {
    const res = await apiClient.post<DocumentReportResponse>(`${REPORTS_BASE}`, payload);
    return res.data;
  },

  /**
   * DELETE /api/document-reports/{id}
   */
  async deleteReport(id: number) {
    await apiClient.delete(`${REPORTS_BASE}/${id}`);
    return true;
  },

  /**
   * GET /api/document-reports/user/{userId}
   * Non-paginated
   */
  async getReportsByUserId(userId: number) {
    const res = await apiClient.get<DocumentReportResponse[]>(
      `${REPORTS_BASE}/user/${userId}`
    );
    return res.data;
  },

  /**
   * GET /api/document-reports/document/{listId}
   * Non-paginated
   */
  async getReportsByListId(listId: number) {
    const res = await apiClient.get<DocumentReportResponse[]>(
      `${REPORTS_BASE}/document/${listId}`
    );
    return res.data;
  },

  /**
   * GET /api/document-reports/paged?page=&size=
   */
  async getPagedReports(page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentReportResponse>>(
      `${REPORTS_BASE}/paged`,
      { params: { page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/document-reports/user/{userId}/paged?page=&size=
   */
  async getPagedReportsByUser(userId: number, page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentReportResponse>>(
      `${REPORTS_BASE}/user/${userId}/paged`,
      { params: { page, size } }
    );
    return res.data;
  },

  /**
   * GET /api/document-reports/document/{listId}/paged?page=&size=
   */
  async getPagedReportsByDocument(listId: number, page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentReportResponse>>(
      `${REPORTS_BASE}/document/${listId}/paged`,
      { params: { page, size } }
    );
    return res.data;
  },
};

export default documentReportService;
