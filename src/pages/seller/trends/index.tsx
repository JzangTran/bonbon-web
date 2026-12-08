import type { ReactNode } from "react";
import { useShopTrends, type ShopTrends } from "@/entities/statistics";
import { problemMessage } from "@/shared/api";
import type { RangePreset } from "@/shared/lib/date-range";
import { deltaText } from "@/shared/lib/delta";
import {
  DenseTable,
  ListHeader,
  ListPage,
  RowsState,
  StatStrip,
} from "@/shared/ui/list-page";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { FormError } from "@/widgets/auth-shell";
import { RangePicker, useStatsRange } from "@/widgets/range-picker";
import { FinanceTabs } from "@/widgets/seller-tabs";
import { intlLocale, t } from "@/shared/i18n";

// the server answers at most 92 days at a time
const PRESETS: RangePreset[] = ["today", "7d", "30d", "90d", "custom"];

const DAYPART: Record<string, string> = {
  MORNING: t("Sáng (5–10h)"),
  LUNCH: t("Trưa (10–14h)"),
  AFTERNOON: t("Chiều (14–17h)"),
  EVENING: t("Tối (17–21h)"),
  NIGHT: t("Đêm (21–5h)"),
};

const SURFACE: Record<string, string> = {
  HOME: t("Trang chủ"),
  SEARCH: t("Tìm kiếm"),
  CATEGORY: t("Danh mục"),
  FAVORITES: t("Quán yêu thích"),
  ORDERS: t("Đơn đã đặt"),
  ASSISTANT: t("Hỏi AI"),
  NOTIFICATION: t("Thông báo"),
  LINK: t("Đường dẫn chia sẻ"),
  CART: t("Giỏ hàng"),
  OTHER: t("Nơi khác"),
};

const num = (n: number | undefined) => (n ?? 0).toLocaleString(intlLocale);
const day = (d: string | undefined) => (d ?? "").split("-").reverse().join("/");

/** A count with the previous period's under it. */
function Pair({
  now,
  before,
}: {
  now: number | undefined;
  before: number | undefined;
}) {
  return (
    <div className="flex flex-col items-end leading-tight">
      <span className="tabular-nums text-ink">{num(now)}</span>
      <span className="text-caption text-text-tertiary tabular-nums">
        {t("trước: {v0}", { v0: num(before) })}
      </span>
    </div>
  );
}

function Section({
  title,
  hint,
  cols,
  head,
  pending,
  empty,
  emptyText,
  children,
}: {
  title: string;
  hint: string;
  cols: number;
  head: ReactNode;
  pending: boolean;
  empty: boolean;
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <>
      <ListHeader level={2} title={title} hint={hint} />
      <DenseTable numbered={false}>
        <Table>
          <TableHeader>
            <TableRow>{head}</TableRow>
          </TableHeader>
          <TableBody>
            <RowsState
              pending={pending}
              empty={empty}
              cols={cols}
              emptyText={emptyText}
            />
            {children}
          </TableBody>
        </Table>
      </DenseTable>
    </>
  );
}

/**
 * What the shop's customers did over a period next to the period just before: who saw, opened, added and ordered; each dish; times
 * of day; where they came from; what people nearby searched for. Counts only: the page draws no conclusions for the seller.
 */
