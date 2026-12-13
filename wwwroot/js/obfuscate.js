let obfMode = 'encode'; // 'encode' | 'decode'

function ensureObfuscateModal() {
    if (document.getElementById('obfuscateModal')) return;
    document.body.insertAdjacentHTML('beforeend', `
        <div id="obfuscateModal" class="modal-overlay">
            <div class="modal-content" style="max-width: 740px; width: 94%;">
                <span class="close-btn" onclick="closeObfuscateModal()">&times;</span>
                <h2 class="modal-title">JS 代码混淆与解混淆还原器</h2>

                <!-- 模式切换 Tab -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
                    <button id="tab-obf-encode" onclick="switchObfMode('encode')" style="background: #4CAF50; color: #fff; border: none; padding: 9px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 14px;">
                        加密混淆模式
                    </button>
                    <button id="tab-obf-decode" onclick="switchObfMode('decode')" style="background: #2c2c2c; color: #bbb; border: 1px solid #444; padding: 9px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 14px;">
                        解混淆 & 格式化还原
                    </button>
                </div>

                <!-- 加密选项区 -->
                <div id="obf-encode-opts" style="display: flex; flex-wrap: wrap; gap: 14px; align-items: center; background: #252525; padding: 10px 14px; border-radius: 8px; margin-bottom: 12px; font-size: 13px; color: #ddd;">
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="obf-rename" checked style="accent-color: #4CAF50;"> 变量名十六进制混淆 (_0x...)
                    </label>
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="obf-str" checked style="accent-color: #4CAF50;"> 字符串转义编码
                    </label>
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="obf-debug" style="accent-color: #4CAF50;"> 注入反调试陷阱
                    </label>
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="obf-minify" checked style="accent-color: #4CAF50;"> 单行极限压缩
                    </label>
                </div>

                <!-- 解混淆选项区 -->
                <div id="obf-decode-opts" style="display: none; flex-wrap: wrap; gap: 14px; align-items: center; background: #252525; padding: 10px 14px; border-radius: 8px; margin-bottom: 12px; font-size: 13px; color: #ddd;">
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="deobf-str" checked style="accent-color: #2196F3;"> 解码 \\x 与 \\u 转义字符串
                    </label>
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="deobf-debug" checked style="accent-color: #2196F3;"> 剔除常见 debugger 反调试循环
                    </label>
                    <label style="cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <input type="checkbox" id="deobf-beautify" checked style="accent-color: #2196F3;"> 自动缩进美化代码
                    </label>
                </div>

                <div style="margin-bottom: 10px;">
                    <textarea id="obf-input" rows="6" placeholder="在此粘贴 JavaScript 代码..."
                        style="width: 100%; box-sizing: border-box; padding: 10px; border-radius: 8px; border: 1px solid #444; background: #1a1a1a; color: #fff; font-family: monospace; font-size: 13px; outline: none; resize: vertical;"></textarea>
                </div>

                <div style="display: flex; gap: 10px; margin-bottom: 12px;">
                    <button id="obf-action-btn" onclick="executeObfAction()" style="flex: 2; background: #4CAF50; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 14px; cursor: pointer; font-weight: bold;">
                        立即混淆加密
                    </button>
                    <button onclick="swapObfInputOutput()" style="flex: 1; background: #333; color: #eee; border: 1px solid #555; padding: 10px; border-radius: 8px; font-size: 13px; cursor: pointer;">
                        上下交换测试
                    </button>
                    <button onclick="fillSampleJs()" style="flex: 1; background: #333; color: #ccc; border: 1px solid #555; padding: 10px; border-radius: 8px; font-size: 13px; cursor: pointer;">
                        填入示例
                    </button>
                </div>

                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; font-size: 12px; color: #aaa;">
                        <span id="obf-stats">处理结果（点击文本框即可复制）</span>
                        <span id="obf-copy-tip" style="color: #4CAF50; font-weight: bold;"></span>
                    </div>
                    <textarea id="obf-output" rows="6" readonly onclick="copyObfuscatedCode()" placeholder="处理后的代码将显示在这里..."
                        style="width: 100%; box-sizing: border-box; padding: 10px; border-radius: 8px; border: 1px solid #444; background: #141414; color: #4CAF50; font-family: monospace; font-size: 13px; outline: none; resize: vertical; cursor: pointer;"></textarea>
                </div>
            </div>
        </div>
    `);
}

