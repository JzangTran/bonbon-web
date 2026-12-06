import { C, Code, DataTable, List, P, Principle } from '../doc'
import type { ResourceDoc } from '../doc'

const whatsNew: ResourceDoc = {
  summary: 'Những thay đổi của hệ thống thiết kế bonbon, mới nhất ở trên. Mỗi mục nói cái gì đổi, vì sao, và bạn cần làm gì với màn hình đang có.',
  sections: [
    {
      id: '2026-11-19',
      title: '19/11/2026 · Ngôn ngữ thiết kế v5: Cam Bếp',
      body: (
        <>
          <List
            items={[
              'Token có một nguồn duy nhất: repo bonbon-design. Lệnh npm run sync sinh token cho web và điện thoại; bộ kiểm thử đo độ tương phản của mọi cặp màu ở giao diện sáng và tối.',
              'Nút chính cam đậm #CF430D đạt 4,71:1 với chữ trắng, liên kết #B33A0C, xám ấm cùng tông cam, cảnh báo dùng vàng hổ phách.',
              'Be Vietnam Pro thay Inter trên web và điện thoại, với tám kiểu chữ có tên là display, title-1/2/3, body, body-sm, label, caption.',
              'Nút, ô nhập, chip bo 10 px; thẻ 12 px; tròn chỉ cho ảnh đại diện, công tắc, chấm.',
              'Thang phản hồi 5 bậc thay cho toast: tại chỗ, nội tuyến, banner, snackbar có hoàn tác, trang kết quả. Mỗi thông điệp nói chuyện gì xảy ra, có nghĩa gì, làm gì tiếp.',
              'Component mới: Text, IconButton, TextField, Chip, Switch, Checkbox, Avatar, ListItem, Price, Rating, QuantityStepper, Spinner, InlineMessage, Banner, Snackbar, ResultPage.',
            ]}
          />
          <P>
            {'Tên v4 như '}
            <C>text-h1</C>, <C>text-ui</C>, <C>grey-100</C>
            {' vẫn chạy và trỏ về v5, màn hình mới dùng tên v5 như '}
            <C>text-title-1</C>, <C>text-body-sm</C>, <C>bg-surface-subtle</C>.
          </P>
        </>
      ),
    },
    {
      id: '2026-10-29',
      title: '29/10/2026 · Hai ngôn ngữ, tên component tiếng Anh',
      body: (
        <>
          <List
            items={[
              'Mọi trang web có tiếng Việt và tiếng Anh. Ngôn ngữ mặc định theo trình duyệt, đổi bằng nút VI/EN và được nhớ trên thiết bị.',
              'Tên component luôn là tiếng Anh và trùng tên trong mã nguồn như Button, PageTabs, StatTile, để sau này tách thành thư viện UI riêng.',
              'Tài nguyên thiết kế được sắp lại theo năm phần: Bắt đầu, Ngôn ngữ thiết kế, Khung và hướng dẫn UX, Token cho web và Thành phần.',
            ]}
          />
          <Principle>{'Viết chữ mới cho giao diện thì viết cả hai ngôn ngữ cùng lúc.'}</Principle>
        </>
      ),
    },
    {
      id: '2026-12-02',
      title: '02/12/2026 · Logo và linh vật mới',
      body: (
        <P>
          {'Logo và linh vật đổi sang chú shiba bánh bao ngồi trong hộp giấy, kèm bộ 21 sticker cho các trạng thái của ứng dụng. Biểu tượng ứng dụng là chú shiba trên nền cam bo góc.'}
        </P>
      ),
    },
    {
      id: '2026-10-28',
      title: '28/10/2026 · Logo con gấu',
      body: (
        <P>
          {'Logo dùng hình con gấu "Saving Bear Market" của Streamline Freehand theo giấy phép CC BY 4.0, cạnh chữ bonbon. Biểu tượng ứng dụng là gấu trắng trên nền cam. Mọi nơi đặt logo cần ghi nguồn theo giấy phép.'}
        </P>
      ),
    },
    {
      id: '2026-10-27',
      title: '27/10/2026 · Tokens v4: cam, tĩnh',
      body: (
        <>
          <List
            items={[
              'Màu thương hiệu đổi sang cam #FE551B. Nút chính màu mực, cam dành cho liên kết, mục đang chọn và điểm nhấn.',
              'Chữ nội dung đen, chữ điều hướng và mô tả xám. Viền chỉ dùng khi thật cần.',
              'Nền be #FAFAF9 cho khối số liệu, biểu đồ và chân trang. Ba màu chuỗi biểu đồ cố định: cam, xanh dương, xanh ngọc.',
            ]}
          />
          <P>
            {'Màn hình cũ dùng tên '}
            <C>brand-*</C>
            {' vẫn chạy vì các tên này giờ trỏ về cam; màn hình mới dùng '}
            <C>primary</C>, <C>button</C>, <C>muted-foreground</C>.
          </P>
        </>
      ),
    },
    {
      id: '2026-10-20',
      title: '20/10/2026 · Một hình dạng cho cả sản phẩm',
      body: (
        <P>
          {'Nút, chip, tab, nhãn và ô tìm kiếm là hình viên thuốc. Ô nhập bo 8 px, bề mặt như thẻ, sheet, ảnh bo 12 px. Web và ứng dụng điện thoại dùng cùng các giá trị.'}
        </P>
      ),
    },
  ],
}

