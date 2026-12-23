# HackTheWhat

服装展示站，包含首页轮播、Collection、单品详情和 002 的 25 秒后像体验。运行后打开 [画报](http://localhost:8011/)、[Collection](http://localhost:8011/#collection) 或 [003 详情](http://localhost:8011/#implicit)。

每次构建都会读取 `products/` 下的编号目录。编号从大到小排列，最新款出现在首页第一张。轮播每 6.8 秒切换，支持暂停、拖动、左右键和进度条。Collection 一次显示三件，每次滑动一件。手机上方显示一件大图，下方显示两件小图。

## 添加 004

### 1. 复制空白模板

在项目根目录用文件管理器复制 [products/_template](products/_template)，把副本改名为 `004`。也可以在 Windows PowerShell 里执行下面的命令。

```powershell
Copy-Item -LiteralPath products/_template -Destination products/004 -Recurse
```

每个编号只创建一次。下一款用 `005`，以此类推。准备中的目录可以叫 `_004`，以下划线开头的目录不会发布，准备好后再改为 `004`。

### 2. 填写 product.json

用 UTF-8 保存 `products/004/product.json`。下方是示例文案。保留英文双引号并替换其中的文字，最后一项后面不要加逗号。完整实例可参考 [003 的配置](products/003/product.json)。

```json
{
  "name": "Echo",
  "label": "回声",
  "claim": "再听一次。",
  "story": "你听到的第二声，来自哪里？",
  "print": "背面两条错开的白色声波"
}
```

| 字段 | 用途 |
| --- | --- |
| `name` | 必填。首页标题、Collection 和详情页的款名，建议用短名并检查手机排版 |
| `claim` | 必填。首页横幅上的一句话 |
| `label` | 编号旁的小标题，留空时使用品类 |
| `story` | 详情页文案，留空时使用 `claim` |
| `print` | 印花描述，供图片替代文字和读屏使用 |

编号由目录名决定。默认详情链接为 `#004`。如需自定义链接，可增加 `"slug": "echo"`，用小写英文、数字和短横线组成唯一名称。已发布后建议保持链接不变。`type` 默认为 `GRAPHIC TEE`，`detailName` 可单独指定详情页款名。默认“下一件”指向排序中的下一款。已有的 001 到 003 保留原链接和特别设置。

### 3. 把照片放进同一目录

文件名使用下表中的小写名称。扩展名支持 `.webp`、`.jpg`、`.jpeg`、`.png`，同一位置只放一张。建议用 WebP 控制文件大小。

| 文件 | 用途 | 是否需要 |
| --- | --- | --- |
| `banner.webp` | 电脑端横幅，建议横版 3∶2，左下给标题留空 | 必填 |
| `mobile.webp` | 手机端横幅，建议竖版 900 × 1024 | 必填 |
| `flat.webp` | Collection 展示图，建议正方形 | 必填 |
| `back.webp` | 详情页背面主图，建议 1203 × 1307 | 必填 |
| `detail.webp` | 背面印花特写 | 必填 |
| `fit.webp`、`front-fit.webp` | 背面、正面上身照 | 推荐。两张都加即可和 003 一样展示六张图 |
| `front.webp`、`chest.webp` | 正面主图和左胸细节 | 选填。默认使用共用 HTW 正面和左胸标。自带正面时，如果没有左胸图，该细节会隐藏 |

`detail`、`fit`、`chest`、`front-fit` 可配同名的 `-thumb` 缩略图，例如 `detail-thumb.webp`。省略时自动使用对应原图。只把准备公开的文件提交到 Git。

### 4. 本地预览并推送

在含 `compose.yaml` 的项目根目录运行以下命令。每次更新文案或图片后重新构建。

```sh
docker compose up -d --build
```

构建时会检查必填字段、缺图、同名图片和链接冲突。若有错误，按报错中的编号和文件名修正，然后重新构建。打开 [首页](http://localhost:8011/)、[单品区](http://localhost:8011/#collection) 和 [004 详情](http://localhost:8011/#004)（使用默认链接时）。确认首页从 004 开始，Collection 第一组是 004、003、002，左滑一次出现 003、002、001。

确认内容正确后，在 `main` 分支提交新品目录。

```sh
git add -- products/004
git commit -m "Add HTW 004"
git push origin main
```

### 5. 更新远端服务器

登录服务器，在原有 `main` 分支的项目目录执行以下命令。Docker 构建时会自动生成静态文件，无需另外安装 Node.js。

```sh
git pull --ff-only origin main &&
docker compose up -d --build &&
docker compose ps
```

确认 `web` 服务启动。稍候执行 `curl -fsSI http://127.0.0.1:8011/` 应返回 HTTP 200。端口仍为 8011。

## 开发和测试

使用 Docker Compose 或 Node.js 22 及以上。两种启动方式默认都使用 8011 端口，请避免同时启动。使用 Node.js 时可执行以下命令。

```sh
npm ci
npm test
npm start
```

- `npm start` 和 `npm run dev` 会先构建，再启动静态服务器。修改内容后可以在另一个终端执行 `npm run build` 并刷新浏览器。
- `npm test` 在临时目录验证增删单品、排序、转义和错误提示，不会发布测试款。
- `products/` 保存单品资料和图片。`public/` 存放 HTML 模板、字体、共用图片、样式和交互。`scripts/` 负责校验并生成网站。
- 使用其他静态服务器时，运行 `npm run build` 并将 `dist/` 部署到站点根目录。构建会重建 `dist/`，请将源文件保存在上述源码目录。
