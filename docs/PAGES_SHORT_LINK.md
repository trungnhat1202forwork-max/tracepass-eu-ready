# TRACEPASS — URL ngan tren Cloudflare Pages (mien phi)

## Muc dich

- Cong khai TRACEPASS tai `https://tracepass-eu-ready.pages.dev/` (neu du an Pages ten `tracepass-eu-ready` da thuoc tai khoan hoac con kha dung).
- **Khong di chuyen backend**: SSR, cac duong dan va API van do Worker `tracepass-eu-ready` hien tai xu ly.
- **Khong redirect** sang `*.workers.dev`: Cloudflare Pages Functions `pages-proxy/_worker.js` goi Worker qua Service binding `TRACEPASS_WORKER`. Dia chi tren thanh URL van la `*.pages.dev`.
- Khong sua nhan hieu, code React hay nhung thay doi da kiem thu cua nhanh Cloudflare Worker.
- Day la *nhanh rieng cho Pages*. **Khong doi production branch cua Workers** sang nhanh nay.

## Da chuan bi trong GitHub

- Branch: `deploy/cloudflare-pages-shortlink-dec04`
- Config Pages: `wrangler.jsonc` — `pages_build_output_dir: "./pages-proxy"`, `services: [{binding:"TRACEPASS_WORKER",service:"tracepass-eu-ready"}]`.
- Pages Functions Advanced Mode: `pages-proxy/_worker.js`
- Trang HTML toi thieu: `pages-proxy/index.html`
- No database migration, no secret, no extra package/install or Vite build.

## Cau hinh Cloudflare Pages

**Neu da co du an Pages ten `tracepass-eu-ready`:** chon du an do va kiem tra cau hinh Git da tro toi repo va nhanh o duoi. Khong xoa Pages dang hoat dong neu chua sao luu/can nhac.

**Neu chua co:** Cloudflare Dashboard → Workers & Pages → Create application → **Pages** (khong phai Workers) → Connect to Git → repo `trungnhat1202forwork-max/tracepass-eu-ready`.

Dien:

- Project name: `tracepass-eu-ready` (neu ten da bi chiem o tai khoan khac, dat `tracepass-demo` va sua `wrangler.jsonc.name` dong bo truoc deploy)
- Production branch: **`deploy/cloudflare-pages-shortlink-dec04`**
- Framework preset: **None**
- Build command: **`exit 0`** (khong dung `bun run build`)
- Build output directory: **`pages-proxy`** (khong dung `dist` / `dist/client`)
- Root directory: repo root (mac dinh, khong dat `pages-proxy` la root)

Chon **Save and Deploy**. Pages se lay cau hinh Wrangler tu **nhanh Pages**, khac voi `wrangler.jsonc` cua nhanh Workers.

## Service binding (bat buoc)

Service binding da khai bao san trong `wrangler.jsonc` cua nhanh Pages.

Kiem tra sau deploy: Pages project → **Settings → Bindings** xem binding `TRACEPASS_WORKER` co dang tro toi Worker `tracepass-eu-ready` khong. Vi Pages Wrangler file la **source of truth**, neu dashboard khoa khong cho sua binding, sua **file Wrangler trong nhanh Pages**, khong sua Worker.

Neu dashboard chua doc Wrangler config va cho them binding: **Settings → Bindings → Add → Service binding** → Variable name `TRACEPASS_WORKER` → Service `tracepass-eu-ready` → Save va redeploy. Xem: https://developers.cloudflare.com/pages/functions/bindings/#service-bindings

## Nghiem thu

1. `https://tracepass-eu-ready.pages.dev/` — giao dien trang chu.
2. `https://tracepass-eu-ready.pages.dev/quy-trinh?demo=1` — demo truy xuat.
3. Kiem tra cac workspace SME/Supplier/Buyer; thiet lap DPP; anh/CSS; QR.
4. Kiem tra response cua URL Pages **khong tra 503** `TRACEPASS_WORKER ... binding` va khong bi redirect sang `workers.dev`.

Neu Pages status `Success` nhung URL tra **503**: kiem tra Service binding va redeploy.
Neu Pages status `Success` nhung URL tra **502**: kiem tra runtime/logs cua Worker goc.
Neu Pages build that bai: chup 20 dong cuoi build logs.

## Luu y

- Pages va Workers la **hai du an Cloudflare khac nhau**, du ten giong.
- `*.pages.dev` mien phi; khong duoc bao dam ten `tracepass-eu-ready` neu dang bi du an khac su dung.
- Cloudflare Pages Functions (Advanced Mode) va Service binding duoc tai lieu chinh thuc xac nhan:
  https://developers.cloudflare.com/pages/functions/advanced-mode/
  https://developers.cloudflare.com/pages/functions/bindings/#service-bindings
  https://developers.cloudflare.com/pages/functions/wrangler-configuration/

## Redeploy after correcting production branch

The Cloudflare Pages **Production branch** was corrected to `deploy/cloudflare-pages-shortlink-dec04`. This documentation-only commit triggers a fresh automatic Pages deployment on the right branch. Verify the new build logs show the selected branch, read `wrangler.jsonc` and find `pages-proxy`. After success, check the service binding and the real UI; never treat a successful build alone as proof of app functionality.
