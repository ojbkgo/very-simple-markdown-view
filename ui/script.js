// 全局状态管理
const state = {
    currentDirectory: '',
    currentFile: null,
    isRawMode: false,
    treeData: null
};

// DOM元素引用
const elements = {
    directoryInput: document.getElementById('directoryInput'),
    loadDirectoryBtn: document.getElementById('loadDirectoryBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    directoryTree: document.getElementById('directoryTree'),
    currentPath: document.getElementById('currentPath'),
    currentFileName: document.getElementById('currentFileName'),
    markdownContent: document.getElementById('markdownContent'),
    toggleRawMode: document.getElementById('toggleRawMode'),
    loadingIndicator: document.getElementById('loadingIndicator')
};

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initEventListeners();
    loadDefaultDirectory();
});

// 初始化事件监听器
function initEventListeners() {
    elements.loadDirectoryBtn.addEventListener('click', handleLoadDirectory);
    elements.refreshBtn.addEventListener('click', handleRefresh);
    elements.toggleRawMode.addEventListener('click', handleToggleRawMode);
    
    // 回车键加载目录
    elements.directoryInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleLoadDirectory();
        }
    });
    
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
}

// 加载默认目录
function loadDefaultDirectory() {
    loadDirectory('');
}

// 处理加载目录按钮点击
function handleLoadDirectory() {
    const directory = elements.directoryInput.value.trim();
    loadDirectory(directory);
}

// 处理刷新按钮点击
function handleRefresh() {
    if (state.currentDirectory !== null) {
        loadDirectory(state.currentDirectory);
    }
}

// 处理原始模式切换
function handleToggleRawMode() {
    if (!state.currentFile) {
        showNotification('请先选择一个markdown文件', 'warning');
        return;
    }
    
    state.isRawMode = !state.isRawMode;
    elements.toggleRawMode.textContent = state.isRawMode ? '📖 查看渲染' : '🔍 查看源码';
    
    renderMarkdownContent(state.currentFile.content);
}

// 加载目录结构
async function loadDirectory(directory) {
    showLoading(true);
    
    try {
        const params = new URLSearchParams();
        if (directory) {
            params.append('dir', directory);
        }
        
        const response = await fetch(`/api/tree?${params}`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || '加载目录失败');
        }
        
        state.currentDirectory = result.data.rootPath;
        state.treeData = result.data.tree;
        
        updateUI();
        renderDirectoryTree(result.data.tree);
        
        showNotification('目录加载成功', 'success');
        
    } catch (error) {
        console.error('加载目录失败:', error);
        showNotification('加载目录失败: ' + error.message, 'error');
        elements.directoryTree.innerHTML = '<div class="loading">加载失败，请检查目录路径</div>';
    } finally {
        showLoading(false);
    }
}

// 更新UI显示
function updateUI() {
    elements.currentPath.textContent = `当前目录: ${state.currentDirectory}`;
    elements.directoryInput.value = state.currentDirectory;
}

// 渲染目录树
function renderDirectoryTree(treeData) {
    if (!treeData || treeData.length === 0) {
        elements.directoryTree.innerHTML = '<div class="loading">该目录下没有找到任何文件夹或markdown文件</div>';
        return;
    }
    
    elements.directoryTree.innerHTML = '';
    
    treeData.forEach(item => {
        const treeElement = createTreeElement(item, 0);
        elements.directoryTree.appendChild(treeElement);
    });
}

// 创建树形元素
function createTreeElement(item, level) {
    const treeItem = document.createElement('div');
    treeItem.className = 'tree-item';
    
    const treeNode = document.createElement('div');
    treeNode.className = `tree-node ${item.type}`;
    treeNode.style.paddingLeft = `${level * 1.5}rem`;
    
    if (item.type === 'directory') {
        // 目录节点
        const toggle = document.createElement('span');
        toggle.className = 'tree-toggle';
        toggle.innerHTML = '▶';
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleDirectory(treeItem, toggle);
        });
        
        const icon = document.createElement('span');
        icon.className = 'tree-icon';
        icon.innerHTML = '📁';
        
        const name = document.createElement('span');
        name.textContent = item.name;
        
        treeNode.appendChild(toggle);
        treeNode.appendChild(icon);
        treeNode.appendChild(name);
        
        // 创建子元素容器
        if (item.children && item.children.length > 0) {
            const childrenContainer = document.createElement('div');
            childrenContainer.className = 'tree-children';
            
            item.children.forEach(child => {
                const childElement = createTreeElement(child, level + 1);
                childrenContainer.appendChild(childElement);
            });
            
            treeItem.appendChild(childrenContainer);
        }
        
    } else {
        // 文件节点
        const icon = document.createElement('span');
        icon.className = 'tree-icon';
        icon.innerHTML = '📄';
        
        const name = document.createElement('span');
        name.textContent = item.name;
        
        treeNode.appendChild(icon);
        treeNode.appendChild(name);
        
        // 添加点击事件
        treeNode.addEventListener('click', () => {
            selectFile(item, treeNode);
        });
    }
    
    treeItem.appendChild(treeNode);
    return treeItem;
}

