// src/pages/admin/DocumentReportManagement.tsx
import { useEffect, useMemo, useState } from "react";
import ComponentCard from "../../components/common/ComponentCard";

import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

import Badge from "../../components/ui/badge/Badge";

import documentReportService, {
  DocumentReportResponse,
  SpringPage as SpringPageReport,
} from "../../services/documentReportService";

import documentListService, {
  DocumentListResponse,
} from "../../services/documentListService";

import documentItemService, {
  DocumentItemResponse,
} from "../../services/documentItemService";

import userService, { UserResponse } from "../../services/userService";

type ActionLoading = {
  deleteId?: number; // delete only one report row
  deleteCascadeListId?: number; // delete reports + list + items (by listId)
  viewId?: number;
};

export default function DocumentReportManagement() {
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<ActionLoading>({});
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size] = useState(10);

  const [pageData, setPageData] =
    useState<SpringPageReport<DocumentReportResponse> | null>(null);

  const reports = useMemo(() => pageData?.content ?? [], [pageData]);

  // Map userId -> user info (email, fullName, userName,...)
  const [userMap, setUserMap] = useState<Record<number, UserResponse>>({});

  // View modal state
  const [openView, setOpenView] = useState(false);
  const [selectedReport, setSelectedReport] =
    useState<DocumentReportResponse | null>(null);

  const [listDetail, setListDetail] = useState<DocumentListResponse | null>(null);
  const [items, setItems] = useState<DocumentItemResponse[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);

  const confirmAction = (message: string) => window.confirm(message);

  const formatDateTime = (iso?: any) => {
    if (!iso) return "-";
    try {
      const d = new Date(iso);
      return d.toLocaleString();
    } catch {
      return String(iso);
    }
  };

  const reasonColor = (reason?: string) => {
    const r = (reason || "").toLowerCase();
    if (r.includes("spam") || r.includes("lừa") || r.includes("scam"))
      return "error";
    if (r.includes("vi phạm") || r.includes("bản quyền")) return "warning";
    return "info";
  };

  // Fetch user infos (email) for reports
  const hydrateUsers = async (list: DocumentReportResponse[]) => {
    const ids = Array.from(new Set(list.map((x) => x.userId).filter(Boolean))) as number[];
    const missing = ids.filter((id) => !userMap[id]);

    if (missing.length === 0) return;

    try {
      const res = await Promise.all(
        missing.map(async (id) => {
          try {
            const u = await userService.getUserById(id);
            return { id, user: u };
          } catch {
            return { id, user: null as any };
          }
        })
      );

      setUserMap((prev) => {
        const next = { ...prev };
        for (const it of res) {
          if (it.user) next[it.id] = it.user;
        }
        return next;
      });
    } catch {
      // ignore
    }
  };

  const fetchData = async (p = page) => {
    try {
      setLoading(true);
      setError(null);

      const data = await documentReportService.getPagedReports(p, size);

      // hydrate email users
      await hydrateUsers(data.content);

      // client filter by keyword: reason / listTitle / email / fullName / userName
      if (keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        const filtered = data.content.filter((r) => {
          const u = userMap[r.userId] as any;
          const s = `${r.reason ?? ""} ${r.listTitle ?? ""} ${r.userName ?? ""} ${
            r.fullName ?? ""
          } ${u?.email ?? ""} ${u?.fullName ?? ""} ${u?.userName ?? ""}`.toLowerCase();
          return s.includes(kw);
        });
        setPageData({ ...data, content: filtered });
      } else {
        setPageData(data);
      }
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Không thể tải danh sách báo cáo.");
    } finally {
      setLoading(false);
    }
  };

  // prevent background scroll when modal open
  useEffect(() => {
    if (openView) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [openView]);

  useEffect(() => {
    fetchData(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pageData) fetchData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const onSearch = async () => {
    setPage(0);
    await fetchData(0);
  };

  const onClearSearch = async () => {
    setKeyword("");
    setPage(0);
    await fetchData(0);
  };

  const openReportDetail = async (r: DocumentReportResponse) => {
    try {
      setActionLoading((prev) => ({ ...prev, viewId: r.reportId }));
      setSelectedReport(r);
      setOpenView(true);

      setItems([]);
      setListDetail(null);
      setItemsLoading(true);

      // ensure user exists
      if (r.userId && !userMap[r.userId]) {
        try {
          const u = await userService.getUserById(r.userId);
          setUserMap((prev) => ({ ...prev, [r.userId]: u }));
        } catch {
          // ignore
        }
      }

      const [list, listItems] = await Promise.all([
        documentListService.getById(r.listId),
        documentItemService.getDocumentItemsByListId(r.listId),
      ]);

      setListDetail(list);
      setItems(listItems);
    } catch (e: any) {
      alert(
        e?.response?.data?.message || e?.message || "Không thể tải chi tiết tài liệu."
      );
      setOpenView(false);
    } finally {
      setItemsLoading(false);
      setActionLoading((prev) => ({ ...prev, viewId: undefined }));
    }
  };

  // ✅ 1) Delete ONLY the report row
  const handleDeleteReportOnly = async (reportId: number) => {
    if (!confirmAction("Xoá report này? Hành động không thể khôi phục.")) return;

    try {
      setActionLoading((prev) => ({ ...prev, deleteId: reportId }));
      await documentReportService.deleteReport(reportId);

      const afterCount = (pageData?.numberOfElements ?? 1) - 1;
      const nextPage = afterCount <= 0 && page > 0 ? page - 1 : page;

      setPage(nextPage);
      await fetchData(nextPage);

      if (selectedReport?.reportId === reportId) {
        setOpenView(false);
        setSelectedReport(null);
        setListDetail(null);
        setItems([]);
      }
    } catch (e: any) {
      alert(e?.response?.data?.message || e?.message || "Xoá report thất bại.");
    } finally {
      setActionLoading((prev) => ({ ...prev, deleteId: undefined }));
    }
  };

  // ✅ 2) Delete WHOLE document by listId: reports + list + items
  const handleDeleteCascadeByListId = async (listId: number) => {
    const ok = confirmAction(
      "Xoá TOÀN BỘ tài liệu này? Hành động KHÔNG thể khôi phục."
    );
    if (!ok) return;

    try {
      setActionLoading((prev) => ({ ...prev, deleteCascadeListId: listId }));

      // 1) delete all reports of this document
      const reportsOfDoc = await documentReportService.getReportsByListId(listId);
      await Promise.all(
        (reportsOfDoc ?? []).map((rp) => documentReportService.deleteReport(rp.reportId))
      );

      // 2) delete all items of the list
      await documentItemService.deleteDocumentItemsByListId(listId);

      // 3) delete the list
      await documentListService.delete(listId);

      // close modal if current modal is on this list
      if (selectedReport?.listId === listId) {
        setOpenView(false);
        setSelectedReport(null);
        setListDetail(null);
        setItems([]);
      }

      setPage(0);
      await fetchData(0);

      alert("Đã xoá toàn bộ tài liệu.");
    } catch (e: any) {
      alert(e?.response?.data?.message || e?.message || "Xoá toàn bộ tài liệu thất bại.");
    } finally {
      setActionLoading((prev) => ({ ...prev, deleteCascadeListId: undefined }));
    }
  };

  return (
    <>
      <div className="space-y-6">
        <ComponentCard title="Quản lý báo cáo tài liệu">
          {/* Toolbar */}
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo lý do / tiêu đề / email..."
                className="w-full md:w-[380px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/90"
              />
              <button
                onClick={onSearch}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                disabled={loading}
              >
                Tìm
              </button>
              <button
                onClick={onClearSearch}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
                disabled={loading}
              >
                Xoá lọc
              </button>
            </div>

            <button
              onClick={() => fetchData(page)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
            <div className="max-w-full overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                  <TableRow>
                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Report
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Email
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Document
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Reason
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Date
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400"
                    >
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                  {loading ? (
                    <TableRow>
                      <TableCell className="px-5 py-6 text-center text-sm text-gray-500" colSpan={6}>
                        Đang tải dữ liệu...
                      </TableCell>
                    </TableRow>
                  ) : reports.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-5 py-6 text-center text-sm text-gray-500" colSpan={6}>
                        Không có dữ liệu.
                      </TableCell>
                    </TableRow>
                  ) : (
                    reports.map((r) => {
                      const u = userMap[r.userId];
                      const email = u?.email ?? "-";

                      const deletingReport = actionLoading.deleteId === r.reportId;
                      const deletingCascade = actionLoading.deleteCascadeListId === r.listId;

                      return (
                        <TableRow key={r.reportId}>
                          <TableCell className="px-5 py-4 sm:px-6 text-start">
                            <div>
                              <span className="block text-theme-sm font-medium text-gray-800 dark:text-white/90">
                                Report #{r.reportId}
                              </span>
                              <span className="block text-theme-xs text-gray-500 dark:text-gray-400">
                                userId: {r.userId} • listId: {r.listId}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-900 dark:text-white/90">
                            {email}
                          </TableCell>

                          <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                            <span className="text-gray-800 dark:text-white/90">
                              {r.listTitle || `Document #${r.listId}`}
                            </span>
                          </TableCell>

                          <TableCell className="px-4 py-3 text-start">
                            <Badge size="sm" color={reasonColor(r.reason)}>
                              {r.reason || "N/A"}
                            </Badge>
                          </TableCell>

                          <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                            {formatDateTime(r.reportDate)}
                          </TableCell>

                          <TableCell className="px-4 py-3 text-start">
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => openReportDetail(r)}
                                disabled={actionLoading.viewId === r.reportId || deletingReport || deletingCascade}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
                                title="Xem tài liệu và danh sách item"
                              >
                                {actionLoading.viewId === r.reportId ? "Đang mở..." : "Xem"}
                              </button>

                              {/* ✅ Delete only 1 report row */}
                              <button
                                onClick={() => handleDeleteReportOnly(r.reportId)}
                                disabled={deletingReport || deletingCascade}
                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10 disabled:opacity-60"
                                title="Xoá report này (chỉ xoá 1 hàng report)"
                              >
                                {deletingReport ? "Đang xoá..." : "Xoá report"}
                              </button>

                              {/* ✅ Delete full document: reports + list + items */}
                              <button
                                onClick={() => handleDeleteCascadeByListId(r.listId)}
                                disabled={deletingCascade || deletingReport}
                                className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 disabled:opacity-60"
                                title="Xoá toàn bộ tài liệu"
                              >
                                {deletingCascade ? "Đang xoá tài liệu..." : "Xoá tài liệu"}
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Tổng: <span className="font-medium">{pageData?.totalElements ?? 0}</span>{" "}
              reports
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={loading || (pageData?.first ?? page === 0)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
              >
                Prev
              </button>

              <span className="text-sm text-gray-600 dark:text-gray-300">
                Page <b>{(pageData?.number ?? page) + 1}</b> /{" "}
                <b>{pageData?.totalPages ?? 1}</b>
              </span>

              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={loading || (pageData ? pageData.last : true)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
              >
                Next
              </button>
            </div>
          </div>
        </ComponentCard>
      </div>

      {/* ✅ Modal xem chi tiết */}
      {openView && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center px-4 pt-24">
          <div
            className="absolute inset-0 bg-black/30 backdrop-sm"
            onClick={() => setOpenView(false)}
          />

          <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-gray-dark max-h-[calc(100vh-7rem)] flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-white/[0.06]">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                  Chi tiết báo cáo #{selectedReport?.reportId}
                </h3>

                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {(() => {
                    const u = selectedReport?.userId ? userMap[selectedReport.userId] : undefined;
                    const email = u?.email ?? "-";
                    const name =
                      u?.fullName ??
                      selectedReport?.fullName ??
                      selectedReport?.userName ??
                      "-";
                    return (
                      <>
                        <span className="text-gray-700 dark:text-gray-200">{name}</span>
                        {" • "}
                        <span className="text-gray-900 dark:text-white/90">{email}</span>
                        {" • "}
                        <span>{formatDateTime(selectedReport?.reportDate)}</span>
                      </>
                    );
                  })()}
                </div>
              </div>

              <button
                onClick={() => setOpenView(false)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
              >
                Đóng
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-gray-200 p-4 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-800 dark:text-white/90">
                      Document List
                    </h4>
                    <Badge size="sm" color="info">
                      listId: {selectedReport?.listId}
                    </Badge>
                  </div>

                  {itemsLoading ? (
                    <div className="mt-3 text-sm text-gray-500">Đang tải...</div>
                  ) : !listDetail ? (
                    <div className="mt-3 text-sm text-gray-500">Không có dữ liệu.</div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <div className="text-sm">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          Title:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {listDetail.title}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          Type:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {listDetail.type}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          Description:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {listDetail.description || "-"}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          Author:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {listDetail.fullName || "-"}
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium text-gray-700 dark:text-gray-200">
                          Created:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-300">
                          {formatDateTime(listDetail.createdAt)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-white/[0.03] dark:text-gray-200">
                    <div className="mb-1 font-medium">Reason</div>
                    <div className="text-gray-600 dark:text-gray-300">
                      {selectedReport?.reason || "-"}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 p-4 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-800 dark:text-white/90">
                      Items ({items.length})
                    </h4>
                    <Badge size="sm" color="success">
                      OK
                    </Badge>
                  </div>

                  {itemsLoading ? (
                    <div className="mt-3 text-sm text-gray-500">Đang tải...</div>
                  ) : items.length === 0 ? (
                    <div className="mt-3 text-sm text-gray-500">Không có item.</div>
                  ) : (
                    <div className="mt-3 overflow-x-auto rounded-lg border border-gray-100 dark:border-white/[0.06]">
                      <table className="w-full text-sm">
                        <thead className="bg-white dark:bg-gray-dark">
                          <tr className="border-b border-gray-100 dark:border-white/[0.06]">
                            <th className="px-3 py-2 text-left font-medium text-gray-500">
                              Word
                            </th>
                            <th className="px-3 py-2 text-left font-medium text-gray-500">
                              Meaning
                            </th>
                            <th className="px-3 py-2 text-left font-medium text-gray-500">
                              Example
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                          {items.map((it) => (
                            <tr key={it.wordId} className="align-top">
                              <td className="px-3 py-2 font-medium text-gray-800 dark:text-white/90">
                                {it.word}
                              </td>
                              <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                                {it.meaning}
                              </td>
                              <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                                {it.example || "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-5 py-4 dark:border-white/[0.06]">
              <button
                onClick={() => setOpenView(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
              >
                Đóng
              </button>

              {selectedReport?.reportId ? (
                <>
                  {/* ✅ delete only report from modal */}
                  <button
                    onClick={() => handleDeleteReportOnly(selectedReport.reportId)}
                    disabled={actionLoading.deleteId === selectedReport.reportId}
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10 disabled:opacity-60"
                  >
                    {actionLoading.deleteId === selectedReport.reportId
                      ? "Đang xoá..."
                      : "Xoá report"}
                  </button>

                  {/* ✅ delete full document from modal */}
                  <button
                    onClick={() => handleDeleteCascadeByListId(selectedReport.listId)}
                    disabled={actionLoading.deleteCascadeListId === selectedReport.listId}
                    className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/20 disabled:opacity-60"
                  >
                    {actionLoading.deleteCascadeListId === selectedReport.listId
                      ? "Đang xoá tài liệu..."
                      : "Xoá tài liệu"}
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
