let loadedImgObj = null;
let loadedImgName = 'image';

function ensureImgToolModal() {
    if (document.getElementById('imgToolModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="imgToolModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 520px; width: 92%;">
                <span class="close-btn" onclick="closeImgToolModal()">&times;</span>
                <h2 class="modal-title">本地图片压缩 & 格式转换</h2>

                <div onclick="document.getElementById('imgToolInput').click()"
                    style="border: 2px dashed #4CAF50; background: #1e1e1e; border-radius: 10px; padding: 22px 15px; text-align: center; cursor: pointer; margin-bottom: 14px; color: #ccc;">
                    <div id="imgToolDropText" style="font-size: 14px; font-weight: bold;">点击选择图片 (支持 JPG / PNG / WebP / BMP)</div>
                    <div style="font-size: 12px; color: #888; margin-top: 4px;">纯浏览器 Canvas 本地处理，零上传、秒出图</div>
                    <input type="file" id="imgToolInput" accept="image/*" style="display: none;" onchange="loadImageFile(this.files[0])">
                </div>

                <div id="imgToolPanel" style="display: none; background: #2a2a2a; padding: 14px; border-radius: 10px;">
                    <div style="font-size: 13px; color: #aaa; margin-bottom: 12px;">
                        原始尺寸: <strong id="img-orig-info" style="color: #fff;">-</strong>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
                        <div>
                            <label style="font-size: 12px; color: #bbb; display: block; margin-bottom: 4px;">导出格式</label>
                            <select id="img-format" style="width: 100%; padding: 8px; border-radius: 6px; background: #1e1e1e; color: #fff; border: 1px solid #444;">
                                <option value="image/webp">WebP (体积最小)</option>
                                <option value="image/jpeg">JPG (通用兼容性好)</option>
                                <option value="image/png">PNG (无损透明)</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size: 12px; color: #bbb; display: block; margin-bottom: 4px;">压缩画质: <strong id="img-q-val" style="color: #4CAF50;">80%</strong></label>
                            <input type="range" id="img-quality" min="10" max="100" value="80" oninput="document.getElementById('img-q-val').textContent=this.value+'%'" style="width: 100%; accent-color: #4CAF50; margin-top: 8px;">
                        </div>
                    </div>

                    <button onclick="exportConvertedImage()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 11px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                        立即转换并下载到本地
                    </button>
                </div>
            </div>
        </div>
    `);
}

function openImgToolModal() {
    ensureImgToolModal();
    document.getElementById('imgToolModal').style.display = 'flex';
}

function closeImgToolModal() {
    const m = document.getElementById('imgToolModal');
    if (m) m.style.display = 'none';
}

function loadImageFile(file) {
    if (!file) return;
    loadedImgName = file.name.replace(/\.[^.]+$/, '');
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            loadedImgObj = img;
            document.getElementById('img-orig-info').textContent = `${img.width} × ${img.height} px (${(file.size / 1024).toFixed(1)} KB)`;
            document.getElementById('imgToolPanel').style.display = 'block';
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function exportConvertedImage() {
    if (!loadedImgObj) return;
    const format = document.getElementById('img-format').value;
    const quality = parseInt(document.getElementById('img-quality').value) / 100;
    const ext = format.split('/')[1] === 'jpeg' ? 'jpg' : format.split('/')[1];

    const canvas = document.createElement('canvas');
    canvas.width = loadedImgObj.width;
    canvas.height = loadedImgObj.height;
    const ctx = canvas.getContext('2d');
    if (format === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(loadedImgObj, 0, 0);

    canvas.toBlob((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${loadedImgName}_converted.${ext}`;
        a.click();
    }, format, quality);
}