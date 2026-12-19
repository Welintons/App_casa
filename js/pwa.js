// PWA: registra o service worker e cuida do botão "Instalar app".
(function () {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js').then((reg) => reg.update()).catch((e) => console.warn('SW não registrou:', e));
        });
    }

    let deferredPrompt = null;
    const installBtn = () => document.getElementById('installAppBtn');

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        const btn = installBtn();
        if (btn) { btn.classList.remove('hidden'); btn.classList.add('flex'); }
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        const btn = installBtn();
        if (btn) btn.classList.add('hidden');
    });

    window.installApp = async function () {
        if (!deferredPrompt) {
            if (typeof showAlert === 'function') {
                showAlert('Instalar o app', 'No Chrome do celular, toque nos três pontinhos do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".', 'info');
            }
            return;
        }
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        const btn = installBtn();
        if (btn) btn.classList.add('hidden');
    };

    // Atalhos do ícone do app (?acao=entrada|gasto|pedido)
    window.addEventListener('load', () => {
        const acao = new URLSearchParams(location.search).get('acao');
        if (!acao) return;
        setTimeout(() => {
            if (acao === 'entrada' && typeof quickDeposit === 'function') quickDeposit();
            if (acao === 'gasto' && typeof openQuickExpense === 'function') openQuickExpense();
            if (acao === 'pedido' && typeof openOrderModal === 'function') openOrderModal();
        }, 600);
    });
})();
