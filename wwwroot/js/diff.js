function ensureDiffModal() {
    if (document.getElementById('diffModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="diffModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 780px; width: 94%;">
                <span class="close-btn" onclick="closeDiffModal()">&times;</span>
                <h2 class="modal-title">文本 / 代码行级对比器 (Diff)</h2>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
                    <textarea id="diff-left" rows="6" placeholder="粘贴原始文本 / 旧代码..."
                        style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 8px; border: 1px solid #444; background: #1e1e1e; color: #fff; font-family: monospace; font-size: 12px; outline: none; resize: vertical;"></textarea>
                    <textarea id="diff-right" rows="6" placeholder="粘贴修改后文本 / 新代码..."
                        style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 8px; border: 1px solid #444; background: #1e1e1e; color: #fff; font-family: monospace; font-size: 12px; outline: none; resize: vertical;"></textarea>
                </div>

                <button onclick="runTextDiff()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold; margin-bottom: 12px;">
                    立即对比差异
                </button>

                <div id="diff-output" style="background: #181818; border: 1px solid #333; border-radius: 8px; padding: 10px; max-height: 220px; overflow-y: auto; font-family: monospace; font-size: 12px; line-height: 1.6; color: #ccc;">
                    点击上方按钮查看逐行差异...
                </div>
            </div>
        </div>
    `);
}

function openDiffModal() {
    ensureDiffModal();
    document.getElementById('diffModal').style.display = 'flex';
}

function closeDiffModal() {
    const m = document.getElementById('diffModal');
    if (m) m.style.display = 'none';
}

function runTextDiff() {
    const leftLines = document.getElementById('diff-left').value.split('\n');
    const rightLines = document.getElementById('diff-right').value.split('\n');
    const out = document.getElementById('diff-output');
    const maxLen = Math.max(leftLines.length, rightLines.length);
    let html = '';
    let diffCount = 0;

    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    for (let i = 0; i < maxLen; i++) {
        const l = leftLines[i];
        const r = rightLines[i];
        if (l === r) {
            html += `<div style="color: #777;">  ${i + 1} | ${esc(l ?? '')}</div>`;
        } else {
            diffCount++;
            if (l !== undefined) html += `<div style="background: rgba(229,57,53,0.25); color: #ff8a80;">- ${i + 1} | ${esc(l)}</div>`;
            if (r !== undefined) html += `<div style="background: rgba(76,175,80,0.25); color: #a5d6a7;">+ ${i + 1} | ${esc(r)}</div>`;
        }
    }
    out.innerHTML = diffCount === 0
        ? '<div style="color: #4CAF50; text-align: center;">✅ 两段文本完全一致，无任何差异！</div>'
        : html;
}