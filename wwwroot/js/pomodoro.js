let pomoTimer = null;
let pomoSecondsLeft = 25 * 60;

function ensurePomoModal() {
    if (document.getElementById('pomoModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="pomoModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 440px; width: 92%; text-align: center;">
                <span class="close-btn" onclick="closePomoModal()">&times;</span>
                <h2 class="modal-title">专注倒计时 & 番茄钟</h2>

                <div id="pomo-display" style="font-size: 54px; font-weight: bold; font-family: monospace; color: #4CAF50; background: #222; padding: 20px; border-radius: 12px; margin-bottom: 16px; letter-spacing: 2px;">
                    25:00
                </div>

                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px;">
                    <button onclick="setPomoMinutes(25)" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 13px;">25分钟 专注</button>
                    <button onclick="setPomoMinutes(45)" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 13px;">45分钟 深度学习</button>
                    <button onclick="setPomoMinutes(5)" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 13px;">5分钟 休息</button>
                </div>

                <div style="display: flex; gap: 10px;">
                    <button onclick="startPomoTimer()" style="flex: 1; background: #4CAF50; color: #fff; border: none; padding: 11px; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 15px;">开始计时</button>
                    <button onclick="pausePomoTimer()" style="flex: 1; background: #ff9800; color: #fff; border: none; padding: 11px; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 15px;">暂停</button>
                </div>
            </div>
        </div>
    `);
}

function openPomoModal() {
    ensurePomoModal();
    document.getElementById('pomoModal').style.display = 'flex';
}

function closePomoModal() {
    const m = document.getElementById('pomoModal');
    if (m) m.style.display = 'none';
}

function updatePomoText() {
    const m = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0');
    const s = String(pomoSecondsLeft % 60).padStart(2, '0');
    const el = document.getElementById('pomo-display');
    if (el) el.textContent = `${m}:${s}`;
}

function setPomoMinutes(mins) {
    pausePomoTimer();
    pomoSecondsLeft = mins * 60;
    updatePomoText();
}

function startPomoTimer() {
    if (pomoTimer) return;
    pomoTimer = setInterval(() => {
        if (pomoSecondsLeft <= 0) {
            pausePomoTimer();
            playBeepFinish();
            alert(' 倒计时结束！');
            return;
        }
        pomoSecondsLeft--;
        updatePomoText();
    }, 1000);
}

function pausePomoTimer() {
    if (pomoTimer) {
        clearInterval(pomoTimer);
        pomoTimer = null;
    }
}

function playBeepFinish() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 880;
        osc.connect(ctx.destination);
        osc.start();
        setTimeout(() => osc.stop(), 600);
    } catch {}
}