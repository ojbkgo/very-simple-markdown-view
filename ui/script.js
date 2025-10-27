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

// 注册Element Plus图标组件
const app = Vue.createApp({
  data() {
    return {
      // 树形数据
      treeData: [],
      defaultProps: {
        children: 'children',
        label: 'name'
      },
      // 打开的标签页
      openTabs: [],
      // 当前激活的标签页
      activeTab: '',
      // 加载状态
      loading: false
    };
  },
  
  mounted() {
    // 加载目录树
    this.loadDirectoryTree();
  },
  
  methods: {
    // 加载目录树
    async loadDirectoryTree() {
      this.loading = true;
      
      try {
        const response = await fetch('/api/tree');
        const result = await response.json();
        
        if (result.success) {
          this.treeData = result.data.tree;
        } else {
          this.$message.error('加载目录失败: ' + result.error);
        }
      } catch (error) {
        console.error('加载目录失败:', error);
        this.$message.error('加载目录失败: ' + error.message);
      } finally {
        this.loading = false;
      }
    },
    
    // 处理树节点点击
    async handleNodeClick(data) {
      // 只处理文件类型的节点
      if (data.type !== 'file') return;
      
      // 检查是否已经打开
      const existingTab = this.openTabs.find(tab => tab.path === data.path);
      
      if (existingTab) {
        // 如果已经打开，切换到该标签
        this.activeTab = data.path;
      } else {
        // 否则加载文件内容
        await this.loadMarkdownFile(data);
      }
    },
    
    // 加载Markdown文件
    async loadMarkdownFile(fileData) {
      this.loading = true;
      
      try {
        const params = new URLSearchParams({
          path: fileData.path
        });
        
        const response = await fetch(`/api/markdown?${params}`);
        const result = await response.json();
        
        if (result.success) {
          // 渲染Markdown内容
          const renderedContent = marked.parse(result.data.content);
          
          // 创建新标签
          const newTab = {
            name: result.data.name,
            path: fileData.path,
            content: result.data.content,
            renderedContent: renderedContent,
            isRawMode: false
          };
          
          // 添加到打开的标签列表
          this.openTabs.push(newTab);
          
          // 激活新标签
          this.activeTab = fileData.path;
          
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