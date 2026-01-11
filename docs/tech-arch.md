# 技术架构文档
# Picture Border App

**文档版本**: v1.0  
**创建日期**: 2026-01-08  

---

## 一、技术选型

### 1.1 Phase 1: Web Demo 技术栈

| 层级 | 技术选择 | 理由 |
|------|---------|------|
| **前端框架** | Vanilla JavaScript | 极简功能，无需框架，性能最优 |
| **图像处理** | HTML5 Canvas API | 原生支持，性能好，兼容性佳 |
| **样式** | Modern CSS (Flexbox/Grid) | 无需预处理器，直接使用 CSS 变量 |
| **构建工具** | 无（或轻量 Vite）| 初期无需复杂构建，后期按需引入 |
| **部署** | Vercel / GitHub Pages | 免费静态托管，CI/CD 简单 |

### 1.2 未来原生 App 技术栈（待定）

| 平台 | 技术 | 优先级 |
|------|------|--------|
| **iOS** | Swift + SwiftUI | 高（如验证成功优先开发）|
| **Android** | Kotlin + Jetpack Compose | 中（根据需求决定）|
| **跨平台** | Flutter | 备选（如需快速覆盖双端）|

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────┐
│           User Interface                │
│  (HTML + CSS + JavaScript)              │
├─────────────────────────────────────────┤
│         Application Logic               │
│  ┌────────────┬──────────┬────────────┐ │
│  │ Image      │ Border   │ Export     │ │
│  │ Processor  │ Manager  │ Handler    │ │
│  └────────────┴──────────┴────────────┘ │
├─────────────────────────────────────────┤
│         Canvas Rendering Engine         │
│  (HTML5 Canvas 2D Context)              │
└─────────────────────────────────────────┘
```

### 2.2 核心模块

#### 模块 1: Image Processor（图像处理器）
**职责**:
- 接收用户上传的图片
- 读取图片数据（File API → Canvas）
- 保持原图 EXIF 信息
- 图片尺寸验证和优化

**关键 API**:
- `FileReader.readAsDataURL()`
- `Image()` 对象加载
- `Canvas.drawImage()`

---

#### 模块 2: Border Manager（边框管理器）
**职责**:
- 计算边框参数（厚度、颜色、比例）
- 根据目标比例计算最终画布尺寸
- 确定图片在画布中的位置

**核心算法**:
```javascript
function calculateLayout(image, targetRatio, borders) {
  // 1. 计算图片在保持原比例下的最大尺寸
  const imageRatio = image.width / image.height;
  
  // 2. 计算画布尺寸
  let canvasWidth, canvasHeight;
  if (targetRatio === 'original') {
    canvasWidth = image.width + borders.left + borders.right;
    canvasHeight = image.height + borders.top + borders.bottom;
  } else {
    // 根据目标比例和边框计算
    // ... (详细算法)
  }
  
  // 3. 返回布局参数
  return {
    canvasWidth,
    canvasHeight,
    imageX: borders.left,
    imageY: borders.top,
    imageWidth: /* 计算后的宽度 */,
    imageHeight: /* 计算后的高度 */
  };
}
```

---

#### 模块 3: Canvas Renderer（画布渲染器）
**职责**:
- 创建和管理 Canvas 元素
- 实时渲染预览
- 优化渲染性能（防抖、节流）

**渲染流程**:
```javascript
function render(image, layout, borderColor) {
  // 1. 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // 2. 绘制边框（填充背景色）
  ctx.fillStyle = borderColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // 3. 绘制图片
  ctx.drawImage(
    image,
    layout.imageX,
    layout.imageY,
    layout.imageWidth,
    layout.imageHeight
  );
}
```

---

#### 模块 4: Export Handler（导出处理器）
**职责**:
- 将 Canvas 转换为图片文件
- 保持高质量输出
- 触发浏览器下载

**实现**:
```javascript
function exportImage(canvas, filename) {
  // 将 Canvas 转为 Blob
  canvas.toBlob((blob) => {
    // 创建下载链接
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    // 释放内存
    URL.revokeObjectURL(url);
  }, 'image/jpeg', 0.95); // 95% 质量
}
```

---

## 三、数据流

### 3.1 用户操作流

```
用户上传图片
    ↓
FileReader 读取文件
    ↓
Image 对象加载
    ↓
存储到内存（imageBitmap / Image）
    ↓
监听参数变化（边框/颜色/比例）
    ↓
触发重新渲染
    ↓
Canvas 实时预览
    ↓
用户点击"导出"
    ↓
Canvas.toBlob() 生成文件
    ↓
触发浏览器下载
```

### 3.2 状态管理

```javascript
// 全局状态对象
const state = {
  // 图片数据
  originalImage: null,      // Image 对象
  
  // 边框参数
  borders: {
    top: 20,
    right: 20,
    bottom: 20,
    left: 20,
    locked: true            // 是否锁定四边
  },
  
  // 其他参数
  borderColor: '#ffffff',
  targetRatio: '4:5',
  
  // UI 状态
  isProcessing: false
};

