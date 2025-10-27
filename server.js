const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('ui')); // 静态文件服务

// 递归扫描目录，构建树形结构
function buildDirectoryTree(dirPath, relativePath = '') {
  const items = [];
  
  try {
    const files = fs.readdirSync(dirPath);
    
    // 先处理目录，再处理文件
    const directories = [];
    const markdownFiles = [];
    
    files.forEach(file => {
      const fullPath = path.join(dirPath, file);
      const relativeItemPath = path.join(relativePath, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        // 跳过隐藏目录和node_modules等
        if (!file.startsWith('.') && file !== 'node_modules' && file !== 'ui') {
          directories.push({
            name: file,
            type: 'directory',
            path: relativeItemPath,
            children: buildDirectoryTree(fullPath, relativeItemPath)
          });
        }
      } else if (file.endsWith('.md')) {
        markdownFiles.push({
          name: file,
          type: 'file',
          path: relativeItemPath
        });
      }
    });
    
    // 合并目录和文件
    items.push(...directories, ...markdownFiles);
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error.message);
  }
  
  return items;
}

// 设置固定的文档目录路径
const DOCS_DIR = path.join(__dirname, 'docs');

// 递归复制目录函数
function copyDirRecursively(src, dest) {
  // 确保目标目录存在
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  // 读取源目录内容
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  // 遍历并复制每个项目
  for (let entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    // 如果是目录，递归复制
    if (entry.isDirectory()) {
      // 跳过隐藏目录和node_modules等
      if (!entry.name.startsWith('.') && entry.name !== 'node_modules' && entry.name !== 'ui') {
        copyDirRecursively(srcPath, destPath);
      }
    } 
    // 如果是文件，直接复制
    else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 确保文档目录存在
if (!fs.existsSync(DOCS_DIR)) {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  // 如果目录不存在，复制samples目录内容到docs目录作为示例
  if (fs.existsSync(path.join(__dirname, 'samples'))) {
    copyDirRecursively(path.join(__dirname, 'samples'), DOCS_DIR);
  }
}

// 获取特定目录的内容
function getDirectoryContent(dirPath, relativeDirPath = '') {
  try {
    const fullPath = path.join(DOCS_DIR, relativeDirPath);
    
    // 安全检查：确保目录在DOCS_DIR内
    const normalizedBase = path.resolve(DOCS_DIR);
    const normalizedDir = path.resolve(fullPath);
    if (!normalizedDir.startsWith(normalizedBase)) {
      return { error: '访问被拒绝：目录路径不安全' };
    }
    
    // 检查目录是否存在
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isDirectory()) {
      return { error: '目录不存在' };
    }
    
    return buildDirectoryTree(fullPath, relativeDirPath);
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error.message);
    return { error: error.message };
  }
}

// API路由：获取目录树结构
app.get('/api/tree', (req, res) => {
  try {
    const tree = buildDirectoryTree(DOCS_DIR);
    res.json({
      success: true,
      data: {
        rootPath: DOCS_DIR,
        tree: tree
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: '读取目录结构失败: ' + error.message 
    });
  }
});

// API路由：获取特定目录的内容
app.get('/api/directory/*', (req, res) => {
  try {
    const dirPath = req.params[0] || '';
    const content = getDirectoryContent(DOCS_DIR, dirPath);
    
    if (content.error) {
      return res.status(404).json({
        success: false,
        error: content.error
      });
    }
    
    res.json({
      success: true,
      data: {
        path: dirPath,
        content: content
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: '读取目录结构失败: ' + error.message 
    });
  }
});

// API路由：获取markdown文档内容 - 使用路径形式
app.get('/api/docs/*', (req, res) => {
  try {
    // 获取文件路径（从/api/docs/后面的部分）
    const filePath = req.params[0];
    
    // 构建完整文件路径
    const fullPath = path.resolve(DOCS_DIR, filePath);
    
    // 安全检查：确保文件在指定目录内
    const normalizedBase = path.resolve(DOCS_DIR);
    const normalizedFile = path.resolve(fullPath);
    if (!normalizedFile.startsWith(normalizedBase)) {
      return res.status(403).json({ error: '访问被拒绝：文件路径不安全' });
    }
    
    // 检查文件是否存在
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: '文件不存在' });
    }
    
    // 检查是否为markdown文件
    if (!fullPath.endsWith('.md')) {
      return res.status(400).json({ error: '只支持markdown文件' });
    }
    
    // 读取文件内容
    const content = fs.readFileSync(fullPath, 'utf8');
    
    res.json({
      success: true,
      data: {
        path: filePath,
        content: content,
        fullPath: fullPath,
        name: path.basename(filePath)
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: '读取文件失败: ' + error.message 
    });
  }
});

// 默认路由：返回主页
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'ui', 'index.html'));
});

// 浏览目录路由
app.get('/browse/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'ui', 'index.html'));
});

// 查看文档路由
app.get('/view/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'ui', 'index.html'));
});

// 保留旧的API路由以兼容现有代码（将在未来版本中移除）
app.get('/api/markdown', (req, res) => {
  const filePath = req.query.path;
  
  if (!filePath) {
    return res.status(400).json({ error: '缺少文件路径参数' });
  }
  
  // 重定向到新的API路径
  res.redirect(307, `/api/docs/${filePath}`);
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 Markdown查看器服务已启动`);
  console.log(`📂 访问地址: http://localhost:${PORT}`);
  console.log(`🌐 API端点:`);
  console.log(`   - GET /api/tree - 获取目录树`);
  console.log(`   - GET /api/docs/<文件路径> - 获取markdown内容`);
});

