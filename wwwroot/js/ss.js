// ss.js 的内容
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.grid > a');
    const grid = document.querySelector('.grid');
    
    // 动态创建“未找到结果”的提示
    const noResults = document.createElement('div');
    noResults.className = 'no-results';
    noResults.textContent = '没有找到相关工具，请尝试其他关键词或分类';
    grid.parentNode.insertBefore(noResults, grid.nextSibling);

    let currentCategory = 'all';
    let currentSearchTerm = '';

    function filterCards() {
        let hasResults = false;
        cards.forEach(card => {
            const category = card.getAttribute('data-category');
            const title = card.querySelector('h2').textContent.toLowerCase();
            const desc = card.querySelector('p').textContent.toLowerCase();
            
            const matchCategory = (currentCategory === 'all' || category === currentCategory);
            const matchSearch = title.includes(currentSearchTerm) || desc.includes(currentSearchTerm);

            if (matchCategory && matchSearch) {
                card.classList.remove('hidden');
                hasResults = true;
            } else {
                card.classList.add('hidden');
            }
        });

        if (hasResults) {
            noResults.style.display = 'none';
            grid.style.display = 'grid'; 
        } else {
            noResults.style.display = 'block';
            grid.style.display = 'none'; 
        }
    }

    searchInput.addEventListener('input', function(e) {
        currentSearchTerm = e.target.value.toLowerCase().trim();
        filterCards();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentCategory = this.getAttribute('data-filter');
            filterCards();
        });
    });
});