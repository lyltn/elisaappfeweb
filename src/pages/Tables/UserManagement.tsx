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

import userService, { UserResponse, SpringPage } from "../../services/userService";

type ActionLoading = {
  freezeId?: number;
  unfreezeId?: number;
};

export default function UserManagement() {
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<ActionLoading>({});
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [size] = useState(5);

  const [pageData, setPageData] = useState<SpringPage<UserResponse> | null>(null);

  const users = useMemo(() => pageData?.content ?? [], [pageData]);

  const fetchData = async (p = page) => {
    try {
      setLoading(true);
      setError(null);

      const data = keyword.trim()
        ? await userService.searchLearners(keyword.trim(), p, size)
        : await userService.getAllLearners(p, size);

      setPageData(data);
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Không thể tải danh sách user.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Khi đổi page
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

  const confirmAction = (message: string) => window.confirm(message);

  const handleFreeze = async (userId: number) => {
    if (!confirmAction("Bạn chắc chắn muốn đóng băng tài khoản này?")) return;

    try {
      setActionLoading((prev) => ({ ...prev, freezeId: userId }));
      await userService.freezeUser(userId);
      await fetchData(page);
    } catch (e: any) {
      alert(e?.response?.data?.message || e?.message || "Đóng băng thất bại.");
    } finally {
      setActionLoading((prev) => ({ ...prev, freezeId: undefined }));
    }
  };

  const handleUnfreeze = async (userId: number) => {
    if (!confirmAction("Bạn chắc chắn muốn mở băng tài khoản này?")) return;

    try {
      setActionLoading((prev) => ({ ...prev, unfreezeId: userId }));
      await userService.unfreezeUser(userId);
      await fetchData(page);
    } catch (e: any) {
      alert(e?.response?.data?.message || e?.message || "Mở băng thất bại.");
    } finally {
      setActionLoading((prev) => ({ ...prev, unfreezeId: undefined }));
    }
  };

  const statusLabel = (userStatus: number) => (userStatus === 1 ? "Active" : "Frozen");
  const statusColor = (userStatus: number) => (userStatus === 1 ? "success" : "error");

  return (
    <>
      <div className="space-y-6">
        <ComponentCard title="Quản lý tài khoản người dùng">
          {/* Toolbar */}
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo tên / email / username..."
                className="w-full md:w-[360px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/90"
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
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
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
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                    >
                      User
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                    >
                      Email
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                    >
                      Username
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                    >
                      Role
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                    >
                      Status
                    </TableCell>

                    <TableCell
                      isHeader
                      className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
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
                  ) : users.length === 0 ? (
                    <TableRow>
                      <TableCell className="px-5 py-6 text-center text-sm text-gray-500" colSpan={6}>
                        Không có dữ liệu.
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((u) => (
                      <TableRow key={u.userId}>
                        <TableCell className="px-5 py-4 sm:px-6 text-start">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 overflow-hidden rounded-full border border-gray-200 dark:border-white/[0.08]">
                              <img
                                width={40}
                                height={40}
                                src={u.avatarImage || "/images/user/user-17.jpg"}
                                alt={u.fullName}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div>
                              <span className="block text-theme-sm font-medium text-gray-800 dark:text-white/90">
                                {u.fullName || "(No name)"}
                              </span>
                              <span className="block text-theme-xs text-gray-500 dark:text-gray-400">
                                ID: {u.userId}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                          {u.email}
                        </TableCell>

                        <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                          {u.userName}
                        </TableCell>

                        <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                          {u.role}
                        </TableCell>

                        <TableCell className="px-4 py-3 text-start text-theme-sm text-gray-500 dark:text-gray-400">
                          <Badge size="sm" color={statusColor(u.userStatus)}>
                            {statusLabel(u.userStatus)}
                          </Badge>
                        </TableCell>

                        <TableCell className="px-4 py-3 text-start">
                          <div className="flex flex-wrap gap-2">
                            {u.userStatus === 1 ? (
                              <button
                                onClick={() => handleFreeze(u.userId)}
                                disabled={actionLoading.freezeId === u.userId}
                                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
                              >
                                {actionLoading.freezeId === u.userId
                                  ? "Đang đóng băng..."
                                  : "Đóng băng"}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUnfreeze(u.userId)}
                                disabled={actionLoading.unfreezeId === u.userId}
                                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
                              >
                                {actionLoading.unfreezeId === u.userId
                                  ? "Đang mở băng..."
                                  : "Mở băng"}
                              </button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Tổng: <span className="font-medium">{pageData?.totalElements ?? 0}</span> users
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
    </>
  );
}
