import { ChevronRightIcon, BellIcon, PlusIcon, SearchIcon, ShoppingBagIcon, TrashIcon } from 'lucide-react'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Stage } from '../components/parts'
import { LogoGrid, SwatchGrid } from '../assets'
import { BRAND_COLORS, CHART_COLORS, STATE_COLORS } from '../colors'
import { C, DataTable, H3, List, P, Principle, Rules } from '../doc'
import type { ResourceDoc } from '../doc'

const principles: ResourceDoc = {
  summary: 'Năm nguyên tắc mọi màn hình bonbon giữ, từ ứng dụng đặt món tới trang quản trị. Khi hai lựa chọn đều hợp lý, chọn cái giữ đúng các nguyên tắc này.',
  sections: [
    {
      id: 'content-first',
      title: 'Để nội dung nổi lên',
      body: (
        <>
          <P>
            {'Nền trắng và nhiều khoảng trống. Chữ nội dung màu đen; điều hướng, nhãn và mô tả màu xám. Người xem nhìn thấy món, đơn và con số trước, khung giao diện sau.'}
          </P>
          <Principle>{'Nếu khung giao diện gây chú ý hơn nội dung, hãy bớt khung.'}</Principle>
        </>
      ),
    },
    {
      id: 'one-main-action',
      title: 'Mỗi vùng một việc chính',
      body: (
        <>
          <P>
            {'Mỗi vùng có nhiều nhất một nút chính màu cam đậm. Các việc khác là nút viền, nút phụ hoặc nút chữ. Người xem không phải đoán bấm vào đâu.'}
          </P>
          <Rules
            items={[
              { ok: true, caption: 'Một nút chính, một nút phụ', demo: <><Button>{t('Nhận đơn')}</Button><Button variant="outline">{t('Từ chối đơn')}</Button></> },
              { ok: false, caption: 'Hai nút chính tranh nhau', demo: <><Button>{t('Nhận đơn')}</Button><Button>{t('Từ chối đơn')}</Button></> },
            ]}
          />
        </>
      ),
    },
    {
      id: 'selection-is-colour',
      title: 'Thứ đang chọn luôn nhìn ra ngay',
      body: (
        <P>
          {'Mục đang chọn như chip hay mục menu có nền cam nhạt và chữ cam đậm, tab đang chọn có gạch dưới màu cam. Rê chuột lên mục khác cho nền nhạt. Viền chỉ có quanh ô nhập, thẻ cần tách khỏi trang và bảng.'}
        </P>
      ),
    },
    {
      id: 'everyone',
      title: 'Dùng được cho mọi người',
      body: (
        <List
          items={[
            'Chữ nội dung đạt tương phản ít nhất 4,5:1; biểu tượng và viền điều khiển đạt 3:1.',
            'Mọi thứ bấm được cũng dùng được bằng bàn phím, với vòng viền khi chọn luôn hiện.',
            'Không dựa vào màu một mình: trạng thái có chữ, liên kết có gạch chân.',
            'Ứng dụng điện thoại đổi được cỡ chữ 100, 125 và 150 %; trang web chịu được trình duyệt phóng to 200 %, bố cục không vỡ.',
          ]}
        />
      ),
    },
    {
      id: 'one-product',
      title: 'Một sản phẩm trên mọi màn hình',
      body: (
        <P>
          {'Khách đặt món trên điện thoại, chủ quán làm việc trên cả điện thoại và web, quản trị viên trên web. Cùng một trạng thái đơn phải có cùng tên, cùng màu ở cả ba nơi.'}
        </P>
      ),
    },
  ],
  takeaway: 'Nội dung trước, một việc chính mỗi vùng, chọn bằng màu chữ, dùng được cho mọi người, và giống nhau trên mọi nền tảng.',
}

