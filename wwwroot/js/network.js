function ensureNetworkModal() {
    if (document.getElementById('networkModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="networkModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closeNetworkModal()">&times;</span>
                <h2 class="modal-title">网络诊断与延迟测试</h2>

                <div id="netLoading" style="color: #4CAF50; text-align: center; padding: 20px;">
                    正在测算本机 IP 与节点延迟...
                </div>

                <div id="netResult" style="display: none; background: #2a2a2a; padding: 15px; border-radius: 10px; margin-bottom: 18px;">
                    <div class="clock-row">
                        <span class="city-name">本机内网 IP</span>
                        <span class="city-time" id="net-local-ip" style="color: #4CAF50; font-size: 15px;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">国内网络 (阿里 DNS)</span>
                        <span class="city-time" id="net-ali" style="font-size: 14px;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">Steam 商店连通性</span>
                        <span class="city-time" id="net-steam" style="font-size: 14px;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">GitHub 连通性</span>
                        <span class="city-time" id="net-github" style="font-size: 14px;">-</span>
                    </div>
                </div>

                <div id="netError" style="display: none; color: #ff5252; text-align: center; padding: 15px; font-size: 14px;">
                    诊断失败！请确保 C# 后端正在运行。
                </div>

                <button onclick="runNetworkTest()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 11px; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: bold;">
                    重新测速
                </button>
            </div>
        </div>
    `);
}

function openNetworkModal() {
    ensureNetworkModal();
    document.getElementById('networkModal').style.display = 'flex';
    runNetworkTest();
}

function closeNetworkModal() {
    const modal = document.getElementById('networkModal');
    if (modal) modal.style.display = 'none';
}

function formatPingColor(el, val) {
    el.textContent = val;
    if (val === '超时' || val === '不可达') {
        el.style.color = '#ff5252';
    } else {
        const ms = parseInt(val);
        el.style.color = ms < 60 ? '#4CAF50' : (ms < 180 ? '#ff9800' : '#ff5252');
    }
}

async function runNetworkTest() {
    document.getElementById('netLoading').style.display = 'block';
    document.getElementById('netResult').style.display = 'none';
    document.getElementById('netError').style.display = 'none';

    try {
        const res = await fetch('http://localhost:5000/api/network');
        const data = await res.json();

        document.getElementById('net-local-ip').textContent = data.localIp;
        formatPingColor(document.getElementById('net-ali'), data.aliDns);
        formatPingColor(document.getElementById('net-steam'), data.steam);
        formatPingColor(document.getElementById('net-github'), data.github);

        document.getElementById('netLoading').style.display = 'none';
        document.getElementById('netResult').style.display = 'block';
    } catch {
        document.getElementById('netLoading').style.display = 'none';
        document.getElementById('netError').style.display = 'block';
    }
}