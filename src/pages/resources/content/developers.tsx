import { siteUrl } from '@/shared/config/sites'
import { buttonClass } from '@/shared/ui/button'
import { C, Code, DataTable, List, P, Principle } from '../doc'
import type { ResourceDoc } from '../doc'

const referenceLinks = (
  <div className="flex flex-wrap gap-2">
    <a href={siteUrl('developers')} className={buttonClass()}>
      {'Trang dành cho lập trình viên'}
    </a>
    <a href={siteUrl('developers', '/request')} className={buttonClass({ variant: 'secondary' })}>
      {'Xin quyền truy cập API'}
    </a>
  </div>
)

const overview: ResourceDoc = {
  summary: 'bonbon có một API REST duy nhất cho ứng dụng điện thoại, kênh người bán và trang quản trị. Các trang này tóm tắt những gì cần biết trước khi gọi API; từng endpoint, tham số và mã lỗi nằm trong tài liệu API đầy đủ.',
  sections: [
    {
      id: 'audiences',
      title: 'Endpoint theo người dùng',
      body: (
        <DataTable
          head={['Nhóm', 'Ai gọi', 'Ví dụ']}
          rows={[
            ['Chung', 'Mọi người, kể cả chưa đăng nhập', <C>/api/auth/login</C>],
            ['Khách', 'Ứng dụng điện thoại', <C>/api/orders</C>],
            ['Người bán', 'Kênh người bán, web và điện thoại', <C>/api/merchant/orders</C>],
            ['Quản trị', 'Trang quản trị', <C>/api/merchants</C>],
          ]}
        />
      ),
    },
    {
      id: 'start',
      title: 'Bắt đầu gọi API',
      body: (
        <>
          <List
            ordered
            items={[
              'Đọc trang Xác thực để lấy access token.',
              'Đọc trang Gửi yêu cầu để biết header và định dạng dữ liệu.',
              'Thử từng endpoint trong tài liệu tương tác, hoặc sinh client từ OpenAPI.',
            ]}
          />
          {referenceLinks}
        </>
      ),
    },
  ],
  takeaway: 'Một API cho mọi ứng dụng bonbon; tài liệu tương tác và OpenAPI là nguồn chính xác nhất.',
}

const authentication: ResourceDoc = {
  summary: 'Mọi lời gọi cần đăng nhập mang một access token. Token ngắn hạn, được làm mới bằng refresh token, và mang theo vai trò cùng quyền của người gọi.',
  sections: [
    {
      id: 'tokens',
      title: 'Lấy và làm mới token',
      body: (
        <>
          <P>
            {'Đăng nhập trả về một access token dạng JWT sống 30 phút và một refresh token sống 7 ngày. Gửi access token ở header Authorization, khi hết hạn thì đổi refresh token lấy cặp mới.'}
          </P>
          <Code>{`Authorization: Bearer eyJhbGciOiJIUzI1NiJ9…`}</Code>
          <Principle>
            {'Refresh token chỉ dùng được một lần: dùng lại một token cũ sẽ thu hồi cả chuỗi phiên.'}
          </Principle>
        </>
      ),
    },
    {
      id: 'roles',
      title: 'Vai trò và quyền',
      body: (
        <List
          items={[
            'Một tài khoản có thể vừa là khách vừa là người bán; mỗi token mang đúng một vai trò.',
            'Quyền như order:read, earnings:read nằm trong token, API kiểm tra quyền ở từng endpoint.',
            'Thao tác nhạy cảm như đổi mật khẩu hay cấu hình cần đã đăng nhập trong 10 phút gần nhất.',
          ]}
        />
      ),
    },
  ],
}

const makingRequests: ResourceDoc = {
  summary: 'Cách gửi yêu cầu tới API: định dạng dữ liệu, các header bonbon đọc, cách gửi lại an toàn và cách phân trang.',
  sections: [
    {
      id: 'format',
      title: 'Định dạng dữ liệu',
      body: (
        <List
          items={[
            'Gửi và nhận JSON, mã hoá UTF-8.',
            'Thời gian theo ISO 8601; tiền là số nguyên đồng, không số lẻ.',
          ]}
        />
      ),
    },
    {
      id: 'headers',
      title: 'Header bonbon đọc',
      body: (
        <DataTable
          head={['Header', 'Dùng để']}
          rows={[
            [<C>Authorization</C>, 'Access token của người gọi'],
            [<C>Accept-Language</C>, 'vi hoặc en: ngôn ngữ của câu lỗi trả về, đang triển khai'],
            [<C>X-Client-Channel</C>, 'WEB hoặc MOBILE, để ghi nhận nguồn gọi'],
            [<C>X-App-Platform</C>, 'ANDROID hoặc IOS; web không gửi'],
            [<C>X-App-Version</C>, 'Phiên bản ứng dụng điện thoại; thấp hơn bản tối thiểu thì nhận 426 APP_UPDATE_REQUIRED'],
            [<C>Idempotency-Key</C>, 'Bắt buộc khi đặt đơn và ghi nhận tiền'],
          ]}
        />
      ),
    },
    {
      id: 'idempotency',
      title: 'Gửi lại an toàn',
      body: (
        <>
          <P>
            {'Đặt đơn và ghi nhận tiền cần header Idempotency-Key. Gửi lại cùng khoá trả lại đúng kết quả cũ, không tạo bản thứ hai.'}
          </P>
          <Principle>{'Tạo khoá mới cho mỗi lần người dùng bấm, không cho mỗi lần thử lại.'}</Principle>
        </>
      ),
    },
    {
      id: 'paging',
      title: 'Phân trang',
      body: (
        <P>
          {'Danh sách nhận '}
          <C>page</C>
          {' từ 0 và '}
          <C>size</C>
          {' từ 1 đến 100, kết quả có '}
          <C>total</C>
          {' để tính số trang.'}
        </P>
      ),
    },
  ],
}

