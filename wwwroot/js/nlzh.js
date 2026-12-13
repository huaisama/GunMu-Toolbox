// 1. 同步注入农历转换弹窗 DOM
if (!document.getElementById('lunarModal')) {
    document.body.insertAdjacentHTML('beforeend', `
        <div id="lunarModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closeLunarModal()">&times;</span>
                <h2 class="modal-title">阳历农历转换</h2>
                <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                    <input type="date" id="lunarDateInput" style="flex: 1; padding: 10px; border-radius: 8px; border: 1px solid #444; background: #333; color: #fff; outline: none; font-size: 16px;">
                    <button onclick="convertDate()" style="background: #4CAF50; color: white; border: none; padding: 0 20px; border-radius: 8px; font-size: 16px; cursor: pointer;">转换</button>
                </div>
                <div id="lunarResult" style="display: none; background: #2a2a2a; padding: 15px; border-radius: 10px;">
                    <div class="clock-row"><span class="city-name">农历日期</span><span class="city-time" id="res-lunar-date" style="font-size: 18px; color: #4CAF50;">-</span></div>
                    <div class="clock-row"><span class="city-name">生肖</span><span class="city-time" id="res-shengxiao" style="font-size: 16px; color: #fff;">-</span></div>
                    <div class="clock-row"><span class="city-name">干支纪年</span><span class="city-time" id="res-ganzhi" style="font-size: 16px; color: #fff;">-</span></div>
                </div>
                <div id="lunarError" style="display: none; color: #ff5252; text-align: center; padding: 20px; font-size: 14px;">日期格式错误，请重新选择！</div>
            </div>
        </div>
    `);
}

// ================= 阳历转农历逻辑 =================
function openLunarModal() {
    document.getElementById('lunarModal').style.display = 'flex';
    document.getElementById('lunarResult').style.display = 'none';
    document.getElementById('lunarError').style.display = 'none';
    
    // 自动填入今天的日期
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    document.getElementById('lunarDateInput').value = `${yyyy}-${mm}-${dd}`;
    
    // 自动转换一次
    convertDate();
}

function closeLunarModal() {
    document.getElementById('lunarModal').style.display = 'none';
}

function convertDate() {
    const dateVal = document.getElementById('lunarDateInput').value;
    if (!dateVal) return;

    try {
        const parts = dateVal.split('-');
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]);
        const day = parseInt(parts[2]);

        // 使用 lunar-javascript 库进行转换
        const solar = Solar.fromYmd(year, month, day);
        const lunar = solar.getLunar();

        document.getElementById('res-lunar-date').textContent = lunar.toString();
        document.getElementById('res-shengxiao').textContent = lunar.getYearShengXiao() + "年";
        document.getElementById('res-ganzhi').textContent = lunar.getYearInGanZhi() + "年";

        document.getElementById('lunarResult').style.display = 'block';
        document.getElementById('lunarError').style.display = 'none';
    } catch (error) {
        console.error('转换失败:', error);
        document.getElementById('lunarResult').style.display = 'none';
        document.getElementById('lunarError').style.display = 'block';
    }
}

// 点击遮罩层关闭
document.getElementById('lunarModal').addEventListener('click', function(event) {
    if (event.target === this) closeLunarModal();
});