// 参数更新触发重渲染
function updateBorder(side, value) {
  if (state.borders.locked) {
    // 四边同步
    state.borders.top = state.borders.right = 
    state.borders.bottom = state.borders.left = value;
  } else {
    state.borders[side] = value;
  }
  
  render(); // 触发重新渲染
}
```

---

## 四、性能优化

### 4.1 渲染优化

#### 防抖（Debounce）
```javascript
// 滑块拖动时，避免频繁渲染
let debounceTimer;
function debouncedRender() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    render();
  }, 16); // ~60fps
}
```

#### 使用 `requestAnimationFrame`
```javascript
let rafId;
function scheduleRender() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    render();
    rafId = null;
  });
}
```

### 4.2 大图处理

```javascript
// 如果图片过大，先缩放到合理尺寸
function optimizeImage(image) {
  const MAX_DIMENSION = 4000; // 最大边长
  
  if (image.width > MAX_DIMENSION || image.height > MAX_DIMENSION) {
    // 创建临时 Canvas 进行缩放
    const scale = MAX_DIMENSION / Math.max(image.width, image.height);
    // ... 缩放逻辑
  }
  
  return image;
}
```

### 4.3 内存管理

- **及时释放**: 切换图片时，清除旧的 Canvas
- **对象 URL 清理**: `URL.revokeObjectURL()` 避免内存泄漏

---

## 五、文件结构

```
picture-app/
├── index.html              # 主页面
├── styles/
│   ├── reset.css          # CSS 重置
│   ├── variables.css      # CSS 变量（颜色、间距等）
│   └── main.css           # 主样式
├── scripts/
│   ├── main.js            # 入口文件
│   ├── imageProcessor.js  # 图像处理模块
│   ├── borderManager.js   # 边框管理模块
│   ├── renderer.js        # 渲染模块
│   ├── exporter.js        # 导出模块
│   └── utils.js           # 工具函数
├── assets/
│   └── icons/             # 图标文件（如果需要）
└── README.md
```

---

## 六、关键技术细节

### 6.1 保持图片比例

```javascript
function fitImageToCanvas(image, canvasWidth, canvasHeight, borders) {
  // 可用空间尺寸
  const availableWidth = canvasWidth - borders.left - borders.right;
  const availableHeight = canvasHeight - borders.top - borders.bottom;
  
  // 计算缩放比例
  const scale = Math.min(
    availableWidth / image.width,
    availableHeight / image.height
  );
  
  // 缩放后的图片尺寸
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  
  // 居中位置
  const x = borders.left + (availableWidth - scaledWidth) / 2;
  const y = borders.top + (availableHeight - scaledHeight) / 2;
  
  return { x, y, width: scaledWidth, height: scaledHeight };
}
```

### 6.2 EXIF 信息保留

**问题**: Canvas `toBlob()` 会丢失 EXIF 信息

**解决方案**:
- 使用 `exif-js` 库提取 EXIF
- 使用 `piexifjs` 重新写入导出图片

```javascript
import EXIF from 'exif-js';
import piexif from 'piexifjs';

// 读取 EXIF
EXIF.getData(image, function() {
  const exifData = EXIF.getAllTags(this);
  // 导出时重新嵌入
});
```

**v1.0 决策**: 暂不实现，v2.0 再考虑（增加复杂度）

### 6.3 跨浏览器兼容性

| 功能 | Chrome | Safari | Firefox | Edge |
|------|--------|--------|---------|------|
| Canvas API | ✅ | ✅ | ✅ | ✅ |
| FileReader | ✅ | ✅ | ✅ | ✅ |
| toBlob() | ✅ | ✅ (需 polyfill) | ✅ | ✅ |

**Safari 注意事项**:
- `canvas.toBlob()` 在旧版 Safari 需要 polyfill
- 使用 `canvas-toBlob.js` 兜底

---

## 七、安全性考虑

### 7.1 文件类型验证

```javascript
function validateFile(file) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/heic'];
  
  if (!allowedTypes.includes(file.type)) {
    throw new Error('不支持的文件格式');
  }
  
  // 文件大小限制（20MB）
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('文件过大，请选择小于 20MB 的图片');
  }
}
```

### 7.2 XSS 防护

- 所有用户输入（颜色值、文件名）进行清理
- 避免使用 `innerHTML`

---

## 八、测试策略

### 8.1 单元测试

**工具**: Vitest（如果需要）

**测试用例**:
- 边框计算逻辑
- 比例转换
- 颜色验证

### 8.2 集成测试

**测试场景**:
- 上传不同尺寸图片
- 调整各种边框参数
- 导出并验证输出

### 8.3 浏览器测试

**目标浏览器**:
- Chrome 最新版
- Safari 14+
- Firefox 最新版
- Edge 最新版

**移动端**:
- iOS Safari 14+
- Chrome Mobile

---

## 九、部署方案

### 9.1 开发环境

```bash
# 本地开发（如果用 Vite）
npm create vite@latest . -- --template vanilla
npm install
npm run dev
```

### 9.2 生产部署

**方案 A: Vercel**
1. 推送代码到 GitHub
2. 连接 Vercel
3. 自动部署

**方案 B: GitHub Pages**
1. 构建静态文件
2. 推送到 `gh-pages` 分支
3. 设置仓库设置

### 9.3 域名（可选）

- 申请域名（如 `borderly.app`）
- 配置 DNS 指向托管平台

---

## 十、监控与分析

### 10.1 基础分析（Phase 1）

- **Google Analytics**: 追踪页面访问、用户行为
- **关键指标**:
  - DAU/MAU
  - 图片导出次数
  - 平均使用时长

### 10.2 错误监控（Phase 2）

- **Sentry**: 捕获前端错误
- **关键监控**:
  - 图片加载失败率
  - Canvas 渲染错误
  - 导出失败率

---

## 十一、技术债务与改进计划

### 已知限制（v1.0）

- [ ] 不支持批量处理
- [ ] 不保留 EXIF 信息
- [ ] 不支持圆角/阴影
- [ ] 移动端体验需优化

### v2.0 技术规划

- [ ] Web Worker 处理大图
- [ ] IndexedDB 存储预设
- [ ] PWA 支持（离线使用）
- [ ] WebAssembly 加速（如果需要）

---

**文档状态**: ✅ 已完成  
**下一步**: 开始编码实现
