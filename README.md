# 线上图书管理系统说明文档

这是一个基于 React、TypeScript、Redux Toolkit、React Redux、Tailwind CSS v4 和 Vite 构建的极简线上图书管理系统。系统运行在浏览器中，数据默认保存在本机浏览器的 `localStorage`。

## 功能概览

系统目前支持以下功能：

- 图书列表展示
- 添加图书
- 编辑图书信息
- 删除单本图书
- 批量选择和批量删除
- 删除后撤销
- 按书名、描述、分类搜索
- 按分类筛选
- 按价格排序
- 按书名排序
- 清除排序
- 统计总藏书量
- 统计总资产估值
- 统计平均单价
- 展示分类占比
- 导出 JSON 备份
- 导入 JSON 备份
- 本地持久化保存
- Toast 操作提示

## 技术栈

| 技术 | 用途 |
| --- | --- |
| React | 构建用户界面 |
| TypeScript | 提供类型检查 |
| Redux Toolkit | 管理图书、排序、提示等全局状态 |
| React Redux | 在组件中连接 Redux Store |
| Tailwind CSS v4 | 编写界面样式 |
| Lucide React | 提供图标 |
| Vite | 本地开发服务器和生产构建 |

## 项目目录

```text
线上图书系统/
├─ index.html
├─ package.json
├─ package-lock.json
├─ tsconfig.json
├─ vite.config.ts
├─ icon.png
├─ README.md
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ index.css
│  ├─ components/
│  │  ├─ BookList.tsx
│  │  └─ BookModal.tsx
│  └─ store/
│     ├─ store.ts
│     ├─ bookSlice.ts
│     └─ types.ts
└─ dist/
```

主要文件说明：

- `src/main.tsx`：React 应用入口，将 App 挂载到页面。
- `src/App.tsx`：应用根组件，引入 Redux Provider 和主页面组件。
- `src/components/BookList.tsx`：图书系统主界面，包含列表、搜索、筛选、排序、统计、导入导出、删除确认等交互。
- `src/components/BookModal.tsx`：添加和编辑图书的弹窗表单。
- `src/store/store.ts`：Redux Store 配置，同时负责将图书数据同步保存到 `localStorage`。
- `src/store/bookSlice.ts`：图书业务状态和 reducer，包括新增、更新、删除、批量删除、撤销、导入、排序、Toast 等逻辑。
- `src/store/types.ts`：系统核心 TypeScript 类型定义。
- `src/index.css`：全局样式、背景、字体、滚动条和动画。
- `vite.config.ts`：Vite 配置。
- `dist/`：执行构建后生成的生产文件。

## 安装依赖

首次运行项目前，需要安装依赖：

```bash
npm install
```

如果项目中已经存在 `node_modules`，通常可以直接运行。

## 本地开发

启动开发服务器：

```bash
npm run dev
```

默认地址：

```text
http://127.0.0.1:5173
```

如果端口 `5173` 已被占用，Vite 会提示端口冲突。可以结束占用该端口的进程，或临时修改 `vite.config.ts` 中的端口。

## 构建生产版本

执行：

```bash
npm run build
```

该命令会先运行 TypeScript 类型检查，再通过 Vite 打包生产文件。构建结果会输出到 `dist/` 目录。

## 预览生产构建

构建完成后，可以运行：

```bash
npm run preview
```

该命令会启动一个本地服务，用于预览 `dist/` 中的生产版本。

## 图书数据结构

系统中的一本图书使用以下结构：

```ts
interface Book {
  id: string;
  name: string;
  price: number;
  discount?: number;
  categories: string[];
  description: string;
}
```

字段说明：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 图书唯一标识 |
| `name` | `string` | 是 | 书名 |
| `price` | `number` | 是 | 原价 |
| `discount` | `number` | 否 | 折扣，范围为 `0.1` 到 `9.9`，例如 `8.5` 表示 8.5 折 |
| `categories` | `string[]` | 是 | 分类列表，一本书可以有多个分类 |
| `description` | `string` | 是 | 图书描述，可以为空字符串 |

## 导入 JSON 格式

导入文件必须是 JSON 数组，例如：

```json
[
  {
    "id": "book_1",
    "name": "三体",
    "price": 99,
    "discount": 8.5,
    "categories": ["科幻"],
    "description": "刘慈欣的科幻小说。"
  },
  {
    "name": "人类简史",
    "price": 68,
    "categories": ["历史"],
    "description": "关于人类历史的通俗读物。"
  }
]
```

导入规则：

- JSON 顶层必须是数组。
- 每项必须包含 `name`。
- 每项必须包含数字类型的 `price`。
- 每项必须包含 `categories` 数组，或旧格式的 `category` 字段。
- 如果缺少 `id`，系统会自动生成。
- 如果 `discount` 不是有效数字，或不在合理范围内，会被忽略。
- 导入成功后会覆盖当前图书列表。