const errors: ResourceDoc = {
  summary: 'Mọi lỗi theo chuẩn Problem Details RFC 9457, gồm một mã ổn định cho chương trình và một câu cho người đọc.',
  sections: [
    {
      id: 'shape',
      title: 'Hình dạng một lỗi',
      body: (
        <>
          <Code>{`{
  "status": 422,
  "code": "OUT_OF_DELIVERY_RADIUS",
  "detail": "…",
  "errors": [{ "field": "addressId", "message": "…" }]
}`}</Code>
          <DataTable
            head={['Trường', 'Ý nghĩa']}
            rows={[
              [<C>code</C>, 'Mã ổn định để chương trình xử lý, không đổi giữa các phiên bản'],
              [<C>detail</C>, 'Câu hiển thị được cho người dùng'],
              [<C>errors</C>, 'Lỗi theo từng trường của biểu mẫu, nếu có'],
            ]}
          />
          <Principle>{'Chương trình rẽ nhánh theo code, không theo chữ trong detail.'}</Principle>
        </>
      ),
    },
  ],
}

const rateLimits: ResourceDoc = {
  summary: 'Đăng nhập, đăng ký, gửi liên hệ và tải ảnh có giới hạn theo địa chỉ IP hoặc theo tài khoản để chặn lạm dụng.',
  sections: [
    {
      id: 'when-limited',
      title: 'Khi vượt giới hạn',
      body: (
        <>
          <P>
            {'API trả về '}
            <C>429</C>
            {' kèm header '}
            <C>Retry-After</C>
            {', cho biết số giây nên chờ.'}
          </P>
          <Principle>{'Chờ đúng Retry-After rồi mới gửi lại; đừng thử lại liên tục.'}</Principle>
        </>
      ),
    },
  ],
}

const realtimeOrders: ResourceDoc = {
  summary: 'Kênh WebSocket đẩy thay đổi trạng thái đơn tới khách và quán ngay khi xảy ra, để không phải hỏi lại liên tục.',
  sections: [
    {
      id: 'connect',
      title: 'Kết nối',
      body: (
        <List
          ordered
          items={[
            <>
              {'Mở kết nối tới '}
              <C>/ws/orders</C>.
            </>,
            'Tin nhắn đầu tiên mang access token.',
            'Mỗi tin sau đó là một thay đổi trạng thái của một đơn bạn được xem.',
          ]}
        />
      ),
    },
    {
      id: 'reconnect',
      title: 'Khi mất kết nối',
      body: (
        <Principle>
          {'Tải lại danh sách đơn rồi mới kết nối lại, để không bỏ sót thay đổi trong lúc mất kết nối.'}
        </Principle>
      ),
    },
  ],
}

const apiReference: ResourceDoc = {
  summary: 'Tài liệu đầy đủ của từng endpoint, sinh từ chính mã nguồn backend nên luôn khớp với API đang chạy.',
  sections: [
    {
      id: 'interactive',
      title: 'Tài liệu tương tác và OpenAPI',
      body: (
        <>
          <List
            items={[
              'Tài liệu tương tác: xem và thử gọi từng endpoint ngay trên trình duyệt.',
              'Tài liệu OpenAPI 3 dạng JSON, dùng để sinh mã client cho ngôn ngữ của bạn.',
            ]}
          />
          {referenceLinks}
          <P>{'Cần hỗ trợ tích hợp? Gửi yêu cầu ở trang Liên hệ hỗ trợ và chọn chủ đề Khác.'}</P>
        </>
      ),
    },
  ],
}

export const DEVELOPERS: Record<string, Record<string, ResourceDoc>> = {
  'get-started': { overview, authentication, 'making-requests': makingRequests },
  api: { errors, 'rate-limits': rateLimits, 'realtime-orders': realtimeOrders },
  reference: { 'api-reference': apiReference },
}
