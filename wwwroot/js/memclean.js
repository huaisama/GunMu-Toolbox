function openMemCleanModal() {
    let modal = document.getElementById('memCleanModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'memCleanModal';
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);backdrop-filter:blur(6px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
        modal.innerHTML = `
            <div id="memCleanBox" style="width:100%;max-width:540px;border-radius:16px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.35);transition:all 0.2s;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                    <h2 style="margin:0;font-size:20px;">深度内存清理（内核级）</h2>
                    <button onclick="document.getElementById('memCleanModal').style.display='none'" style="background:none;border:none;font-size:22px;cursor:pointer;color:inherit;opacity:0.7;">&times;</button>
                </div>
                <p style="margin:0 0 16px 0;font-size:13px;opacity:0.75;line-height:1.5;">
                    依次执行 6 项 Windows 内核内存释放操作：合并内存页、清空工作集、清空文件缓存、清空注册表缓存、刷新修改页、清空待机列表。
                </p>
                <button id="startMemCleanBtn" onclick="executeDeepMemoryClean()" style="width:100%;padding:12px;border-radius:10px;border:none;background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(37,99,235,0.3);">
                    立即执行 6 步深度清理
                </button>
                <div id="memCleanResult" style="display:none;margin-top:16px;padding:14px;border-radius:10px;font-size:13px;line-height:1.65;"></div>
            </div>
        `;
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
        document.body.appendChild(modal);
    }

    const isDark = document.documentElement.classList.contains('dark-mode');
    const box = document.getElementById('memCleanBox');
    const resBox = document.getElementById('memCleanResult');
    box.style.background = isDark ? '#1e293b' : '#ffffff';
    box.style.color = isDark ? '#f8fafc' : '#0f172a';
    box.style.border = isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.08)';
    resBox.style.background = isDark ? 'rgba(15,23,42,0.65)' : '#f1f5f9';

    modal.style.display = 'flex';
}

async function executeDeepMemoryClean() {
    const btn = document.getElementById('startMemCleanBtn');
    const resBox = document.getElementById('memCleanResult');

    btn.disabled = true;
    btn.style.opacity = '0.65';
    btn.textContent = '正在执行内核清理（约需 1 秒）...';
    resBox.style.display = 'block';
    resBox.innerHTML = '正在合并物理内存页并刷写修改页，请稍候...';

    try {
        const res = await fetch('/api/memclean', { method: 'POST' });
        const rawText = await res.text();
        if (!res.ok || !rawText) {
            resBox.innerHTML = `<span style="color:#ef4444;font-weight:600;">接口异常：HTTP ${res.status} ${res.statusText}（响应体为空，请确认是否以最新编译的 exe 启动）</span>`;
            return;
        }
        const data = JSON.parse(rawText);

        if (!data.ok && data.error) {
            resBox.innerHTML = `<span style="color:#ef4444;font-weight:600;">${data.error}</span>`;
            return;
        }

        const availSign = data.availDeltaMb >= 0 ? '+' : '';
        const standbySign = data.standbyDeltaMb >= 0 ? '+' : '';

        const stepRows = data.steps.map((s, idx) => {
            const badge = s.ok
                ? '<span style="color:#22c55e;font-weight:600;">成功</span>'
                : `<span style="color:#ef4444;">失败 (0x${(s.status >>> 0).toString(16).toUpperCase()})</span>`;
            return `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed rgba(128,128,128,0.2);">
                <span>[${idx + 1}/6] ${s.name}</span>
                <span>${badge} · ${s.elapsedMs}ms · 可用 ${s.availBeforeMb}MB → ${s.availAfterMb}MB</span>
            </div>`;
        }).join('');

        resBox.innerHTML = `
            <div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid rgba(128,128,128,0.25);">
                <div><strong>清理结果：</strong>${data.succeededSteps}/${data.totalSteps} 步成功（总耗时 ${data.elapsedMs} ms）</div>
                <div><strong>可用物理内存：</strong>${data.availBeforeMb} MB → ${data.availAfterMb} MB（<span style="color:#22c55e;font-weight:700;">${availSign}${data.availDeltaMb} MB</span>）</div>
                ${data.standbyBeforeMb >= 0 ? `<div><strong>待机列表缓存：</strong>${data.standbyBeforeMb} MB → ${data.standbyAfterMb} MB（${standbySign}${data.standbyDeltaMb} MB）</div>` : ''}
            </div>
            <div style="font-size:12px;opacity:0.9;">${stepRows}</div>
        `;
    } catch (err) {
        resBox.innerHTML = `<span style="color:#ef4444;">调用接口失败：${err.message}</span>`;
    } finally {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.textContent = '立即执行 6 步深度清理';
    }
}
