import { C, P, Principle } from '../doc'
import type { ResourceDoc } from '../doc'
import { TokenTable } from '../token-table'
import { ROWS, TOKEN_GROUPS } from '../tokens'

const colorTokens: ResourceDoc = {
  summary: 'Mọi token màu của web, đọc trực tiếp từ tokens.css nên luôn khớp với mã. Cột Dark để trống nghĩa là giao diện tối dùng lại giá trị sáng.',
  sections: [
    {
      id: 'how-to-use',
      title: 'Dùng qua lớp Tailwind',
      body: (
        <>
          <P>
            {'Token có cột Tailwind dùng được như '}
            <C>bg-primary</C>, <C>text-muted-foreground</C>, <C>border-border</C>
            {'. Token không có lớp như '}
            <C>--orange-600</C>
            {' là tầng bảng màu, chỉ dùng để định nghĩa token khác.'}
          </P>
          <Principle>{'Ưu tiên token ngữ nghĩa; chỉ dùng tầng bảng màu khi định nghĩa token mới.'}</Principle>
        </>
      ),
    },
    ...TOKEN_GROUPS.map((g) => ({ id: g.id, title: g.title, body: <TokenTable rows={ROWS.filter((r) => g.test(r.name))} /> })),
  ],
}

export const WEB_TOKENS: Record<string, ResourceDoc> = { 'color-tokens': colorTokens }
