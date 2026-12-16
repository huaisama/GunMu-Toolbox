const KB_ROWS = [
    [['Esc','Escape',1], ['F1','F1',1], ['F2','F2',1], ['F3','F3',1], ['F4','F4',1], ['F5','F5',1], ['F6','F6',1], ['F7','F7',1], ['F8','F8',1], ['F9','F9',1], ['F10','F10',1], ['F11','F11',1], ['F12','F12',1], ['Del','Delete',1.2]],
    [['`','Backquote',1], ['1','Digit1',1], ['2','Digit2',1], ['3','Digit3',1], ['4','Digit4',1], ['5','Digit5',1], ['6','Digit6',1], ['7','Digit7',1], ['8','Digit8',1], ['9','Digit9',1], ['0','Digit0',1], ['-','Minus',1], ['=','Equal',1], ['Backspace','Backspace',2]],
    [['Tab','Tab',1.5], ['Q','KeyQ',1], ['W','KeyW',1], ['E','KeyE',1], ['R','KeyR',1], ['T','KeyT',1], ['Y','KeyY',1], ['U','KeyU',1], ['I','KeyI',1], ['O','KeyO',1], ['P','KeyP',1], ['[','BracketLeft',1], [']','BracketRight',1], ['\\','Backslash',1.5]],
    [['Caps','CapsLock',1.8], ['A','KeyA',1], ['S','KeyS',1], ['D','KeyD',1], ['F','KeyF',1], ['G','KeyG',1], ['H','KeyH',1], ['J','KeyJ',1], ['K','KeyK',1], ['L','KeyL',1], [';','Semicolon',1], ["'",'Quote',1], ['Enter','Enter',2.2]],
    [['Shift','ShiftLeft',2.3], ['Z','KeyZ',1], ['X','KeyX',1], ['C','KeyC',1], ['V','KeyV',1], ['B','KeyB',1], ['N','KeyN',1], ['M','KeyM',1], [',','Comma',1], ['.','Period',1], ['/','Slash',1], ['Shift','ShiftRight',1.7], ['↑','ArrowUp',1]],
    [['Ctrl','ControlLeft',1.3], ['Win','MetaLeft',1.2], ['Alt','AltLeft',1.2], ['Space','Space',6.3], ['Alt','AltRight',1.2], ['Ctrl','ControlRight',1.2], ['←','ArrowLeft',1], ['↓','ArrowDown',1], ['→','ArrowRight',1]]
];

let kbModalOpen = false;
const activeKeys = new Set();
const keyCounts = {};
const lastTriggerTime = {};
let chatterCount = 0;
let historyList = [];

