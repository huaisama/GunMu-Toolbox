// ================= 5. 主题切换逻辑 =================

// 页面加载时，更新按钮的文字
document.addEventListener('DOMContentLoaded', () => {
    updateThemeButtonText();
});

function toggleTheme() {
    // 切换 <html> 标签上的 dark-mode 类名
    const isDark = document.documentElement.classList.toggle('dark-mode');
    
    // 保存到本地存储，下次打开记住用户的选择
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    
    updateThemeButtonText();
}

function updateThemeButtonText() {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    
    const isDark = document.documentElement.classList.contains('dark-mode');
    btn.textContent = '切换主题';
}