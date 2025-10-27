# 简易Markdown文档查看器

一个简单的基于Node.js的Markdown文档查看器，使用Vue和Element Plus构建，支持目录树浏览和标签页式Markdown文档渲染。

## 功能特点

- 📁 浏览固定文档目录的文件结构（仅显示目录和Markdown文件）
- 📂 支持多层嵌套目录结构，在左侧菜单中正确显示层级
- 🔗 使用a标签展示目录和文件，方便爬虫检索
- 📍 在URL中显示当前浏览的目录路径，支持直接通过URL访问
- 📝 使用标签页模式查看并渲染Markdown文档
- 🔍 支持切换查看Markdown原始代码
- 🌐 基于Express的轻量级服务器
- 💻 使用Vue 3和Element Plus构建的现代UI
- 🖥️ 精简紧凑的左侧目录树

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务器

```bash
npm start
```

或者使用开发模式（自动重启）：

```bash
npm run dev
```

启动后访问 [http://localhost:3000](http://localhost:3000) 即可使用。

## 使用方法

1. 启动服务器后，访问 http://localhost:3000
2. 服务器会自动加载项目中的 `/docs` 目录下的Markdown文件
3. 在左侧菜单中浏览文件和文件夹，点击目录可以进入该目录
4. URL会随着目录浏览而更新，例如：`/browse/test` 表示浏览test目录
5. 点击Markdown文件在右侧标签页中查看渲染后的内容，URL会更新为`/view/路径/文件名.md`
6. 使用标签页顶部的开关可以切换查看原始Markdown内容
7. 可以同时打开多个文档，使用标签页切换浏览
8. 支持通过URL直接访问特定目录或文件，例如：
   - http://localhost:3000/browse/test - 浏览test目录
   - http://localhost:3000/view/test/测试.md - 直接查看测试.md文件

## API接口

### 获取目录树结构

```
GET /api/tree
```

无需参数，API将返回完整的docs目录结构

### 获取特定目录内容

```
GET /api/directory/<目录路径>
```

示例：
- `GET /api/directory/test` - 获取docs/test目录下的内容
- `GET /api/directory/` - 获取docs根目录的内容

返回示例：
```json
{
  "success": true,
  "data": {
    "rootPath": "/path/to/directory",
    "tree": [
      {
        "name": "docs",
        "type": "directory",
        "path": "docs",
        "children": [
          {
            "name": "guide.md",
            "type": "file",
            "path": "docs/guide.md"
          }
        ]
      },
      {
        "name": "README.md",
        "type": "file",
        "path": "README.md"
      }
    ]
  }
}
```

### 获取Markdown文档内容

```
GET /api/docs/<文件路径>
```

示例：
- `GET /api/docs/guide.md` - 获取docs目录下的guide.md文件
- `GET /api/docs/test/测试.md` - 获取docs/test目录下的测试.md文件

返回示例：
```json
{
  "success": true,
  "data": {
    "path": "docs/guide.md",
    "content": "# 指南\n\n这是一个示例Markdown文档...",
    "fullPath": "/path/to/directory/docs/guide.md"
  }
}
```

## 技术栈

- 后端：Node.js, Express
- 前端：Vue 3, Element Plus
- Markdown渲染：[marked.js](https://marked.js.org/)
- 代码高亮：[highlight.js](https://highlightjs.org/)

## 安全注意事项

该应用包含文件系统访问功能，在生产环境中使用时请注意：

1. 添加适当的身份验证和授权机制
2. 限制可访问的目录范围
3. 避免暴露敏感文件或目录

## 许可证

MIT