// 切换目录展开/折叠
function toggleDirectory(treeItem, toggle) {
    const childrenContainer = treeItem.querySelector('.tree-children');
    if (!childrenContainer) return;
    
    const isExpanded = childrenContainer.classList.contains('expanded');
    
    if (isExpanded) {
        childrenContainer.classList.remove('expanded');
        toggle.classList.remove('expanded');
        toggle.innerHTML = '▶';
    } else {
        childrenContainer.classList.add('expanded');
        toggle.classList.add('expanded');
        toggle.innerHTML = '▼';
    }
}

// 选择文件
async function selectFile(fileItem, treeNode) {
    // 更新UI选中状态
    document.querySelectorAll('.tree-node.selected').forEach(node => {
        node.classList.remove('selected');
    });
    treeNode.classList.add('selected');
    
    // 更新文件名显示
    elements.currentFileName.textContent = `📄 ${fileItem.name}`;
    
    // 加载文件内容
    await loadMarkdownFile(fileItem);
}

// 加载markdown文件内容
async function loadMarkdownFile(fileItem) {
    showLoading(true);
    
    try {
        const params = new URLSearchParams({
            path: fileItem.path,
            baseDir: state.currentDirectory
        });
        
        const response = await fetch(`/api/markdown?${params}`);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || '加载文件失败');
        }
        
        state.currentFile = {
            ...fileItem,
            content: result.data.content,
            fullPath: result.data.fullPath
        };
        
        renderMarkdownContent(result.data.content);
        
    } catch (error) {
        console.error('加载文件失败:', error);
        showNotification('加载文件失败: ' + error.message, 'error');
        elements.markdownContent.innerHTML = `
            <div class="loading">
                <h3>😕 加载失败</h3>
                <p>${error.message}</p>
            </div>
        `;
    } finally {
        showLoading(false);
    }
}

// 渲染markdown内容
function renderMarkdownContent(content) {
    if (state.isRawMode) {
        // 原始模式
        elements.markdownContent.innerHTML = `<pre class="raw-content">${escapeHtml(content)}</pre>`;
    } else {
        // 渲染模式
        try {
            const html = marked.parse(content);
            elements.markdownContent.innerHTML = html;
            
            // 高亮代码块
            elements.markdownContent.querySelectorAll('pre code').forEach((block) => {
                hljs.highlightElement(block);
            });
        } catch (error) {
            console.error('渲染markdown失败:', error);
            elements.markdownContent.innerHTML = `
                <div class="loading">
                    <h3>😕 渲染失败</h3>
                    <p>markdown渲染出错: ${error.message}</p>
                    <pre class="raw-content">${escapeHtml(content)}</pre>
                </div>
            `;
        }
    }
}

// HTML转义
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 显示/隐藏加载指示器
function showLoading(show) {
    if (show) {
        elements.loadingIndicator.classList.add('show');
    } else {
        elements.loadingIndicator.classList.remove('show');
    }
}

// 显示通知消息
function showNotification(message, type = 'info') {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">×</button>
    `;
    
    // 添加通知样式（如果不存在）
    if (!document.querySelector('#notificationStyles')) {
        const style = document.createElement('style');
        style.id = 'notificationStyles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 1.5rem;
                border-radius: 6px;
                color: white;
                font-weight: 500;
                z-index: 1001;
                display: flex;
                align-items: center;
                gap: 1rem;
                animation: slideIn 0.3s ease;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            }
            
            .notification-success { background: #28a745; }
            .notification-error { background: #dc3545; }
            .notification-warning { background: #ffc107; color: #212529; }
            .notification-info { background: #17a2b8; }
            
            .notification button {
                background: none;
                border: none;
                color: inherit;
                font-size: 1.2rem;
                cursor: pointer;
                padding: 0;
                line-height: 1;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // 自动移除通知
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// 错误处理
window.addEventListener('error', function(e) {
    console.error('全局错误:', e.error);
    showNotification('应用出现错误: ' + e.error.message, 'error');
});

// 未处理的Promise拒绝
window.addEventListener('unhandledrejection', function(e) {
    console.error('未处理的Promise拒绝:', e.reason);
    showNotification('请求失败: ' + e.reason.message, 'error');
});

