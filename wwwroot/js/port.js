const PORT_API_BASE = 'http://localhost:5000';
let currentFoundPid = null;

function ensurePortModal() {
    if (document.getElementById('portModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="portModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closePortModal()">&times;</span>
                <h2 class="modal-title">端口占用查询</h2>

                <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                    <input type="number" id="portInput" placeholder="输入端口号 (例如: 8080)" min="1" max="65535"
                        onkeydown="if(event.key==='Enter') queryPort()"
                        style="flex: 1; padding: 10px 12px; border-radius: 8px; border: 1px solid #444; background: #333; color: #fff; outline: none; font-size: 15px;">
                    <button onclick="queryPort()"
                        style="background: #4CAF50; color: white; border: none; padding: 0 20px; border-radius: 8px; font-size: 15px; cursor: pointer; font-weight: bold;">
                        查询
                    </button>
                </div>

                <div id="portLoading" style="display: none; color: #4CAF50; text-align: center; padding: 15px; font-size: 14px;">
                    正在查询本地端口状态...
                </div>

                <div id="portResult" style="display: none; background: #2a2a2a; padding: 15px; border-radius: 10px;">
                    <div class="clock-row">
                        <span class="city-name">占用状态</span>
                        <span class="city-time" id="port-status" style="font-size: 14px; color: #ff9800;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">进程名称</span>
                        <span class="city-time" id="port-process" style="font-size: 14px; color: #fff;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">进程 PID</span>
                        <span class="city-time" id="port-pid" style="font-size: 14px; color: #4CAF50;">-</span>
                    </div>
                    <div class="clock-row">
                        <span class="city-name">协议 / 地址</span>
                        <span class="city-time" id="port-addr" style="font-size: 13px; color: #ccc;">-</span>
                    </div>

                    <button id="killPortBtn" onclick="killPortProcess()"
                        style="display: none; width: 100%; margin-top: 15px; background: #e53935; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                        强制结束该进程
                    </button>
                </div>

                <div id="portMessage" style="display: none; text-align: center; padding: 15px; font-size: 14px;"></div>
            </div>
        </div>
    `);
}

function openPortModal() {
    ensurePortModal();
    document.getElementById('portModal').style.display = 'flex';
    document.getElementById('portInput').focus();
}

function closePortModal() {
    const modal = document.getElementById('portModal');
    if (modal) modal.style.display = 'none';
}

async function queryPort() {
    const port = document.getElementById('portInput').value.trim();
    const loading = document.getElementById('portLoading');
    const resultBox = document.getElementById('portResult');
    const msgBox = document.getElementById('portMessage');
    const killBtn = document.getElementById('killPortBtn');

    if (!port || port < 1 || port > 65535) {
        showPortMsg('请输入 1 - 65535 之间的有效端口号', '#ff5252');
        return;
    }

    loading.style.display = 'block';
    resultBox.style.display = 'none';
    msgBox.style.display = 'none';
    currentFoundPid = null;

    try {
        const res = await fetch(`${PORT_API_BASE}/api/port?port=${port}`);
        const data = await res.json();
        loading.style.display = 'none';

        if (!data.occupied) {
            showPortMsg(`端口 ${port} 当前未被占用，可以放心使用！`, '#4CAF50');
            return;
        }

        currentFoundPid = data.pid;
        document.getElementById('port-status').textContent = `已被占用 (${data.state || 'LISTENING'})`;
        document.getElementById('port-process').textContent = data.processName || '未知进程';
        document.getElementById('port-pid').textContent = data.pid;
        document.getElementById('port-addr').textContent = `${data.protocol} | ${data.localAddress}`;

        killBtn.style.display = data.pid > 4 ? 'block' : 'none';
        resultBox.style.display = 'block';
    } catch (err) {
        loading.style.display = 'none';
        showPortMsg('查询失败！请确保 C# 后端（黑框框）正在运行。', '#ff5252');
    }
}

async function killPortProcess() {
    if (!currentFoundPid) return;
    if (!confirm(`确定要强制结束 PID 为 ${currentFoundPid} 的进程吗？`)) return;

    try {
        const res = await fetch(`${PORT_API_BASE}/api/port/kill?pid=${currentFoundPid}`, {
            method: 'POST'
        });
        const data = await res.json();

        if (data.success) {
            document.getElementById('portResult').style.display = 'none';
            showPortMsg(`已成功结束进程 (PID: ${currentFoundPid})，端口已释放！`, '#4CAF50');
            currentFoundPid = null;
        } else {
            showPortMsg(`结束失败：${data.message || '权限不足，请以管理员身份运行后端'}`, '#ff5252');
        }
    } catch (err) {
        showPortMsg('请求后端失败，请检查后端运行状态。', '#ff5252');
    }
}

function showPortMsg(text, color) {
    const msgBox = document.getElementById('portMessage');
    msgBox.textContent = text;
    msgBox.style.color = color;
    msgBox.style.display = 'block';
}