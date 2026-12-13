// 1. 同步注入硬件检测弹窗 DOM
if (!document.getElementById('hardwareModal')) {
    document.body.insertAdjacentHTML('beforeend', `
        <div id="hardwareModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closeHardwareModal()">&times;</span>
                <h2 class="modal-title">硬件系统信息</h2>
                <div id="hardwareLoading" style="color: #4CAF50; text-align: center; padding: 20px;">获取硬件信息...</div>
                <div id="hardwareResult" style="display: none;">
                    <div class="clock-row"><span class="city-name">处理器</span><span class="city-time" id="hw-cpu" style="font-size: 13px; color: #fff; max-width: 65%; text-align: right;">-</span></div>
                    <div class="clock-row"><span class="city-name">物理内存</span><span class="city-time" id="hw-mem" style="font-size: 14px; color: #4CAF50; max-width: 65%; text-align: right; word-break: break-all;">-</span></div>
                    <div class="clock-row"><span class="city-name">显卡</span><span class="city-time" id="hw-gpu" style="font-size: 13px; color: #fff; max-width: 65%; text-align: right; word-break: break-all;">-</span></div>
                    <div class="clock-row"><span class="city-name">系统</span><span class="city-time" id="hw-os" style="font-size: 13px; color: #fff; max-width: 65%; text-align: right;">-</span></div>
                </div>
                <div id="hardwareError" style="display: none; color: #ff5252; text-align: center; padding: 20px; font-size: 14px;">获取失败！请确保 C# 后端（黑框框）正在运行。</div>
            </div>
        </div>
    `);
}

// ================= 硬件检测逻辑 =================
function openHardwareModal() {
    document.getElementById('hardwareModal').style.display = 'flex';
    document.getElementById('hardwareLoading').style.display = 'block';
    document.getElementById('hardwareResult').style.display = 'none';
    document.getElementById('hardwareError').style.display = 'none';

    // 请求 C# 后端的数据
    fetch('http://localhost:5000/api/hardware')
        .then(response => response.json())
        .then(data => {
            document.getElementById('hw-cpu').textContent = data.cpu;
            document.getElementById('hw-mem').textContent = data.memory;
            document.getElementById('hw-gpu').textContent = data.gpu;
            document.getElementById('hw-os').textContent = data.os;
            
            document.getElementById('hardwareLoading').style.display = 'none';
            document.getElementById('hardwareResult').style.display = 'block';
        })
        .catch(error => {
            console.error('Error:', error);
            document.getElementById('hardwareLoading').style.display = 'none';
            document.getElementById('hardwareError').style.display = 'block';
        });
}

function closeHardwareModal() {
    document.getElementById('hardwareModal').style.display = 'none';
}

// 点击弹窗外部遮罩关闭（通用，并同步触发各模块清理逻辑）
window.addEventListener('click', function(event) {
    if (!event.target.classList.contains('modal-overlay')) return;
    
    const id = event.target.id;
    if (id === 'clockModal' && typeof closeClockModal === 'function') closeClockModal();
    else if (id === 'screenModal' && typeof closeScreenModal === 'function') closeScreenModal();
    else if (id === 'keyboardModal' && typeof closeKeyboardModal === 'function') closeKeyboardModal();
    else if (id === 'mouseModal' && typeof closeMouseModal === 'function') closeMouseModal();
    else if (id === 'audioModal' && typeof closeAudioModal === 'function') closeAudioModal();
    else event.target.style.display = 'none';
});