const logo: ResourceDoc = {
  summary: 'Logo bonbon là chú shiba bánh bao ngồi trong hộp giấy cạnh chữ bonbon. Tải bản phù hợp với chỗ bạn dùng và giữ các quy tắc bên dưới để logo luôn rõ.',
  sections: [
    {
      id: 'files',
      title: 'Chọn bản theo nền',
      body: (
        <>
          <P>
            {'Tất cả là ảnh PNG nền trong suốt. Logo có sẵn viền trắng nên đặt được trên cả nền sáng và nền tối. Logo ngang dùng cho đầu trang, logo đứng cho màn hình chờ và ảnh đại diện, biểu tượng cho chỗ rất nhỏ.'}
          </P>
          <LogoGrid />
        </>
      ),
    },
    {
      id: 'clear-space',
      title: 'Giữ khoảng trống và cỡ tối thiểu',
      body: (
        <List
          items={[
            t('Giữ khoảng trống quanh logo bằng ít nhất chiều cao của chữ “b”.'),
            t('Giữ logo ngang không nhỏ hơn 96 px chiều rộng, biểu tượng không nhỏ hơn 24 px.'),
            t('Dùng bản màu trên nền sáng, bản trắng trên nền tối.'),
          ]}
        />
      ),
    },
    {
      id: 'misuse',
      title: 'Không biến đổi logo',
      body: (
        <>
          <List
            items={[
              t('Không kéo giãn, xoay hoặc đổi tỷ lệ logo.'),
              t('Không đổi màu logo sang màu khác ngoài hai bản màu và trắng.'),
              t('Không thêm bóng đổ, viền hay hiệu ứng lên logo.'),
              t('Không đặt logo lên nền ảnh rối khiến khó nhìn.'),
            ]}
          />
          <Principle>{'Logo chỉ có hai màu: mực và trắng.'}</Principle>
        </>
      ),
    },
  ],
}

const color: ResourceDoc = {
  summary: 'Màu giúp người xem biết đâu là nội dung, việc chính, thứ đang chọn và việc cần để ý. Màu chia ba lớp là thang màu gốc, vai trò như accent hay textSecondary, rồi đến component. Màn hình chỉ dùng vai trò.',
  sections: [
    {
      id: 'brand-and-neutrals',
      title: 'Cam Bếp và xám ấm',
      body: (
        <>
          <P>
            {'Màu thương hiệu là cam #FF8A00 và cam sáng #FFB347, lấy từ logo. Nút chính dùng nền #FF8A00 với chữ nâu #6B3A00. Liên kết, chữ nhấn và viền focus dùng cam đậm #A85400 để đọc rõ trên nền trắng. Màu trung tính là các sắc xám.'}
          </P>
          <SwatchGrid colors={BRAND_COLORS} />
          <Principle>{'Mỗi màn hình một nút cam. Màu cam trên mảng lớn làm mất thứ bậc.'}</Principle>
        </>
      ),
    },
    {
      id: 'states',
      title: 'Màu trạng thái chỉ để báo trạng thái',
      body: (
        <>
          <P>
            {'Mỗi trạng thái có ba sắc: màu chính cho biểu tượng, nền nhạt Subtle và chữ trên nền nhạt onSubtle. Trạng thái luôn có chữ hoặc biểu tượng đi kèm, không chỉ dựa vào màu.'}
          </P>
          <SwatchGrid colors={STATE_COLORS} />
          <Principle>{'Màu trạng thái không dùng để trang trí.'}</Principle>
        </>
      ),
    },
    {
      id: 'charts',
      title: 'Biểu đồ dùng màu theo thứ tự cố định',
      body: (
        <>
          <P>
            {'Chuỗi thứ nhất luôn là số liệu của chính quán, màu cam. Chữ và nhãn trên biểu đồ dùng màu chữ, không dùng màu chuỗi.'}
          </P>
          <SwatchGrid colors={CHART_COLORS} />
        </>
      ),
    },
    {
      id: 'tokens',
      title: 'Một nguồn, hai giao diện, tự kiểm tra',
      body: (
        <P>
          {'Giá trị nằm trong repo bonbon-design, lệnh npm run sync sinh ra token cho web như '}
          <C>--bb-accent</C>
          {' và cho điện thoại như '}
          <C>theme.accent</C>
          {'. Mỗi vai trò có giá trị sáng và tối, và bộ kiểm thử đo độ tương phản WCAG của từng cặp chữ và nền ở cả hai giao diện.'}
        </P>
      ),
    },
  ],
  takeaway: 'Cam đậm cho việc chính và thứ đang chọn, xám ấm cho nội dung và khung, màu trạng thái chỉ cho trạng thái, và mọi cặp màu đều đạt chuẩn tương phản.',
}

