function ensureColorModal() {
    if (document.getElementById('colorModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="colorModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 460px; width: 92%;">
                <span class="close-btn" onclick="closeColorModal()">&times;</span>
                <h2 class="modal-title">屏幕吸管拾色 & 颜色转换</h2>

                <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 16px;">
                    <input type="color" id="color-picker" value="#4CAF50" oninput="syncFromHex(this.value)"
                        style="width: 64px; height: 48px; border: none; background: none; cursor: pointer;">
                    <button id="pickScreenBtn" onclick="pickScreenColor()" style="flex: 1; background: #2196F3; color: #fff; border: none; padding: 12px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: bold;">
                        启动屏幕吸管取色 (支持桌面任意位置)
                    </button>
                </div>

                <div style="background: #2a2a2a; padding: 14px; border-radius: 10px;">
                    <div class="clock-row" style="margin-bottom: 10px;">
                        <span class="city-name">HEX 色值</span>
                        <input type="text" id="color-hex" value="#4CAF50" oninput="syncFromHex(this.value)"
                            style="width: 140px; padding: 6px 10px; border-radius: 6px; border: 1px solid #444; background: #1e1e1e; color: #4CAF50; font-family: monospace; text-align: right;">
                    </div>
                    <div class="clock-row">
                        <span class="city-name">RGB 色值</span>
                        <input type="text" id="color-rgb" readonly onclick="copyRgbVal(this)" value="rgb(76, 175, 80)"
                            style="width: 160px; padding: 6px 10px; border-radius: 6px; border: 1px solid #444; background: #1e1e1e; color: #fff; font-family: monospace; text-align: right; cursor: pointer;" title="点击复制">
                    </div>
                </div>
            </div>
        </div>
    `);
}

function openColorModal() {
    ensureColorModal();
    document.getElementById('colorModal').style.display = 'flex';
}

function closeColorModal() {
    const m = document.getElementById('colorModal');
    if (m) m.style.display = 'none';
}

function syncFromHex(raw) {
    let hex = raw.trim();
    if (!hex.startsWith('#')) hex = '#' + hex;
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
    document.getElementById('color-picker').value = hex;
    document.getElementById('color-hex').value = hex.toUpperCase();
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    document.getElementById('color-rgb').value = `rgb(${r}, ${g}, ${b})`;
}

function copyRgbVal(el) {
    const orig = el.value;
    navigator.clipboard.writeText(orig);
    el.value = '已复制!';
    setTimeout(() => { el.value = orig; }, 800);
}

async function pickScreenColor() {
    const btn = document.getElementById('pickScreenBtn');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '请在屏幕上点击取色（右键 / ESC 取消）...';
    try {
        const res = await fetch('/api/pick-color');
        const data = await res.json();
        if (data.success && data.hex) {
            syncFromHex(data.hex);
        }
    } catch {
        alert('屏幕取色调用失败，请确认后端正在运行');
    } finally {
        btn.disabled = false;
        btn.textContent = origText;
    }
}