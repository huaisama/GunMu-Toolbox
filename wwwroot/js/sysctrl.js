function ensureSysCtrlModal() {
    if (document.getElementById('sysCtrlModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="sysCtrlModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 500px; width: 92%;">
                <span class="close-btn" onclick="closeSysCtrlModal()">&times;</span>
                <h2 class="modal-title">Windows 系统快捷控制台</h2>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px;">
                    <button onclick="runSysCmd('flushdns')" style="background: #2c2c2c; border: 1px solid #4CAF50; color: #fff; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: bold;">
                        刷新 DNS 缓存
                    </button>
                    <button onclick="runSysCmd('devmgmt')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px;">
                        设备管理器
                    </button>
                    <button onclick="runSysCmd('services')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px;">
                        系统服务 (Services)
                    </button>
                    <button onclick="runSysCmd('ncpa')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px;">
                        网络适配器设置
                    </button>
                    <button onclick="runSysCmd('env')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px;">
                        环境变量设置
                    </button>
                    <button onclick="runSysCmd('regedit')" style="background: #2c2c2c; border: 1px solid #ff9800; color: #ff9800; padding: 14px 10px; border-radius: 8px; cursor: pointer; font-size: 14px;">
                        注册表编辑器
                    </button>
                </div>

                <div id="sys-msg" style="text-align: center; font-size: 13px; color: #aaa; min-height: 20px;">
                    点击上方按钮直接调用本地 Windows 管理工具
                </div>
            </div>
        </div>
    `);
}

function openSysCtrlModal() {
    ensureSysCtrlModal();
    document.getElementById('sysCtrlModal').style.display = 'flex';
}

function closeSysCtrlModal() {
    const modal = document.getElementById('sysCtrlModal');
    if (modal) modal.style.display = 'none';
}

async function runSysCmd(cmd) {
    const msgEl = document.getElementById('sys-msg');
    msgEl.textContent = '正在执行指令...';
    msgEl.style.color = '#ff9800';

    try {
        const res = await fetch(`http://localhost:5000/api/sys/exec?cmd=${cmd}`, { method: 'POST' });
        const data = await res.json();
        msgEl.textContent = data.message;
        msgEl.style.color = data.success ? '#4CAF50' : '#ff5252';
    } catch {
        msgEl.textContent = '执行失败！请确保 C# 后端正在运行。';
        msgEl.style.color = '#ff5252';
    }
}