const elevation: ResourceDoc = {
  summary: 'Độ nổi cho biết một lớp nằm trên trang hay nằm trong trang. bonbon gần như phẳng: chỉ những lớp nổi lên trên nội dung mới có bóng.',
  sections: [
    {
      id: 'flat-by-default',
      title: 'Phẳng là mặc định',
      body: (
        <>
          <P>
            {'Thẻ, bảng và khối số liệu nằm trong trang nên không có bóng. Chúng tách khỏi nhau bằng khoảng trống, nền be hoặc một đường kẻ mảnh.'}
          </P>
          <Rules
            items={[
              { ok: true, caption: 'Thẻ phẳng, tách bằng nền', demo: <div className="w-56 rounded-xl bg-white p-4 text-ui">{t('Đơn #{v0}', { v0: 1042 })}</div> },
              { ok: false, caption: 'Bóng đổ cho thứ không nổi', demo: <div className="w-56 rounded-xl bg-white p-4 text-ui shadow-xl">{t('Đơn #{v0}', { v0: 1042 })}</div> },
            ]}
          />
        </>
      ),
    },
    {
      id: 'one-shadow',
      title: 'Một bóng cho mọi lớp nổi',
      body: (
        <>
          <DataTable
            head={['Lớp', 'Ví dụ', 'Token']}
            rows={[
              ['Trang', 'Nội dung, thẻ, bảng', 'không bóng'],
              ['Thanh dính', 'Đầu trang khi cuộn', <C>bg-white/90 backdrop-blur</C>],
              ['Lớp nổi', 'Menu, popover, hộp thoại, sheet', <C>shadow-float</C>],
            ]}
          />
          <Stage>
            <div className="w-60 rounded-xl bg-white p-4 text-ui shadow-float">
              <p className="font-medium">shadow-float</p>
              <p className="text-muted-foreground">0 8px 28px / 8% · 0 1px 3px / 6%</p>
            </div>
          </Stage>
          <Principle>{'Nếu nó không che lên thứ khác, nó không có bóng.'}</Principle>
        </>
      ),
    },
    {
      id: 'mobile',
      title: 'Trên điện thoại',
      body: (
        <P>
          {'Sheet trượt từ dưới lên trên một lớp nền tối 40 %, không cần bóng. Thanh tab nổi ở đáy màn hình là lớp nổi duy nhất luôn hiện.'}
        </P>
      ),
    },
  ],
  takeaway: 'Khoảng trống và nền tách các khối; bóng chỉ dành cho thứ nổi lên trên.',
}

