function ensureDiskModal() {
    if (document.getElementById('diskModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="diskModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 520px; width: 92%;">
                <span class="close-btn" onclick="closeDiskModal()">&times;</span>
                <h2 class="modal-title">磁盘容量与电池状态</h2>

                <div style="background: #2a2a2a; padding: 12px 15px; border-radius: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 13px; color: #bbb;">电池状态:</span>
                    <strong id="bat-status-val" style="color: #4CAF50; font-size: 14px;">检测中...</strong>
                </div>

                <div id="diskList" style="background: #2a2a2a; padding: 14px; border-radius: 10px; margin-bottom: 14px;">
                    <div style="color: #888; text-align: center;">正在读取磁盘信息...</div>
                </div>

                <button onclick="loadDiskAndBattery()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                    刷新状态
                </button>
            </div>
        </div>
    `);
}

function openDiskModal() {
    ensureDiskModal();
    document.getElementById('diskModal').style.display = 'flex';
    loadDiskAndBattery();
}

function closeDiskModal() {
    const m = document.getElementById('diskModal');
    if (m) m.style.display = 'none';
}

async function loadDiskAndBattery() {
    const batEl = document.getElementById('bat-status-val');
    const listEl = document.getElementById('diskList');
    try {
        const res = await fetch('/api/disk-battery');
        const data = await res.json();
        batEl.textContent = (typeof data.battery === "object" && data.battery !== null) ? (data.battery.hasBattery ? `${data.battery.charge}% · ${data.battery.statusText}` : data.battery.statusText) : data.battery;

        listEl.innerHTML = data.disks.map(d => {
            const barColor = (d.usedPercent ?? d.percent) > 85 ? '#ff5252' : ((d.usedPercent ?? d.percent) > 70 ? '#ff9800' : '#4CAF50');
            return `
                <div style="margin-bottom: 12px;">
                    <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
                        <strong style="color: #fff;">本地磁盘 (${d.name})</strong>
                        <span style="color: #ccc;">可用 <strong style="color: #4CAF50;">${d.freeGb} GB</strong> / 共 ${d.totalGb} GB (${(d.usedPercent ?? d.percent)}%)</span>
                    </div>
                    <div style="width: 100%; height: 8px; background: #1a1a1a; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${(d.usedPercent ?? d.percent)}%; height: 100%; background: ${barColor};"></div>
                    </div>
                </div>
            `;
        }).join('');
    } catch {
        batEl.textContent = '后端未连接';
        listEl.innerHTML = '<div style="color: #ff5252; text-align: center;">获取失败！请确保 C# 后端正在运行。</div>';
    }
}