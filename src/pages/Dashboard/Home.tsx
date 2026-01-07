// src/pages/Dashboard/Home.tsx
import { useEffect, useMemo, useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import ComponentCard from "../../components/common/ComponentCard";
import Badge from "../../components/ui/badge/Badge";

import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

import userService, { UserResponse, SpringPage as UserPage } from "../../services/userService";
import documentReportService, { DocumentReportResponse } from "../../services/documentReportService";
import documentListService from "../../services/documentListService";

type KPI = {
  tongNguoiDung: number;
  dangHoatDong: number;
  biDongBang: number;

  tongTaiLieuCongKhai: number;

  tongBaoCao: number;
  soTaiLieuBiBaoCao: number;
  soNguoiBaoCao: number;
};

type UserMap = Record<number, UserResponse>;
type DocTitleMap = Record<number, string>;

function safeDate(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

function dinhDangNgayGio(iso?: string) {
  const d = safeDate(iso);
  if (!d) return "-";
  return d.toLocaleString();
}

function yyyyMmDd(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function mauLyDo(reason?: string) {
  const r = (reason || "").toLowerCase();
  if (r.includes("spam") || r.includes("lừa") || r.includes("scam")) return "error";
  if (r.includes("vi phạm") || r.includes("bản quyền")) return "warning";
  return "info";
}

async function fetchAllLearnersSafe(limit = 2000) {
  const size = 200;
  let page = 0;
  let acc: UserResponse[] = [];
  while (true) {
    const res = await userService.getAllLearners(page, size);
    acc = acc.concat(res.content);
    if (res.last || acc.length >= limit) break;
    page += 1;
  }
  return acc.slice(0, limit);
}

async function fetchAllReportsSafe(limit = 5000) {
  const size = 200;
  let page = 0;
  let acc: DocumentReportResponse[] = [];
  while (true) {
    const res = await documentReportService.getPagedReports(page, size);
    acc = acc.concat(res.content);
    if (res.last || acc.length >= limit) break;
    page += 1;
  }
  return acc.slice(0, limit);
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const [kpi, setKpi] = useState<KPI>({
    tongNguoiDung: 0,
    dangHoatDong: 0,
    biDongBang: 0,
    tongTaiLieuCongKhai: 0,
    tongBaoCao: 0,
    soTaiLieuBiBaoCao: 0,
    soNguoiBaoCao: 0,
  });

  const [reports, setReports] = useState<DocumentReportResponse[]>([]);
  const [userMap, setUserMap] = useState<UserMap>({});
  const [docTitleMap, setDocTitleMap] = useState<DocTitleMap>({});

  // ====== SẮP XẾP / TRÍCH XUẤT ======
  const reportsSorted = useMemo(() => {
    return [...reports].sort((a, b) => {
      const da = safeDate(a.reportDate)?.getTime() ?? 0;
      const db = safeDate(b.reportDate)?.getTime() ?? 0;
      return db - da;
    });
  }, [reports]);

  const baoCaoGanNhat = useMemo(() => reportsSorted.slice(0, 10), [reportsSorted]);

  const baoCaoTheoNgay14 = useMemo(() => {
    const homNay = startOfDay(new Date());
    const tuNgay = addDays(homNay, -13);
    const buckets: Record<string, number> = {};

    for (let i = 0; i < 14; i++) {
      buckets[yyyyMmDd(addDays(tuNgay, i))] = 0;
    }

    for (const r of reports) {
      const d = safeDate(r.reportDate);
      if (!d) continue;
      const dayKey = yyyyMmDd(startOfDay(d));
      if (dayKey in buckets) buckets[dayKey] += 1;
    }

    const rows = Object.entries(buckets).map(([date, count]) => ({ date, count }));
    const max = Math.max(1, ...rows.map((x) => x.count));
    return { rows, max };
  }, [reports]);

  const topTaiLieuBiBaoCao = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of reports) map.set(r.listId, (map.get(r.listId) ?? 0) + 1);

    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([listId, count]) => ({
        listId,
        count,
        title: docTitleMap[listId] || `Tài liệu #${listId}`,
      }));
  }, [reports, docTitleMap]);

  const topNguoiBaoCao = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of reports) map.set(r.userId, (map.get(r.userId) ?? 0) + 1);

    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([userId, count]) => {
        const u = userMap[userId];
        return {
          userId,
          count,
          email: u?.email || "-",
          ten: u?.fullName || fallbackName(reports, userId),
        };
      });

    function fallbackName(arr: DocumentReportResponse[], userId: number) {
      const found = arr.find((x) => x.userId === userId);
      return found?.fullName || found?.userName || `Người dùng #${userId}`;
    }
  }, [reports, userMap]);

  const topLyDo = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      const key = (r.reason || "Không rõ").trim() || "Không rõ";
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([reason, count]) => ({ reason, count }));
  }, [reports]);

  const tyLeHoatDong = useMemo(() => {
    if (!kpi.tongNguoiDung) return 0;
    return Math.round((kpi.dangHoatDong / kpi.tongNguoiDung) * 100);
  }, [kpi.tongNguoiDung, kpi.dangHoatDong]);

  // ====== HYDRATE (LẤY EMAIL/TÊN + TIÊU ĐỀ TÀI LIỆU) ======
  const hydrateUsersByIds = async (ids: number[]) => {
    const unique = Array.from(new Set(ids)).filter(Boolean);
    const missing = unique.filter((id) => !userMap[id]);
    if (missing.length === 0) return;

    const results = await Promise.all(
      missing.map(async (id) => {
        try {
          const u = await userService.getUserById(id);
          return u;
        } catch {
          return null;
        }
      })
    );

    setUserMap((prev) => {
      const next = { ...prev };
      for (const u of results) if (u) next[u.userId] = u;
      return next;
    });
  };

  const hydrateDocTitlesByIds = async (listIds: number[]) => {
    const unique = Array.from(new Set(listIds)).filter(Boolean);
    const missing = unique.filter((id) => !docTitleMap[id]);
    if (missing.length === 0) return;

    const chunk = (arr: number[], n: number) =>
      Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

    const chunks = chunk(missing, 8);
    const collected: Record<number, string> = {};

    for (const part of chunks) {
      const res = await Promise.all(
        part.map(async (id) => {
          try {
            const doc = await documentListService.getById(id);
            return { id, title: doc.title };
          } catch {
            return { id, title: `Tài liệu #${id}` };
          }
        })
      );
      for (const it of res) collected[it.id] = it.title;
    }

    setDocTitleMap((prev) => ({ ...prev, ...collected }));
  };

  // ====== LOAD DASHBOARD ======
  const taiDashboard = async () => {
    try {
      setLoading(true);
      setLoi(null);

      // 1) Tổng users nhanh
      const uPage: UserPage<UserResponse> = await userService.getAllLearners(0, 1);
      const tongNguoiDung = uPage.totalElements ?? 0;

      // 2) Lấy danh sách users để tính active/frozen (giới hạn an toàn)
      const allUsers = await fetchAllLearnersSafe(2000);
      const dangHoatDong = allUsers.filter((u) => u.userStatus === 1).length;
      const biDongBang = allUsers.filter((u) => u.userStatus !== 1).length;

      setUserMap((prev) => {
        const next = { ...prev };
        for (const u of allUsers) next[u.userId] = u;
        return next;
      });

      // 3) Tổng tài liệu public (chỉ lấy totalElements)
      const docPage = await documentListService.getPublicPaged("", 0, 1);
      const tongTaiLieuCongKhai = docPage.totalElements ?? 0;

      // 4) Tổng báo cáo + lấy report để thống kê
      const rPage = await documentReportService.getPagedReports(0, 1);
      const tongBaoCao = rPage.totalElements ?? 0;

      const allReports = await fetchAllReportsSafe(5000);
      setReports(allReports);

      const soTaiLieuBiBaoCao = new Set(allReports.map((x) => x.listId)).size;
      const soNguoiBaoCao = new Set(allReports.map((x) => x.userId)).size;

      // hydrate email + tiêu đề tài liệu
      await Promise.all([
        hydrateUsersByIds(allReports.map((x) => x.userId)),
        hydrateDocTitlesByIds(allReports.map((x) => x.listId)),
      ]);

      setKpi({
        tongNguoiDung: tongNguoiDung || allUsers.length,
        dangHoatDong,
        biDongBang,
        tongTaiLieuCongKhai,
        tongBaoCao: tongBaoCao || allReports.length,
        soTaiLieuBiBaoCao,
        soNguoiBaoCao,
      });
    } catch (e: any) {
      console.error(e);
      setLoi(e?.message || "Không thể tải trang tổng quan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    taiDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageBreadcrumb pageTitle="Tổng quan" />

      <div className="space-y-6">
        {loi && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {loi}
          </div>
        )}

        {/* Thẻ thống kê */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Tổng người dùng (Learner)</div>
              <Badge size="sm" color="info">
                {loading ? "..." : `${tyLeHoatDong}% đang hoạt động`}
              </Badge>
            </div>
            <div className="mt-3 text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading ? "..." : kpi.tongNguoiDung}
            </div>
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Đang hoạt động:{" "}
              <span className="font-medium text-gray-900 dark:text-white/90">
                {loading ? "..." : kpi.dangHoatDong}
              </span>{" "}
              • Đóng băng:{" "}
              <span className="font-medium text-gray-900 dark:text-white/90">
                {loading ? "..." : kpi.biDongBang}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Tổng tài liệu công khai</div>
              <Badge size="sm" color="success">Công khai</Badge>
            </div>
            <div className="mt-3 text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading ? "..." : kpi.tongTaiLieuCongKhai}
            </div>
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Lấy theo /document-lists/public/paged
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Tổng số báo cáo</div>
              <Badge size="sm" color={kpi.tongBaoCao > 0 ? "warning" : "success"}>
                {kpi.tongBaoCao > 0 ? "Cần xem xét" : "Ổn"}
              </Badge>
            </div>
            <div className="mt-3 text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading ? "..." : kpi.tongBaoCao}
            </div>
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Số tài liệu bị báo cáo:{" "}
              <span className="font-medium text-gray-900 dark:text-white/90">
                {loading ? "..." : kpi.soTaiLieuBiBaoCao}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Số người đã báo cáo</div>
              <Badge size="sm" color="info">Người dùng</Badge>
            </div>
            <div className="mt-3 text-2xl font-bold text-gray-800 dark:text-white/90">
              {loading ? "..." : kpi.soNguoiBaoCao}
            </div>
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Số user báo cáo ít nhất 1 lần
            </div>
          </div>
        </div>

        {/* Báo cáo theo ngày + Top lý do */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ComponentCard title="Báo cáo theo ngày (14 ngày gần nhất)">
            <div className="space-y-2">
              {baoCaoTheoNgay14.rows.map((r) => {
                const pct = Math.round((r.count / baoCaoTheoNgay14.max) * 100);
                return (
                  <div key={r.date} className="flex items-center gap-3">
                    <div className="w-[110px] text-xs text-gray-500 dark:text-gray-400">
                      {r.date}
                    </div>
                    <div className="relative h-2 w-full rounded-sm bg-gray-200 dark:bg-gray-800">
                      <div
                        className="absolute left-0 top-0 h-full rounded-sm bg-brand-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="w-[40px] text-right text-xs font-medium text-gray-900 dark:text-white/90">
                      {r.count}
                    </div>
                  </div>
                );
              })}
            </div>
          </ComponentCard>

          <ComponentCard title="Top lý do bị báo cáo">
            {topLyDo.length === 0 ? (
              <div className="text-sm text-gray-500 dark:text-gray-400">Chưa có dữ liệu.</div>
            ) : (
              <div className="space-y-3">
                {topLyDo.map((x) => (
                  <div key={x.reason} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Badge size="sm" color={mauLyDo(x.reason)}>
                        {x.reason}
                      </Badge>
                    </div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white/90">
                      {x.count}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ComponentCard>
        </div>

        {/* Top tài liệu + Top người báo cáo */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ComponentCard title="Top tài liệu bị báo cáo nhiều nhất">
            <div className="max-w-full overflow-x-auto">
              <Table>
                <TableHeader className="border-y border-gray-100 dark:border-gray-800">
                  <TableRow>
                    <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                      Tài liệu
                    </TableCell>
                    <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                      Số báo cáo
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {topTaiLieuBiBaoCao.map((d) => (
                    <TableRow key={d.listId}>
                      <TableCell className="py-3">
                        <div className="font-medium text-gray-900 dark:text-white/90">
                          {d.title}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          listId: {d.listId}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-gray-900 dark:text-white/90">
                        {d.count}
                      </TableCell>
                    </TableRow>
                  ))}
                  {topTaiLieuBiBaoCao.length === 0 && (
                    <TableRow>
                      <TableCell className="py-6 text-center text-sm text-gray-500" colSpan={2}>
                        Chưa có dữ liệu.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </ComponentCard>

          <ComponentCard title="Top người báo cáo nhiều nhất">
            <div className="max-w-full overflow-x-auto">
              <Table>
                <TableHeader className="border-y border-gray-100 dark:border-gray-800">
                  <TableRow>
                    <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                      Email
                    </TableCell>
                    <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                      Số báo cáo
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {topNguoiBaoCao.map((u) => (
                    <TableRow key={u.userId}>
                      <TableCell className="py-3">
                        {/* Email chữ đen */}
                        <div className="text-sm font-medium text-gray-900 dark:text-white/90">
                          {u.email}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {u.ten} • userId: {u.userId}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-gray-900 dark:text-white/90">
                        {u.count}
                      </TableCell>
                    </TableRow>
                  ))}
                  {topNguoiBaoCao.length === 0 && (
                    <TableRow>
                      <TableCell className="py-6 text-center text-sm text-gray-500" colSpan={2}>
                        Chưa có dữ liệu.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </ComponentCard>
        </div>

        {/* Báo cáo gần nhất */}
        <ComponentCard title="Báo cáo gần nhất">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="border-y border-gray-100 dark:border-gray-800">
                <TableRow>
                  <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Thời gian
                  </TableCell>
                  <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Email
                  </TableCell>
                  <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Tài liệu
                  </TableCell>
                  <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Lý do
                  </TableCell>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                {baoCaoGanNhat.map((r) => {
                  const email = userMap[r.userId]?.email ?? "-";
                  const tieuDe =
                    docTitleMap[r.listId] || r.listTitle || `Tài liệu #${r.listId}`;

                  return (
                    <TableRow key={r.reportId}>
                      <TableCell className="py-3 text-gray-500 dark:text-gray-400">
                        {dinhDangNgayGio(r.reportDate)}
                        <div className="text-xs text-gray-400">Mã báo cáo: #{r.reportId}</div>
                      </TableCell>

                      <TableCell className="py-3">
                        {/* Email chữ đen */}
                        <div className="text-sm font-medium text-gray-900 dark:text-white/90">
                          {email}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          userId: {r.userId}
                        </div>
                      </TableCell>

                      <TableCell className="py-3">
                        <div className="text-sm font-medium text-gray-900 dark:text-white/90">
                          {tieuDe}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          listId: {r.listId}
                        </div>
                      </TableCell>

                      <TableCell className="py-3">
                        <Badge size="sm" color={mauLyDo(r.reason)}>
                          {r.reason || "Không rõ"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {baoCaoGanNhat.length === 0 && (
                  <TableRow>
                    <TableCell className="py-6 text-center text-sm text-gray-500" colSpan={4}>
                      Chưa có báo cáo nào.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Đang thống kê từ{" "}
              <span className="font-medium text-gray-900 dark:text-white/90">
                {reports.length}
              </span>{" "}
              báo cáo (có giới hạn an toàn).
            </div>

            <button
              onClick={taiDashboard}
              disabled={loading}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03] disabled:opacity-60"
            >
              {loading ? "Đang tải..." : "Làm mới"}
            </button>
          </div>
        </ComponentCard>
      </div>
    </>
  );
}
