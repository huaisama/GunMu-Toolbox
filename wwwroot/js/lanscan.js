function ensureLanModal() {
    if (document.getElementById('lanModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="lanModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 540px; width: 92%;">
                <span class="close-btn" onclick="closeLanModal()">&times;</span>
                <h2 class="modal-title">局域网设备扫描 & 公网出口 IP</h2>

                <div style="background: #2a2a2a; padding: 12px 15px; border-radius: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 13px; color: #bbb;">当前公网出口 IP:</span>
                    <strong id="pub-ip-val" style="color: #4CAF50; font-size: 15px;">查询中...</strong>
                </div>

                <div id="lanLoading" style="color: #ff9800; text-align: center; padding: 18px; font-size: 13px;">
                    正在并发扫描局域网活跃设备（约需 1-2 秒）...
                </div>

                <div id="lanList" style="display: none; background: #2a2a2a; padding: 12px; border-radius: 10px; max-height: 260px; overflow-y: auto; margin-bottom: 14px;"></div>

                <button onclick="startLanAndPubScan()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                    重新扫描
                </button>
            </div>
        </div>
    `);
}

function openLanModal() {
    ensureLanModal();
    document.getElementById('lanModal').style.display = 'flex';
    startLanAndPubScan();
}

function closeLanModal() {
    const m = document.getElementById('lanModal');
    if (m) m.style.display = 'none';
}

async function startLanAndPubScan() {
    const pubEl = document.getElementById('pub-ip-val');
    const loading = document.getElementById('lanLoading');
    const listEl = document.getElementById('lanList');

    pubEl.textContent = '查询中...';
    loading.style.display = 'block';
    listEl.style.display = 'none';

    // 1. 查公网 IP
    fetch('http://localhost:5000/api/public-ip')
        .then(r => r.json())
        .then(d => { pubEl.textContent = d.success ? d.ip : '获取失败'; })
        .catch(() => { pubEl.textContent = '后端未连接'; });

    // 2. 扫局域网设备
    try {
        const res = await fetch('http://localhost:5000/api/lan-scan');
        const data = await res.json();
        if (!data.success) {
            loading.textContent = data.message;
            return;
        }
        listEl.innerHTML = `<div style="font-size: 12px; color: #888; margin-bottom: 8px;">网段 ${data.subnet} 共发现 ${data.devices.length} 台在线设备：</div>` +
            data.devices.map(d => `
                <div class="clock-row" style="padding: 6px 4px; font-size: 13px;">
                    <span style="color: #fff; font-family: monospace;">${d.ip} <span style="color: #888; font-size: 12px;">${d.hostName ? `(${d.hostName})` : ''}</span></span>
                    <span style="color: #4CAF50;">${d.ms} ms</span>
                </div>
            `).join('');
        loading.style.display = 'none';
        listEl.style.display = 'block';
    } catch {
        loading.textContent = '扫描失败！请确保 C# 后端正在运行。';
    }
}