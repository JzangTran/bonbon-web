import type { ReactNode } from "react";
import { Link } from "react-router";
import { useSession } from "@/entities/session";
import { useAnomalies, type Anomaly } from "@/entities/platform-stats";
import { problemMessage } from "@/shared/api";
import { consolePath } from "@/shared/config/sites";
import { formatVnd } from "@/shared/lib/format";
import {
  DenseTable,
  ListHeader,
  ListPage,
  RowsState,
} from "@/shared/ui/list-page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { AdminHomeTabs } from "@/widgets/admin-tabs";
import { FormError } from "@/widgets/auth-shell";
import { intlLocale, t } from "@/shared/i18n";

const METRIC: Record<string, string> = {
  ORDERS: t("Số đơn"),
  FAILED_SHARE: t("Tỷ lệ đơn bị từ chối, huỷ hoặc không giao được"),
  AVERAGE_ORDER_VALUE: t("Giá trị đơn trung bình"),
  NEW_CUSTOMERS: t("Tài khoản khách mới"),
  ACTIVE_DEVICES: t("Số máy dùng app"),
  EMPTY_SEARCH_SHARE: t("Tỷ lệ lượt tìm không ra kết quả"),
};
const SHARES = new Set(["FAILED_SHARE", "EMPTY_SEARCH_SHARE", "ORDER_SHARE"]);

const num = (n: number | undefined) =>
  Math.round(n ?? 0).toLocaleString(intlLocale);
const pct = (n: number | undefined) => `${Math.round((n ?? 0) * 100)}%`;
const day = (d: string | undefined) =>
  (d ?? "").split("-").reverse().slice(0, 2).join("/");
const weekday = (d: string | undefined) =>
  d
    ? new Date(`${d}T00:00:00`).toLocaleDateString(intlLocale, {
        weekday: "long",
      })
    : "";

function shown(metric: string | undefined, value: number | undefined) {
  if (metric && SHARES.has(metric)) return pct(value);
  if (metric === "AVERAGE_ORDER_VALUE") return formatVnd(value);
  return num(value);
}

function shopLink(a: Anomaly) {
  return a.subjectId ? (
    <Link
      className="text-link text-ink"
      to={consolePath(`/merchants/${a.subjectId}`)}
    >
      {a.subjectName || t("Cửa hàng")}
    </Link>
  ) : (
    a.subjectName
  );
}

function accountLinks(accounts: string[] | undefined) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {(accounts ?? []).map((id, i) => (
        <Link
          key={id}
          className="text-link text-small"
          to={consolePath(`/lookup/customers/${id}`)}
        >
          {t("Tài khoản {v0}", { v0: i + 1 })}
        </Link>
      ))}
    </div>
  );
}

/** One finding as a plain sentence, what it was and what is usual: nothing about what it means. */
function describe(a: Anomaly): {
  what: ReactNode;
  seen: string;
  usual: string;
  open?: ReactNode;
} {
  switch (a.kind) {
    case "PLATFORM_METRIC":
      return {
        what: t("{v0}, {v1} {v2}", {
          v0: METRIC[a.metric ?? ""] ?? a.metric,
          v1: weekday(a.day),
          v2: day(a.day),
        }),
        seen: shown(a.metric, a.value),
        usual:
          a.expected == null
            ? "—"
            : t("{v0} (trung vị 4 {v1} trước)", {
                v0: shown(a.metric, a.expected),
                v1: weekday(a.day),
              }),
      };
    case "SHOP_ORDERS_SPIKE":
    case "SHOP_ORDERS_DROP":
      return {
        what: (
          <>
            {shopLink(a)}:{" "}
            {a.kind === "SHOP_ORDERS_SPIKE"
              ? t("số đơn tăng")
              : t("số đơn giảm")}
          </>
        ),
        seen: t("{v0} đơn", { v0: num(a.value) }),
        usual: t("{v0} đơn/tuần", {
          v0: (a.expected ?? 0).toLocaleString(intlLocale, {
            maximumFractionDigits: 1,
          }),
        }),
      };
    case "SHOP_FAILED_SHARE":
      return {
        what: (
          <>
            {shopLink(a)}:{" "}
            {t("đơn bị từ chối, huỷ hoặc không giao được, trong {v0} đơn", {
              v0: num(a.count),
            })}
          </>
        ),
        seen: pct(a.value),
        usual: t("{v0} (4 tuần trước)", { v0: pct(a.expected ?? 0) }),
      };
    case "SHOP_ONE_CUSTOMER":
      return {
        what: (
          <>
            {shopLink(a)}:{" "}
            {t("một khách đặt phần lớn trong {v0} đơn", { v0: num(a.count) })}
          </>
        ),
        seen: pct(a.value),
        usual: "—",
        open: accountLinks(a.accounts),
      };
    case "SHARED_DEVICE":
      return {
        what: t("Một máy cài app đăng nhập nhiều tài khoản khách"),
        seen: t("{v0} tài khoản", { v0: num(a.value) }),
        usual: "—",
        open: accountLinks(a.accounts),
      };
    case "SHARED_PHONE":
      return {
        what: t(
          "Số nhận hàng {v0} dùng cho nhiều tài khoản khách; {v1} đơn có voucher",
          { v0: a.subjectName ?? "", v1: num(a.count) },
        ),
        seen: t("{v0} tài khoản", { v0: num(a.value) }),
        usual: "—",
        open: accountLinks(a.accounts),
      };
    case "SEARCH_NO_RESULT":
      return {
        what: t("“{v0}” không ra kết quả", { v0: a.subjectName ?? "" }),
        seen: t("{v0} người tìm", { v0: num(a.value) }),
        usual: "—",
      };
    default:
      return {
        what: a.kind,
        seen: num(a.value),
        usual: a.expected == null ? "—" : num(a.expected),
      };
  }
}

