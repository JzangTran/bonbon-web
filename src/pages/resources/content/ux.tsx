import { LoaderCircleIcon } from 'lucide-react'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { C, Code, DataTable, H3, List, P, Principle, Rules, Say } from '../doc'
import type { ResourceDoc } from '../doc'

const contentDesign: ResourceDoc = {
  summary: 'Chữ trên giao diện là một phần của thiết kế. Người dùng bonbon đọc lướt khi đang nấu, đang giao hoặc đang đói; chữ ngắn và rõ giúp họ làm xong việc.',
  sections: [
    {
      id: 'voice',
      title: 'Nói như một người hàng xóm giúp được việc',
      body: (
        <>
          <P>
            {'Gọi người dùng là "bạn". Nói thẳng việc sẽ xảy ra, không khách sáo, không đùa khi người dùng đang gặp lỗi hay mất tiền.'}
          </P>
          <Say ok>{'"Quán sẽ được báo và đơn bị huỷ."'}</Say>
          <Say ok={false}>{'"Yêu cầu huỷ đơn hàng của quý khách đã được hệ thống ghi nhận thành công."'}</Say>
        </>
      ),
    },
    {
      id: 'by-element',
      title: 'Viết theo từng loại chữ',
      body: (
        <DataTable
          head={['Chỗ', 'Cách viết', 'Ví dụ']}
          rows={[
            ['Nút', 'Động từ + đối tượng, viết hoa chữ đầu, không dấu chấm', 'Nhận đơn · Thêm món'],
            ['Nhãn ô nhập', 'Danh từ ngắn, gọi đúng tên thứ cần nhập', 'Số điện thoại'],
            ['Nhãn trạng thái', 'Một hai từ, không câu', 'Đang chuẩn bị'],
            ['Lỗi', 'Nói cách sửa, không đổ lỗi', 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.'],
            ['Trạng thái trống', 'Vì sao trống + việc làm tiếp', 'Thực đơn đang trống. Thêm món đầu tiên.'],
            ['Xác nhận', 'Hỏi bằng việc sẽ làm; nút lặp lại động từ', 'Xoá món này? · Xoá / Huỷ'],
          ]}
        />
      ),
    },
    {
      id: 'two-languages',
      title: 'Viết cả hai ngôn ngữ cùng lúc',
      body: (
        <>
          <P>
            {'Tiếng Việt là câu gốc trong mã; câu tiếng Anh nằm trong '}
            <C>en.ts</C>
            {'. Câu tiếng Anh thường dài hơn 20–30 %: để chỗ cho nó, đừng cắt chữ. Không ghép câu từ nhiều mảnh, vì thứ tự từ hai ngôn ngữ khác nhau; dùng chỗ trống có tên.'}
          </P>
          <Code>{`t('Đã duyệt {v0}. Người bán sẽ nhận email.', { v0: shop.name })
// en.ts: 'Approved {v0}. The seller will get an email.'`}</Code>
          <Principle>{'Một câu là một khoá dịch.'}</Principle>
        </>
      ),
    },
    {
      id: 'numbers',
      title: 'Số, tiền và thời gian',
      body: (
        <List
          items={[
            'Tiền là đồng, không số lẻ, ký hiệu ₫ sau số: 129.000 ₫, tiếng Anh viết 129,000 ₫.',
            'Giờ theo giờ Việt Nam, 24 giờ: 18:40.',
            'So sánh luôn kèm mốc: "+12% so với kỳ trước".',
          ]}
        />
      ),
    },
  ],
  takeaway: 'Ngắn, nói việc sẽ xảy ra, nói cách sửa khi có lỗi, và luôn có câu tiếng Anh đi cùng.',
}

const designTokens: ResourceDoc = {
  summary: 'Token là tên đặt cho một quyết định thiết kế: một màu, một bo góc, một khoảng cách. Màn hình gọi tên token thay vì giá trị, để đổi một quyết định là đổi ở một chỗ.',
  sections: [
    {
      id: 'layers',
      title: 'Ba tầng token',
      body: (
        <>
          <DataTable
            head={['Tầng', 'Ví dụ web', 'Ví dụ điện thoại', 'Ai dùng']}
            rows={[
              ['Bảng màu', <C>--orange-500</C>, <C>palette.orange500</C>, 'Chỉ tầng ngữ nghĩa'],
              ['Ngữ nghĩa', <C>--primary</C>, <C>colors.light.primary</C>, 'Component và màn hình'],
              ['Lớp dùng', <C>bg-primary</C>, <C>theme.primary</C>, 'Mã màn hình'],
            ]}
          />
          <Principle>{'Màn hình không bao giờ gọi thẳng tầng bảng màu.'}</Principle>
        </>
      ),
    },
    {
      id: 'naming',
      title: 'Đặt tên theo vai trò, không theo màu',
      body: (
        <>
          <P>
            {'Tên ngữ nghĩa nói thứ đó dùng để làm gì: primary, muted-foreground, danger-subtle. Khi màu thương hiệu đổi từ xanh sang cam, không màn hình nào phải sửa.'}
          </P>
          <Say ok><C>text-muted-foreground</C></Say>
          <Say ok={false}><C>text-[#6E6E6E]</C></Say>
        </>
      ),
    },
    {
      id: 'where',
      title: 'Token nằm ở đâu',
      body: (
        <DataTable
          head={['Nền tảng', 'Tệp', 'Giao diện tối']}
          rows={[
            ['Web', <C>web/src/shared/ui/tokens.css</C>, 'lớp .dark ghi đè cùng tên'],
            ['Android / iOS', <C>mobile/src/shared/ui/tokens.ts</C>, <><C>colors.dark</C>{', đọc qua useTheme'}</>],
          ]}
        />
      ),
    },
    {
      id: 'change',
      title: 'Đổi một token',
      body: (
        <List
          ordered
          items={[
            'Đổi giá trị ở cả tokens.css và tokens.ts, giữ hai bên bằng nhau.',
            'Kiểm tra lại độ tương phản với các cặp chữ/nền dùng token đó.',
            'Ghi vào Có gì mới: đổi gì, vì sao, màn hình cũ cần làm gì.',
          ]}
        />
      ),
    },
  ],
  takeaway: 'Gọi token bằng vai trò, giữ web và điện thoại cùng giá trị, và để tầng bảng màu cho riêng tầng ngữ nghĩa.',
}

const handoffs: ResourceDoc = {
  summary: 'Bàn giao là lúc một thiết kế thành mã. Bàn giao tốt nghĩa là người làm không phải đoán: mọi trạng thái, mọi câu chữ và mọi tên đều đã có.',
  sections: [
    {
      id: 'checklist',
      title: 'Gửi kèm đủ những thứ này',
      body: (
        <DataTable
          head={['Mục', 'Cần có']}
          rows={[
            ['Tên', 'Tên component đúng như trong mã, ví dụ Button, PageTabs, StatTile'],
            ['Token', 'Tên token cho mọi màu, bo góc, khoảng cách'],
            ['Trạng thái', 'Mặc định, rê chuột, chọn bằng bàn phím, không dùng được, đang tải, trống, lỗi'],
            ['Chữ', 'Câu tiếng Việt và tiếng Anh cuối cùng, kể cả câu lỗi'],
            ['Trợ năng', 'Tên cho nút chỉ có biểu tượng, thứ tự Tab, cái gì được đọc khi thay đổi'],
            ['Nền tảng', 'Web, Android, iOS khác nhau ở đâu'],
          ]}
        />
      ),
    },
    {
      id: 'new-components',
      title: 'Component mới cần lý do',
      body: (
        <>
          <P>
            {'Nếu thiết kế cần một component chưa có, ghi rõ: nó làm gì mà component có sẵn không làm được, và sẽ dùng ở hai nơi nào. Đặt tên tiếng Anh theo kiểu PascalCase trước khi bàn giao.'}
          </P>
          <Principle>{'Không có tên trong mã thì chưa phải component.'}</Principle>
        </>
      ),
    },
    {
      id: 'review',
      title: 'Duyệt lại trên bản chạy thật',
      body: (
        <P>
          {'Người thiết kế xem lại trên bản chạy thật ở cả hai ngôn ngữ, cỡ chữ 150 % trên điện thoại thật, trước khi đóng việc.'}
        </P>
      ),
    },
  ],
  takeaway: 'Bàn giao gồm tên, token, mọi trạng thái, chữ hai ngôn ngữ và trợ năng, rồi duyệt trên bản thật.',
}

const onboarding: ResourceDoc = {
  summary: 'Làm quen là những phút đầu tiên của một người với bonbon: mở quán, đặt món đầu tiên. Mục tiêu là đưa họ tới việc có ích đầu tiên nhanh nhất, không phải giải thích mọi thứ.',
  sections: [
    {
      id: 'do-not-tour',
      title: 'Dạy bằng việc làm, không bằng chuyến tham quan',
      body: (
        <>
          <P>
            {'bonbon không có màn hình giới thiệu nhiều trang. Mỗi màn hình tự giải thích bằng tiêu đề, một câu mô tả và trạng thái trống có hướng dẫn.'}
          </P>
          <Say ok>{'Thực đơn đang trống. Bắt đầu bằng một mục như "Cơm", rồi thêm món vào đó.'}</Say>
          <Say ok={false}>{'Năm trang giới thiệu tính năng trước khi vào được ứng dụng.'}</Say>
        </>
      ),
    },
    {
      id: 'long-forms',
      title: 'Chia biểu mẫu dài thành bước và lưu nháp',
      body: (
        <>
          <P>
            {'Mở quán cần năm bước: thông tin quán, giao hàng và giờ mở cửa, thuế và tài khoản nhận tiền, định danh, xác nhận. Mỗi bước lưu nháp, nên chủ quán có thể dừng và quay lại.'}
          </P>
          <List
            items={[
              'Hiện bước đang ở và tổng số bước.',
              'Nói trước cần chuẩn bị gì như giấy tờ, số tài khoản.',
              'Sau khi gửi, nói rõ việc tiếp theo và bao lâu.',
            ]}
          />
          <Principle>{'Không bao giờ để người dùng mất dữ liệu đã nhập vì phải dừng giữa chừng.'}</Principle>
        </>
      ),
    },
    {
      id: 'first-success',
      title: 'Đánh dấu lần thành công đầu tiên',
      body: (
        <P>
          {'Khi hồ sơ được duyệt hoặc đơn đầu tiên được giao, báo bằng một câu và việc nên làm tiếp như bật nhận đơn, xem đơn. Không dùng pháo giấy hay hoạt hình dài.'}
        </P>
      ),
    },
  ],
  takeaway: 'Không tham quan; mỗi màn hình tự giải thích, biểu mẫu dài chia bước và lưu nháp, và luôn nói việc tiếp theo.',
}

const waitUx: ResourceDoc = {
  summary: 'Chờ là lúc hệ thống đang tải, đang gửi hoặc đang chờ người khác như quán nhận đơn hay quản trị viên duyệt. Chờ được thiết kế tốt nói rõ điều gì đang xảy ra và giữ người dùng ở nguyên chỗ.',
  sections: [
    {
      id: 'thresholds',
      title: 'Chọn chỉ báo theo thời gian chờ',
      body: (
        <>
          <DataTable
            head={['Thời gian', 'Hiện gì', 'Ví dụ trong bonbon']}
            rows={[
              ['Dưới 1 giây', 'Không hiện gì', 'Đổi tab, lọc danh sách'],
              ['1–3 giây', 'Nút đổi chữ và không bấm được nữa, hoặc vòng quay nhỏ', 'Đang gửi…'],
              ['Tải nội dung', 'Khung xương Skeleton theo hình nội dung', 'Danh sách đơn, thống kê'],
              ['Chờ người khác', 'Trạng thái rõ + thời hạn + sẽ được báo thế nào', 'Chờ quán xác nhận; hồ sơ chờ duyệt'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'patterns',
      title: 'Các mẫu chờ',
      body: (
        <>
          <H3>{'Nút đang gửi'}</H3>
          <P>
            {'Nút mờ đi, đổi chữ sang động từ đang làm và không bấm lại được, để không tạo hai đơn. Trên điện thoại, Button có loading hiện vòng quay thay cho chữ.'}
          </P>
          <Rules
            items={[
              { ok: true, caption: 'Nói việc đang làm', demo: <Button disabled><LoaderCircleIcon className="animate-spin" />{t('Đang gửi…')}</Button> },
              { ok: false, caption: 'Vòng quay không lời', demo: <Button disabled size="icon" aria-label={t('Đang tải…')}><LoaderCircleIcon className="animate-spin" /></Button> },
            ]}
          />
          <H3>Skeleton</H3>
          <P>
            {'Khung xương giữ đúng hình nội dung sắp hiện, để trang không nhảy khi dữ liệu tới. Không để trang trắng.'}
          </P>
          <div className="flex flex-col gap-2 rounded-xl border border-grey-200 p-4">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <H3>{'Cập nhật trực tiếp'}</H3>
          <P>
            {'Trạng thái đơn đến qua kết nối trực tiếp. Khi mất kết nối, nói điều đó và cách hệ thống tự xử lý: "Mất kết nối trực tiếp, đang tự tải lại mỗi 10 giây."'}
          </P>
        </>
      ),
    },
    {
      id: 'words',
      title: 'Chữ khi chờ',
      body: (
        <>
          <List
            items={[
              'Đang làm: động từ + dấu ba chấm: "Đang gửi…", "Đang tải…".',
              'Xong: nói kết quả: "Đã lưu món."',
              'Chờ người khác: nói ai, tới khi nào: "Chờ quán xác nhận".',
            ]}
          />
          <P>
            {'Vùng thông báo kết quả có '}
            <C>role="status"</C>
            {' hoặc '}
            <C>aria-live="polite"</C>
            {' để trình đọc màn hình đọc lên.'}
          </P>
          <Principle>{'Người dùng luôn biết đang chờ cái gì, và chờ tới bao giờ.'}</Principle>
        </>
      ),
    },
  ],
  takeaway: 'Không hiện gì dưới 1 giây, khoá nút khi gửi, Skeleton khi tải, và nói rõ ai đang làm gì khi chờ người khác.',
}

export const UX: Record<string, ResourceDoc> = { 'content-design': contentDesign, 'design-tokens': designTokens, handoffs, onboarding, 'wait-ux': waitUx }