export function SellerTrendsPage() {
  const state = useStatsRange("7d");
  const trends = useShopTrends(state.range, !state.invalid);
  const data: ShopTrends | undefined = trends.data;
  const now = data?.current;
  const before = data?.previous;
  const pending = trends.isPending;
  const dishes = data?.dishes ?? [];
  const sources = data?.sources ?? [];
  const terms = data?.terms ?? [];

  return (
    <ListPage className="gap-5">
      <FinanceTabs />
      <ListHeader
        title={t("Xu hướng khách")}
        hint={
          data
            ? t(
                "So với {v0}–{v1}. Người đếm theo máy cài app; đơn không tính đơn huỷ.",
                { v0: day(data.previousFrom), v1: day(data.previousTo) },
              )
            : t(
                "So với khoảng dài bằng thế ngay trước. Người đếm theo máy cài app; đơn không tính đơn huỷ.",
              )
        }
      />
      <RangePicker
        state={state}
        steps={false}
        comparable={false}
        presets={PRESETS}
      />
      {trends.isError ? (
        <FormError message={problemMessage(trends.error)} />
      ) : null}

      <div
        data-bleed=""
        className={
          trends.isFetching
            ? "opacity-60 transition-opacity"
            : "transition-opacity"
        }
      >
        <StatStrip
          foldable={false}
          loading={pending}
          stats={[
            {
              label: t("Thấy quán trong danh sách"),
              value: num(now?.shown),
              hint: deltaText(now?.shown, before?.shown),
            },
            {
              label: t("Mở trang quán"),
              value: num(now?.viewed),
              hint: deltaText(now?.viewed, before?.viewed),
            },
            {
              label: t("Thêm món vào giỏ"),
              value: num(now?.added),
              hint: deltaText(now?.added, before?.added),
            },
            {
              label: t("Bắt đầu đặt"),
              value: num(now?.checkout),
              hint: deltaText(now?.checkout, before?.checkout),
            },
            {
              label: t("Khách đã đặt"),
              value: num(now?.ordered),
              hint: deltaText(now?.ordered, before?.ordered),
            },
            {
              label: t("Đơn đã đặt"),
              value: num(now?.orders),
              hint: deltaText(now?.orders, before?.orders),
            },
          ]}
        />
      </div>

      <Section
        title={t("Món")}
        hint={t(
          "Số người xem món, số người thêm vào giỏ và số phần bán, kỳ này và kỳ trước.",
        )}
        cols={4}
        pending={pending}
        empty={!!data && dishes.length === 0}
        emptyText={t("Chưa có ai xem hay đặt món nào trong hai kỳ này.")}
        head={
          <>
            <TableHead>{t("Món")}</TableHead>
            <TableHead className="text-right">{t("Người xem")}</TableHead>
            <TableHead className="text-right">{t("Thêm vào giỏ")}</TableHead>
            <TableHead className="text-right">{t("Phần bán")}</TableHead>
          </>
        }
      >
        {dishes.map((d) => (
          <TableRow key={d.id}>
            <TableCell className="font-medium text-ink">{d.name}</TableCell>
            <TableCell className="text-right">
              <Pair now={d.viewed} before={d.previousViewed} />
            </TableCell>
            <TableCell className="text-right">
              <Pair now={d.added} before={d.previousAdded} />
            </TableCell>
            <TableCell className="text-right">
              <Pair now={d.sold} before={d.previousSold} />
            </TableCell>
          </TableRow>
        ))}
      </Section>

      <Section
        title={t("Theo buổi")}
        hint={t("Giờ Việt Nam.")}
        cols={3}
        pending={pending}
        empty={false}
        emptyText=""
        head={
          <>
            <TableHead>{t("Buổi")}</TableHead>
            <TableHead className="text-right">{t("Người mở quán")}</TableHead>
            <TableHead className="text-right">{t("Đơn")}</TableHead>
          </>
        }
      >
        {(data?.dayparts ?? []).map((p) => (
          <TableRow key={p.part}>
            <TableCell className="text-ink">
              {DAYPART[p.part ?? ""] ?? p.part}
            </TableCell>
            <TableCell className="text-right">
              <Pair now={p.viewed} before={p.previousViewed} />
            </TableCell>
            <TableCell className="text-right">
              <Pair now={p.orders} before={p.previousOrders} />
            </TableCell>
          </TableRow>
        ))}
      </Section>

      <Section
        title={t("Khách mở quán từ đâu")}
        hint={t("Nơi trong app khách bấm vào quán.")}
        cols={2}
        pending={pending}
        empty={!!data && sources.length === 0}
        emptyText={t("Chưa có ai mở trang quán trong hai kỳ này.")}
        head={
          <>
            <TableHead>{t("Nơi")}</TableHead>
            <TableHead className="text-right">{t("Người mở quán")}</TableHead>
          </>
        }
      >
        {sources.map((s) => (
          <TableRow key={s.surface}>
            <TableCell className="text-ink">
              {SURFACE[s.surface ?? ""] ?? s.surface}
            </TableCell>
            <TableCell className="text-right">
              <Pair now={s.viewed} before={s.previousViewed} />
            </TableCell>
          </TableRow>
        ))}
      </Section>

      <Section
        title={t("Khách quanh quán tìm gì")}
        hint={t(
          "Từ được tìm trong bán kính giao của quán, chỉ hiện khi có ít nhất 3 người khác nhau tìm trong kỳ.",
        )}
        cols={3}
        pending={pending}
        empty={!!data && terms.length === 0}
        emptyText={t("Chưa có từ nào đủ 3 người tìm trong kỳ này.")}
        head={
          <>
            <TableHead>{t("Từ tìm")}</TableHead>
            <TableHead className="text-right">{t("Số người tìm")}</TableHead>
            <TableHead className="text-right">
              {t("Món của quán có tên chứa từ này")}
            </TableHead>
          </>
        }
      >
        {terms.map((s) => (
          <TableRow key={s.term}>
            <TableCell className="font-medium text-ink">{s.term}</TableCell>
            <TableCell className="text-right">
              <Pair now={s.searchers} before={s.previousSearchers} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {num(s.matchingDishes)}
            </TableCell>
          </TableRow>
        ))}
      </Section>
    </ListPage>
  );
}
