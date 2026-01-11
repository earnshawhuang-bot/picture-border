# Picture Border App - 部署计划
# Deployment Plan

> 将应用部署到线上，让其他用户可以访问使用。

---

## 部署方案

**选择**：GitHub + Vercel

**理由**：
- 用户已有 GitHub 账号
- Vercel 部署简单、速度快、免费
- 自动 HTTPS、全球 CDN

---

## 前置条件

| 条件 | 状态 |
|------|------|
| GitHub 账号 | ✅ 已有 |
| Vercel 账号 | ⬜ 需注册（用 GitHub 一键登录） |
| 代码准备就绪 | ⬜ 需确认目录结构 |

---

## 部署步骤

### 第一步：检查代码结构

确保 `src/` 目录包含所有必需文件：

```
picture app/
├── src/                    ← Vercel 部署根目录
│   ├── index.html          ← 入口文件
│   ├── styles/
│   │   ├── reset.css
│   │   ├── variables.css
│   │   └── main.css
│   └── scripts/
│       ├── main.js
│       ├── borderManager.js
│       ├── imageProcessor.js
│       ├── renderer.js
│       ├── exporter.js
│       └── utils.js
└── docs/                   ← 文档（不部署）
```

### 第二步：创建 GitHub 仓库

1. 登录 GitHub
2. 点击 **New repository**
3. 仓库名称：`picture-border`（建议）
4. 选择 **Public** 或 **Private**
5. **不要**勾选 "Add README"（我们本地有代码）
6. 点击 **Create repository**

### 第三步：推送代码到 GitHub

在终端执行：

```bash
cd /Users/0xiaobo0/Desktop/picture\ app

# 初始化 Git（如果还没有）
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit: Picture Border App v1.2"

# 关联远程仓库（替换 YOUR_USERNAME）
git remote add origin https://github.com/YOUR_USERNAME/picture-border.git

# 推送
git push -u origin main
```

### 第四步：注册 Vercel 并导入项目

1. 访问 https://vercel.com
2. 点击 **Sign Up**
3. 选择 **Continue with GitHub**
4. 授权 Vercel 访问你的 GitHub

### 第五步：导入项目

1. 在 Vercel 控制台，点击 **Add New... → Project**
2. 选择 `picture-border` 仓库
3. 配置：
   - **Framework Preset**: Other
   - **Root Directory**: `src`（重要！）
   - **Build Command**: 留空
   - **Output Directory**: 留空
4. 点击 **Deploy**

### 第六步：完成

- 等待 10-30 秒
- 获得访问链接：`https://picture-border.vercel.app`（或类似）
- 可选：绑定自定义域名

---

## 预期结果

| 项目 | 结果 |
|------|------|
| 访问链接 | `https://xxx.vercel.app` |
| 国内可访问 | ✅ |
| HTTPS | ✅ 自动配置 |
| 后续更新 | 推送代码到 GitHub 自动重新部署 |

---

## 可选：自定义域名

如果你有自己的域名（如 `picborder.com`），可以：

1. 在 Vercel 项目设置中添加域名
2. 按提示配置 DNS（CNAME 记录）
3. 等待生效（几分钟到几小时）

---

## 风险与注意事项

| 风险 | 缓解措施 |
|------|---------|
| GitHub 推送失败 | 检查网络、Git 配置 |
| Vercel 部署失败 | 检查根目录设置为 `src` |
| 访问 403/404 | 确保 `index.html` 在根目录 |

---

## 时间预估

| 步骤 | 时间 |
|------|------|
| 检查代码 | 2 分钟 |
| 创建 GitHub 仓库 | 2 分钟 |
| 推送代码 | 3 分钟 |
| Vercel 注册 + 部署 | 5 分钟 |
| **总计** | **约 12 分钟** |

---

## 审批

- [ ] 用户确认部署方案
- [ ] 用户确认有 GitHub 访问权限
- [ ] 开始执行

---

**文档状态**: 📋 待审阅