const iconography: ResourceDoc = {
  summary: 'Biểu tượng giúp nhận ra hành động và loại nội dung nhanh hơn. bonbon dùng bộ Lucide nét mảnh trên cả web và điện thoại.',
  sections: [
    {
      id: 'library',
      title: 'Một bộ biểu tượng',
      body: (
        <>
          <DataTable
            head={['Nền tảng', 'Thư viện', 'Ví dụ']}
            rows={[
              ['Web', <C>lucide-react</C>, <C>{"<SearchIcon aria-hidden=\"true\" />"}</C>],
              ['Android / iOS', <C>lucide-react-native</C>, <C>{'<Search color={theme.text} />'}</C>],
            ]}
          />
          <Stage>
            {[SearchIcon, ShoppingBagIcon, BellIcon, PlusIcon, TrashIcon, ChevronRightIcon].map((Icon, i) => (
              <Icon key={i} className="size-6 text-ink" strokeWidth={1.75} aria-hidden="true" />
            ))}
          </Stage>
        </>
      ),
    },
    {
      id: 'size-and-stroke',
      title: 'Cỡ đi theo chữ bên cạnh',
      body: (
        <DataTable
          head={['Cỡ', 'Dùng với', 'Nét']}
          rows={[
            ['16 px', 'Chữ 14 px: nút, menu, bảng', '2'],
            ['18–20 px', 'Đầu trang, nút lớn', '1.75'],
            ['24 px', 'Biểu tượng đứng riêng, thanh tab điện thoại', '1.75'],
          ]}
        />
      ),
    },
    {
      id: 'meaning',
      title: 'Biểu tượng đi cùng chữ',
      body: (
        <>
          <P>
            {'Biểu tượng đứng trước chữ và mang màu của chữ. Biểu tượng chỉ đứng một mình khi ý nghĩa rất quen như đóng, tìm, thêm, và luôn có aria-label nói việc nó làm. Biểu tượng trang trí có aria-hidden.'}
          </P>
          <Rules
            items={[
              { ok: true, caption: 'Biểu tượng cùng chữ', demo: <Button><PlusIcon />{t('Thêm món')}</Button> },
              { ok: false, caption: 'Biểu tượng lạ đứng một mình', demo: <Button size="icon" aria-label={t('Thêm món')}><ShoppingBagIcon /></Button> },
            ]}
          />
        </>
      ),
    },
    {
      id: 'illustrations',
      title: 'Hình minh hoạ cho trạng thái trống',
      body: (
        <P>
          {'Hình minh hoạ nét vẽ tay nằm ở '}
          <C>shared/ui/illustrations</C>
          {' trên cả hai nền tảng, dùng cho trạng thái trống và màn hình chào. Không dùng hình minh hoạ làm nút hay để lấp chỗ trống trong trang có nội dung.'}
        </P>
      ),
    },
  ],
  takeaway: 'Lucide, nét mảnh, cùng màu và cùng cỡ với chữ bên cạnh, và luôn có tên cho trình đọc màn hình.',
}

const layout: ResourceDoc = {
  summary: 'Bố cục quyết định người xem đọc theo thứ tự nào. bonbon dùng lưới 4 px, vài khung trang cố định và khoảng trống rộng giữa các nhóm.',
  sections: [
    {
      id: 'spacing',
      title: 'Khoảng cách theo bước 4 px',
      body: (
        <>
          <DataTable
            head={['Bước', 'Giá trị', 'Dùng cho']}
            rows={[
              ['xs', '4', 'Biểu tượng và chữ trong nhãn'],
              ['sm', '8', 'Nhãn và ô nhập; các nút đi cùng nhau'],
              ['md / lg', '12 / 16', 'Trong thẻ; lề trang trên điện thoại'],
              ['xl', '20', 'Giữa các ô của một biểu mẫu'],
              ['xxl / xxxl', '24 / 32', 'Giữa các nhóm; giữa các phần trong trang'],
            ]}
          />
          <P>
            {'Trên điện thoại các bước là token '}
            <C>spacing</C>
            {', trên web là lớp Tailwind theo bội số 4 px như '}
            <C>gap-2</C> = 8 px, <C>gap-6</C> = 24 px.
          </P>
        </>
      ),
    },
    {
      id: 'frames',
      title: 'Ba khung trang',
      body: (
        <DataTable
          head={['Khung', 'Ở đâu', 'Cấu trúc']}
          rows={[
            ['Trang công khai', 'Trang chủ, blog', 'Đầu trang dính, nội dung rộng tối đa 1440 px, chân trang be'],
            ['Trang tài liệu', 'Trợ giúp, thương hiệu', 'Tab ở trên, mục lục trái, nội dung giữa, tiêu đề phải'],
            ['Khu làm việc', 'Người bán, quản trị', 'Đầu trang, thanh trái theo nhóm, nội dung, chân trang mỏng'],
          ]}
        />
      ),
    },
    {
      id: 'touch',
      title: 'Vùng chạm đủ lớn',
      body: (
        <>
          <P>
            {'Trên điện thoại mọi thứ bấm được cao ít nhất 48, tức touchTarget.min, lớn hơn mức 44 pt của iOS và bằng 48 dp của Android. Nút chuyển trạng thái đơn của người bán cao 56, tức touchTarget.large, vì họ bấm khi tay bận.'}
          </P>
          <Principle>{'Khoảng cách gần nghĩa là liên quan; muốn tách nhóm thì tăng khoảng trống trước khi thêm đường kẻ.'}</Principle>
        </>
      ),
    },
  ],
  takeaway: 'Bước 4 px, ba khung trang, nhóm bằng khoảng trống, và vùng chạm 48 trở lên.',
}