function openObfuscateModal() {
    ensureObfuscateModal();
    document.getElementById('obfuscateModal').style.display = 'flex';
}

function closeObfuscateModal() {
    const m = document.getElementById('obfuscateModal');
    if (m) m.style.display = 'none';
}

function switchObfMode(mode) {
    obfMode = mode;
    const encTab = document.getElementById('tab-obf-encode');
    const decTab = document.getElementById('tab-obf-decode');
    const encOpts = document.getElementById('obf-encode-opts');
    const decOpts = document.getElementById('obf-decode-opts');
    const actBtn = document.getElementById('obf-action-btn');

    if (mode === 'encode') {
        encTab.style.background = '#4CAF50';
        encTab.style.color = '#fff';
        decTab.style.background = '#2c2c2c';
        decTab.style.color = '#bbb';
        encOpts.style.display = 'flex';
        decOpts.style.display = 'none';
        actBtn.textContent = '立即混淆加密';
        actBtn.style.background = '#4CAF50';
    } else {
        decTab.style.background = '#2196F3';
        decTab.style.color = '#fff';
        encTab.style.background = '#2c2c2c';
        encTab.style.color = '#bbb';
        encOpts.style.display = 'none';
        decOpts.style.display = 'flex';
        actBtn.textContent = '立即解混淆并还原';
        actBtn.style.background = '#2196F3';
    }
}

function swapObfInputOutput() {
    const outVal = document.getElementById('obf-output').value;
    if (!outVal) return;
    document.getElementById('obf-input').value = outVal;
    document.getElementById('obf-output').value = '';
    switchObfMode(obfMode === 'encode' ? 'decode' : 'encode');
}

function fillSampleJs() {
    if (obfMode === 'encode') {
        document.getElementById('obf-input').value = `// 验证授权密钥示例
function checkLicense(userKey) {
    const secretPrefix = "GUNMU-2026-";
    let isValid = userKey.startsWith(secretPrefix);
    if (isValid) {
        console.log("授权验证通过，欢迎使用滚母工具箱！");
        return true;
    }
    return false;
}`;
    } else {
        document.getElementById('obf-input').value = `(function(){setInterval(function(){(function(){return false;}['constructor']('debugger')['call']());},2000);})();function checkLicense(_0x1a53){const _0x1a5f="\\x47\\x55\\x4e\\x4d\\x55\\x2d\\x32\\x30\\x32\\x36\\x2d";let _0x1a68=_0x1a53.startsWith(_0x1a5f);if(_0x1a68){console.log("\\u6388\\u6743\\u9a8c\\u8bc1\\u901a\\u8fc7\\uff0c\\u6b22\\u8fce\\u4f7f\\u7528\\u6eda\\u6bcd\\u5de5\\u5177\\u7bb1\\uff01");return true;}return false;}`;
    }
}

function executeObfAction() {
    if (obfMode === 'encode') runCodeObfuscate();
    else runCodeDeobfuscate();
}

function encodeStringHex(str) {
    let out = '';
    for (let i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i);
        out += code < 128
            ? '\\x' + code.toString(16).padStart(2, '0')
            : '\\u' + code.toString(16).padStart(4, '0');
    }
    return out;
}

