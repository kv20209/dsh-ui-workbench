# 发布到 npm 的操作单

包名：`dsh-ui-workbench`　当前版本：`1.3.0`　包目录：`plugin/`
（内部路由 `/dsh-ui-studio/*`、localStorage 键 `dsh-ui-studio:*` 刻意保留改名前的样子，改了会丢用户数据，**不要动**。）

---

## ✅ 已发布（2026-11-26）

- `dsh-ui-workbench@1.3.0` 已发布，`latest` 指向 1.3.0，作者 `kv20`
- tarball：https://registry.npmjs.org/dsh-ui-workbench/-/dsh-ui-workbench-1.3.0.tgz
- shasum：`3f746997eabb38e38ec5fd380608d8cc5f3ae29a`
- 安装验证：从 registry 装 1.3.0 → 客户端 `sidebar.panellist` 里 `ui-studio` 占位 active
- 遗留：发布时 npm 自动生成的 `0.0.0-stage` 占位版本无法删除（bypass-2FA 令牌不允许 unpublish），不影响安装（`latest` 已指向 1.3.0）
- 后续若要发新版本：`npm version patch|minor` → `npm publish --registry=https://registry.npmjs.org`

## 0. 发布前的历史状态（2026-11-25）

| 检查 | 结果 |
| --- | --- |
| `npm publish --dry-run` | ✅ 通过：10 文件 / 122.8 kB / unpacked 476.2 kB / shasum `4e9f321882898168f5e37cdea72f38d37a17dc92` |
| 包名 `dsh-ui-workbench` | ✅ 未被占用（registry 返回 404） |
| `registry.npmjs.org` 连通 | ✅ 200 |
| `www.npmjs.com`（注册/登录页） | ❌ 403 Cloudflare（本机网络被拦） |
| 本机 npm 登录态 | ❌ `npm whoami` → ENEEDAUTH |

**唯一阻塞：没有一个能用的 npm 账号凭证。** 包本身已经可以发。

---

## 1. 拿到凭证（二选一）

### 方式 A：网页注册后在本机登录（推荐）

1. 换一个能打开 npm 网页的网络（**手机热点**通常就行，或代理/VPN）
2. 浏览器打开 <https://www.npmjs.com/signup>，注册（用户名小写、公开、注册后不能改）
3. 邮箱验证（验证链接可能也要在同一个网络里点开）
4. 回到本机终端：

```powershell
npm login --auth-type=legacy --registry=https://registry.npmjs.org
# 依次输入 Username / Password（不回显）/ Email
npm whoami --registry=https://registry.npmjs.org   # 应打印你的用户名
```

### 方式 B：在别的机器生成「Automation token」

1. 在能打开 npm 的电脑上登录 <https://www.npmjs.com>
2. 头像 → **Access Tokens** → **Generate New Token** → 选 **Automation**
3. 复制 `npm_...`（只显示一次）
4. 写入本机 `C:\Users\Administrator\.npmrc`：

```
//registry.npmjs.org/:_authToken=npm_你的令牌
```

5. 验证：

```powershell
npm whoami --registry=https://registry.npmjs.org
```

> ⚠️ token 等同密码：不要贴到公开群/仓库；泄露后在网页上 Revoke 即可。

---

## 2. 发布

```powershell
cd "C:\Users\Administrator\Documents\deepseek-harness\default-workspace\dsh-ui-studio\plugin"
npm publish --registry=https://registry.npmjs.org
```

开启了 2FA 的账号需要再带一次性码：`npm publish --otp=123456 --registry=https://registry.npmjs.org`

## 3. 发布后验证

```powershell
npm view dsh-ui-workbench version --registry=https://registry.npmjs.org
# 期望输出 1.3.0
```

然后在 DSH 里以「外部包」方式再装一次，确认不是只有本地 link 能跑：

- 插件管理器 → 卸载/移除当前 bundle（否则会报 already-installed）
- 安装 `dsh-ui-workbench`
- 侧边栏出现「UI 工作台」，三个页签可点

## 4. 常见报错

| 报错 | 原因 / 处理 |
| --- | --- |
| `ENEEDAUTH` | 没登录，回到第 1 步 |
| `403 Forbidden - PUT /-/user/...` | 账号不存在且 npm 已禁止命令行注册，只能网页注册 |
| `403 ... email unverified` | 邮箱没验证，去邮箱点验证链接 |
| `403 ... 2FA` / `OTP required` | 加 `--otp=六位码` |
| `402 Payment Required` | 用了 scope 包但没付费；本包无 scope，正常不会出现 |
| `EPUBLISHCONFLICT` | 同版本已发布，把 version 升一下再发 |

## 5. 发布前还要补的两件小事

- `package.json` 的 `repository` / `homepage`：等仓库建好后填上（现在留空会让 npm 页面没有源码入口）
- `LICENSE` 署名：现在是项目名，可换成你的名字或 GitHub 用户名