const material: ResourceDoc = {
  summary: 'Chất liệu là các bề mặt nội dung nằm lên. bonbon có bốn bề mặt, mỗi cái một vai trò; không dùng kính mờ hay chuyển màu trừ đầu trang dính.',
  sections: [
    {
      id: 'surfaces',
      title: 'Bốn bề mặt',
      body: (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { cls: 'bg-white ring-1 ring-grey-200', name: 'background', use: 'Trang, thẻ, hộp thoại' },
              { cls: 'bg-beige-50', name: 'beige-50', use: 'Số liệu, biểu đồ, chân trang' },
              { cls: 'bg-grey-100', name: 'muted', use: 'Ô nhập, nút phụ, rê chuột' },
              { cls: 'bg-ink text-white', name: 'button', use: 'Nút chính' },
            ].map((s) => (
              <div key={s.name} className="flex flex-col gap-2">
                <div className={`flex h-24 items-end rounded-xl p-3 font-mono text-small ${s.cls}`}>{s.name}</div>
                <p className="text-ui text-muted-foreground">{s.use}</p>
              </div>
            ))}
          </div>
          <Principle>{'Nền be nghĩa là "đây là số liệu để đọc", không phải "đây là vùng để nhập".'}</Principle>
        </>
      ),
    },
    {
      id: 'translucency',
      title: 'Trong suốt chỉ ở đầu trang dính',
      body: (
        <P>
          {'Đầu trang công khai trắng 90 % và làm mờ nội dung cuộn bên dưới để giữ người xem biết mình đang ở đâu. Không bề mặt nào khác trong suốt.'}
        </P>
      ),
    },
    {
      id: 'images',
      title: 'Ảnh là một bề mặt',
      body: (
        <P>
          {'Ảnh món và ảnh quán bo góc như thẻ. Khi chưa có ảnh, ô ảnh để trống màu image-slot, không đặt ảnh mẫu.'}
        </P>
      ),
    },
  ],
}

const motion: ResourceDoc = {
  summary: 'Chuyển động cho biết điều gì vừa thay đổi. bonbon dùng chuyển động ngắn và ít; người xem không phải chờ hiệu ứng xong mới làm tiếp.',
  sections: [
    {
      id: 'feedback',
      title: 'Chuyển động là phản hồi, không phải trang trí',
      body: (
        <DataTable
          head={['Chuyển động', 'Khi nào', 'Thời gian']}
          rows={[
            ['Đổi màu', 'Rê chuột, chọn', '150 ms (transition-colors)'],
            ['Mũi tên dịch 2 px', 'Rê chuột lên thẻ dẫn sang trang khác', '150 ms'],
            ['Ảnh phóng 3 %', 'Rê chuột lên thẻ bài viết', '300 ms'],
            ['Sheet trượt lên', 'Mở sheet trên điện thoại', 'mặc định hệ thống'],
          ]}
        />
      ),
    },
    {
      id: 'reduced-motion',
      title: 'Tôn trọng "giảm chuyển động"',
      body: (
        <>
          <P>
            {'Khi thiết bị bật giảm chuyển động qua '}
            <C>prefers-reduced-motion</C>, <C>motion-reduce:</C>
            {', hiệu ứng xuất hiện dần và phóng ảnh tắt. Nội dung vẫn hiện đầy đủ, chỉ không di chuyển.'}
          </P>
          <Principle>{'Nếu bỏ chuyển động mà người xem vẫn hiểu, chuyển động đó phải ngắn hơn 300 ms.'}</Principle>
        </>
      ),
    },
  ],
}

