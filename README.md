# 郭鹏 Gary · 作品集 v2026.12.14

本包包含前台、内容后台、当前已保存内容和站内媒体。GitHub 仓库可直接使用解压后目录中的文件，服务器从仓库下载后运行同一份代码。

| 入口 | 路径 |
| --- | --- |
| 前台首页 | `/` |
| PM / UI | `/projects.html` · `/projects.html?view=design` |
| 思考与摘抄 / 知识库 | `/articles.html` · `/knowledge.html` |
| 内容后台 | `/admin.html` |

## 本机验收

需要 Python 3.9 或更新版本。进入解压后的项目目录，在 Bash 中运行。

```bash
read -r -s -p '设置本机后台密码：' PORTFOLIO_ADMIN_PASSWORD
export PORTFOLIO_ADMIN_PASSWORD
python3 -B preview.py --port 8765
```

打开 `http://127.0.0.1:8765/` 和 `http://127.0.0.1:8765/admin.html`。

## 服务器部署

建议用同一个 HTTPS 域名提供前台和后台。将项目放到服务器可读写的目录，在项目目录运行以下命令。示例使用 Bash。

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
export PORTFOLIO_PUBLIC_ORIGIN='https://portfolio.example.com'
read -r -s -p '设置服务器后台密码：' PORTFOLIO_ADMIN_PASSWORD
export PORTFOLIO_ADMIN_PASSWORD
.venv/bin/gunicorn --bind 127.0.0.1:8765 --workers 1 --threads 8 --timeout 120 'serve_wsgi:create_app()'
```

把 `PORTFOLIO_PUBLIC_ORIGIN` 改成访客实际访问的 HTTPS 来源，末尾不带斜杠。后台使用自行设置的独立强密码。Gunicorn 保持一个 worker，以便管理会话和保存锁在同一进程内生效。需要服务重启后自动运行时，可用 `deploy/portfolio.service.example` 和系统的服务管理器。

如使用 Nginx，将 `deploy/nginx-location.conf.example` 的内容加入已经配置好证书的 HTTPS `server` 块。前台静态文件、后台、上传和点赞接口统一经过此反向代理。GitHub Pages 可托管静态页面，后台登录、上传、保存、点赞和统计需要运行 Python 服务。

### 保存与升级

- 每次后台保存会写入服务器上的 `content.js`。刷新前台读取最新内容。
- 服务账号需要对项目目录和上传目录有写权限。持久化并备份 `content.js`、`.portfolio-data/`、上传媒体目录和 `image/banner.json`。升级前先备份线上内容，之后按需要恢复线上数据。
- 发布包从空白本地统计库启动。GitHub 提交应排除 SQLite、运行日志和密码；本包的 `.gitignore` 已排除原项目的私有数据目录和环境文件。
- 现有 6 条外链视频和 1 个资料压缩包由 `file.guopeng.work` 提供。HTTPS 页面通过模板中的 `/portfolio-media/` 同源代理获取这些文件，以免浏览器拦截 HTTP 媒体；若使用其他网关，请配置同等路由。媒体播放仍依赖源站可访问。大文件保持远程加载。

版本内容见 [CHANGELOG.md](CHANGELOG.md)。历史设计和目录说明见 [开发说明-历史.md](开发说明-历史.md)，以本文的部署步骤为准。
