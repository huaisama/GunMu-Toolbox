function ensureProcModal() {
    if (document.getElementById('procModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="procModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 540px; width: 92%;">
                <span class="close-btn" onclick="closeProcModal()">&times;</span>
                <h2 class="modal-title">内存占用 Top 8 进程雷达</h2>

                <div id="procLoading" style="color: #4CAF50; text-align: center; padding: 20px;">正在扫描内存大户...</div>
                <div id="procList" style="display: none; background: #2a2a2a; padding: 12px; border-radius: 10px; margin-bottom: 14px;"></div>

                <button onclick="loadTopProcesses()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                    刷新进程列表
                </button>
            </div>
        </div>
    `);
}

function openProcModal() {
    ensureProcModal();
    document.getElementById('procModal').style.display = 'flex';
    loadTopProcesses();
}

function closeProcModal() {
    const m = document.getElementById('procModal');
    if (m) m.style.display = 'none';
}

async function loadTopProcesses() {
    const loading = document.getElementById('procLoading');
    const listEl = document.getElementById('procList');
    loading.style.display = 'block';
    listEl.style.display = 'none';

    try {
        const res = await fetch('http://localhost:5000/api/processes');
        const list = await res.json();
        listEl.innerHTML = list.map(p => `
            <div class="clock-row" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 4px; border-bottom: 1px solid #383838;">
                <div>
                    <span style="color: #fff; font-weight: bold; font-size: 13px;">${p.name}</span>
                    <span style="color: #888; font-size: 12px; margin-left: 6px;">PID: ${p.pid}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="color: #ff9800; font-size: 13px; font-weight: bold;">${p.memMb} MB</span>
                    <button onclick="killTopProc(${p.pid}, '${p.name}')" style="background: #e53935; color: #fff; border: none; padding: 4px 10px; border-radius: 5px; cursor: pointer; font-size: 12px;">结束</button>
                </div>
            </div>
        `).join('');
        loading.style.display = 'none';
        listEl.style.display = 'block';
    } catch {
        loading.textContent = '获取失败！请确保 C# 后端正在运行。';
        loading.style.color = '#ff5252';
    }
}

async function killTopProc(pid, name) {
    if (!confirm(`确定要强制结束 ${name} (PID: ${pid}) 吗？`)) return;
    const res = await fetch(`http://localhost:5000/api/port/kill?pid=${pid}`, { method: 'POST' });
    const data = await res.json();
    if (data.success) loadTopProcesses();
    else alert(data.message || '结束失败，可能需要管理员权限');
}