const shapes: ResourceDoc = {
  summary: 'Hình dạng cho biết một thứ là gì trước khi đọc chữ: góc 10 px là thứ để bấm hoặc nhập, góc 12 px là bề mặt chứa nội dung, hình tròn chỉ cho ảnh đại diện, công tắc và chấm trạng thái.',
  sections: [
    {
      id: 'radius',
      title: 'Năm mức bo góc',
      body: (
        <>
          <Stage>
            {[
              { r: 'rounded-[20px]', name: 'sheet', px: '20' },
              { r: 'rounded-[12px]', name: 'card', px: '12' },
              { r: 'rounded-[10px]', name: 'control', px: '10' },
              { r: 'rounded-[4px]', name: 'xs', px: '4' },
            ].map((s) => (
              <div key={s.name} className="flex flex-col items-center gap-2">
                <div className={`h-16 w-24 border-2 border-ink bg-surface ${s.r}`} />
                <span className="text-body-sm">
                  {s.name} · {s.px}
                </span>
              </div>
            ))}
          </Stage>
          <DataTable
            head={['Bo góc', 'Dùng cho']}
            rows={[
              ['control · 10 px', 'Nút, ô nhập, chọn, chip, tab, nút biểu tượng'],
              ['card · 12 px', 'Thẻ, ảnh, hộp thoại, menu, banner'],
              ['sheet · 20 px', 'Mép trên của bottom sheet'],
              ['xs · 4 px', 'Nhãn trạng thái, dấu rất nhỏ'],
              ['full', 'Chỉ ảnh đại diện, công tắc, chấm trạng thái'],
            ]}
          />
        </>
      ),
    },
    {
      id: 'consistency',
      title: 'Cùng loại thì cùng hình',
      body: (
        <>
          <Rules
            items={[
              { ok: true, caption: 'Nút và ô nhập cùng bo 10 px', demo: <div className="flex w-full max-w-xs flex-col gap-2 rounded-card bg-surface p-3"><Input placeholder={t('Tìm')} /><Button>{t('Tìm')}</Button></div> },
              { ok: false, caption: 'Nút tròn hai đầu giữa các nút bo 10 px', demo: <><Button>{t('Lưu')}</Button><Button variant="outline" className="rounded-full">{t('Huỷ')}</Button></> },
            ]}
          />
          <Principle>{'Đừng đổi bo góc của một component để nó "nổi bật"; dùng loại khác của nó.'}</Principle>
        </>
      ),
    },
  ],
}