function ensureKeyboardModal() {
    if (document.getElementById('keyboardModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="keyboardModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 820px; width: 95%;">
                <span class="close-btn" onclick="closeKeyboardModal()">&times;</span>
                <h2 class="modal-title">键盘按键测试器</h2>

                <div style="display: flex; justify-content: space-between; align-items: center; background: #2a2a2a; padding: 12px 15px; border-radius: 10px; margin-bottom: 15px; font-size: 13px; color: #ccc; flex-wrap: wrap; gap: 10px;">
                    <div>最近按键: <strong id="kb-last-key" style="color: #4CAF50; font-size: 15px;">等待按下...</strong></div>
                    <div>当前同时按下(无冲): <strong id="kb-active-count" style="color: #ff9800; font-size: 15px;">0</strong> 键</div>
                    <div>连击警告(&lt;80ms): <strong id="kb-chatter-count" style="color: #ff5252; font-size: 15px;">0</strong> 次</div>
                    <button onclick="resetKeyboardTest()" style="background: #555; color: #fff; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 13px;">重置记录</button>
                </div>

                <div id="kb-board" style="background: #1e1e1e; padding: 14px; border-radius: 10px; border: 1px solid #333; user-select: none; overflow-x: auto;"></div>

                <div style="margin-top: 12px; font-size: 12px; color: #888; display: flex; align-items: center; gap: 8px; overflow: hidden; white-space: nowrap;">
                    <span>触发历史:</span>
                    <div id="kb-history" style="color: #aaa; overflow: hidden; text-overflow: ellipsis;">暂无记录</div>
                </div>
            </div>
        </div>
    `);

    const board = document.getElementById('kb-board');
    KB_ROWS.forEach(row => {
        const rowDiv = document.createElement('div');
        rowDiv.style.cssText = 'display: flex; gap: 5px; margin-bottom: 5px; min-width: 720px;';

        row.forEach(([label, code, flex]) => {
            const keyEl = document.createElement('div');
            keyEl.id = `key-${code}`;
            keyEl.dataset.label = label;
            keyEl.style.cssText = `
                flex: ${flex};
                height: 42px;
                background: #2c2c2c;
                border: 1px solid #444;
                border-bottom: 3px solid #181818;
                border-radius: 6px;
                color: #ddd;
                font-size: 12px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                position: relative;
                transition: background 0.06s;
            `;
            keyEl.innerHTML = `<span>${label}</span><span class="k-cnt" style="font-size: 9px; color: #888; position: absolute; bottom: 2px; right: 4px;"></span>`;
            rowDiv.appendChild(keyEl);
        });

        board.appendChild(rowDiv);
    });
}

function openKeyboardModal() {
    ensureKeyboardModal();
    kbModalOpen = true;
    document.getElementById('keyboardModal').style.display = 'flex';
}

function closeKeyboardModal() {
    kbModalOpen = false;
    activeKeys.clear();
    const modal = document.getElementById('keyboardModal');
    if (modal) modal.style.display = 'none';
}

function resetKeyboardTest() {
    activeKeys.clear();
    for (const k in keyCounts) delete keyCounts[k];
    for (const k in lastTriggerTime) delete lastTriggerTime[k];
    chatterCount = 0;
    historyList = [];

    document.getElementById('kb-last-key').textContent = '等待按下...';
    document.getElementById('kb-active-count').textContent = '0';
    document.getElementById('kb-chatter-count').textContent = '0';
    document.getElementById('kb-history').textContent = '暂无记录';

    document.querySelectorAll('#kb-board [id^="key-"]').forEach(el => {
        el.style.background = '#2c2c2c';
        el.style.borderColor = '#444';
        el.style.color = '#ddd';
        const cntEl = el.querySelector('.k-cnt');
        if (cntEl) cntEl.textContent = '';
    });
}

window.addEventListener('keydown', (e) => {
    if (!kbModalOpen) return;
    e.preventDefault();

    const code = e.code;
    if (e.repeat) return;

    const now = performance.now();
    const isChatter = lastTriggerTime[code] && (now - lastTriggerTime[code] < 80);
    lastTriggerTime[code] = now;

    if (isChatter) {
        chatterCount++;
        document.getElementById('kb-chatter-count').textContent = chatterCount;
    }

    activeKeys.add(code);
    keyCounts[code] = (keyCounts[code] || 0) + 1;

    document.getElementById('kb-last-key').textContent = `${e.key === ' ' ? 'Space' : e.key} (${code})`;
    document.getElementById('kb-active-count').textContent = activeKeys.size;

    historyList.unshift(e.key === ' ' ? 'Space' : e.key);
    if (historyList.length > 25) historyList.pop();
    document.getElementById('kb-history').textContent = historyList.join(' → ');

    const keyEl = document.getElementById(`key-${code}`);
    if (keyEl) {
        keyEl.style.background = isChatter ? '#e53935' : '#4CAF50';
        keyEl.style.borderColor = isChatter ? '#ff8a80' : '#81c784';
        keyEl.style.color = '#fff';
        const cntEl = keyEl.querySelector('.k-cnt');
        if (cntEl) {
            cntEl.textContent = keyCounts[code];
            cntEl.style.color = '#fff';
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (!kbModalOpen) return;
    e.preventDefault();

    const code = e.code;
    activeKeys.delete(code);
    document.getElementById('kb-active-count').textContent = activeKeys.size;

    const keyEl = document.getElementById(`key-${code}`);
    if (keyEl && keyCounts[code]) {
        keyEl.style.background = '#264d29';
        keyEl.style.borderColor = '#4CAF50';
    }
});