const design: ResourceDoc = {
  summary: 'Bắt đầu thiết kế một màn hình bonbon: đọc ngôn ngữ thiết kế, dựng bằng component có sẵn, rồi kiểm tra trước khi giao cho người làm.',
  sections: [
    {
      id: 'learn-the-language',
      title: 'Hiểu ngôn ngữ thiết kế trước',
      body: (
        <>
          <P>
            {'bonbon trông giống nhau trên web và trên điện thoại vì mọi màn hình dùng chung một bộ màu, chữ, khoảng cách và hình dạng. Đọc theo thứ tự này:'}
          </P>
          <List
            ordered
            items={[
              'Nguyên tắc thiết kế: năm điều mọi màn hình phải giữ.',
              'Màu sắc và Kiểu chữ: màu nào cho việc gì, cỡ chữ nào cho tầng nào.',
              'Bố cục và Hình dạng: khoảng cách, lưới, bo góc.',
              'Thiết kế nội dung: cách viết chữ trên giao diện, bằng cả hai ngôn ngữ.',
            ]}
          />
        </>
      ),
    },
    {
      id: 'build-with-components',
      title: 'Dựng bằng component, không vẽ lại',
      body: (
        <>
          <P>
            {'Mỗi component có trang riêng nói nó là gì, khi nào dùng, các loại, hành vi, bố cục, trợ năng và cách viết chữ. Tên component trong bản thiết kế phải trùng tên trong mã, ví dụ Button chứ không phải "Nút cam".'}
          </P>
          <P>
            {'Khi không component nào hợp, hãy ghép từ những cái có sẵn trước. Chỉ đề xuất component mới khi nó được dùng lại ở ít nhất hai nơi.'}
          </P>
          <Principle>{'Một thứ trông khác thì phải làm một việc khác.'}</Principle>
        </>
      ),
    },
    {
      id: 'check-before-handoff',
      title: 'Kiểm tra trước khi giao',
      body: (
        <DataTable
          head={['Kiểm tra', 'Đạt khi']}
          rows={[
            ['Màu', 'Chỉ dùng token, không mã màu tự đặt.'],
            ['Trạng thái', 'Có rê chuột, chọn bằng bàn phím, không dùng được, đang tải, trống, lỗi.'],
            ['Cỡ chữ', 'Không vỡ ở cỡ chữ 125 % và 150 % trên điện thoại, và khi trình duyệt phóng to 200 %.'],
            ['Giao diện tối', 'Ứng dụng điện thoại có giao diện tối; màu đọc qua token nên tự đổi.'],
          ]}
        />
      ),
    },
  ],
  takeaway: 'Thiết kế bonbon là chọn đúng thứ đã có: token cho màu và khoảng cách, component cho mọi khối, và chữ viết bằng hai ngôn ngữ.',
}

const develop: ResourceDoc = {
  summary: 'Dùng hệ thống thiết kế trong mã: web viết bằng React và Tailwind, ứng dụng điện thoại viết bằng React Native, cùng đọc giá trị token và dùng component cùng tên.',
  sections: [
    {
      id: 'web',
      title: 'Web: import từ shared/ui',
      body: (
        <>
          <P>
            {'Component nằm ở '}
            <C>web/src/shared/ui</C>
            {', mỗi component một tệp. Màu và bo góc đến từ '}
            <C>tokens.css</C>
            {' qua lớp Tailwind, không viết mã màu trực tiếp.'}
          </P>
          <Code>{`import { Button } from '@/shared/ui/button'
import { t } from '@/shared/i18n'

<Button variant="secondary" className="text-muted-foreground">{t('Lưu nháp')}</Button>`}</Code>
          <List
            items={[
              'Chữ trên giao diện luôn đi qua hàm t, câu tiếng Anh nằm ở src/shared/i18n/en.ts.',
              'Theo Feature-Sliced Design: shared/ui không import từ entities, features hay pages.',
              'Chạy npm run lint và npm run build trước khi mở PR.',
            ]}
          />
        </>
      ),
    },
    {
      id: 'mobile',
      title: 'Android và iOS: một mã React Native',
      body: (
        <>
          <P>
            {'Ứng dụng điện thoại dùng chung một bộ component cho Android và iOS, export từ '}
            <C>mobile/src/shared/ui</C>
            {'. Màn hình đọc màu qua '}
            <C>useTheme()</C>
            {' để giao diện tối tự đổi.'}
          </P>
          <Code>{`import { Button, Text, useTheme } from '@/shared/ui'

const theme = useTheme()
<Text variant="title" color={theme.text}>…</Text>
<Button title="…" variant="outline" />`}</Code>
        </>
      ),
    },
    {
      id: 'same-names',
      title: 'Giữ tên giống nhau giữa các nền tảng',
      body: (
        <>
          <DataTable
            head={['Component', 'Web', 'Android / iOS']}
            rows={[
              ['Button', <C>@/shared/ui/button</C>, <C>@/shared/ui</C>],
              ['Input', <C>@/shared/ui/input</C>, <C>@/shared/ui</C>],
              ['Card', <C>@/shared/ui/card</C>, <C>@/shared/ui</C>],
              ['Sheet', <C>@/shared/ui/sheet</C>, <C>@/shared/ui</C>],
              ['EmptyState', <C>@/shared/ui/empty-state</C>, <C>@/shared/ui</C>],
            ]}
          />
          <Principle>
            {'Một component có mặt trên nhiều nền tảng thì mang cùng một tên, dù cách dựng bên trong khác nhau.'}
          </Principle>
        </>
      ),
    },
  ],
  takeaway: 'Import component theo đúng tên, đọc màu qua token, và đưa mọi chữ qua hàm t. Ba việc đó giữ web và điện thoại nhìn như một.',
}

export const GET_STARTED: Record<string, ResourceDoc> = { 'whats-new': whatsNew, design, develop }

