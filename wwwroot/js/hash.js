function ensureHashModal() {
    if (document.getElementById('hashModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="hashModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 560px; width: 92%;">
                <span class="close-btn" onclick="closeHashModal()">&times;</span>
                <h2 class="modal-title">文件哈希校验器 (SHA-256 / SHA-1)</h2>

                <div id="hashDropZone" onclick="document.getElementById('hashFileInput').click()"
                    style="border: 2px dashed #4CAF50; background: #1e1e1e; border-radius: 10px; padding: 28px 15px; text-align: center; cursor: pointer; margin-bottom: 16px; color: #ccc;">
                    <div style="font-size: 15px; font-weight: bold; margin-bottom: 6px;">点击选择文件，或将安装包/镜像拖入此处</div>
                    <div style="font-size: 12px; color: #888;">纯本地浏览器计算，不上传任何数据，支持大文件</div>
                    <input type="file" id="hashFileInput" style="display: none;" onchange="handleHashFile(this.files[0])">
                </div>

                <div id="hashLoading" style="display: none; color: #ff9800; text-align: center; padding: 10px; font-size: 14px;">
                    正在计算文件哈希值，请稍候...
                </div>

                <div id="hashResult" style="display: none; background: #2a2a2a; padding: 14px; border-radius: 10px;">
                    <div style="font-size: 13px; color: #aaa; margin-bottom: 10px;">
                        文件: <strong id="hash-file-name" style="color: #fff;">-</strong> (<span id="hash-file-size">-</span>)
                    </div>

                    <div style="margin-bottom: 10px;">
                        <div style="font-size: 12px; color: #4CAF50; margin-bottom: 4px;">SHA-256 (点击输入框复制)</div>
                        <input type="text" id="hash-sha256" readonly onclick="copyHashText(this)"
                            style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #444; background: #1a1a1a; color: #fff; font-family: monospace; font-size: 12px; cursor: pointer;">
                    </div>

                    <div style="margin-bottom: 12px;">
                        <div style="font-size: 12px; color: #2196F3; margin-bottom: 4px;">SHA-1 (点击输入框复制)</div>
                        <input type="text" id="hash-sha1" readonly onclick="copyHashText(this)"
                            style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #444; background: #1a1a1a; color: #fff; font-family: monospace; font-size: 12px; cursor: pointer;">
                    </div>

                    <div>
                        <div style="font-size: 12px; color: #bbb; margin-bottom: 4px;">校验码比对（粘贴官网提供的哈希值自动核对）</div>
                        <input type="text" id="hash-compare-input" placeholder="粘贴官网哈希值进行自动比对..." oninput="verifyHashMatch()"
                            style="width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #555; background: #333; color: #fff; font-family: monospace; font-size: 12px; outline: none;">
                        <div id="hash-match-status" style="font-size: 13px; margin-top: 6px; font-weight: bold;"></div>
                    </div>
                </div>
            </div>
        </div>
    `);

    const dropZone = document.getElementById('hashDropZone');
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.background = '#263829';
    });
    dropZone.addEventListener('dragleave', () => {
        dropZone.style.background = '#1e1e1e';
    });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.background = '#1e1e1e';
        if (e.dataTransfer.files.length > 0) {
            handleHashFile(e.dataTransfer.files[0]);
        }
    });
}

function openHashModal() {
    ensureHashModal();
    document.getElementById('hashModal').style.display = 'flex';
}

function closeHashModal() {
    const modal = document.getElementById('hashModal');
    if (modal) modal.style.display = 'none';
}

function bufferToHex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function handleHashFile(file) {
    if (!file) return;
    document.getElementById('hashLoading').style.display = 'block';
    document.getElementById('hashResult').style.display = 'none';

    try {
        const arrayBuffer = await file.arrayBuffer();
        const [sha256Buf, sha1Buf] = await Promise.all([
            crypto.subtle.digest('SHA-256', arrayBuffer),
            crypto.subtle.digest('SHA-1', arrayBuffer)
        ]);

        document.getElementById('hash-file-name').textContent = file.name;
        document.getElementById('hash-file-size').textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
        document.getElementById('hash-sha256').value = bufferToHex(sha256Buf);
        document.getElementById('hash-sha1').value = bufferToHex(sha1Buf);
        document.getElementById('hash-compare-input').value = '';
        document.getElementById('hash-match-status').textContent = '';

        document.getElementById('hashLoading').style.display = 'none';
        document.getElementById('hashResult').style.display = 'block';
    } catch (err) {
        document.getElementById('hashLoading').textContent = `计算失败: ${err.message}`;
    }
}

function copyHashText(inputEl) {
    if (!inputEl.value) return;
    navigator.clipboard.writeText(inputEl.value);
    const oldVal = inputEl.value;
    inputEl.value = '✅ 已复制到剪贴板！';
    setTimeout(() => { inputEl.value = oldVal; }, 1000);
}

function verifyHashMatch() {
    const target = document.getElementById('hash-compare-input').value.trim().toLowerCase();
    const statusEl = document.getElementById('hash-match-status');
    if (!target) {
        statusEl.textContent = '';
        return;
    }
    const sha256 = document.getElementById('hash-sha256').value.toLowerCase();
    const sha1 = document.getElementById('hash-sha1').value.toLowerCase();

    if (target === sha256) {
        statusEl.textContent = '✅ SHA-256 完全匹配，文件完整安全！';
        statusEl.style.color = '#4CAF50';
    } else if (target === sha1) {
        statusEl.textContent = '✅ SHA-1 完全匹配，文件完整安全！';
        statusEl.style.color = '#4CAF50';
    } else {
        statusEl.textContent = '❌ 哈希值不匹配！文件可能损坏或输入有误';
        statusEl.style.color = '#ff5252';
    }
}