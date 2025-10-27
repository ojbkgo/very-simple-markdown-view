// 配置marked.js
marked.setOptions({
  highlight: function(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value;
      } catch (err) {}
    }
    try {
      return hljs.highlightAuto(code).value;
    } catch (err) {}
    return code;
  },
  breaks: true,
  gfm: true
});

// 解析URL路径
function parseUrl() {
  const path = window.location.pathname;
  
  // 浏览目录模式
  if (path.startsWith('/browse/')) {
    return {
      mode: 'browse',
      path: path.substring(8) // 去掉 '/browse/' 前缀
    };
  }
  
  // 查看文件模式
  if (path.startsWith('/view/')) {
    return {
      mode: 'view',
      path: path.substring(6) // 去掉 '/view/' 前缀
    };
  }
  
  // 默认模式
  return {
    mode: 'browse',
    path: ''
  };
}

// 生成路径部分
function generatePathParts(path) {
  if (!path) return [];
  
  const parts = path.split('/');
  const result = [];
  
  let currentPath = '';
  for (let i = 0; i < parts.length; i++) {
    currentPath = currentPath ? `${currentPath}/${parts[i]}` : parts[i];
    result.push({
      name: parts[i],
      path: currentPath
    });
  }
  
  return result;
}

// 注册Vue应用
const app = Vue.createApp({
  data() {
    return {
      // 当前路径
      currentPath: '',
      // 路径部分
      pathParts: [],
      // 当前目录内容
      directoryContent: [],
      // 打开的标签页
      openTabs: [],
      // 当前激活的标签页
      activeTab: '',
      // 加载状态
      loading: false
    };
  },
  
  created() {
    // 解析URL
    const urlInfo = parseUrl();
    this.currentPath = urlInfo.path;
    this.pathParts = generatePathParts(urlInfo.path);
    
    // 加载内容
    this.loadContent(urlInfo);
    
    // 监听URL变化
    window.addEventListener('popstate', () => {
      const newUrlInfo = parseUrl();
      this.currentPath = newUrlInfo.path;
      this.pathParts = generatePathParts(newUrlInfo.path);
      this.loadContent(newUrlInfo);
    });
  },
  
  methods: {
    // 加载内容（目录或文件）
    async loadContent(urlInfo) {
      this.loading = true;
      
      if (urlInfo.mode === 'browse') {
        // 加载目录内容
        await this.loadDirectoryContent(urlInfo.path);
      } else if (urlInfo.mode === 'view') {
        // 加载文件内容
        await this.loadMarkdownFile(urlInfo.path);
      }
      
      this.loading = false;
    },
    
    // 加载目录内容
    async loadDirectoryContent(dirPath) {
      try {
        const response = await fetch(`/api/directory/${dirPath}`);
        const result = await response.json();
        
        if (result.success) {
          this.directoryContent = result.data.content;
        } else {
          this.$message.error('加载目录失败: ' + result.error);
          this.directoryContent = [];
        }
      } catch (error) {
        console.error('加载目录失败:', error);
        this.$message.error('加载目录失败: ' + error.message);
        this.directoryContent = [];
      }
    },
    
    // 处理文件点击
    async handleFileClick(fileData) {
      // 检查是否已经打开
      const existingTab = this.openTabs.find(tab => tab.path === fileData.path);
      
      if (existingTab) {
        // 如果已经打开，切换到该标签
        this.activeTab = fileData.path;
      } else {
        // 否则加载文件内容
        await this.loadMarkdownFile(fileData.path);
      }
      
      // 更新URL，但不触发页面刷新
      window.history.pushState(null, '', `/view/${fileData.path}`);
    },
    
    // 加载Markdown文件
    async loadMarkdownFile(filePath) {
      this.loading = true;
      
      try {
        // 使用路径格式API
        const response = await fetch(`/api/docs/${filePath}`);
        const result = await response.json();
        
        if (result.success) {
          // 渲染Markdown内容
          const renderedContent = marked.parse(result.data.content);
          
          // 创建新标签
          const newTab = {
            name: result.data.name,
            path: filePath,
            content: result.data.content,
            renderedContent: renderedContent,
            isRawMode: false
          };
          
          // 添加到打开的标签列表
          this.openTabs.push(newTab);
          
          // 激活新标签
          this.activeTab = filePath;
          
          // 在下一个事件循环中高亮代码块
          this.$nextTick(() => {
            document.querySelectorAll('.markdown-content pre code').forEach((block) => {
              hljs.highlightElement(block);
            });
          });
        } else {
          this.$message.error('加载文件失败: ' + result.error);
        }
      } catch (error) {
        console.error('加载文件失败:', error);
        this.$message.error('加载文件失败: ' + error.message);
      } finally {
        this.loading = false;
      }
    },
    
    // 切换原始/渲染模式
    toggleRawMode(tab) {
      // 如果从原始模式切换到渲染模式，需要重新渲染内容
      if (!tab.isRawMode) {
        tab.renderedContent = marked.parse(tab.content);
        
        // 在下一个事件循环中高亮代码块
        this.$nextTick(() => {
          document.querySelectorAll('.markdown-content pre code').forEach((block) => {
            hljs.highlightElement(block);
          });
        });
      }
    },
    
    // 关闭标签页
    removeTab(targetPath) {
      // 找到要关闭的标签索引
      const tabs = this.openTabs;
      const targetIndex = tabs.findIndex(tab => tab.path === targetPath);
      
      // 如果找到了
      if (targetIndex !== -1) {
        // 如果关闭的是当前激活的标签，需要激活其他标签
        if (this.activeTab === targetPath) {
          // 如果有右侧标签，激活右侧标签
          if (targetIndex < tabs.length - 1) {
            this.activeTab = tabs[targetIndex + 1].path;
          } 
          // 否则如果有左侧标签，激活左侧标签
          else if (targetIndex > 0) {
            this.activeTab = tabs[targetIndex - 1].path;
          } 
          // 否则清空激活标签
          else {
            this.activeTab = '';
          }
          
          // 如果关闭的是当前查看的文件，更新URL为当前目录
          if (window.location.pathname === `/view/${targetPath}`) {
            // 提取目录路径
            const dirPath = targetPath.split('/').slice(0, -1).join('/');
            window.history.pushState(null, '', `/browse/${dirPath}`);
          }
        }
        
        // 移除标签
        this.openTabs.splice(targetIndex, 1);
      }
    }
  }
});

// 注册Element Plus组件和图标
app.use(ElementPlus);
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}

// 挂载应用
app.mount('#app');