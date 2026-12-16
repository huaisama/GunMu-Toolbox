// 1. 同步注入密码生成器弹窗 DOM
if (!document.getElementById('passwordModal')) {
    document.body.insertAdjacentHTML('beforeend', `
        <div id="passwordModal" class="modal-overlay">
            <div class="modal-content">
                <span class="close-btn" onclick="closePasswordModal()">&times;</span>
                <h2 class="modal-title">密码生成器</h2>
                <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                    <input type="text" id="pwd-output" readonly style="flex: 1; padding: 12px; border-radius: 8px; border: none; background: #333; color: #4CAF50; font-size: 18px; font-weight: bold; outline: none; text-align: center; letter-spacing: 1px;">
                    <button onclick="copyPassword()" id="copy-btn" style="background: #555; color: #fff; border: none; padding: 0 15px; border-radius: 8px; cursor: pointer; transition: 0.2s;">复制</button>
                </div>
                <div style="background: #2a2a2a; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; color: #ccc; font-size: 14px;">
                        <span>密码长度: <strong id="pwd-len-val" style="color: #4CAF50;">16</strong></span>
                        <input type="range" id="pwd-length" min="6" max="32" value="16" oninput="updateLenText(this.value)" style="width: 60%; accent-color: #4CAF50;">
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; color: #ccc; font-size: 14px;">
                        <label style="cursor: pointer;"><input type="checkbox" id="pwd-upper" checked onchange="generatePassword()" style="accent-color: #4CAF50;"> 包含大写 (A-Z)</label>
                        <label style="cursor: pointer;"><input type="checkbox" id="pwd-lower" checked onchange="generatePassword()" style="accent-color: #4CAF50;"> 包含小写 (a-z)</label>
                        <label style="cursor: pointer;"><input type="checkbox" id="pwd-number" checked onchange="generatePassword()" style="accent-color: #4CAF50;"> 包含数字 (0-9)</label>
                        <label style="cursor: pointer;"><input type="checkbox" id="pwd-symbol" checked onchange="generatePassword()" style="accent-color: #4CAF50;"> 包含符号 (!@#$)</label>
                    </div>
                </div>
                <button onclick="generatePassword()" style="width: 100%; background: #4CAF50; color: white; border: none; padding: 12px; border-radius: 8px; font-size: 16px; cursor: pointer; font-weight: bold;">重新生成</button>
            </div>
        </div>
    `);
}

// ================= 随机密码生成逻辑 =================
function openPasswordModal() {
    document.getElementById('passwordModal').style.display = 'flex';
    generatePassword();
}

function closePasswordModal() {
    document.getElementById('passwordModal').style.display = 'none';
}

function updateLenText(val) {
    document.getElementById('pwd-len-val').textContent = val;
    generatePassword();
}

function generatePassword() {
    const length = parseInt(document.getElementById('pwd-length').value);
    const useUpper = document.getElementById('pwd-upper').checked;
    const useLower = document.getElementById('pwd-lower').checked;
    const useNumber = document.getElementById('pwd-number').checked;
    const useSymbol = document.getElementById('pwd-symbol').checked;

    const upperChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lowerChars = "abcdefghijklmnopqrstuvwxyz";
    const numberChars = "0123456789";
    const symbolChars = "!@#$%^&*()_+~`|}{[]:;?><,./-=";

    let allChars = "";
    let password = "";

    if (useUpper) { allChars += upperChars; password += upperChars[Math.floor(Math.random() * upperChars.length)]; }
    if (useLower) { allChars += lowerChars; password += lowerChars[Math.floor(Math.random() * lowerChars.length)]; }
    if (useNumber) { allChars += numberChars; password += numberChars[Math.floor(Math.random() * numberChars.length)]; }
    if (useSymbol) { allChars += symbolChars; password += symbolChars[Math.floor(Math.random() * symbolChars.length)]; }

    if (allChars === "") {
        allChars = lowerChars;
        document.getElementById('pwd-lower').checked = true;
    }

    for (let i = password.length; i < length; i++) {
        password += allChars[Math.floor(Math.random() * allChars.length)];
    }

    let pwdArray = password.split('');
    for (let i = pwdArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pwdArray[i], pwdArray[j]] = [pwdArray[j], pwdArray[i]];
    }
    
    document.getElementById('pwd-output').value = pwdArray.join('');
}

function copyPassword() {
    const pwdInput = document.getElementById('pwd-output');
    if (!pwdInput.value) return;

    navigator.clipboard.writeText(pwdInput.value).then(() => {
        const btn = document.getElementById('copy-btn');
        const originalText = btn.textContent;
        
        btn.textContent = '已复制!';
        btn.style.background = '#4CAF50';
        
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '#555';
        }, 1500);
    }).catch(() => {
        pwdInput.select();
        document.execCommand('copy');
        alert("复制成功！");
    });
}

// 点击遮罩层关闭
document.getElementById('passwordModal').addEventListener('click', function(event) {
    if (event.target === this) closePasswordModal();
});