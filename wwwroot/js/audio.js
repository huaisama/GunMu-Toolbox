let audioCtx = null;
let currentNodes = [];
let masterGain = null;
let sweepTimer = null;

function ensureAudioModal() {
    if (document.getElementById('audioModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="audioModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 520px; width: 92%;">
                <span class="close-btn" onclick="closeAudioModal()">&times;</span>
                <h2 class="modal-title">耳机与声道测试</h2>

                <div style="background: #2a2a2a; padding: 14px; border-radius: 10px; text-align: center; margin-bottom: 16px;">
                    <div style="font-size: 12px; color: #999; margin-bottom: 4px;">当前输出状态</div>
                    <div id="audio-status" style="font-size: 16px; font-weight: bold; color: #4CAF50;">待机中（请先调低系统音量保护听力）</div>
                </div>

                <div style="margin-bottom: 15px;">
                    <div style="font-size: 13px; color: #bbb; margin-bottom: 8px; font-weight: bold;">1. 声道定位测试 (440Hz 标准音)</div>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                        <button onclick="playChannelTest('left')" style="background: #2c2c2c; border: 1px solid #4CAF50; color: #fff; padding: 12px 5px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: bold;">
                            ◀ 仅左声道 (L)
                        </button>
                        <button onclick="playChannelTest('both')" style="background: #2c2c2c; border: 1px solid #2196F3; color: #fff; padding: 12px 5px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: bold;">
                            ◀ 双声道 (L+R) ▶
                        </button>
                        <button onclick="playChannelTest('right')" style="background: #2c2c2c; border: 1px solid #4CAF50; color: #fff; padding: 12px 5px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: bold;">
                            仅右声道 (R) ▶
                        </button>
                    </div>
                </div>

                <div style="margin-bottom: 15px;">
                    <div style="font-size: 13px; color: #bbb; margin-bottom: 8px; font-weight: bold;">2. 声道相位测试 (检查接线是否反相)</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                        <button onclick="playPhaseTest(false)" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 10px; border-radius: 8px; cursor: pointer; font-size: 13px;">
                            同相 (声音集中在正前方)
                        </button>
                        <button onclick="playPhaseTest(true)" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 10px; border-radius: 8px; cursor: pointer; font-size: 13px;">
                            反相 (声音发散在脑后)
                        </button>
                    </div>
                </div>

                <div style="margin-bottom: 18px;">
                    <div style="font-size: 13px; color: #bbb; margin-bottom: 8px; font-weight: bold;">3. 频响与破音检测</div>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
                        <button onclick="playFreqTone(30, '30Hz 超低频下潜')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 10px 5px; border-radius: 8px; cursor: pointer; font-size: 13px;">
                            30Hz 低频下潜
                        </button>
                        <button onclick="playFreqTone(10000, '10kHz 高频解析')" style="background: #2c2c2c; border: 1px solid #555; color: #eee; padding: 10px 5px; border-radius: 8px; cursor: pointer; font-size: 13px;">
                            10kHz 高频解析
                        </button>
                        <button onclick="playSweepTest()" style="background: #2c2c2c; border: 1px solid #ff9800; color: #ff9800; padding: 10px 5px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: bold;">
                            全频段扫频 (8秒)
                        </button>
                    </div>
                </div>

                <div style="display: flex; align-items: center; gap: 12px; background: #2a2a2a; padding: 10px 14px; border-radius: 8px;">
                    <span style="font-size: 13px; color: #ccc;">输出音量</span>
                    <input type="range" id="audio-vol" min="0.02" max="0.5" step="0.02" value="0.15" oninput="updateAudioVolume(this.value)" style="flex: 1; accent-color: #4CAF50;">
                    <button onclick="stopAudioTest()" style="background: #e53935; color: #fff; border: none; padding: 6px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: bold;">
                        停止播放
                    </button>
                </div>
            </div>
        </div>
    `);
}

function ensureAudioCtx() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function openAudioModal() {
    ensureAudioModal();
    document.getElementById('audioModal').style.display = 'flex';
}

function closeAudioModal() {
    stopAudioTest();
    const modal = document.getElementById('audioModal');
    if (modal) modal.style.display = 'none';
}

function stopAudioTest() {
    if (sweepTimer) {
        clearInterval(sweepTimer);
        sweepTimer = null;
    }
    currentNodes.forEach(node => {
        try { node.stop(); } catch {}
        try { node.disconnect(); } catch {}
    });
    currentNodes = [];
    masterGain = null;
    const statusEl = document.getElementById('audio-status');
    if (statusEl) {
        statusEl.textContent = '已停止播放';
        statusEl.style.color = '#aaa';
    }
}

function updateAudioVolume(val) {
    if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(parseFloat(val), audioCtx.currentTime, 0.02);
    }
}

function getTargetVolume() {
    const el = document.getElementById('audio-vol');
    return el ? parseFloat(el.value) : 0.15;
}

function playChannelTest(channel) {
    stopAudioTest();
    ensureAudioCtx();

    const osc = audioCtx.createOscillator();
    const panner = audioCtx.createStereoPanner();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.value = 440;

    if (channel === 'left') {
        panner.pan.value = -1;
        setAudioStatus('◀ 正在播放：仅左声道 (Left)', '#4CAF50');
    } else if (channel === 'right') {
        panner.pan.value = 1;
        setAudioStatus('正在播放：仅右声道 (Right) ▶', '#4CAF50');
    } else {
        panner.pan.value = 0;
        setAudioStatus('◀ 正在播放：双声道立体声 (Center) ▶', '#2196F3');
    }

    gain.gain.value = getTargetVolume();
    osc.connect(panner);
    panner.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    masterGain = gain;
    currentNodes.push(osc, panner, gain);
}

function playPhaseTest(outOfPhase) {
    stopAudioTest();
    ensureAudioCtx();

    const oscL = audioCtx.createOscillator();
    const oscR = audioCtx.createOscillator();
    const invGain = audioCtx.createGain();
    const merger = audioCtx.createChannelMerger(2);
    const gain = audioCtx.createGain();

    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = 330;
    oscR.frequency.value = 330;

    invGain.gain.value = outOfPhase ? -1 : 1;
    gain.gain.value = getTargetVolume();

    oscL.connect(merger, 0, 0);
    oscR.connect(invGain);
    invGain.connect(merger, 0, 1);

    merger.connect(gain);
    gain.connect(audioCtx.destination);

    oscL.start();
    oscR.start();
    masterGain = gain;
    currentNodes.push(oscL, oscR, invGain, merger, gain);

    if (outOfPhase) {
        setAudioStatus('正在播放：反相信号（若声音反而在正中间，说明接线反了）', '#ff9800');
    } else {
        setAudioStatus('正在播放：同相信号（正常情况下声音凝聚在正前方）', '#4CAF50');
    }
}

function playFreqTone(freq, label) {
    stopAudioTest();
    ensureAudioCtx();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    const scale = freq < 60 ? 1.8 : (freq > 5000 ? 0.6 : 1.0);
    gain.gain.value = Math.min(0.8, getTargetVolume() * scale);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    masterGain = gain;
    currentNodes.push(osc, gain);
    setAudioStatus(`正在播放：${label}（检查是否有杂音或无声）`, '#4CAF50');
}

function playSweepTest() {
    stopAudioTest();
    ensureAudioCtx();

    const duration = 8;
    const startFreq = 20;
    const endFreq = 16000;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.value = getTargetVolume();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration);
    masterGain = gain;
    currentNodes.push(osc, gain);

    const startTime = performance.now();
    sweepTimer = setInterval(() => {
        const elapsed = (performance.now() - startTime) / 1000;
        if (elapsed >= duration) {
            stopAudioTest();
            setAudioStatus('全频段扫频测试完成！', '#4CAF50');
            return;
        }
        const curFreq = Math.round(startFreq * Math.pow(endFreq / startFreq, elapsed / duration));
        setAudioStatus(`正在扫频：${curFreq} Hz / ${endFreq} Hz`, '#ff9800');
    }, 100);
}

function setAudioStatus(text, color) {
    const el = document.getElementById('audio-status');
    if (el) {
        el.textContent = text;
        el.style.color = color;
    }
}