const typography: ResourceDoc = {
  summary: 'Chữ mang hầu hết thông tin của bonbon. Một họ chữ cho mỗi nền tảng (Inter trên web, Be Vietnam Pro trên điện thoại), với tám kiểu có tên dùng chung, để mọi trang có cùng nhịp đọc.',
  sections: [
    {
      id: 'typeface',
      title: 'Một họ chữ: Inter trên web',
      body: (
        <>
          <P>
            {'Inter gọn và thẳng hơn, hợp với bảng dày đặc; bản Inter Variable có đủ dấu tiếng Việt. Độ đậm: 400 cho nội dung, 500 cho nhãn, 600 chỉ cho tiêu đề. Dòng phụ trong một khối luôn nhỏ hơn và nhạt hơn dòng chính.'}
          </P>
          <a href="https://fonts.google.com/specimen/Be+Vietnam+Pro" target="_blank" rel="noreferrer" className="text-link w-fit">
            {t('Tải font trên Google Fonts')}
          </a>
        </>
      ),
    },
    {
      id: 'scale',
      title: 'Tám kiểu chữ',
      body: (
        <>
          <div className="flex flex-col divide-y divide-border rounded-card border">
            {[
              { cls: 'text-display', name: 'display', spec: '40 / 48 · 700', use: 'Tiêu đề landing, một lần mỗi trang' },
              { cls: 'text-title-1', name: 'title-1', spec: '28 / 36 · 700', use: 'Tiêu đề trang' },
              { cls: 'text-title-2', name: 'title-2', spec: '22 / 28 · 600', use: 'Tiêu đề phần' },
              { cls: 'text-title-3', name: 'title-3', spec: '18 / 24 · 600', use: 'Tiêu đề thẻ, hộp thoại' },
              { cls: 'text-body', name: 'body', spec: '16 / 24 · 400', use: 'Nội dung, ô nhập' },
              { cls: 'text-body-sm', name: 'body-sm', spec: '14 / 20 · 400', use: 'Mô tả, bảng, danh sách dày' },
              { cls: 'text-label', name: 'label', spec: '14 / 20 · 600', use: 'Nút, tab, nhãn ô nhập, chip' },
              { cls: 'text-caption', name: 'caption', spec: '12 / 16 · 500', use: 'Thời gian, nhãn trạng thái, gợi ý' },
            ].map((s) => (
              <div key={s.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3">
                <span className={`${s.cls} min-w-0`}>{t('Đặt món ngay trong khu')}</span>
                <span className="shrink-0 font-mono text-caption text-text-tertiary">
                  text-{s.name} · {s.spec} · {s.use}
                </span>
              </div>
            ))}
          </div>
          <P>
            {'Điện thoại dùng đúng tám kiểu này qua '}
            <C>{'<Text variant="title1">'}</C>
            {'; cỡ display chỉ dùng trên web.'}
          </P>
        </>
      ),
    },
    {
      id: 'emphasis',
      title: 'Quy tắc nhấn mạnh',
      body: (
        <>
          <DataTable
            head={['Cách', 'Dùng khi', 'Không dùng khi']}
            rows={[
              ['Đậm 600', 'Một con số hay tên người đọc cần thấy trước: tổng tiền, giờ giao', 'Cả câu, cả đoạn'],
              ['Nghiêng', 'Trích lời khách trong đánh giá', 'Chữ giao diện: dấu tiếng Việt khó đọc khi nghiêng'],
              ['Gạch chân', 'Liên kết trong đoạn văn', 'Nhấn mạnh: người đọc tưởng là liên kết'],
              ['Màu chữ', 'Ba mức: chính, phụ, chú thích; màu liên kết', 'Tô màu để nhấn mạnh; chữ đỏ không phải lỗi'],
              ['Chữ hoa', 'Không dùng; viết hoa chữ đầu câu', 'Nhãn nút, tiêu đề mục'],
            ]}
          />
          <H3>{'Chữ phóng to'}</H3>
          <P>
            {'Mọi cỡ tính bằng rem nên phóng cùng nhau khi người dùng phóng to trình duyệt; trên điện thoại người dùng chọn 100, 120 hoặc 140 %. Đừng cố định chiều cao khối chứa chữ.'}
          </P>
        </>
      ),
    },
  ],
  takeaway: 'Inter trên web, tám kiểu có tên, ba mức màu chữ, in đậm có chừng mực, và mọi khối chịu được chữ phóng to.',
}

export const DESIGN_LANGUAGE: Record<string, ResourceDoc> = {
  'design-principles': principles,
  logo,
  color,
  elevation,
  iconography,
  layout,
  material,
  motion,
  shapes,
  typography,
}
