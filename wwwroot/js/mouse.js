let msModalOpen = false;
const msBtnCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
const msLastDownTime = {};
let msDoubleClickCount = 0;
let wheelUpCount = 0;
let wheelDownCount = 0;

let moveEventCount = 0;
let maxPollingRate = 0;
let hzTimer = null;

function ensureMouseModal() {
    if (document.getElementById('mouseModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="mouseModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 560px; width: 92%;">
                <span class="close-btn" onclick="closeMouseModal()">&times;</span>
                <h2 class="modal-title">鼠标微动与回报率测试</h2>

                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 15px;">
                    <div style="background: #2a2a2a; padding: 10px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 12px; color: #999; margin-bottom: 4px;">实时回报率</div>
                        <div id="ms-hz" style="font-size: 18px; font-weight: bold; color: #4CAF50;">0 Hz</div>
                    </div>
                    <div style="background: #2a2a2a; padding: 10px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 12px; color: #999; margin-bottom: 4px;">峰值回报率</div>
                        <div id="ms-max-hz" style="font-size: 18px; font-weight: bold; color: #2196F3;">0 Hz</div>
                    </div>
                    <div style="background: #2a2a2a; padding: 10px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 12px; color: #999; margin-bottom: 4px;">微动双击故障</div>
                        <div id="ms-double-cnt" style="font-size: 18px; font-weight: bold; color: #ff5252;">0 次</div>
                    </div>
                </div>

                <div id="ms-test-area" oncontextmenu="return false;"
                    style="background: #1e1e1e; border: 2px dashed #444; border-radius: 12px; padding: 20px; text-align: center; user-select: none; cursor: crosshair; margin-bottom: 15px;">
                    <div style="color: #888; font-size: 13px; margin-bottom: 15px;">
                        在此区域内随意<strong style="color: #ccc;">点击左右键/侧键</strong>、<strong style="color: #ccc;">滚动滚轮</strong>或<strong style="color: #ccc;">快速画圈移动</strong>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px;">
                        <div id="ms-btn-0" class="ms-key-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 10px 5px; color: #ddd;">
                            <div style="font-size: 13px; font-weight: bold;">左键</div>
                            <div class="ms-cnt" style="font-size: 12px; color: #888; margin-top: 3px;">0 次</div>
                        </div>
                        <div id="ms-btn-1" class="ms-key-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 10px 5px; color: #ddd;">
                            <div style="font-size: 13px; font-weight: bold;">中键 (滚轮按下)</div>
                            <div class="ms-cnt" style="font-size: 12px; color: #888; margin-top: 3px;">0 次</div>
                        </div>
                        <div id="ms-btn-2" class="ms-key-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 10px 5px; color: #ddd;">
                            <div style="font-size: 13px; font-weight: bold;">右键</div>
                            <div class="ms-cnt" style="font-size: 12px; color: #888; margin-top: 3px;">0 次</div>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                        <div id="ms-btn-3" class="ms-key-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 8px 5px; color: #ddd;">
                            <div style="font-size: 12px; font-weight: bold;">侧键 (后退)</div>
                            <div class="ms-cnt" style="font-size: 12px; color: #888; margin-top: 2px;">0 次</div>
                        </div>
                        <div id="ms-btn-4" class="ms-key-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 8px 5px; color: #ddd;">
                            <div style="font-size: 12px; font-weight: bold;">侧键 (前进)</div>
                            <div class="ms-cnt" style="font-size: 12px; color: #888; margin-top: 2px;">0 次</div>
                        </div>
                        <div id="ms-wheel-box" style="background: #2c2c2c; border: 1px solid #444; border-radius: 8px; padding: 8px 5px; color: #ddd;">
                            <div style="font-size: 12px; font-weight: bold;">滚轮滚动</div>
                            <div id="ms-wheel-cnt" style="font-size: 12px; color: #4CAF50; margin-top: 2px;">↑0 / ↓0</div>
                        </div>
                    </div>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                    <span id="ms-log" style="font-size: 13px; color: #aaa;">状态正常，等待测试...</span>
                    <button onclick="resetMouseTest()" style="background: #555; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px;">重置数据</button>
                </div>
            </div>
        </div>
    `);

    bindMouseEvents();
}

function bindMouseEvents() {
    const area = document.getElementById('ms-test-area');
    if (!area) return;

    area.addEventListener('pointermove', (e) => {
        if (!msModalOpen) return;
        const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        moveEventCount += events.length;
    });

    area.addEventListener('mousedown', (e) => {
        if (!msModalOpen) return;
        e.preventDefault();

        const btn = e.button;
        if (!(btn in msBtnCounts)) return;

        const now = performance.now();
        const interval = msLastDownTime[btn] ? Math.round(now - msLastDownTime[btn]) : null;
        msLastDownTime[btn] = now;

        msBtnCounts[btn]++;
        const isDouble = interval !== null && interval < 80;

        if (isDouble) {
            msDoubleClickCount++;
            document.getElementById('ms-double-cnt').textContent = `${msDoubleClickCount} 次`;
            document.getElementById('ms-log').textContent = `⚠️ 警告：检测到连击！间隔仅 ${interval} ms`;
            document.getElementById('ms-log').style.color = '#ff5252';
        } else {
            const intervalText = interval !== null ? ` (距上次 ${interval} ms)` : '';
            document.getElementById('ms-log').textContent = `触发正常${intervalText}`;
            document.getElementById('ms-log').style.color = '#4CAF50';
        }

        const box = document.getElementById(`ms-btn-${btn}`);
        if (box) {
            box.style.background = isDouble ? '#e53935' : '#4CAF50';
            box.style.borderColor = isDouble ? '#ff8a80' : '#81c784';
            const cntEl = box.querySelector('.ms-cnt');
            cntEl.textContent = `${msBtnCounts[btn]} 次`;
            cntEl.style.color = '#fff';
        }
    });

    area.addEventListener('mouseup', (e) => {
        if (!msModalOpen) return;
        e.preventDefault();
        const box = document.getElementById(`ms-btn-${e.button}`);
        if (box && msBtnCounts[e.button] > 0) {
            box.style.background = '#264d29';
            box.style.borderColor = '#4CAF50';
        }
    });

    area.addEventListener('wheel', (e) => {
        if (!msModalOpen) return;
        e.preventDefault();

        if (e.deltaY < 0) {
            wheelUpCount++;
            document.getElementById('ms-log').textContent = '滚轮：向上滚动 ↑';
        } else if (e.deltaY > 0) {
            wheelDownCount++;
            document.getElementById('ms-log').textContent = '滚轮：向下滚动 ↓';
        }
        document.getElementById('ms-log').style.color = '#4CAF50';
        document.getElementById('ms-wheel-cnt').textContent = `↑${wheelUpCount} / ↓${wheelDownCount}`;

        const wheelBox = document.getElementById('ms-wheel-box');
        wheelBox.style.borderColor = '#4CAF50';
        setTimeout(() => { wheelBox.style.borderColor = '#444'; }, 150);
    }, { passive: false });
}

function openMouseModal() {
    ensureMouseModal();
    msModalOpen = true;
    document.getElementById('mouseModal').style.display = 'flex';
    startPollingMonitor();
}

function closeMouseModal() {
    msModalOpen = false;
    const modal = document.getElementById('mouseModal');
    if (modal) modal.style.display = 'none';
    if (hzTimer) clearInterval(hzTimer);
}

function startPollingMonitor() {
    if (hzTimer) clearInterval(hzTimer);
    moveEventCount = 0;
    hzTimer = setInterval(() => {
        const currentHz = moveEventCount * 4;
        moveEventCount = 0;
        document.getElementById('ms-hz').textContent = `${currentHz} Hz`;
        if (currentHz > maxPollingRate) {
            maxPollingRate = currentHz;
            document.getElementById('ms-max-hz').textContent = `${maxPollingRate} Hz`;
        }
    }, 250);
}

function resetMouseTest() {
    for (let i = 0; i <= 4; i++) {
        msBtnCounts[i] = 0;
        delete msLastDownTime[i];
        const box = document.getElementById(`ms-btn-${i}`);
        if (box) {
            box.style.background = '#2c2c2c';
            box.style.borderColor = '#444';
            box.querySelector('.ms-cnt').textContent = '0 次';
            box.querySelector('.ms-cnt').style.color = '#888';
        }
    }
    msDoubleClickCount = 0;
    wheelUpCount = 0;
    wheelDownCount = 0;
    maxPollingRate = 0;

    document.getElementById('ms-hz').textContent = '0 Hz';
    document.getElementById('ms-max-hz').textContent = '0 Hz';
    document.getElementById('ms-double-cnt').textContent = '0 次';
    document.getElementById('ms-wheel-cnt').textContent = '↑0 / ↓0';
    document.getElementById('ms-log').textContent = '已重置，请重新测试...';
    document.getElementById('ms-log').style.color = '#aaa';
}