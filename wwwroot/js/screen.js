let hzAnimationId = null;
const testColors = [
    { name: '纯红 (检查坏点)', hex: '#FF0000' },
    { name: '纯绿 (检查坏点)', hex: '#00FF00' },
    { name: '纯蓝 (检查坏点)', hex: '#0000FF' },
    { name: '纯黑 (检查亮点/漏光)', hex: '#000000' },
    { name: '纯白 (检查暗点/色偏)', hex: '#FFFFFF' }
];
let currentColorIdx = 0;

function ensureScreenModal() {
    if (document.getElementById('screenModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="screenModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closeScreenModal()">&times;</span>
                <h2 class="modal-title">屏幕与刷新率检测</h2>

                <div style="background: #2a2a2a; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                    <div class="clock-row">
                        <span class="city-name">当前刷新率</span>
                        <span class="city-time" id="screen-hz" style="font-size: 18px; color: #4CAF50;">测算中...</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">屏幕分辨率</span>
                        <span class="city-time" id="screen-res" style="font-size: 15px; color: #fff;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">系统缩放比</span>
                        <span class="city-time" id="screen-dpr" style="font-size: 15px; color: #ccc;">-</span>
                    </div>
                </div>

                <button onclick="startDeadPixelTest()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 12px; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: bold;">
                    进入全屏坏点检测（点击切换颜色，ESC退出）
                </button>
            </div>
        </div>

        <div id="deadPixelOverlay" onclick="nextScreenColor()" style="display: none; position: fixed; inset: 0; z-index: 99999; cursor: pointer; user-select: none;">
            <div id="screenTip" style="position: absolute; top: 20px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.6); color: #fff; padding: 8px 18px; border-radius: 20px; font-size: 14px;">
                点击屏幕切换下一颜色，按 ESC 退出 (当前: 红色)
            </div>
        </div>
    `);
}

function openScreenModal() {
    ensureScreenModal();
    document.getElementById('screenModal').style.display = 'flex';
    document.getElementById('screen-res').textContent = `${window.screen.width} × ${window.screen.height}`;
    document.getElementById('screen-dpr').textContent = `${Math.round(window.devicePixelRatio * 100)}%`;
    measureRefreshRate();
}

function closeScreenModal() {
    const modal = document.getElementById('screenModal');
    if (modal) modal.style.display = 'none';
    if (hzAnimationId) cancelAnimationFrame(hzAnimationId);
}

function measureRefreshRate() {
    const hzEl = document.getElementById('screen-hz');
    hzEl.textContent = '测算中...';
    let frames = 0;
    let startTime = performance.now();

    function loop(now) {
        frames++;
        if (now - startTime >= 1000) {
            hzEl.textContent = `${frames} Hz`;
            frames = 0;
            startTime = now;
        }
        hzAnimationId = requestAnimationFrame(loop);
    }
    hzAnimationId = requestAnimationFrame(loop);
}

function startDeadPixelTest() {
    const overlay = document.getElementById('deadPixelOverlay');
    currentColorIdx = 0;
    applyScreenColor();
    overlay.style.display = 'block';
    if (overlay.requestFullscreen) {
        overlay.requestFullscreen().catch(() => {});
    }
}

function nextScreenColor() {
    currentColorIdx = (currentColorIdx + 1) % testColors.length;
    applyScreenColor();
}

function applyScreenColor() {
    const overlay = document.getElementById('deadPixelOverlay');
    const tip = document.getElementById('screenTip');
    const item = testColors[currentColorIdx];
    overlay.style.backgroundColor = item.hex;
    tip.textContent = `点击屏幕切换下一颜色，按 ESC 退出 (${item.name})`;
}

document.addEventListener('fullscreenchange', () => {
    const overlay = document.getElementById('deadPixelOverlay');
    if (overlay && !document.fullscreenElement) {
        overlay.style.display = 'none';
    }
});

document.addEventListener('keydown', (e) => {
    const overlay = document.getElementById('deadPixelOverlay');
    if (overlay && e.key === 'Escape') {
        overlay.style.display = 'none';
    }
});