// 1. 同步注入弹窗 DOM（确保下面获取 modal 时元素已存在）
if (!document.getElementById('clockModal')) {
    document.body.insertAdjacentHTML('beforeend', `
        <div id="clockModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closeClockModal()">&times;</span>
                <h2 class="modal-title">全球实时时钟</h2>
                <div class="clock-row"><span class="city-name">北京</span><span class="city-time" id="time-beijing">--:--:--</span></div>
                <div class="clock-row"><span class="city-name">伦敦</span><span class="city-time" id="time-london">--:--:--</span></div>
                <div class="clock-row"><span class="city-name">纽约</span><span class="city-time" id="time-newyork">--:--:--</span></div>
                <div class="clock-row"><span class="city-name">东京</span><span class="city-time" id="time-tokyo">--:--:--</span></div>
                <div class="clock-row"><span class="city-name">悉尼</span><span class="city-time" id="time-sydney">--:--:--</span></div>
            </div>
        </div>
    `);
}

const modal = document.getElementById('clockModal');
let timer = null;

const cities = [
    { id: 'time-beijing', zone: 'Asia/Shanghai' },
    { id: 'time-london', zone: 'Europe/London' },
    { id: 'time-newyork', zone: 'America/New_York' },
    { id: 'time-tokyo', zone: 'Asia/Tokyo' },
    { id: 'time-sydney', zone: 'Australia/Sydney' }
];

function updateClocks() {
    const now = new Date();
    cities.forEach(city => {
        const timeStr = now.toLocaleTimeString('zh-CN', {
            timeZone: city.zone,
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        const el = document.getElementById(city.id);
        if (el) el.textContent = timeStr;
    });
}

function openClockModal() {
    modal.style.display = 'flex';
    updateClocks();
    if (timer) clearInterval(timer);
    timer = setInterval(updateClocks, 1000);
}

function closeClockModal() {
    modal.style.display = 'none';
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

modal.addEventListener('click', function(event) {
    if (event.target === modal) {
        closeClockModal();
    }
});