const GROUPS: {
  title: string;
  hint: string;
  kinds: string[];
  empty: string;
}[] = [
  {
    title: t("Toàn sàn"),
    hint: t(
      "Chỉ số theo ngày lệch xa trung vị của cùng thứ trong 4 tuần trước.",
    ),
    kinds: ["PLATFORM_METRIC"],
    empty: t("Không ngày nào lệch xa mức thường thấy."),
  },
  {
    title: t("Cửa hàng"),
    hint: t("Tuần qua so với trung bình mỗi tuần của 4 tuần trước."),
    kinds: [
      "SHOP_ORDERS_SPIKE",
      "SHOP_ORDERS_DROP",
      "SHOP_FAILED_SHARE",
      "SHOP_ONE_CUSTOMER",
    ],
    empty: t("Không cửa hàng nào lệch xa mức thường thấy."),
  },
  {
    title: t("Tài khoản"),
    hint: t(
      "Trong 30 ngày qua, một máy hoặc một số nhận hàng dùng cho từ 3 tài khoản khách.",
    ),
    kinds: ["SHARED_DEVICE", "SHARED_PHONE"],
    empty: t(
      "Không có máy hay số nhận hàng nào dùng chung cho từ 3 tài khoản.",
    ),
  },
  {
    title: t("Tìm kiếm"),
    hint: t("Từ được từ 3 người tìm tuần qua mà không ra kết quả nào."),
    kinds: ["SEARCH_NO_RESULT"],
    empty: t("Không có từ nào như vậy."),
  },
];

/**
 * What moved away from its usual over the last full week, as found by the analysis service. Each row says what, how much and
 * against what, and links to the shop or accounts; whether anything is wrong is for the administrator to judge.
 */
export function AdminAnomaliesPage() {
  const { session } = useSession();
  const allowed = !!session?.permissions.has("platform-stats:read");
  const report = useAnomalies(allowed);
  if (!allowed)
    return (
      <p className="text-muted-foreground">
        {t("Bạn không có quyền xem thống kê hệ thống.")}
      </p>
    );
  const findings = report.data?.findings ?? [];

  return (
    <ListPage className="gap-5">
      <AdminHomeTabs />
      <ListHeader
        title={t("Điểm bất thường")}
        hint={
          report.data
            ? t(
                "Tuần từ {v0} đến {v1}. Chỉ là những con số lệch khỏi mức thường thấy, không phải kết luận.",
                { v0: day(report.data.since), v1: day(report.data.until) },
              )
            : t(
                "Những con số tuần qua lệch khỏi mức thường thấy, không phải kết luận.",
              )
        }
      />
      {report.isError ? (
        <FormError message={problemMessage(report.error)} />
      ) : null}
      {GROUPS.map((g) => {
        const rows = findings.filter((f) => g.kinds.includes(f.kind ?? ""));
        return (
          <section key={g.title} className="flex flex-col gap-2">
            <ListHeader
              level={2}
              title={g.title}
              count={report.data ? rows.length : undefined}
              hint={g.hint}
            />
            <DenseTable numbered={false}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Điểm lệch")}</TableHead>
                    <TableHead className="text-right">{t("Thấy")}</TableHead>
                    <TableHead className="text-right">
                      {t("Thường thấy")}
                    </TableHead>
                    <TableHead>{t("Xem")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <RowsState
                    pending={report.isPending}
                    empty={!!report.data && rows.length === 0}
                    cols={4}
                    emptyText={g.empty}
                  />
                  {rows.map((a, i) => {
                    const d = describe(a);
                    return (
                      <TableRow
                        key={`${a.kind}-${a.subjectId ?? a.subjectName ?? ""}-${a.metric}-${a.day ?? ""}-${i}`}
                      >
                        <TableCell className="text-ink">{d.what}</TableCell>
                        <TableCell className="text-right font-medium text-ink tabular-nums">
                          {d.seen}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground tabular-nums">
                          {d.usual}
                        </TableCell>
                        <TableCell>{d.open ?? null}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </DenseTable>
          </section>
        );
      })}
    </ListPage>
  );
}
