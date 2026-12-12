# StreetBite

[English](README.md) · **Tiếng Việt**

StreetBite là ứng dụng web cho điện thoại, giúp khách nước ngoài tìm và gọi món ăn đường phố ở Hà Nội, đồng thời giúp các quán gia đình đón khách mà không phải làm thêm việc. Đây là đồ án môn Tương tác người – máy (HCI / UI-UX) tại HUST.

- **Bản đang chạy:** `https://streetbite.pages.dev`
- **Bản prototype cũ:** `https://cabdfc66.streetbite.pages.dev` (git tag `prototype-v1`)

## Mục lục

1. [Ứng dụng làm được gì](#ứng-dụng-làm-được-gì)
2. [Đăng nhập](#đăng-nhập)
3. [Cách hoạt động](#cách-hoạt-động)
4. [Cài đặt và chạy trên máy](#cài-đặt-và-chạy-trên-máy)
5. [Kiểm thử](#kiểm-thử)
6. [Triển khai](#triển-khai)
7. [Dữ liệu, ảnh, bản đồ và đồng hồ trình diễn](#dữ-liệu-ảnh-bản-đồ-và-đồng-hồ-trình-diễn)
8. [Cấu trúc thư mục](#cấu-trúc-thư-mục)
9. [Giới hạn hiện tại](#giới-hạn-hiện-tại)
10. [Tài liệu khác](#tài-liệu-khác)

## Ứng dụng làm được gì

StreetBite có ba phần dùng chung một máy chủ, nên mọi điện thoại thấy cùng một dữ liệu sau khoảng 10 giây.

**Khách** (`/`, tiếng Anh hoặc tiếng Việt)
- Đặt **Safety Profile** (chế độ ăn và dị ứng). Mỗi món có một nhãn: *Fits you* (hợp), *Ask first* (hỏi trước) hoặc *Not for you* (không hợp), luôn kèm lý do.
- Tìm quán bằng ô tìm kiếm và bộ lọc: đang mở, hợp chế độ ăn, giá, loại món, khoảng cách. Quán được xếp theo thứ tự công bằng, đổi mỗi ngày; không xếp hạng, không quảng cáo quán nào.
- Gọi món, rồi đưa chủ quán xem **thẻ tiếng Việt cỡ lớn** có sẵn lời dặn về chế độ ăn. Thẻ câu hỏi hỏi chủ quán từng thành phần một.
- **Nghe** cách đọc tên món hoặc cả đơn bằng tiếng Việt, và mở **Câu hay dùng** (gọi món, chỉnh món, ăn kiêng và dị ứng, trả tiền, chào hỏi) từ thẻ gọi món hoặc màn Hướng dẫn: chữ Việt cỡ lớn để đưa người bán xem, có nút Nghe, dùng được cả khi offline nếu đã mở danh sách lúc có mạng.
- Xem quán trên **bản đồ**, có đường đi bộ từ chỗ khách đang đứng. Bản đồ của khu vực có thể **lưu về máy để dùng offline**.
- Báo thông tin sai và đăng ký tour ẩm thực đi bộ của hội.
- Dùng **khi mất mạng** với dữ liệu tải lần cuối. Có thể cài ra màn hình chính.

**Chủ quán** (`/vendor`, tiếng Việt)
- Đăng nhập bằng số quán và mã PIN 6 số, rồi bấm `1` (mở), `2` (hết hàng) hoặc `3` (nghỉ hôm nay). Điện thoại của khách đổi theo sau khoảng 10 giây.
- Quán chưa có trên StreetBite đăng ký ở `/vendor/register`.

**Hội ẩm thực phường** (`/admin`, tiếng Việt)
- Sửa thông tin quán và món, kể cả ảnh (tải ảnh lên từ điện thoại hoặc máy tính).
- Duyệt hoặc từ chối góp ý của khách, yêu cầu đặt tour và đăng ký quán.
- Tạo mã PIN cho chủ quán, đặt đồng hồ trình diễn dùng chung và đặt lại dữ liệu mẫu.
- Xem kênh Zalo giả lập ở `/admin/zalo`. Chưa có kết nối Zalo hay SMS thật.

## Đăng nhập

| Ai | Ở đâu | Cách |
|---|---|---|
| Khách | `/` | Không cần tài khoản. Hồ sơ, đơn và quán đã lưu nằm trên điện thoại. |
| Chủ quán | `/vendor?stall=N` (N là số quán) | Số quán + mã PIN 6 số. Hội tạo PIN trong back office: mở quán → **Mã PIN cho chủ quán** → **Tạo mã PIN mới**. PIN chỉ hiện một lần. Phiên đăng nhập kéo dài 30 ngày. Sai PIN 5 lần thì quán đó bị khoá đăng nhập 15 phút; tạo PIN mới sẽ mở khoá và đăng xuất phiên cũ. |
| Quán mới | `/vendor/register` | Không cần tài khoản. Hội gọi lại và duyệt trong mục **Đăng ký quán**. |
| Nhân viên hội | `/admin` | Tài khoản riêng `hoi`, `lan`, `minh`, `thu`, quyền như nhau. Back office hiện tên người đang đăng nhập. Phiên kéo dài 12 giờ. Sai mật khẩu 5 lần thì tài khoản đó bị khoá 15 phút. |

**Mật khẩu và mã PIN không bao giờ nằm trong git.** Của bản đang chạy được giữ trong file `.env` ở thư mục gốc của repo, file này bị git bỏ qua. Hãy xin file này từ người phụ trách dự án.

| Biến trong `.env` | Chứa gì |
|---|---|
| `SB_ADMIN_PASSWORD` | Mật khẩu của `hoi` |
| `SB_ADMIN_PASSWORD_LAN`, `SB_ADMIN_PASSWORD_MINH`, `SB_ADMIN_PASSWORD_THU` | Mật khẩu của ba tài khoản còn lại |
| `SB_PIN_STALL_01` … `SB_PIN_STALL_12` | Các mã PIN chủ quán đã tạo |

Trên máy của bạn thì bạn tự chọn mật khẩu (xem [Cài đặt và chạy trên máy](#cài-đặt-và-chạy-trên-máy)). Cơ sở dữ liệu chỉ lưu bản băm (hash) của mật khẩu và PIN.

## Cách hoạt động

```
 Điện thoại khách         Điện thoại chủ quán    Máy tính của hội
 (app React, bản offline  (/vendor)              (/admin)
  trong service worker)
      │                        │                        │
      └───────────── HTTPS /api/* ──────────────────────┘
                               │
                 Cloudflare Pages Function (Hono)
                 dùng chung quy tắc với app
                               │
                    Cloudflare D1 (SQLite)
```

- **Một project Cloudflare Pages** (`app/`) phục vụ cả app React lẫn API. Chỉ `/api/*` chạy code (`app/functions/api/[[route]].ts` → app Hono trong `app/server/`); mọi đường dẫn khác là file tĩnh.
- **Dữ liệu** nằm trong cơ sở dữ liệu Cloudflare D1, gắn với tên `DB`. Cấu trúc bảng ở `app/migrations/` (`0001` các bảng chính, `0002` ảnh tải lên, `0003` đăng ký quán, `0004` đếm lượt mở thẻ gọi món).
- **Quy tắc nghiệp vụ** trong `app/src/domain/` chạy giống hệt ở app và ở máy chủ: món có hợp chế độ ăn không, quán có đang mở không, đọc tin nhắn của chủ quán, thẻ gọi món, kiểm tra đặt tour, khoảng cách và giờ Việt Nam.
- **Đồng bộ.** App của khách tải ảnh chụp (snapshot) toàn bộ quán khi mở, rồi tải lại mỗi 10 giây và mỗi khi app được mở lại. App giữ bản cuối để dùng offline và báo "Offline · showing what we knew at …" khi dữ liệu đã cũ.
- **Offline.** Service worker (vite-plugin-pwa) giữ sẵn app, phông chữ và ảnh nhỏ (tổng khoảng 1,7 MB). Ảnh lớn, âm thanh đã nghe, ảnh tải lên và code bản đồ được giữ lại từ lần dùng đầu tiên. File bản đồ (khoảng 8 MB) chỉ được lưu khi khách bấm lưu.
- **Giao diện.** Tailwind CSS; các component nền shadcn/ui (Radix) ở `app/src/components/ui/`, component riêng của StreetBite ở `app/src/ui/`. Mọi màu cho chế độ sáng, tối và nắng là biến trong `app/src/styles/theme.css`; xem `docs/requirements/05-design-system.md`.
- **Dịch vụ bên ngoài**, chỉ dùng khi cần:
  - Bản đồ: bản đồ vector của riêng dự án cho khu vực có quán (`app/public/map/hanoi.pmtiles`, dữ liệu Protomaps, vẽ bằng `protomaps-leaflet` trên Leaflet). Ngoài khu vực đó mới dùng tile của OpenStreetMap.
  - Đường đi bộ: máy chủ OSRM công cộng `routing.openstreetmap.de`. Vị trí của khách chỉ được gửi đi khi vẽ đường.
  - Phát âm: giọng đọc của Google Translate, luôn đi qua `/api/say` của dự án. Điện thoại không bao giờ gọi thẳng Google; chỉ cụm từ được gửi đi, mỗi âm chỉ tải một lần rồi được lưu cache. Khi mất mạng, app dùng giọng tiếng Việt có sẵn của điện thoại, nếu máy có.
- **Bảo mật.** Phiên đăng nhập của hội và chủ quán là cookie HTTP-only. Mọi thay đổi phải gửi từ chính trang web (same-origin). Đăng nhập sai 5 lần thì bị khoá. Góp ý, đặt tour, đăng ký quán và phát âm đều bị giới hạn số lần theo địa chỉ mạng.

## Cài đặt và chạy trên máy

Cần **Node 22.18 trở lên** (các script viết bằng TypeScript, Node chạy trực tiếp) và git. Chạy mọi lệnh trong thư mục `app/`.

```bash
git clone git@github.com:milephm/uiux.git streetbite
cd streetbite/app
npm install
npm run build                                                  # build app vào dist/
npx wrangler d1 migrations apply streetbite-preview --local    # tạo cơ sở dữ liệu trên máy
SB_ADMIN_PASSWORD='mat-khau-tu-10-ky-tu' npm run admin:password -- local          # tài khoản hoi
SB_ADMIN_PASSWORD='mat-khau-khac' npm run admin:password -- local lan             # tuỳ chọn: lan, minh, thu
npx wrangler pages dev dist                                    # http://localhost:8788
```

Trong PowerShell, đặt biến trước: `$env:SB_ADMIN_PASSWORD='…'; npm run admin:password -- local`.

Script băm mật khẩu ngay trên máy, chỉ lưu bản băm và không bao giờ in mật khẩu ra. Nếu tài khoản chưa có thì script tạo mới; đặt mật khẩu cũng mở khoá tài khoản đó.

Sau đó mở:
- `http://localhost:8788` cho app của khách;
- `http://localhost:8788/admin` cho back office (tài khoản `hoi`, hoặc tài khoản khác bạn đã đặt mật khẩu);
- `http://localhost:8788/vendor?stall=1` cho chủ quán, sau khi đã tạo PIN cho quán 1 trong back office;
- `http://localhost:8788/vendor/register` cho quán muốn đăng ký.

**Lưu ý**
- Cơ sở dữ liệu trên máy nằm ở `app/.wrangler/`, không commit. Ở lần gọi đầu tiên, nó được nạp 27 quán mẫu (`SEED = "demo"` trong `wrangler.toml`). Muốn làm lại từ đầu, vào back office chọn **Công cụ → Đặt lại dữ liệu mẫu**. Thao tác này giữ tài khoản, mã PIN và ảnh tải lên; xoá trạng thái quán, góp ý, yêu cầu tour và đăng ký quán; đưa đồng hồ về giờ thật.
- Sửa app xong thì chạy lại `npm run build`, vì `wrangler pages dev` phục vụ những gì có trong `dist/`.
- `npm run dev` (Vite, cổng 5173) chỉ chạy giao diện, không có API, nên app của khách dừng ở "Could not load the stalls". Chỉ dùng khi sửa giao diện và kiểm bằng test.
- **Chạy trên điện thoại cùng Wi-Fi:** chạy `npx wrangler pages dev dist --ip 0.0.0.0`. Cookie đăng nhập và service worker cần HTTPS hoặc `localhost`, nên trên điện thoại thì back office, trang chủ quán và chế độ offline chỉ chạy được trên bản đã triển khai.

## Kiểm thử

```bash
npm test             # test unit, component và server (Vitest; test server dùng D1 thật trên máy)
npm run typecheck
npm run lint
npm run e2e          # build rồi chạy test end-to-end và test khả năng tiếp cận (Playwright)
```

Lần đầu, cài trình duyệt cho test bằng `npx playwright install chromium`.

`npm run e2e` tự mở máy chủ ở cổng 4173 (cổng này phải đang trống). Test dùng một cơ sở dữ liệu mới trên máy với 8 quán giả và một mật khẩu admin chỉ dành cho test. Các test chạy lần lượt vì dùng chung cơ sở dữ liệu đó, và không bao giờ gọi tới máy chủ bản đồ, chỉ đường hay Google thật.

| File | Kiểm tra |
|---|---|
| `e2e/scenarios.spec.ts` | Các kịch bản của khách, khả năng tiếp cận (axe), bố cục ở 390 × 844 |
| `e2e/redesign.spec.ts` | Chế độ sáng, tối, nắng; cỡ chữ lớn nhất; ảnh khi offline; dung lượng một lượt dùng và precache dưới 2 MB; thứ tự công bằng |
| `e2e/mvp.spec.ts` | Luồng hai thiết bị (chủ quán → khách, góp ý → back office, đặt tour → "Zalo của Hội", đồng hồ dùng chung), dùng offline, khoá PIN, bản đồ và đường đi, khả năng tiếp cận của trang chủ quán và back office |

Ảnh chụp màn hình chỉ chụp khi yêu cầu: `SHOTS=1 npm run e2e` ghi vào `app/e2e/screenshots/`, thư mục này không commit.

## Triển khai

Trang web là project Cloudflare Pages tên `streetbite`. Bản chính (`https://streetbite.pages.dev`) được triển khai từ nhánh `main`. Cần tài khoản Cloudflare có quyền vào project. Chạy các lệnh trong `app/`.

1. Đăng nhập một lần: `npx wrangler login`.
2. Nếu `app/migrations/` có file mới, áp dụng nó: `npx wrangler d1 migrations apply streetbite-preview --remote`.
3. Build và triển khai: `npm run build && npx wrangler pages deploy dist --project-name streetbite --branch main`.
4. Kiểm tra `https://streetbite.pages.dev/api/snapshot` trả về danh sách quán, rồi đăng nhập back office.
5. Nếu dữ liệu mẫu thay đổi (`app/src/demo/`), áp dụng bằng **Công cụ → Đặt lại dữ liệu mẫu**.

**Đổi mật khẩu trên bản đang chạy:** `SB_ADMIN_PASSWORD='…' npm run admin:password -- remote [tên]` (bỏ trống tên thì là `hoi`), rồi cập nhật `.env`. Các phiên đang đăng nhập vẫn giữ nguyên.

**Thử trước khi đưa lên bản chính:** triển khai dưới tên nhánh khác, ví dụ `--branch test`, Pages sẽ phục vụ ở `https://test.streetbite.pages.dev`. Bản thử dùng **chung cơ sở dữ liệu** với bản chính, nên sửa hay đặt lại dữ liệu ở đó cũng đổi luôn bản đang chạy.

**Cơ sở dữ liệu** tên là `streetbite-preview` vì ban đầu được tạo cho bản thử; tên được giữ nguyên để tài khoản và PIN không bị mất. Id của nó nằm trong `wrangler.toml` và không phải bí mật.

**Làm từ đầu:**
1. Chạy `npx wrangler d1 create <tên>`.
2. Ghi tên và `database_id` vừa in ra vào `wrangler.toml`.
3. Ghi tên vào `DATABASE` trong `scripts/set-admin-password.ts` và `e2e/setup.ts`.
4. Áp dụng migration với `--remote`, đặt mật khẩu và triển khai.
5. Tạo PIN cho từng quán trong back office.

**Giữ nguyên những điều sau:**
- Không thêm `404.html`: Pages trả `index.html` cho mọi đường dẫn, nhờ vậy các đường dẫn của app mới chạy được.
- `app/public/_headers` bắt trình duyệt kiểm tra `sw.js` và manifest mỗi lần vào, nên điện thoại nhận bản mới ở lần mở app có mạng kế tiếp.

## Dữ liệu, ảnh, bản đồ và đồng hồ trình diễn

### Dữ liệu mẫu
27 quán có thật ở Hà Nội:
- 12 quán ở phố cổ (#1–12);
- 10 quán quanh Đại học Bách Khoa Hà Nội (#13–22);
- 5 quán ở các quận khác (#23–27).

Tên, địa chỉ, giờ mở, món và giá lấy từ trang của chính quán, beFood và báo chí (`docs/demo-data/`). Thành phần món lấy từ mô tả của quán cộng với công thức đã đăng trên mạng, nguồn ghi trong `docs/demo-data/recipes.json`. Cả 126 món được ghi là đã xác nhận ngày 28/11/2026.

Vì là đồ án môn học, các quán được coi như đã đồng ý tham gia và cho phép dùng ảnh, việc chủ quán xác nhận món cũng được coi như đã có. Trước khi ra mắt thật, từng chủ quán cần xác nhận món trực tiếp. Các test dùng 8 quán giả (`app/src/fixtures/`).

### Ảnh
Mỗi ảnh có hai cỡ: ảnh nhỏ đi kèm app để dùng offline, ảnh lớn được tải khi mở trang của nó. Ảnh mẫu là các file trong `app/public/photos/`, lấy từ trang beFood hoặc website của từng quán. `docs/demo-data/README.md` ghi rõ ảnh nào lấy từ đâu, và quán, món nào không có ảnh.

```bash
npm run photos:manifest   # tìm lại ảnh và viết lại docs/demo-data/photos.json
npm run photos:fetch      # tải ảnh về app/public/photos/ và app/src/demo/photos.ts
npm run photos:fixtures   # vẽ lại ảnh đơn giản cho 8 quán test
```

Các lệnh này chỉ chạy bằng tay, không bao giờ chạy lúc build hay test.

**Thêm ảnh trong back office.** Trong trình sửa quán hoặc món, mở nhóm **Ảnh** và chọn **Tải ảnh lên**. Trên điện thoại có thể chụp ảnh luôn.
1. Trình duyệt thu ảnh về 240 px và 800 px (WebP, hoặc JPEG nếu trình duyệt không tạo được WebP).
2. Trình duyệt gửi cả hai lên `POST /api/admin/photos`.
3. Máy chủ lưu chúng trong bảng D1 `uploads` và phục vụ ở `GET /api/photos/<id>`.
4. Bấm **Lưu** để lưu quán hoặc món kèm ảnh mới.

Vẫn có thể gõ địa chỉ ảnh như trước. Tài khoản Cloudflare chưa bật R2; nếu sau này chuyển ảnh sang R2 thì chỉ cần sửa `app/server/photoStore.ts`.

### Bản đồ
`app/public/map/hanoi.pmtiles` (khoảng 8 MB) được cắt từ bản build Protomaps bằng `npm run map:build`. `docs/map-data.md` ghi vùng bản đồ, mức zoom, nguồn và ghi công.

Khách lưu bản đồ một lần trong **Settings** hoặc **Explore → Map** ("Save the map for offline"); app không bao giờ tự tải khi khách chưa bấm. Trước khi lưu, bản đồ tải dần từng phần cần thiết từ chính file đó.

### Đồng hồ trình diễn
Trạng thái mở cửa, bộ lọc **Open now** và bữa ăn hiện ở trang Home phụ thuộc vào giờ. Đồng hồ dùng chung cho mọi thiết bị:
- Đặt ở **Công cụ → Đồng hồ trình diễn (giờ Việt Nam)**, ví dụ 08:00; điện thoại đổi theo sau khoảng 10 giây.
- **Dùng giờ thật** đưa về giờ thật.
- Đặt lại dữ liệu mẫu cũng đưa về giờ thật, nên đặt đồng hồ sau khi đặt lại.

## Cấu trúc thư mục

| Thư mục | Chứa |
|---|---|
| `app/src/domain/` | Logic thuần: món hợp chế độ ăn, trạng thái mở cửa, đọc tin nhắn, thẻ gọi món, đặt tour, khoảng cách. Cố định múi giờ Việt Nam; không có DOM, không gọi mạng. |
| `app/src/screens/` | Màn hình của khách (`visitor/`), chủ quán (`vendor/`) và back office (`admin/`) |
| `app/src/ui/` | Component của StreetBite (ảnh, hàng danh sách, bản đồ, nút nghe, bản đồ offline…) |
| `app/src/components/ui/` | Component nền shadcn/ui |
| `app/src/map/` | Đọc file bản đồ, kể cả từ bản đã lưu offline |
| `app/src/state/` | Đồng bộ snapshot, dữ liệu riêng của điện thoại (hồ sơ, đơn, quán đã lưu), đường đi, bản đồ offline, trạng thái back office |
| `app/src/i18n/` | Toàn bộ chữ trên giao diện, tiếng Anh (`en.ts`) và tiếng Việt (`vi.ts`) |
| `app/server/` | API: route, đăng nhập, phiên, khoá đăng nhập, giới hạn số lần, kho ảnh, Zalo giả lập, nạp dữ liệu mẫu |
| `app/src/demo/`, `app/src/fixtures/` | 27 quán thật; 8 quán giả cho test |
| `app/scripts/` | Mật khẩu, ảnh, icon và build bản đồ |
| `app/e2e/` | Test Playwright và phần chuẩn bị |
| `docs/` | Yêu cầu, lộ trình, bộ usability test, nguồn dữ liệu mẫu, kịch bản thuyết trình |

## Giới hạn hiện tại

- Bản đồ offline chỉ phủ vùng ghi trong `docs/map-data.md`. Ngoài vùng đó, bản đồ cần tile của OpenStreetMap và cần mạng.
- Đường đi bộ cần mạng. Khi offline, app hiện đường gần nhất đã lưu tới mỗi quán nếu khách ở gần điểm xuất phát cũ; nếu không thì vẽ đường thẳng.
- Góp ý và đặt tour cần mạng; nút gửi sẽ chờ đến khi có mạng.
- Ghi chú gõ tự do cho đầu bếp chỉ dịch được khi có mạng; 11 ghi chú có sẵn và các câu hay dùng đã được dịch trước.
- Phát âm dùng một địa chỉ không chính thức của Google Translate, có thể thay đổi. Nếu lỗi, app dùng giọng tiếng Việt của điện thoại, nếu máy có.
- Ngày mùng 1 và rằm lấy theo bảng ngày trăng non (11/2025–12/2029, `app/src/domain/lunar.ts`); sau 2029 app dùng lịch âm của trình duyệt, có thể lệch một ngày khi trăng non rơi gần nửa đêm, nên cần bổ sung bảng.
- Zalo và SMS là giả lập. Tài khoản nhân viên chưa có phân quyền hay chức năng quên mật khẩu.
- Dịch vụ bản đồ, chỉ đường và giọng đọc là dịch vụ công cộng miễn phí, chỉ dành cho lượng dùng nhỏ; đủ cho đồ án môn học.

## Tài liệu khác

Các tài liệu dưới đây viết bằng tiếng Anh.

| Tài liệu | Nội dung |
|---|---|
| `docs/requirements/` | Yêu cầu sản phẩm (mã FR), luồng công việc, màn hình, mô hình dữ liệu, hệ thống thiết kế |
| `docs/roadmap.md` | Việc đã làm và còn lại, theo giai đoạn |
| `docs/usability-test/` | Bộ usability test cho MVP (chưa chạy) |
| `docs/presentation-script.md` | Kịch bản demo từng bước |
| `docs/demo-data/` | Nguồn của mọi thông tin về các quán mẫu |
| `docs/map-data.md` | Cách tạo bản đồ offline |
| `docs/superpowers/` | Thiết kế và kế hoạch triển khai (lịch sử) |