## 导出 JSON 备份

点击页面中的导出按钮后，系统会下载一个 JSON 文件，文件名类似：

```text
books_backup_1719300000000.json
```

该文件可以之后再次通过导入功能恢复。

## 数据持久化

系统会将图书列表自动保存到浏览器的 `localStorage` 中，键名为：

```text
books_data
```

保存逻辑位于：

```text
src/store/store.ts
```

每当 Redux 状态变化时，系统会把最新的图书列表写入本地存储。刷新页面后，系统会从本地存储恢复数据。

注意：

- 数据只保存在当前浏览器和当前域名下。
- 换浏览器或清理浏览器缓存后，数据可能丢失。
- 推荐定期使用导出功能备份。

## 排序逻辑

排序配置保存在 Redux 状态中的 `sortConfig`：

```ts
interface BookSortConfig {
  key: 'price' | 'name';
  order: 'asc' | 'desc';
}
```

支持的排序：

- 价格从低到高
- 价格从高到低
- 书名升序
- 书名降序

价格排序使用实际售价：

```text
实际售价 = 原价 × 折扣 / 10
```

如果没有折扣，则实际售价等于原价。

当添加、编辑、撤销删除或导入图书时，如果当前存在排序规则，系统会自动重新应用排序。

## 搜索和筛选

搜索支持匹配：

- 书名
- 描述
- 分类名称

分类筛选支持从分类占比区域或图书标签点击进入。搜索和分类筛选可以同时生效。

## 批量删除和撤销

用户可以勾选多本图书后进行批量删除。删除后系统会记录最近一次删除的图书列表，并在 Toast 中提供撤销入口。

撤销说明：

- 只能撤销最近一次删除。
- 单本删除和批量删除都支持撤销。
- 如果连续删除多次，只能撤销最后一次。

## 添加和编辑图书

点击“添加书籍”会打开新增弹窗。

点击某一行图书会打开编辑弹窗。

表单校验规则：

- 书名不能为空。
- 价格必须是大于等于 `0` 的有效数字。
- 折扣可以为空。
- 折扣填写时必须在 `0.1` 到 `9.9` 之间。
- 分类不能为空。
- 多个分类使用中文或英文逗号分隔。

分类输入框会根据已有分类显示建议，方便复用分类名称。

## Toast 提示

系统使用 Toast 显示操作反馈，例如：

- 添加成功
- 保存成功
- 删除成功
- 批量删除成功
- 导入成功
- 排序成功
- 清除排序成功

Toast 默认会在约 4.5 秒后自动消失，也可以手动关闭。

## 样式设计

项目使用 Tailwind CSS 编写主要界面样式，少量全局样式写在 `src/index.css`。

设计风格：

- 极简
- 低饱和
- 卡片式布局
- 柔和背景
- 细边框
- 轻量阴影
- Serif 标题字体
- 紧凑的管理系统界面

背景图片来自项目根目录的：

```text
icon.png
```

## 常见修改位置

### 修改初始图书

编辑：

```text
src/store/bookSlice.ts
```

找到 `initialBooks` 数组即可修改默认图书。

### 修改表单字段

编辑：

```text
src/components/BookModal.tsx
src/store/types.ts
src/store/bookSlice.ts
```

如果新增字段，需要同步修改类型、表单、添加/更新逻辑、导入导出逻辑和列表展示。

### 修改列表展示

编辑：

```text
src/components/BookList.tsx
```

其中 `BookRow` 负责单行图书展示。

### 修改全局背景或字体

编辑：

```text
src/index.css
```

### 修改开发服务器端口

编辑：

```text
vite.config.ts
```

修改：

```ts
server: {
  host: '127.0.0.1',
  port: 5173,
  strictPort: true,
}
```

## 代码维护建议

- 尽量保持业务逻辑集中在 `bookSlice.ts`。
- 组件中只保留界面状态和用户交互逻辑。
- 新增功能前先检查是否可以复用现有 reducer。
- 修改图书结构时，同步更新导入数据校验。
- 修改 UI 后建议运行 `npm run build` 检查类型和构建是否正常。
- 不建议手动修改 `dist/`，该目录应由构建命令生成。

## 当前验证状态

最近一次验证：

```bash
npm run build
```

结果：构建成功。

同时已在浏览器中验证：

- 首页可以打开
- 图书列表可以显示
- 添加弹窗可以打开
- 排序菜单可以打开
- 排序操作可以触发

## 后续可扩展方向

可以继续扩展以下功能：

- 用户登录
- 后端数据库保存
- 图书封面上传
- ISBN 查询
- 借阅状态管理
- 分页
- 标签颜色
- 暗色模式
- Excel 导入导出
- 更完整的单元测试和端到端测试
