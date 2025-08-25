const scanBtn = document.getElementById('scanBtn');
const statusDiv = document.getElementById('status');
const resultArea = document.getElementById('resultArea');
const magnetList = document.getElementById('magnetList');
const copyAllBtn = document.getElementById('copyAllBtn');
const noLinksMsg = document.getElementById('noLinks');
const toast = document.getElementById('toast');

function showToast() {
    toast.classList.remove('hidden');
    void toast.offsetWidth;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.classList.add('hidden'), 300);
    }, 2000);
}

async function copyToClipboard(text) {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            showToast();
        } catch {
            fallbackCopy(text);
        }
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
        if (document.execCommand('copy')) showToast();
        else alert('Falha ao copiar para a área de transferência.');
    } catch {
        alert('Erro ao copiar para a área de transferência.');
    }
    document.body.removeChild(textarea);
}

function resetUI() {
    magnetList.innerHTML = '';
    [resultArea, noLinksMsg, statusDiv].forEach(el => el.classList.add('hidden'));
}

async function getMagnetLinksFromActiveTab() {
    return new Promise((resolve, reject) => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs.length) return resolve([]);
            const tab = tabs[0];

            // Bloqueia páginas internas do Chrome
            if (tab.url.startsWith('chrome://') || tab.url.startsWith('about:') || tab.url === '') {
                resolve([]);
                return;
            }

            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: () => Array.from(document.querySelectorAll('a[href^="magnet:"]')).map(a => a.href)
            }, (results) => {
                if (chrome.runtime.lastError) {
                    resolve([]);
                } else {
                    resolve(results?.[0]?.result || []);
                }
            });
        });
    });
}


function createMagnetItem(link) {
    const li = document.createElement('li');
    const span = Object.assign(document.createElement('span'), { className: 'link-text', textContent: link });
    const btn = Object.assign(document.createElement('button'), { textContent: '📋 Copiar', title: 'Copiar link magnet' });
    btn.addEventListener('click', () => copyToClipboard(link));
    li.append(span, btn);
    return li;
}

async function farejarLinks() {
    resetUI();
    statusDiv.classList.remove('hidden');
    await new Promise(r => setTimeout(r, 300));
    let magnets = [];
    try {
        magnets = await getMagnetLinksFromActiveTab();
    } catch {
        alert('Erro ao obter links da aba ativa.');
    }
    statusDiv.classList.add('hidden');
    if (!magnets.length) return noLinksMsg.classList.remove('hidden');
    magnets.forEach(link => magnetList.appendChild(createMagnetItem(link)));
    resultArea.classList.remove('hidden');
}

copyAllBtn.addEventListener('click', () => {
    const allLinks = Array.from(magnetList.querySelectorAll('li span.link-text')).map(s => s.textContent).join('\n');
    if (allLinks) copyToClipboard(allLinks);
});

scanBtn.addEventListener('click', farejarLinks);
resetUI();
