let codecClockTimer = null;

function ensureCodecModal() {
    if (document.getElementById('codecModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="codecModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 560px; width: 92%;">
                <span class="close-btn" onclick="closeCodecModal()">&times;</span>
                <h2 class="modal-title">时间戳与编解码转换器</h2>

                <!-- 1. Unix 时间戳转换 -->
                <div style="background: #2a2a2a; padding: 12px; border-radius: 10px; margin-bottom: 14px;">
                    <div style="display: flex; justify-content: space-between; font-size: 13px; color: #bbb; margin-bottom: 8px;">
                        <span>当前时间戳 (秒): <strong id="codec-now-ts" style="color: #4CAF50; cursor: pointer;" onclick="fillCurrentTs()">-</strong></span>
                        <span style="font-size: 11px; color: #888;">点击数字填入</span>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <input type="text" id="codec-ts-input" placeholder="输入时间戳(秒/毫秒) 或 日期(2026-12-13 12:00:00)"
                            style="flex: 1; padding: 8px 10px; border-radius: 6px; border: 1px solid #444; background: #1e1e1e; color: #fff; font-size: 13px; outline: none;">
                        <button onclick="convertTimestamp()" style="background: #4CAF50; color: #fff; border: none; padding: 0 14px; border-radius: 6px; cursor: pointer; font-size: 13px;">互转</button>
                    </div>
                    <div id="codec-ts-out" style="margin-top: 8px; font-size: 13px; color: #4CAF50; font-family: monospace;"></div>
                </div>

                <!-- 2. Base64 / URL 编解码 -->
                <div style="background: #2a2a2a; padding: 12px; border-radius: 10px;">
                    <div style="font-size: 13px; color: #bbb; margin-bottom: 6px;">文本 / Base64 / URL 编解码</div>
                    <textarea id="codec-text-in" rows="3" placeholder="在此输入需要编码或解码的文本..."
                        style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #444; background: #1e1e1e; color: #fff; font-size: 13px; outline: none; resize: vertical; margin-bottom: 8px;"></textarea>
                    
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 8px;">
                        <button onclick="runTextCodec('b64enc')" style="background: #333; border: 1px solid #4CAF50; color: #fff; padding: 7px 4px; border-radius: 6px; cursor: pointer; font-size: 12px;">Base64 编码</button>
                        <button onclick="runTextCodec('b64dec')" style="background: #333; border: 1px solid #4CAF50; color: #fff; padding: 7px 4px; border-radius: 6px; cursor: pointer; font-size: 12px;">Base64 解码</button>
                        <button onclick="runTextCodec('urlenc')" style="background: #333; border: 1px solid #2196F3; color: #fff; padding: 7px 4px; border-radius: 6px; cursor: pointer; font-size: 12px;">URL 编码</button>
                        <button onclick="runTextCodec('urldec')" style="background: #333; border: 1px solid #2196F3; color: #fff; padding: 7px 4px; border-radius: 6px; cursor: pointer; font-size: 12px;">URL 解码</button>
                    </div>

                    <textarea id="codec-text-out" rows="3" readonly placeholder="转换结果将显示在这里（点击可复制）..." onclick="copyCodecResult()"
                        style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #444; background: #181818; color: #4CAF50; font-size: 13px; outline: none; resize: vertical; cursor: pointer;"></textarea>
                </div>
            </div>
        </div>
    `);
}

function openCodecModal() {
    ensureCodecModal();
    document.getElementById('codecModal').style.display = 'flex';
    updateNowTs();
    if (codecClockTimer) clearInterval(codecClockTimer);
    codecClockTimer = setInterval(updateNowTs, 1000);
}

function closeCodecModal() {
    const modal = document.getElementById('codecModal');
    if (modal) modal.style.display = 'none';
    if (codecClockTimer) {
        clearInterval(codecClockTimer);
        codecClockTimer = null;
    }
}

function updateNowTs() {
    const el = document.getElementById('codec-now-ts');
    if (el) el.textContent = Math.floor(Date.now() / 1000);
}

function fillCurrentTs() {
    document.getElementById('codec-ts-input').value = Math.floor(Date.now() / 1000);
    convertTimestamp();
}

function convertTimestamp() {
    const raw = document.getElementById('codec-ts-input').value.trim();
    const out = document.getElementById('codec-ts-out');
    if (!raw) return;

    if (/^\d+$/.test(raw)) {
        const ms = raw.length <= 10 ? parseInt(raw) * 1000 : parseInt(raw);
        const d = new Date(ms);
        out.textContent = isNaN(d.getTime()) ? '无效时间戳' : `北京时间: ${d.toLocaleString('zh-CN', { hour12: false })}`;
    } else {
        const d = new Date(raw.replace(/-/g, '/'));
        out.textContent = isNaN(d.getTime()) ? '无法识别的日期格式' : `秒级: ${Math.floor(d.getTime() / 1000)} | 毫秒级: ${d.getTime()}`;
    }
}

function runTextCodec(mode) {
    const input = document.getElementById('codec-text-in').value;
    const output = document.getElementById('codec-text-out');
    try {
        if (mode === 'b64enc') {
            output.value = btoa(unescape(encodeURIComponent(input)));
        } else if (mode === 'b64dec') {
            output.value = decodeURIComponent(escape(atob(input.trim())));
        } else if (mode === 'urlenc') {
            output.value = encodeURIComponent(input);
        } else if (mode === 'urldec') {
            output.value = decodeURIComponent(input);
        }
    } catch {
        output.value = '❌ 解码失败：输入格式不正确';
    }
}

function copyCodecResult() {
    const out = document.getElementById('codec-text-out');
    if (!out.value || out.value.startsWith('❌')) return;
    navigator.clipboard.writeText(out.value);
    const old = out.value;
    out.value = '✅ 已复制到剪贴板！';
    setTimeout(() => { out.value = old; }, 900);
}