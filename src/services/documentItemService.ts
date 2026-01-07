// src/services/documentItemService.ts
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

export type DocumentItemRequest = {
  listId: number;
  word: string;
  meaning: string;
  example?: string;
  vocabImage?: string;
};

export type DocumentItemResponse = {
  wordId: number;
  listId: number;
  word: string;
  meaning: string;
  example?: string;
  vocabImage?: string;
};

const ITEM_BASE = "/api/document-items";

export const documentItemService = {
  /**
   * GET /api/document-items
   */
  async getAllDocumentItems() {
    const res = await apiClient.get<DocumentItemResponse[]>(`${ITEM_BASE}`);
    return res.data;
  },

  /**
   * GET /api/document-items/{wordId}
   */
  async getDocumentItemById(wordId: number) {
    const res = await apiClient.get<DocumentItemResponse>(`${ITEM_BASE}/${wordId}`);
    return res.data;
  },

  /**
   * GET /api/document-items/list/{listId}
   */
  async getDocumentItemsByListId(listId: number) {
    const res = await apiClient.get<DocumentItemResponse[]>(
      `${ITEM_BASE}/list/${listId}`
    );
    return res.data;
  },

  /**
   * POST /api/document-items
   */
  async createDocumentItem(payload: DocumentItemRequest) {
    const res = await apiClient.post<DocumentItemResponse>(`${ITEM_BASE}`, payload);
    return res.data;
  },

  /**
   * PUT /api/document-items/{wordId}
   */
  async updateDocumentItem(wordId: number, payload: Partial<DocumentItemRequest>) {
    const res = await apiClient.put<DocumentItemResponse>(
      `${ITEM_BASE}/${wordId}`,
      payload
    );
    return res.data;
  },

  /**
   * DELETE /api/document-items/{wordId}
   */
  async deleteDocumentItem(wordId: number) {
    await apiClient.delete(`${ITEM_BASE}/${wordId}`);
    return true;
  },

  /**
   * DELETE /api/document-items/list/{listId}
   */
  async deleteDocumentItemsByListId(listId: number) {
    await apiClient.delete(`${ITEM_BASE}/list/${listId}`);
    return true;
  },

  /**
   * GET /api/document-items/list/{listId}/paged?keyword=&page=&size=
   * (Controller dùng PageableDefault(size=1), FE vẫn truyền size được)
   */
  async getByListPaged(listId: number, keyword = "", page = 0, size = 10) {
    const res = await apiClient.get<SpringPage<DocumentItemResponse>>(
      `${ITEM_BASE}/list/${listId}/paged`,
      { params: { keyword, page, size } }
    );
    return res.data;
  },
};

export default documentItemService;