function runCodeObfuscate() {
    const raw = document.getElementById('obf-input').value;
    if (!raw.trim()) return;

    const doRename = document.getElementById('obf-rename').checked;
    const doStr = document.getElementById('obf-str').checked;
    const doDebug = document.getElementById('obf-debug').checked;
    const doMinify = document.getElementById('obf-minify').checked;

    let code = raw;
    const stringPool = [];
    code = code.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, (match) => {
        const quote = match[0];
        const inner = match.slice(1, -1);
        const processed = (doStr && quote !== '`') ? `"${encodeStringHex(inner)}"` : match;
        const token = `__STR_TOKEN_${stringPool.length}__`;
        stringPool.push(processed);
        return token;
    });

    code = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

    if (doRename) {
        const varMap = new Map();
        let counter = 0x1a4f;
        const getHexName = () => `_0x${(counter += Math.floor(Math.random() * 17) + 3).toString(16)}`;

        const declRegex = /\b(?:let|const|var)\s+([a-zA-Z_$][\w$]*)/g;
        let m;
        while ((m = declRegex.exec(code)) !== null) {
            if (!varMap.has(m[1]) && !m[1].startsWith('__STR_TOKEN_')) varMap.set(m[1], getHexName());
        }

        const paramRegex = /function\s*[a-zA-Z_$][\w$]*\s*\(([^)]*)\)/g;
        while ((m = paramRegex.exec(code)) !== null) {
            m[1].split(',').map(p => p.trim()).forEach(param => {
                if (param && /^[a-zA-Z_$][\w$]*$/.test(param) && !varMap.has(param)) varMap.set(param, getHexName());
            });
        }

        varMap.forEach((obfName, origName) => {
            code = code.replace(new RegExp(`\\b${origName}\\b`, 'g'), obfName);
        });
    }

    if (doMinify) {
        code = code.replace(/\s+/g, ' ').replace(/\s*([{}();,:=+\-*/<>!&|?])\s*/g, '$1').trim();
    }

    stringPool.forEach((strVal, idx) => {
        code = code.replace(`__STR_TOKEN_${idx}__`, () => strVal);
    });

    if (doDebug) {
        const antiDebug = `(function(){setInterval(function(){(function(){return false;}['constructor']('debugger')['call']());},2000);})();`;
        code = antiDebug + (doMinify ? '' : '\n') + code;
    }

    document.getElementById('obf-output').value = code;
    document.getElementById('obf-stats').textContent = `加密完成 | 原始 ${raw.length} 字符 → 混淆后 ${code.length} 字符`;
}

function runCodeDeobfuscate() {
    const raw = document.getElementById('obf-input').value;
    if (!raw.trim()) return;

    const decodeStr = document.getElementById('deobf-str').checked;
    const stripDebug = document.getElementById('deobf-debug').checked;
    const beautify = document.getElementById('deobf-beautify').checked;

    let code = raw;

    // 1. 剔除常见 debugger 反调试注入
    if (stripDebug) {
        code = code
            .replace(/\(function\(\)\{setInterval\(function\(\)\{\(function\(\)\{return false;\}\['constructor'\]\('debugger'\)\['call'\]\(\);\},\d+\);\}\)\(\);?/g, '')
            .replace(/\bdebugger\s*;?/g, '');
    }

    // 2. 解码 \xXX 和 \uXXXX 转义字符串
    if (decodeStr) {
        code = code
            .replace(/\\x([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/\\u([0-9A-Fa-f]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }

    // 3. 轻量化 JS 代码缩进格式化
    if (beautify) {
        code = formatJsBeautify(code);
    }

    document.getElementById('obf-output').value = code;
    document.getElementById('obf-stats').textContent = `解混淆完成 | 还原后共 ${code.length} 字符`;
}

function formatJsBeautify(src) {
    let out = '';
    let indent = 0;
    let inStr = null;

    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        const prev = src[i - 1];

        if (inStr) {
            out += ch;
            if (ch === inStr && prev !== '\\') inStr = null;
            continue;
        }

        if (ch === '"' || ch === "'" || ch === '`') {
            inStr = ch;
            out += ch;
            continue;
        }

        if (ch === '{') {
            indent++;
            out += ' {\n' + '    '.repeat(indent);
        } else if (ch === '}') {
            indent = Math.max(0, indent - 1);
            out = out.trimEnd() + '\n' + '    '.repeat(indent) + '}\n' + '    '.repeat(indent);
        } else if (ch === ';') {
            out += ';\n' + '    '.repeat(indent);
        } else {
            out += ch;
        }
    }
    return out.replace(/\n\s*\n/g, '\n').trim();
}

function copyObfuscatedCode() {
    const out = document.getElementById('obf-output');
    if (!out.value) return;
    navigator.clipboard.writeText(out.value);
    const tip = document.getElementById('obf-copy-tip');
    tip.textContent = '✅ 已复制到剪贴板！';
    setTimeout(() => { tip.textContent = ''; }, 1500);
}