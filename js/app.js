        // Inicialização de Plugins (Day.js)
        dayjs.locale('pt-br');
        dayjs.extend(dayjs_plugin_relativeTime);

        const ICON_PALETTE = [
            { icon: 'fa-basket-shopping', color: '#16a34a' },
            { icon: 'fa-shield-halved', color: '#eab308' },
            { icon: 'fa-house', color: '#3b82f6' },
            { icon: 'fa-gamepad', color: '#ec4899' },
            { icon: 'fa-credit-card', color: '#ef4444' },
            { icon: 'fa-lightbulb', color: '#f97316' },
            { icon: 'fa-car', color: '#06b6d4' },
            { icon: 'fa-graduation-cap', color: '#a855f7' },
            { icon: 'fa-bolt', color: '#f59e0b' },
            { icon: 'fa-cart-shopping', color: '#16a34a' },
            { icon: 'fa-baby', color: '#38bdf8' },
            { icon: 'fa-tv', color: '#6366f1' },
            { icon: 'fa-champagne-glasses', color: '#ec4899' },
            { icon: 'fa-vault', color: '#b45309' },
            { icon: 'fa-motorcycle', color: '#ea580c' }
        ];

        // Ícones próprios das caixinhas da casa (SVG desenhado, estilo fofo e limpo).
        // Casa pelo nome; caixinha nova/fora da lista usa o ícone escolhido no cadastro.
        const BOX_ART = [
            { match: 'aluguel', color: '#2563eb', bg: '#dbeafe', svg: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/><circle cx="17.8" cy="6.2" r="1.6" fill="currentColor" stroke="none" opacity=".45"/>' },
            { match: 'conta', color: '#d97706', bg: '#fef3c7', svg: '<path d="M13 2.5 5.5 13H11l-1 8.5L17.5 11H12z" fill="currentColor" fill-opacity=".18"/>' },
            { match: 'mantimento', color: '#16a34a', bg: '#dcfce7', svg: '<path d="M3.5 5h2l2.2 11h10.6l1.7-8H7"/><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M10 8.5c1.2-1.8 3-2.4 5-2-.3 2-1.4 3.4-3.2 4"/>' },
            { match: 'dante', color: '#0284c7', bg: '#e0f2fe', svg: '<circle cx="12" cy="12.5" r="7.5"/><path d="M12 5c.2-1.8 1.5-2.7 3.2-2.5-.1 1.7-1.1 2.7-2.6 2.9"/><circle cx="9.4" cy="11.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="11.8" r="1" fill="currentColor" stroke="none"/><path d="M9.4 15c.9 1.1 4.3 1.1 5.2 0"/><circle cx="7.6" cy="14.2" r="1.1" fill="currentColor" stroke="none" opacity=".35"/><circle cx="16.4" cy="14.2" r="1.1" fill="currentColor" stroke="none" opacity=".35"/>' },
            { match: 'iptv', color: '#6366f1', bg: '#e0e7ff', svg: '<rect x="3" y="7" width="18" height="12" rx="3"/><path d="M8.5 3.5 12 7l3.5-3.5"/><path d="M10.5 10.8v4.4l4-2.2z" fill="currentColor" stroke="none"/>' },
            { match: 'lazer', color: '#db2777', bg: '#fce7f3', svg: '<path d="M7 3.5h10l-1.2 6.2a4 4 0 0 1-7.6 0z"/><path d="M12 13.5V20M8.5 20.5h7"/><circle cx="10.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/><circle cx="13.8" cy="8.6" r=".7" fill="currentColor" stroke="none"/><path d="M18.5 3l.6 1.6L20.7 5l-1.6.6L18.5 7.2 17.9 5.6 16.3 5l1.6-.4z" fill="currentColor" stroke="none"/>' },
            { match: 'reserva', color: '#b45309', bg: '#fef3c7', svg: '<rect x="4" y="5" width="16" height="15" rx="3"/><circle cx="12" cy="12.5" r="3.6"/><path d="M12 8.9v1.6M12 14.5v1.6M8.4 12.5H10M14 12.5h1.6"/><circle cx="12" cy="12.5" r=".8" fill="currentColor" stroke="none"/>' }
        ];
        function boxArt(box) {
            const n = normalizeText(box && box.name);
            return BOX_ART.find(a => n.includes(a.match)) || null;
        }
        function boxIconHtml(box, sizeClass) {
            const art = boxArt(box);
            const color = art ? art.color : (box.color || '#16a34a');
            const bg = art ? art.bg : ((box.color || '#16a34a') + '22');
            const inner = art
                ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art.svg}</svg>`
                : `<i class="fa-solid ${box.icon || 'fa-piggy-bank'}"></i>`;
            return `<div class="box-icon-tile ${sizeClass || ''}" style="--box-color:${color};--box-bg:${bg}">${inner}</div>`;
        }

        let selectedIconIndex = 0;
        let chartInstance = null;
        let evolutionChartInstance = null;
        let reportMonthOffset = 0;
        let isSidebarCollapsed = false;
        let supabaseClient = null;
        let currentPantryFilter = 'all';
        let pantrySearch = '';
        // Prateleiras fechadas por padrão: a tela abre limpa, só os títulos.
        let collapsedShelves = { alimentos: true, limpeza: true, higiene: true, dante: true, cuscuz: true, outros: true };
        let currentUserEmail = null;
        let currentUserId = null;
        // Frase da Luna é preferência por usuário (usuarios_casa.mostrar_frase):
        // Wellington vê, Mila não. null = ainda não confirmado, frase fica oculta
        // pra não piscar na tela de quem não quer ver.
        let currentUserShowPhrase = null;
        // Pedidos & Urgências e Dívidas Pendentes são só do Wellington
        // (usuarios_casa.mostrar_pedidos_dividas): Mila não vê abas, badge
        // nem avisos. null = não confirmado, fica oculto pra não piscar.
        let currentUserShowOrdersDebts = null;
        let houseUsersById = {};
        // Animação das caixinhas: saldo anterior de cada caixa, pra barrinha
        // encher e o número contar do valor velho pro novo (na abertura, do zero).
        let prevBoxBalances = {};
        let boxAnimFrames = [];

        const PANTRY_SHELVES = [
            { id: 'alimentos', label: 'Alimentos', icon: '🍚' },
            { id: 'limpeza', label: 'Limpeza', icon: '🧽' },
            { id: 'higiene', label: 'Higiene', icon: '🧴' },
            { id: 'dante', label: 'Dante', icon: '👶' },
            { id: 'cuscuz', label: 'Cuscuz', icon: '🐈' },
            { id: 'outros', label: 'Outros', icon: '📦' }
        ];

        function normalizeText(s) {
            return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }

        function shelfOf(item) {
            return PANTRY_SHELVES.some(s => s.id === item.category) ? item.category : 'outros';
        }

        function shelfInfo(id) {
            return PANTRY_SHELVES.find(s => s.id === id) || PANTRY_SHELVES[PANTRY_SHELVES.length - 1];
        }

        function suggestCategoryByName(name) {
            const n = normalizeText(name);
            if (!n.trim()) return 'outros';
            if (/(racao|pet|gato|cuscuz)/.test(n) && /(racao|pet|gato)/.test(n)) return 'cuscuz';
            if (/(fralda|mucilon|lenco umedecido|pomada|assadura|bebe|dante|mamadeira|chupeta)/.test(n)) return 'dante';
            if (/(detergente|sabao|amaciante|esponja|agua sanitaria|desinfetante|limpeza|vassoura|rodo|alcool|cloro|multiuso)/.test(n)) return 'limpeza';
            if (/(sabonete|shampoo|condicionador|papel higienico|pasta de dente|escova|desodorante|creme|hidratante|absorvente|barbear)/.test(n)) return 'higiene';
            if (/(arroz|feijao|cafe|acucar|leite|manteiga|macarrao|sazon|bolacha|biscoito|carne|frango|peixe|sardinha|extrato|tomate|cuscuz|sal|ovos|ovo|farinha|oleo|azeite|queijo|presunto|pao|fruta|verdura|cebola|alho|batata)/.test(n)) return 'alimentos';
            return 'outros';
        }

        function suggestPantryShelf(name) {
            const select = document.getElementById('pantryCategoryInput');
            if (!select || select.dataset.touched) return;
            select.value = suggestCategoryByName(name);
        }

        function displayUserName(email, userId) {
            if (userId && houseUsersById[userId]) return houseUsersById[userId];
            if (!email) return null;
            const n = normalizeText(email);
            if (n.includes('mila')) return 'Mila';
            if (n.includes('wellington') || n.includes('welinton')) return 'Wellington';
            return null; // nunca mostrar e-mail cru na tela
        }

        function renderGreeting() {
            const title = document.getElementById('houseGreetingTitle');
            if (!title) return;
            const now = new Date();
            const hour = now.getHours();
            const hello = hour < 5 ? 'Boa madrugada' : hour < 12 ? 'Bom dia' : (hour < 18 ? 'Boa tarde' : 'Boa noite');
            const emoji = hour < 5 ? '🌙' : hour < 12 ? '☀️' : (hour < 18 ? '🌤️' : '🌙');
            const name = displayUserName(currentUserEmail, currentUserId);
            title.innerText = name ? `${emoji} ${hello}, ${name}!` : `${emoji} ${hello}!`;
            const sub = document.getElementById('houseGreetingSub');
            if (sub) {
                const data = dayjs(now).format('dddd, DD [de] MMMM');
                sub.innerText = `${data.charAt(0).toUpperCase() + data.slice(1)} · o dinheiro da casa em dia. 💚`;
            }
            const card = document.getElementById('houseGreeting');
            if (card) card.dataset.periodo = hour < 6 ? 'noite' : hour < 9 ? 'amanhecer' : hour < 16 ? 'dia' : hour < 18 ? 'tarde' : 'noite';
            loadHouseWeather();
            applyLunaPhraseVisibility();
            loadLunaPhrase();
        }

        // Frase boba da Luna: uma de manhã, uma à noite, gravada no banco
        // (frases_luna). Sem frase do período ou sem rede, fica a padrão.
        let lunaPhraseKey = null;
        let lunaPhraseLoading = false;
        function applyLunaPhraseVisibility() {
            const box = document.getElementById('housePhrase');
            if (box) box.hidden = currentUserShowPhrase !== true;
        }
        function setShowPhrase(value) {
            currentUserShowPhrase = value === true;
            if (currentUserId) {
                try { localStorage.setItem('casa_mostrar_frase_' + currentUserId, currentUserShowPhrase ? '1' : '0'); } catch (e) {}
            }
            applyLunaPhraseVisibility();
            if (currentUserShowPhrase) loadLunaPhrase();
        }
        function applyOrdersDebtsVisibility() {
            const show = currentUserShowOrdersDebts === true;
            document.querySelectorAll('[data-tab="pedidos"], [data-tab="dividas"]').forEach(el => { el.hidden = !show; el.classList.toggle('hidden', !show); });
            if (!show) {
                document.querySelectorAll('[data-pane="pedidos"], [data-pane="dividas"]').forEach(el => { el.hidden = true; el.classList.remove('active'); });
                const active = document.querySelector('.finance-tab.is-active');
                if (active && (active.dataset.tab === 'pedidos' || active.dataset.tab === 'dividas')) switchTab('visao');
                const badge = document.getElementById('sidebarBadgePedidos');
                if (badge) badge.classList.add('hidden');
            }
            try { renderAlerts(); } catch (e) {}
        }
        function setShowOrdersDebts(value) {
            currentUserShowOrdersDebts = value === true;
            if (currentUserId) {
                try { localStorage.setItem('casa_mostrar_pedidos_dividas_' + currentUserId, currentUserShowOrdersDebts ? '1' : '0'); } catch (e) {}
            }
            applyOrdersDebtsVisibility();
            if (currentUserShowOrdersDebts) { try { renderOrders(); } catch (e) {} }
        }
        function lunaPhraseSlot(now = new Date()) {
            const hour = now.getHours();
            const periodo = hour >= 5 && hour < 18 ? 'manha' : 'noite';
            const base = new Date(now);
            if (hour < 5) base.setDate(base.getDate() - 1); // madrugada ainda é a frase da noite
            const data = dayjs(base).format('YYYY-MM-DD');
            return { data, periodo, key: `${data}:${periodo}` };
        }
        async function loadLunaPhrase() {
            const el = document.getElementById('housePhraseText');
            if (!el || !supabaseClient || lunaPhraseLoading || currentUserShowPhrase !== true) return;
            const slot = lunaPhraseSlot();
            if (lunaPhraseKey === slot.key) return;
            lunaPhraseLoading = true;
            try {
                const { data, error } = await supabaseClient
                    .from('frases_luna')
                    .select('texto')
                    .eq('data', slot.data)
                    .eq('periodo', slot.periodo)
                    .maybeSingle();
                if (!error && data && data.texto) {
                    el.textContent = data.texto;
                    lunaPhraseKey = slot.key;
                }
            } catch (e) { /* fallback: frase padrão já está na tela */ }
            finally { lunaPhraseLoading = false; }
        }

        let houseWeatherLoading = false;
        function weatherKind(code, isDay) {
            if ([95, 96, 99].includes(code)) return ['chuva', 'trovoada'];
            if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return ['chuva', 'chuva'];
            if ([45, 48].includes(code)) return ['nuvem', 'neblina'];
            if ([2, 3].includes(code)) return ['nuvem', code === 2 ? 'parcialmente nublado' : 'nublado'];
            if (code === 1) return ['nuvem', 'poucas nuvens'];
            return [isDay ? 'sol' : 'lua', isDay ? 'céu limpo' : 'noite limpa'];
        }
        function weatherIcon(kind) {
            if (kind === 'sol') return `<span class="hw-icon"><span class="hw-rays">${'<i></i>'.repeat(8)}</span><span class="hw-sun"></span></span>`;
            if (kind === 'lua') return '<span class="hw-icon"><span class="hw-moon"></span></span>';
            if (kind === 'chuva') return '<span class="hw-icon"><span class="hw-cloud"></span><span class="hw-rain"><i></i><i></i><i></i></span></span>';
            return '<span class="hw-icon"><span class="hw-cloud"></span></span>';
        }
        function renderHouseWeather(w) {
            const el = document.getElementById('houseWeather');
            if (!el || !w) return;
            const [kind, cond] = weatherKind(w.code, w.isDay);
            el.innerHTML = `${weatherIcon(kind)}<span class="hw-temp">${Math.round(w.temp)}°</span><span class="hw-cond">${cond} em Crato</span>`;
            // gira os raios do sol em volta do centro
            el.querySelectorAll('.hw-rays i').forEach((r, i) => r.style.transform = `rotate(${i * 45}deg)`);
            el.hidden = false;
        }
        async function loadHouseWeather() {
            if (houseWeatherLoading) return;
            try {
                const cached = JSON.parse(localStorage.getItem('casa_tempo_crato') || 'null');
                if (cached && Date.now() - cached.at < 30 * 60 * 1000) { renderHouseWeather(cached); return; }
                houseWeatherLoading = true;
                const url = 'https://api.open-meteo.com/v1/forecast?latitude=-7.234&longitude=-39.402&current=temperature_2m,weather_code,is_day&timezone=America%2FSao_Paulo';
                const res = await fetch(url);
                if (!res.ok) throw new Error('tempo');
                const data = await res.json();
                const w = { temp: data.current.temperature_2m, code: data.current.weather_code, isDay: data.current.is_day === 1, at: Date.now() };
                localStorage.setItem('casa_tempo_crato', JSON.stringify(w));
                renderHouseWeather(w);
            } catch (e) { /* sem rede: saudação normal, sem tempo */ }
            finally { houseWeatherLoading = false; }
        }

        function casaEmpty(emoji, titulo, texto, botaoHtml) {
            return `<div class="casa-empty"><span class="casa-empty-emoji">${emoji}</span><h4>${titulo}</h4><p>${texto}</p>${botaoHtml || ''}</div>`;
        }

        function formatPantryUpdated(item) {
            if (!item.updatedAt) return '';
            const d = dayjs(item.updatedAt);
            if (!d.isValid()) return '';
            const today = dayjs().startOf('day');
            let when;
            if (d.isSame(today, 'day')) when = `hoje às ${d.format('HH:mm')}`;
            else if (d.isSame(today.subtract(1, 'day'), 'day')) when = `ontem às ${d.format('HH:mm')}`;
            else when = d.format('DD/MM/YYYY');
            const who = displayUserName(item.updatedBy, item.updatedById);
            return `atualizado ${when}${who ? ' · ' + who : ''}`;
        }
        let currentOrderFilter = 'pending';
        let flatpickrInstance = null;
        let tomSelectInstance = null;

        let appState = {
            boxes: [],
            pantry: [],
            orders: [],
            debts: [],
            history: [],
            theme: 'light'
        };

        window.onload = function() {
            loadConfigAndInit();
            setupIconPicker();
            setupTabs();
            initChart();
            initFlatpickr();
        };

        function initFlatpickr() {
            flatpickrInstance = flatpickr("#debtDueDateInput", {
                locale: "pt",
                dateFormat: "Y-m-d",
                altInput: true,
                altFormat: "d/m/Y",
                defaultDate: "today"
            });
        }

        function loadConfigAndInit() {
            const savedUrl = localStorage.getItem('sb_url') || (window.APP_CONFIG && window.APP_CONFIG.supabaseUrl);
            const savedKey = localStorage.getItem('sb_key') || (window.APP_CONFIG && window.APP_CONFIG.supabasePublishableKey);

            if (savedUrl && savedKey) {
                document.getElementById('supabaseUrlInput').value = savedUrl;
                document.getElementById('supabaseKeyInput').value = savedKey;
                initSupabase(savedUrl, savedKey);
            } else {
                openConfigModal();
            }

            applyAutoTheme();
            setInterval(applyAutoTheme, 60 * 1000); // escuro automático pela hora, sem polling de dados
            updateSoundToggle();
            updatePigPrivacy();
        }

        // Escuro automático: 18h–6h. Escolha manual (botão) sempre vence.
        function applyAutoTheme() {
            const manual = localStorage.getItem('app_theme_manual') === '1';
            const savedTheme = localStorage.getItem('app_theme');
            let dark;
            if (manual && savedTheme) dark = savedTheme === 'dark';
            else { const h = new Date().getHours(); dark = h >= 18 || h < 6; }
            document.documentElement.classList.toggle('dark', dark);
            appState.theme = dark ? 'dark' : 'light';
        }


        function aporteSoundOn() { return localStorage.getItem('casa_som_aporte') !== '0'; }
        function updateSoundToggle() {
            const el = document.getElementById('soundToggleIcon');
            if (el) el.innerText = aporteSoundOn() ? '🔊' : '🔇';
        }
        function toggleAporteSound() {
            localStorage.setItem('casa_som_aporte', aporteSoundOn() ? '0' : '1');
            updateSoundToggle();
        }
        function playAporteSound() {
            if (!aporteSoundOn()) return;
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                [523.25, 783.99].forEach((freq, i) => {
                    const o = ctx.createOscillator(), g = ctx.createGain();
                    o.type = 'sine'; o.frequency.value = freq;
                    const t = ctx.currentTime + i * 0.14;
                    g.gain.setValueAtTime(0.0001, t);
                    g.gain.exponentialRampToValueAtTime(0.06, t + 0.03); // bem baixinho, sem assustar
                    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
                    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.5);
                });
            } catch (e) { /* sem som, sem problema */ }
        }

        function casaConfetti() {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const c = document.createElement('canvas'); c.id = 'casaConfete';
            c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
            const ctx = c.getContext('2d');
            const cores = ['#16a34a', '#f59e0b', '#38bdf8', '#f472b6', '#a78bfa'];
            const pecas = Array.from({ length: 130 }, () => ({
                x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4,
                w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
                vy: 2 + Math.random() * 3, vx: -1.5 + Math.random() * 3,
                rot: Math.random() * Math.PI, vr: -0.1 + Math.random() * 0.2,
                cor: cores[Math.floor(Math.random() * cores.length)]
            }));
            const inicio = performance.now();
            (function frame(agora) {
                ctx.clearRect(0, 0, c.width, c.height);
                pecas.forEach(p => {
                    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
                    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                    ctx.fillStyle = p.cor; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
                });
                if (agora - inicio < 2600) requestAnimationFrame(frame); else c.remove();
            })(inicio);
        }

        async function initSupabase(url, key) {
            try {
                supabaseClient = supabase.createClient(url, key);
                document.getElementById('dbStatusIndicator').innerHTML = `<span class="text-emerald-500 font-bold"><i class="fa-solid fa-circle text-[8px]"></i> Supabase Conectado</span>`;
                const recursos = (window.APP_CONFIG && window.APP_CONFIG.recursos) || {};
                if (recursos.comprovante) {
                    const wrap = document.getElementById('quickExpenseReceiptWrap');
                    if (wrap) wrap.classList.remove('hidden');
                }
                const { data: { session } } = await supabaseClient.auth.getSession();
                updateAuthUI(session);
                supabaseClient.auth.onAuthStateChange((_event, newSession) => {
                    updateAuthUI(newSession);
                    if (newSession) loadFromSupabase();
                });
                if (recursos.loginObrigatorio && !session) return; // tela de login já aparece
                loadFromSupabase();
            } catch(e) {
                console.error(e);
                showAlert('Erro', 'Erro ao conectar com Supabase.', 'error');
            }
        }

        async function triggerTelegramReport() {
            if (!supabaseClient) {
                showAlert('Atenção', 'Configure o Supabase primeiro!', 'warning');
                openConfigModal();
                return;
            }

            const btn = document.getElementById('btnTelegramReport');
            const originalHtml = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-base"></i> <span class="hidden sm:inline">Enviando...</span>`;

            try {
                const { error } = await supabaseClient.rpc('send_daily_financial_pantry_digest');
                if (error) throw error;
                showAlert('Sucesso', 'Relatório enviado para o seu Telegram!', 'success');
            } catch (err) {
                console.error(err);
                showAlert('Erro', 'Erro ao enviar relatório. Verifique a função no SQL.', 'error');
            } finally {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
        }

        function openConfigModal() { document.getElementById('configModal').classList.remove('hidden'); }
        function closeConfigModal() { document.getElementById('configModal').classList.add('hidden'); }

        function saveConfig(e) {
            e.preventDefault();
            const url = document.getElementById('supabaseUrlInput').value.trim();
            const key = document.getElementById('supabaseKeyInput').value.trim();

            localStorage.setItem('sb_url', url);
            localStorage.setItem('sb_key', key);

            initSupabase(url, key);
            closeConfigModal();
            showAlert('Sucesso', 'Conexão configurada com sucesso!', 'success');
        }

        async function loadFromSupabase() {
            if (!supabaseClient) return;
            try {
                const [boxesRes, pantryRes, ordersRes, debtsRes, historyRes, usersRes, prefRes] = await Promise.all([
                    supabaseClient.from('caixas_financeiras').select('*'),
                    supabaseClient.from('despensa_mantimentos').select('*'),
                    supabaseClient.from('pedidos_familia').select('*').order('timestamp', { ascending: false }),
                    supabaseClient.from('dividas_pendentes').select('*'),
                    supabaseClient.from('historico_movimentacoes').select('*').order('timestamp', { ascending: false }),
                    supabaseClient.from('usuarios_casa_nomes').select('id,nome,apelido'),
                    currentUserId
                        ? supabaseClient.from('usuarios_casa').select('mostrar_frase,mostrar_pedidos_dividas,mostrar_clementina').eq('id', currentUserId).maybeSingle()
                        : Promise.resolve({ data: null, error: null })
                ]);
                if (!prefRes.error && prefRes.data) { setShowPhrase(prefRes.data.mostrar_frase); setShowOrdersDebts(prefRes.data.mostrar_pedidos_dividas); if (typeof setShowClementina === 'function') setShowClementina(prefRes.data.mostrar_clementina); }
                if (!usersRes.error) {
                    houseUsersById = {};
                    (usersRes.data || []).forEach(u => { houseUsersById[u.id] = u.apelido || u.nome; });
                }

                if (boxesRes.error) throw boxesRes.error;
                
                appState.boxes = (boxesRes.data || []).map(b => ({
                    id: b.id, name: b.name, pct: parseFloat(b.pct), balance: parseFloat(b.balance),
                    target: b.target ? parseFloat(b.target) : null, isReserve: b.is_reserve, icon: b.icon, color: b.color
                }));

                appState.pantry = (pantryRes.data || []).map(p => ({
                    id: p.id, name: p.name, qty: p.qty, ideal: p.ideal, unit: p.unit, boxId: p.box_id, category: p.category || null, updatedAt: p.updated_at || null, updatedBy: p.updated_by || null, updatedById: p.updated_by_id || null
                }));

                appState.orders = (ordersRes.data || []).map(o => ({
                    id: o.id, name: o.name, qty: o.qty, priority: o.priority || 'normal',
                    obs: o.obs, status: o.status || 'pending', timestamp: o.timestamp
                }));

                appState.debts = (debtsRes.data || []).map(d => ({
                    id: d.id, name: d.name, amount: parseFloat(d.amount), dueDate: d.due_date, paid: !!d.paid, recorrente: !!d.recorrente
                }));

                appState.history = (historyRes.data || []).map(h => ({
                    id: h.id, boxName: h.box_name, type: h.type, amount: parseFloat(h.amount), description: h.description, timestamp: h.timestamp, comprovante: h.comprovante_url || null, autor: h.autor || null, autorId: h.autor_id || null
                }));

                if (typeof loadClementinaData === 'function') await loadClementinaData();
                renderApp();
            } catch(err) {
                console.error(err);
                showAlert('Erro', 'Erro ao carregar dados do Supabase.', 'error');
            }
        }

        function toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            const labels = document.querySelectorAll('.sidebar-label');
            const toggleIcon = document.getElementById('sidebarToggleIcon');

            if (window.innerWidth < 768) {
                sidebar.classList.toggle('-translate-x-full');
                overlay.classList.toggle('hidden');
                return;
            }

            isSidebarCollapsed = !isSidebarCollapsed;
            if (isSidebarCollapsed) {
                sidebar.classList.remove('w-64');
                sidebar.classList.add('w-20');
                labels.forEach(el => el.classList.add('hidden'));
                if (toggleIcon) toggleIcon.className = 'fa-solid fa-chevron-right text-xs';
            } else {
                sidebar.classList.remove('w-20');
                sidebar.classList.add('w-64');
                labels.forEach(el => el.classList.remove('hidden'));
                if (toggleIcon) toggleIcon.className = 'fa-solid fa-chevron-left text-xs';
            }
        }

        function setupTabs() {
            const tabs = document.querySelectorAll('.finance-tab');
            const panes = document.querySelectorAll('.finance-pane');
            const titleEl = document.getElementById('currentTitle');

            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const target = tab.dataset.tab;
                    tabs.forEach(t => {
                        const active = t === tab;
                        t.classList.toggle('is-active', active);
                        t.setAttribute('aria-selected', String(active));
                        if (active) {
                            const spanText = t.querySelector('span:not(.sidebar-label)') || t.querySelector('span');
                            if (titleEl && spanText) titleEl.innerText = spanText.innerText;
                        }
                    });
                    panes.forEach(p => {
                        const active = p.dataset.pane === target;
                        p.hidden = !active;
                        p.classList.toggle('active', active);
                    });
                    // Barra de filtros só na aba Mantimentos; resto do app sem barra inferior.
                    const pantryBar = document.getElementById('pantryFilterBar');
                    if (pantryBar) pantryBar.hidden = target !== 'despensa';
                    document.body.classList.toggle('has-pantry-bar', target === 'despensa');
                    const aporteFab = document.getElementById('aporteFab');
                    if (aporteFab) aporteFab.hidden = target !== 'visao';

                    if (window.innerWidth < 768) {
                        document.getElementById('sidebar').classList.add('-translate-x-full');
                        document.getElementById('sidebarOverlay').classList.add('hidden');
                    }
                });
            });
        }

        function switchTab(tabName) {
            if ((tabName === 'pedidos' || tabName === 'dividas') && currentUserShowOrdersDebts !== true) tabName = 'visao';
            if (tabName === 'clementina' && (typeof currentUserShowClementina === 'undefined' || currentUserShowClementina !== true)) tabName = 'visao';
            const btn = document.querySelector(`[data-tab="${tabName}"]`);
            if (btn) btn.click();
        }

        function toggleTheme() {
            if (document.documentElement.classList.contains('dark')) {
                document.documentElement.classList.remove('dark');
                appState.theme = 'light';
            } else {
                document.documentElement.classList.add('dark');
                appState.theme = 'dark';
            }
            localStorage.setItem('app_theme', appState.theme);
            localStorage.setItem('app_theme_manual', '1'); // escolha manual vence o automático
            if (chartInstance) chartInstance.destroy();
            initChart();
            renderReports();
        }

        function formatBRL(val) {
            return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
        }

        // Privacidade do porquinho: cifrão nos olhos = valores à mostra;
        // patinhas nos olhos = valores escondidos (••••) no início e nas
        // caixinhas. Preferência salva no aparelho.
        let valuesHidden = localStorage.getItem('casa_valores_ocultos') === '1';
        function privacyBRL(val) { return valuesHidden ? 'R$ ••••' : formatBRL(val); }
        function updatePigPrivacy() {
            const btn = document.getElementById('pigPrivacyBtn');
            const img = document.getElementById('pigPrivacyImg');
            if (img && window.CASA_PIG) img.src = valuesHidden ? window.CASA_PIG.fechado : window.CASA_PIG.aberto;
            if (btn) {
                btn.setAttribute('aria-pressed', valuesHidden ? 'true' : 'false');
                btn.title = valuesHidden ? 'Mostrar valores' : 'Esconder valores';
                btn.setAttribute('aria-label', btn.title);
            }
        }
        function toggleValuesPrivacy() {
            valuesHidden = !valuesHidden;
            localStorage.setItem('casa_valores_ocultos', valuesHidden ? '1' : '0');
            updatePigPrivacy();
            renderSummary();
            renderBoxes();
            if (typeof renderClementina === 'function') renderClementina();
        }

        function setupIconPicker() {
            const container = document.getElementById('iconPicker');
            container.innerHTML = ICON_PALETTE.map((item, idx) => `
                <button type="button" onclick="selectIcon(${idx})" id="iconOpt_${idx}"
                    class="h-10 rounded-xl flex items-center justify-center border-2 transition-all ${idx === 0 ? 'border-brand-500 scale-105 bg-slate-100 dark:bg-slate-700' : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-700'}">
                    <i class="fa-solid ${item.icon} text-base" style="color: ${item.color}"></i>
                </button>
            `).join('');
        }

        function selectIcon(idx) {
            selectedIconIndex = idx;
            ICON_PALETTE.forEach((_, i) => {
                const btn = document.getElementById(`iconOpt_${i}`);
                if (btn) {
                    btn.className = (i === idx) ? 'h-10 rounded-xl flex items-center justify-center border-2 border-brand-500 scale-105 bg-slate-100 dark:bg-slate-700 transition-all' : 'h-10 rounded-xl flex items-center justify-center border-2 border-transparent hover:bg-slate-100 dark:hover:bg-slate-700 transition-all';
                }
            });
        }

        function renderApp() {
            renderGreeting();
            renderSummary();
            renderBoxes();
            renderAporteSelection();
            renderPantry();
            renderOrders();
            renderDebts();
            renderHistory();
            renderReports();
            if (typeof renderClementina === 'function') renderClementina();
            renderAlerts();
            updateChart();
        }

        function renderSummary() {
            const totalBalance = appState.boxes.reduce((acc, b) => acc + (b.balance || 0), 0);

            let completedBoxes = 0;
            let targetableBoxesCount = 0;
            appState.boxes.forEach(b => {
                if (!b.isReserve && b.target && b.target > 0) {
                    targetableBoxesCount++;
                    if (b.balance >= b.target) completedBoxes++;
                }
            });

            document.getElementById('totalBalance').innerText = privacyBRL(totalBalance);
            document.getElementById('boxCountText').innerText = `${appState.boxes.length} Caixa(s) ativa(s)`;
            document.getElementById('completedBoxesCountText').innerText = targetableBoxesCount > 0 ? `${completedBoxes}/${targetableBoxesCount} Metas` : 'Caixas Infinitas';

            const now = new Date();
            let monthDeposits = 0;
            let monthWithdrawals = 0;
            (appState.history || []).forEach(item => {
                const date = new Date(item.timestamp);
                if (Number.isNaN(date.getTime()) || date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) return;
                const amount = Number(item.amount) || 0;
                if (item.type === 'deposit') monthDeposits += amount;
                else if (item.type === 'withdraw') monthWithdrawals += amount;
            });
            document.getElementById('monthDeposits').innerText = privacyBRL(monthDeposits);
            document.getElementById('monthWithdrawals').innerText = privacyBRL(monthWithdrawals);
            const monthNet = monthDeposits - monthWithdrawals;
            const netEl = document.getElementById('monthNet');
            netEl.innerText = valuesHidden ? 'R$ ••••' : `${monthNet < 0 ? '−' : ''}${formatBRL(Math.abs(monthNet))}`;
            netEl.className = monthNet < 0 ? 'is-net-negative' : '';
            document.getElementById('monthLabel').innerText = dayjs().format('MMMM [de] YYYY');

            const criticalItems = appState.pantry.filter(p => p.qty <= 0);
            const lowItems = appState.pantry.filter(p => p.qty > 0 && p.qty < p.ideal);
            const summaryAlerts = document.getElementById('pantryAlertsSummary');
            
            let alertHtml = '';
            const missingByShelf = {};
            appState.pantry.filter(p => p.qty < p.ideal).forEach(p => {
                const shelf = shelfOf(p);
                if (!missingByShelf[shelf]) missingByShelf[shelf] = { critical: 0, low: 0 };
                if (p.qty <= 0) missingByShelf[shelf].critical++; else missingByShelf[shelf].low++;
            });
            PANTRY_SHELVES.forEach(shelf => {
                const m = missingByShelf[shelf.id];
                if (!m) return;
                const parts = [];
                if (m.critical) parts.push(`${m.critical} esgotado(s)`);
                if (m.low) parts.push(`${m.low} abaixo do ideal`);
                alertHtml += `<div class="text-[11px] font-semibold ${m.critical ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'} flex items-center gap-1"><span>${shelf.icon}</span> ${shelf.label}: ${parts.join(' · ')}</div>`;
            });
            if (criticalItems.length === 0 && lowItems.length === 0) alertHtml = `<p class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1"><i class="fa-solid fa-circle-check"></i> Estoque 100% abastecido</p>`;
            summaryAlerts.innerHTML = alertHtml;
        }

        // Barrinha enche e número conta subindo; ícone pulsa quando o valor muda.
        // Quem pediu reduzir movimento vê tudo já no valor final, sem animação.
        function animateBoxCards(container) {
            boxAnimFrames.forEach(id => cancelAnimationFrame(id));
            boxAnimFrames = [];
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            container.querySelectorAll('.box-card').forEach((card, index) => {
                const fill = card.querySelector('.box-progress-fill');
                const balanceEl = card.querySelector('.box-balance-value');
                const pctEl = card.querySelector('.box-pct-value');
                const toWidth = fill ? parseFloat(fill.dataset.toWidth) : NaN;
                const fromBalance = balanceEl ? parseFloat(balanceEl.dataset.from) : NaN;
                const toBalance = balanceEl ? parseFloat(balanceEl.dataset.to) : NaN;
                const fromPct = pctEl ? parseFloat(pctEl.dataset.from) : NaN;
                const toPct = pctEl ? parseFloat(pctEl.dataset.to) : NaN;
                if (reduceMotion) {
                    if (fill && !isNaN(toWidth)) fill.style.width = toWidth + '%';
                    if (balanceEl && !isNaN(toBalance)) balanceEl.innerText = privacyBRL(toBalance);
                    if (pctEl && !isNaN(toPct)) pctEl.innerText = (Math.round(toPct * 10) / 10) + '%';
                    return;
                }
                const delay = index * 70;
                const duration = 900;
                let start = null;
                const step = (now) => {
                    if (start === null) start = now + delay;
                    const t = Math.min(1, Math.max(0, (now - start) / duration));
                    const eased = 1 - Math.pow(1 - t, 3);
                    if (fill && !isNaN(toWidth)) {
                        const fromWidth = parseFloat(fill.dataset.fromWidth) || 0;
                        fill.style.width = (fromWidth + (toWidth - fromWidth) * eased) + '%';
                    }
                    if (balanceEl && !isNaN(fromBalance) && !isNaN(toBalance)) {
                        balanceEl.innerText = valuesHidden ? 'R$ ••••' : formatBRL(fromBalance + (toBalance - fromBalance) * eased);
                    }
                    if (pctEl && !isNaN(fromPct) && !isNaN(toPct)) {
                        pctEl.innerText = (Math.round((fromPct + (toPct - fromPct) * eased) * 10) / 10) + '%';
                    }
                    if (t < 1) boxAnimFrames.push(requestAnimationFrame(step));
                };
                boxAnimFrames.push(requestAnimationFrame(step));
            });
        }

        function renderBoxes() {
            const container = document.getElementById('boxesContainer');
            if (appState.boxes.length === 0) {
                container.innerHTML = casaEmpty('🐷', 'Nenhuma caixinha ainda', 'Crie a primeira e comece a guardar pra casa.', '<button onclick="openBoxModal()">+ Criar primeira caixa</button>');
                return;
            }

            container.innerHTML = appState.boxes.map(box => {
                const hasTarget = box.target && box.target > 0;
                const isFull = !box.isReserve && hasTarget && box.balance >= box.target;
                const progressPct = !hasTarget ? 100 : Math.min(100, Math.max(0, (box.balance / box.target) * 100));
                const formattedProgressPct = Math.round(progressPct * 10) / 10;
                const falta = hasTarget ? Math.max(0, box.target - box.balance) : 0;
                const boxIdStr = typeof box.id === 'string' ? `'${box.id}'` : box.id;
                const color = (boxArt(box) || {}).color || box.color || '#16a34a';
                // Abertura: conta do zero. Atualização: conta do saldo anterior.
                const prevBalance = prevBoxBalances[String(box.id)];
                const fromBalance = prevBalance === undefined ? 0 : prevBalance;
                const valueChanged = prevBalance !== undefined && prevBalance !== box.balance;
                const fromPct = !hasTarget ? 100 : Math.min(100, Math.max(0, (fromBalance / box.target) * 100));

                return `
                <article class="box-card bg-white dark:bg-slate-800 rounded-3xl border ${isFull ? 'border-amber-300 dark:border-amber-500/50' : 'border-slate-200/80 dark:border-slate-700'} shadow-sm p-5 relative overflow-hidden">
                    <div class="absolute inset-x-0 top-0 h-1.5" style="background: linear-gradient(90deg, ${color}, #22c55e)"></div>
                    <div class="flex items-start justify-between gap-3">
                        <div class="flex items-center gap-3 min-w-0">
                            ${boxIconHtml(box, 'box-icon-lg' + (valueChanged ? ' box-icon-pulse' : ''))}
                            <div class="min-w-0">
                                <h3 class="font-extrabold text-slate-800 dark:text-white text-base truncate">${escapeHtml(box.name)}</h3>
                                <div class="flex flex-wrap items-center gap-1.5 mt-1">
                                    ${boxForaAporte(box)
                                    ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300">🏍️ Fora do aporte · manual</span>`
                                    : `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">${box.pct}% do aporte</span>`}
                                    ${box.isReserve ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">⭐ Reserva</span>` : ''}
                                    ${isFull ? `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">🎉 Meta atingida</span>` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick="editBox(${boxIdStr})" title="Editar" class="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs transition-all"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="deleteBox(${boxIdStr})" title="Excluir" class="w-8 h-8 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs transition-all"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                    </div>

                    <div class="mt-4 flex items-end justify-between gap-3">
                        <div>
                            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Saldo</p>
                            <p class="box-balance-value text-2xl font-extrabold text-slate-900 dark:text-white leading-tight" data-from="${fromBalance}" data-to="${box.balance}">${privacyBRL(fromBalance)}</p>
                        </div>
                        <div class="text-right">
                            <p class="box-pct-value text-xl font-extrabold ${isFull ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-400'} leading-tight" ${hasTarget ? `data-from="${fromPct}" data-to="${progressPct}"` : ''}>${hasTarget ? (Math.round(fromPct * 10) / 10) + '%' : '∞'}</p>
                            <p class="text-[10px] font-semibold text-slate-400">${hasTarget ? 'da meta de ' + privacyBRL(box.target) : 'sem limite'}</p>
                        </div>
                    </div>

                    <div class="mt-3">
                        <div class="box-progress-track">
                            <div class="box-progress-fill ${isFull ? 'is-full' : ''}" data-from-width="${fromPct}" data-to-width="${progressPct}" style="width: ${fromPct}%; background: linear-gradient(90deg, ${color}, #22c55e, #4ade80)"></div>
                        </div>
                        <div class="flex items-center justify-between mt-1.5 text-[11px] font-semibold">
                            <span class="text-slate-500 dark:text-slate-400">${hasTarget ? (isFull ? 'Meta completa, parabéns! 🎉' : 'Faltam <strong class="text-slate-700 dark:text-slate-200">' + privacyBRL(falta) + '</strong> pra meta') : 'Crescendo sem teto 🚀'}</span>
                            <span class="text-slate-400">${privacyBRL(box.balance)}${hasTarget ? ' / ' + privacyBRL(box.target) : ''}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2 mt-4">
                        <button onclick="openTxModal(${boxIdStr}, 'deposit')" class="py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-plus"></i> ${boxForaAporte(box) ? 'Depositar' : 'Aporte'}
                        </button>
                        <button onclick="openTxModal(${boxIdStr}, 'withdraw')" class="py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-xs font-extrabold transition-all flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-minus"></i> Gasto
                        </button>
                    </div>
                    ${normalizeText(box.name) === 'clementina' && typeof currentUserShowClementina !== 'undefined' && currentUserShowClementina === true
                        ? `<button onclick="switchTab('clementina')" class="w-full mt-2 py-2.5 rounded-2xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-xs font-extrabold transition-all flex items-center justify-center gap-1.5"><i class="fa-solid fa-motorcycle"></i> Abrir módulo da Clementina</button>`
                        : ''}
                </article>
            `;
            }).join('');
            prevBoxBalances = {};
            appState.boxes.forEach(box => { prevBoxBalances[String(box.id)] = box.balance; });
            animateBoxCards(container);
        }

        function setOrderFilter(status) {
            currentOrderFilter = status;
            ['pending', 'bought', 'all'].forEach(s => {
                const btn = document.getElementById(`oFilter_${s}`);
                if (!btn) return;
                if (s === status) {
                    btn.className = 'order-filter-btn px-3 py-1.5 rounded-xl text-xs font-bold transition-all bg-amber-500 text-white shadow-sm shrink-0';
                } else {
                    btn.className = 'order-filter-btn px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0';
                }
            });
            renderOrders();
        }

        function renderOrders() {
            const container = document.getElementById('ordersContainer');
            const pendingCount = appState.orders.filter(o => o.status === 'pending').length;
            const boughtCount = appState.orders.filter(o => o.status === 'bought').length;
            const totalCount = appState.orders.length;

            document.getElementById('countPendingOrders').innerText = pendingCount;
            document.getElementById('countBoughtOrders').innerText = boughtCount;
            document.getElementById('countAllOrders').innerText = totalCount;

            const badge = document.getElementById('sidebarBadgePedidos');
            if (pendingCount > 0 && currentUserShowOrdersDebts === true) {
                badge.innerText = pendingCount;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }

            let filteredOrders = appState.orders;
            if (currentOrderFilter === 'pending') filteredOrders = appState.orders.filter(o => o.status === 'pending');
            else if (currentOrderFilter === 'bought') filteredOrders = appState.orders.filter(o => o.status === 'bought');

            if (filteredOrders.length === 0) {
                container.innerHTML = casaEmpty('🛒', 'Nenhum pedido por aqui', 'Quando alguém pedir algo pra casa, aparece nesta lista.');
                return;
            }

            container.innerHTML = filteredOrders.map(order => {
                const isUrgente = order.priority === 'urgente';
                const isBought = order.status === 'bought';
                const orderIdStr = typeof order.id === 'string' ? `'${order.id}'` : order.id;
                // Uso do Day.js para formatar tempo relativo (ex: há 2 horas)
                const timeRelative = dayjs(order.timestamp).fromNow();

                return `
                <div class="bg-white dark:bg-slate-800 p-3.5 rounded-xl border ${isBought ? 'border-slate-200 dark:border-slate-700 opacity-60' : (isUrgente ? 'border-rose-400 dark:border-rose-500' : 'border-amber-300 dark:border-amber-600/50')} shadow-sm flex items-center justify-between gap-3 transition-all">
                    <div class="flex items-center gap-3 min-w-0 flex-1">
                        <button onclick="toggleOrderStatus(${orderIdStr})" class="w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${isBought ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-amber-500'}" title="Marcar como Comprado/Pendente">
                            ${isBought ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
                        </button>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-2">
                                ${isUrgente ? '<span class="px-1.5 py-0.5 text-[9px] font-bold rounded bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 shrink-0">🚨 URGENTE</span>' : ''}
                                <span class="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">${order.qty}</span>
                            </div>
                            <h4 class="font-bold text-slate-800 dark:text-white text-xs truncate mt-0.5 ${isBought ? 'line-through text-slate-400' : ''}">${escapeHtml(order.name)}</h4>
                            ${order.obs ? `<p class="text-[10px] text-slate-400 italic truncate mt-0.5">Obs: ${escapeHtml(order.obs)}</p>` : ''}
                            <span class="text-[9px] text-slate-400 mt-1 block">${timeRelative}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <button onclick="deleteOrderItem(${orderIdStr})" title="Excluir" class="p-1.5 text-slate-400 hover:text-rose-500 text-xs rounded transition-all"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
                `;
            }).join('');
        }

        function openOrderModal() {
            if (currentUserShowOrdersDebts !== true) return;
            document.getElementById('orderIdInput').value = '';
            document.getElementById('orderItemNameInput').value = '';
            document.getElementById('orderQtyInput').value = '1 un';
            document.getElementById('orderPriorityInput').value = 'normal';
            document.getElementById('orderObsInput').value = '';
            document.getElementById('orderModal').classList.remove('hidden');
        }

        function closeOrderModal() { document.getElementById('orderModal').classList.add('hidden'); }

        async function saveOrderItem(e) {
            e.preventDefault();
            const name = document.getElementById('orderItemNameInput').value.trim();
            const qty = document.getElementById('orderQtyInput').value.trim();
            const priority = document.getElementById('orderPriorityInput').value;
            const obs = document.getElementById('orderObsInput').value.trim();

            if (!name) return;

            const orderData = {
                id: 'o_' + Date.now(),
                name: name,
                qty: qty,
                priority: priority,
                obs: obs,
                status: 'pending',
                timestamp: new Date().toISOString()
            };

            if (supabaseClient) {
                await supabaseClient.from('pedidos_familia').insert([orderData]);
                try {
                    await supabaseClient.rpc('send_telegram_notification', { 
                        message: `🔔 *NOVO PEDIDO ${priority === 'urgente' ? '🚨 URGENTE' : ''}*\n\n*Item:* ${name}\n*Qtd:* ${qty}\n${obs ? `*Obs:* ${obs}` : ''}` 
                    });
                } catch(err) {
                    console.warn('Notificação Telegram via RPC opcional não configurada ou falhou.', err);
                }
            }

            loadFromSupabase();
            closeOrderModal();
            showAlert('Sucesso', 'Pedido enviado e notificação disparada!', 'success');
        }

        async function toggleOrderStatus(id) {
            const order = appState.orders.find(o => o.id == id);
            if (!order) return;
            order.status = order.status === 'pending' ? 'bought' : 'pending';
            if (supabaseClient) {
                const queryId = isNaN(id) ? id : Number(id);
                await supabaseClient.from('pedidos_familia').update({ status: order.status }).eq('id', queryId);
            }
            renderApp();
        }

        async function deleteOrderItem(id) {
            const order = appState.orders.find(o => o.id == id);
            if (!order) return;
            
            const result = await Swal.fire({
                title: 'Tem certeza?',
                text: `Deseja remover "${order.name}" dos pedidos?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, remover',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                if (supabaseClient) {
                    const queryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('pedidos_familia').delete().eq('id', queryId);
                }
                loadFromSupabase();
                showAlert('Removido', 'Pedido removido com sucesso.', 'info');
            }
        }

        function openOrderModalFromPantry() {
            const lowItems = appState.pantry.filter(p => p.qty < p.ideal);
            const container = document.getElementById('lowPantryCheckboxList');

            if (lowItems.length === 0) {
                container.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">Nenhum item com estoque abaixo do ideal na despensa no momento.</p>`;
            } else {
                container.innerHTML = lowItems.map(item => {
                    const missing = item.ideal - item.qty;
                    return `
                        <label class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-amber-500 transition-all">
                            <div class="flex items-center gap-2.5">
                                <input type="checkbox" value="${item.id}" class="low-pantry-cb w-4 h-4 text-amber-500 rounded focus:ring-amber-500 border-slate-300">
                                <div>
                                    <h5 class="font-bold text-xs text-slate-800 dark:text-white">${escapeHtml(item.name)}</h5>
                                    <span class="text-[10px] text-slate-400">Atual: ${item.qty} | Ideal: ${item.ideal} ${item.unit}</span>
                                </div>
                            </div>
                            <span class="text-xs font-extrabold text-amber-600 dark:text-amber-400">Faltam ${missing} ${item.unit}</span>
                        </label>
                    `;
                }).join('');
            }
            document.getElementById('orderFromPantryModal').classList.remove('hidden');
        }

        function closeOrderFromPantryModal() { document.getElementById('orderFromPantryModal').classList.add('hidden'); }

        async function submitLowPantryOrders() {
            const checkboxes = document.querySelectorAll('.low-pantry-cb:checked');
            if (checkboxes.length === 0) {
                showAlert('Atenção', 'Selecione ao menos um item!', 'warning');
                return;
            }

            for (let cb of checkboxes) {
                const item = appState.pantry.find(p => p.id == cb.value);
                if (!item) continue;
                const missing = item.ideal - item.qty;

                const orderData = {
                    id: 'o_' + Date.now() + Math.floor(Math.random()*100),
                    name: item.name,
                    qty: `${missing} ${item.unit}`,
                    priority: item.qty <= 0 ? 'urgente' : 'normal',
                    obs: 'Reposição automática da despensa',
                    status: 'pending',
                    timestamp: new Date().toISOString()
                };

                if (supabaseClient) {
                    await supabaseClient.from('pedidos_familia').insert([orderData]);
                }
            }

            loadFromSupabase();
            closeOrderFromPantryModal();
            showAlert('Sucesso', 'Itens da despensa adicionados aos pedidos!', 'success');
        }

        function renderDebts() {
            const container = document.getElementById('debtsContainer');
            const pendingDebts = appState.debts.filter(d => !d.paid);
            const paidDebts = appState.debts.filter(d => d.paid);

            const totalPending = pendingDebts.reduce((acc, d) => acc + (d.amount || 0), 0);
            const totalPaid = paidDebts.reduce((acc, d) => acc + (d.amount || 0), 0);

            const now = dayjs();
            const totalMonth = pendingDebts.filter(d => {
                const due = dayjs(d.dueDate);
                return due.month() === now.month() && due.year() === now.year();
            }).reduce((acc, d) => acc + (d.amount || 0), 0);

            document.getElementById('totalDebtPending').innerText = formatBRL(totalPending);
            document.getElementById('totalDebtMonth').innerText = formatBRL(totalMonth);
            document.getElementById('totalDebtPaid').innerText = formatBRL(totalPaid);

            if (appState.debts.length === 0) {
                container.innerHTML = casaEmpty('🎉', 'Nenhuma dívida cadastrada', 'Casa sem conta pendente é casa tranquila.', '<button onclick="openDebtModal()">+ Adicionar dívida</button>');
                return;
            }

            container.innerHTML = appState.debts.map(debt => {
                const due = dayjs(debt.dueDate);
                const isOverdue = !debt.paid && due.isBefore(dayjs(), 'day');
                const debtIdStr = typeof debt.id === 'string' ? `'${debt.id}'` : debt.id;

                return `
                <div class="bg-white dark:bg-slate-800 p-3.5 rounded-xl border ${debt.paid ? 'border-slate-200 dark:border-slate-700 opacity-60' : (isOverdue ? 'border-rose-400 dark:border-rose-500' : 'border-slate-200 dark:border-slate-700')} shadow-sm flex items-center justify-between gap-3 transition-all">
                    <div class="flex items-center gap-3 min-w-0 flex-1">
                        <button onclick="toggleDebtPaid(${debtIdStr})" class="w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${debt.paid ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-600 hover:border-brand-500'}" title="Marcar como paga/pendente">
                            ${debt.paid ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
                        </button>
                        <div class="min-w-0 flex-1">
                            <h4 class="font-bold text-slate-800 dark:text-white text-xs truncate ${debt.paid ? 'line-through text-slate-400' : ''}">${escapeHtml(debt.name)}</h4>
                            <p class="text-[10px] text-slate-400 mt-0.5">Vencimento: ${due.format('DD/MM/YYYY')} (${due.fromNow()})</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-3 shrink-0">
                        <div class="text-right">
                            <span class="text-sm font-extrabold ${debt.paid ? 'text-slate-400' : 'text-rose-600 dark:text-rose-400'}">${formatBRL(debt.amount)}</span>
                        </div>
                        <div class="flex items-center border-l border-slate-200 dark:border-slate-700 pl-1.5 ml-0.5 gap-0.5">
                            <button onclick="editDebtItem(${debtIdStr})" title="Editar" class="p-1 text-slate-400 hover:text-slate-600 text-xs rounded"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="deleteDebtItem(${debtIdStr})" title="Excluir" class="p-1 text-slate-400 hover:text-rose-500 text-xs rounded"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                    </div>
                </div>
                `;
            }).join('');
        }

        function openDebtModal(id = null) {
            if (currentUserShowOrdersDebts !== true) return;
            document.getElementById('debtIdInput').value = id || '';
            const modalTitle = document.getElementById('debtModalTitle');
            if (id) {
                const debt = appState.debts.find(d => d.id == id);
                if (!debt) return;
                modalTitle.innerText = 'Editar Dívida';
                document.getElementById('debtNameInput').value = debt.name;
                document.getElementById('debtAmountInput').value = debt.amount;
                document.getElementById('debtRecurringInput').checked = !!debt.recorrente;
                if (flatpickrInstance) flatpickrInstance.setDate(debt.dueDate);
            } else {
                modalTitle.innerText = 'Adicionar Dívida / Conta';
                document.getElementById('debtNameInput').value = '';
                document.getElementById('debtAmountInput').value = '';
                document.getElementById('debtRecurringInput').checked = false;
                if (flatpickrInstance) flatpickrInstance.setDate(new Date());
            }
            document.getElementById('debtModal').classList.remove('hidden');
        }

        function closeDebtModal() { document.getElementById('debtModal').classList.add('hidden'); }

        async function saveDebtItem(e) {
            e.preventDefault();
            const id = document.getElementById('debtIdInput').value;
            const name = document.getElementById('debtNameInput').value.trim();
            const amount = parseFloat(document.getElementById('debtAmountInput').value) || 0;
            const dueDate = document.getElementById('debtDueDateInput').value;

            if (!name || !amount) return;

            const debtData = { name, amount, due_date: dueDate };
            if (window.APP_CONFIG && window.APP_CONFIG.recursos && window.APP_CONFIG.recursos.recorrencia) {
                debtData.recorrente = document.getElementById('debtRecurringInput').checked;
            }

            if (supabaseClient) {
                if (id) {
                    const queryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('dividas_pendentes').update(debtData).eq('id', queryId);
                } else {
                    debtData.id = 'd_' + Date.now();
                    debtData.paid = false;
                    await supabaseClient.from('dividas_pendentes').insert([debtData]);
                }
            }

            loadFromSupabase();
            closeDebtModal();
            showAlert('Sucesso', 'Dívida salva com sucesso!', 'success');
        }

        async function toggleDebtPaid(id) {
            const debt = appState.debts.find(d => d.id == id);
            if (!debt) return;
            debt.paid = !debt.paid;
            if (supabaseClient) {
                const queryId = isNaN(id) ? id : Number(id);
                await supabaseClient.from('dividas_pendentes').update({ paid: debt.paid }).eq('id', queryId);
                // Conta recorrente paga gera a do mês que vem
                if (debt.paid && debt.recorrente && debt.dueDate) {
                    const nextDue = dayjs(debt.dueDate).add(1, 'month').format('YYYY-MM-DD');
                    const jaExiste = appState.debts.some(d => d.name === debt.name && d.dueDate === nextDue);
                    if (!jaExiste) {
                        await supabaseClient.from('dividas_pendentes').insert([{
                            id: 'd_' + Date.now(), name: debt.name, amount: debt.amount,
                            due_date: nextDue, paid: false, recorrente: true
                        }]);
                        showAlert('Conta recorrente', `Próxima "${debt.name}" criada para ${dayjs(nextDue).format('DD/MM/YYYY')}.`, 'success');
                    }
                }
            }
            loadFromSupabase();
        }

        function editDebtItem(id) { openDebtModal(id); }

        async function deleteDebtItem(id) {
            const debt = appState.debts.find(d => d.id == id);
            if (!debt) return;
            
            const result = await Swal.fire({
                title: 'Tem certeza?',
                text: `Excluir a dívida "${debt.name}"?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, excluir',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                if (supabaseClient) {
                    const queryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('dividas_pendentes').delete().eq('id', queryId);
                }
                loadFromSupabase();
                showAlert('Removido', 'Dívida removida.', 'info');
            }
        }

        function setPantryFilter(status) {
            currentPantryFilter = status;
            ['all', 'ok', 'low', 'critical'].forEach(s => {
                const btn = document.getElementById(`pFilter_${s}`);
                if (!btn) return;
                if (s === status) {
                    btn.className = 'pantry-seg-btn is-active';
                } else {
                    btn.className = 'pantry-seg-btn';
                }
            });
            renderPantry();
        }


        function setPantrySearch(value) {
            pantrySearch = value || '';
            renderPantry();
        }

        function toggleShelf(shelf) {
            collapsedShelves[shelf] = !collapsedShelves[shelf];
            renderPantry();
        }


        function pantryItemCard(item) {
            const isCritical = item.qty <= 0;
            const isLow = item.qty > 0 && item.qty < item.ideal;
            const status = isCritical ? 'critical' : (isLow ? 'low' : 'ok');
            const statusLabel = isCritical ? 'Esgotado' : (isLow ? 'Baixo' : 'OK');
            const itemIdStr = typeof item.id === 'string' ? `'${item.id}'` : item.id;
            const updated = formatPantryUpdated(item);
            const meta = [];
            if (updated) meta.push(escapeHtml(updated));
            return `
            <div class="pantry-row is-${status}">
                <span class="pantry-dot" title="${statusLabel}" aria-label="${statusLabel}"></span>
                <div class="pantry-row-main">
                    <span class="pantry-row-name">${escapeHtml(item.name)}</span>
                    <span class="pantry-row-meta">${meta.join(' · ')}</span>
                </div>
                <div class="pantry-stepper" aria-label="Quantidade">
                    <button onclick="updatePantryQty(${itemIdStr}, -1)" title="Diminuir" aria-label="Diminuir"><i class="fa-solid fa-minus"></i></button>
                    <span class="pantry-qty">${item.qty}<small>/${item.ideal} ${escapeHtml(item.unit || '')}</small></span>
                    <button onclick="updatePantryQty(${itemIdStr}, 1)" title="Aumentar" aria-label="Aumentar"><i class="fa-solid fa-plus"></i></button>
                </div>
                <div class="pantry-row-tools">
                    <button onclick="editPantryItem(${itemIdStr})" title="Editar" aria-label="Editar"><i class="fa-solid fa-pen"></i></button>
                    <button onclick="deletePantryItem(${itemIdStr})" title="Excluir" aria-label="Excluir"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>`;
        }

        function renderPantry() {
            const container = document.getElementById('pantryContainer');
            if (!container) return;

            document.getElementById('countAll').innerText = appState.pantry.length;
            document.getElementById('countOk').innerText = appState.pantry.filter(p => p.qty >= p.ideal).length;
            document.getElementById('countLow').innerText = appState.pantry.filter(p => p.qty > 0 && p.qty < p.ideal).length;
            document.getElementById('countCritical').innerText = appState.pantry.filter(p => p.qty <= 0).length;

            const search = normalizeText(pantrySearch).trim();
            let filteredItems = appState.pantry.filter(item => {
                if (currentPantryFilter === 'ok' && !(item.qty >= item.ideal)) return false;
                if (currentPantryFilter === 'low' && !(item.qty > 0 && item.qty < item.ideal)) return false;
                if (currentPantryFilter === 'critical' && !(item.qty <= 0)) return false;
                if (search && !normalizeText(item.name).includes(search)) return false;
                return true;
            });

            if (filteredItems.length === 0) {
                container.innerHTML = casaEmpty('🧺', 'Nada com esse filtro', 'Tenta outra busca ou outro filtro da despensa.');
                return;
            }

            container.innerHTML = PANTRY_SHELVES.map(shelf => {
                const items = filteredItems.filter(p => shelfOf(p) === shelf.id)
                    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
                if (items.length === 0) return '';
                const allInShelf = appState.pantry.filter(p => shelfOf(p) === shelf.id);
                const critical = allInShelf.filter(p => p.qty <= 0).length;
                const low = allInShelf.filter(p => p.qty > 0 && p.qty < p.ideal).length;
                // Busca ou filtro de status abre as prateleiras pra mostrar o resultado.
                const collapsed = !!collapsedShelves[shelf.id] && !search && currentPantryFilter === 'all';
                const alert = critical
                    ? `<span class="pantry-shelf-alert is-critical">${critical} esgotado${critical > 1 ? 's' : ''}</span>`
                    : (low ? `<span class="pantry-shelf-alert is-low">${low} baixo${low > 1 ? 's' : ''}</span>` : '');
                return `
                <section class="pantry-shelf">
                    <button type="button" onclick="toggleShelf('${shelf.id}')" class="pantry-shelf-head" aria-expanded="${!collapsed}">
                        <span class="pantry-shelf-title">${shelf.icon} ${shelf.label}<small>${allInShelf.length} ${allInShelf.length === 1 ? 'item' : 'itens'}</small></span>
                        <span class="pantry-shelf-side">${alert}<i class="fa-solid fa-chevron-${collapsed ? 'down' : 'up'}"></i></span>
                    </button>
                    ${collapsed ? '' : `<div class="pantry-rows">${items.map(pantryItemCard).join('')}</div>`}
                </section>`;
            }).join('');
        }

        function copyShoppingList() {
            const missing = appState.pantry.filter(p => p.qty < p.ideal);
            if (missing.length === 0) {
                showAlert('Informação', 'Nenhum item em falta para copiar!', 'info');
                return;
            }
            let text = "🛒 *Lista de Compras - Despensa*:\n";
            PANTRY_SHELVES.forEach(shelf => {
                const items = missing.filter(p => shelfOf(p) === shelf.id)
                    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
                if (items.length === 0) return;
                text += `\n${shelf.icon} *${shelf.label}*\n`;
                items.forEach(item => {
                    text += `[ ] ${item.ideal - item.qty}x ${item.name} (${item.unit})\n`;
                });
            });
            navigator.clipboard.writeText(text).then(() => {
                showAlert('Sucesso', 'Lista de compras copiada, separada por prateleira!', 'success');
            }).catch(() => {
                showAlert('Erro', 'Erro ao copiar lista.', 'error');
            });
        }

        async function updatePantryQty(id, delta) {
            const item = appState.pantry.find(p => p.id == id);
            if (!item) return;
            item.qty = Math.max(0, item.qty + delta);
            item.updatedAt = new Date().toISOString();
            if (currentUserEmail) item.updatedBy = currentUserEmail;
            if (supabaseClient) {
                const queryId = isNaN(id) ? id : Number(id);
                await supabaseClient.from('despensa_mantimentos').update({ qty: item.qty }).eq('id', queryId);
            }
            renderApp();
        }

        function renderHistory() {
            const list = document.getElementById('historyList');
            if (!appState.history || appState.history.length === 0) {
                list.innerHTML = casaEmpty('📜', 'Nenhuma movimentação ainda', 'Entradas e gastos da casa vão aparecer aqui.');
                return;
            }

            list.innerHTML = appState.history.map(item => {
                const isDeposit = item.type === 'deposit';
                const timeRelative = dayjs(item.timestamp).fromNow();
                
                return `
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <div class="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] ${isDeposit ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'}">
                                    <i class="fa-solid ${isDeposit ? 'fa-arrow-down' : 'fa-arrow-up'}"></i>
                                </div>
                                <p class="font-bold text-slate-800 dark:text-slate-200">${escapeHtml(item.boxName)}</p>
                            </div>
                            <span class="font-extrabold ${isDeposit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
                                ${item.amount > 0 ? (isDeposit ? '+' : '-') + formatBRL(item.amount) : 'Registro'}
                            </span>
                        </div>
                        <div class="flex justify-between items-center text-[10px] text-slate-400">
                            <span>${escapeHtml(item.description || (isDeposit ? 'Aporte' : 'Gasto'))}${displayUserName(item.autor, item.autorId) ? ' · ' + escapeHtml(displayUserName(item.autor, item.autorId)) : ''}</span>
                            <span>${timeRelative}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // ===== Relatórios & Gráficos: dashboard do mês =====
        function moveReportMonth(delta) {
            reportMonthOffset = Math.min(0, reportMonthOffset + delta);
            renderReports();
        }

        function reportBaseDate() { return dayjs().add(reportMonthOffset, 'month'); }

        function monthMovements(base) {
            return (appState.history || []).filter(item => {
                const d = dayjs(item.timestamp);
                return d.isValid() && d.year() === base.year() && d.month() === base.month();
            });
        }

        function monthStats(base) {
            const movs = monthMovements(base);
            let entrou = 0, saiu = 0;
            movs.forEach(m => {
                const v = Number(m.amount) || 0;
                if (m.type === 'deposit') entrou += v; else if (m.type === 'withdraw') saiu += v;
            });
            return { movs, entrou, saiu, sobrou: entrou - saiu };
        }

        function deltaChip(atual, anterior, invertido) {
            if (!anterior) return '<span class="report-delta is-flat">sem base no mês passado</span>';
            const diff = atual - anterior;
            const pct = Math.round(Math.abs(diff) / Math.abs(anterior) * 100);
            const bom = invertido ? diff < 0 : diff > 0;
            const cls = diff === 0 ? 'is-flat' : (bom ? 'is-good' : 'is-bad');
            const seta = diff === 0 ? '＝' : (diff > 0 ? '▲' : '▼');
            return `<span class="report-delta ${cls}">${seta} ${pct}% vs mês passado</span>`;
        }

        function renderReports() {
            const kpis = document.getElementById('reportKpis');
            if (!kpis) return;
            const base = reportBaseDate();
            const atual = monthStats(base);
            const anterior = monthStats(base.subtract(1, 'month'));
            const isCurrent = reportMonthOffset === 0;
            const diasDecorridos = isCurrent ? dayjs().date() : base.daysInMonth();

            const label = document.getElementById('reportMonthLabel');
            if (label) {
                const txt = base.format('MMMM [de] YYYY');
                label.innerText = txt.charAt(0).toUpperCase() + txt.slice(1);
            }
            const nextBtn = document.getElementById('reportNextMonthBtn');
            if (nextBtn) nextBtn.disabled = isCurrent;
            const sub = document.getElementById('reportHeroSub');
            if (sub) sub.innerText = atual.movs.length
                ? `${atual.movs.length} movimentação(ões) registrada(s) no mês.`
                : 'Nenhuma movimentação registrada neste mês ainda.';

            kpis.innerHTML = `
                <div class="report-kpi is-in">
                    <span class="report-kpi-label">⬇️ Entrou</span>
                    <strong>${formatBRL(atual.entrou)}</strong>
                    ${deltaChip(atual.entrou, anterior.entrou, false)}
                </div>
                <div class="report-kpi is-out">
                    <span class="report-kpi-label">⬆️ Saiu</span>
                    <strong>${formatBRL(atual.saiu)}</strong>
                    ${deltaChip(atual.saiu, anterior.saiu, true)}
                </div>
                <div class="report-kpi is-net ${atual.sobrou < 0 ? 'is-negative' : ''}">
                    <span class="report-kpi-label">${atual.sobrou < 0 ? '📉 Faltou' : '🐷 Sobrou'}</span>
                    <strong>${atual.sobrou < 0 ? '−' : ''}${formatBRL(Math.abs(atual.sobrou))}</strong>
                    ${deltaChip(atual.sobrou, anterior.sobrou, false)}
                </div>`;

            renderReportByBox(atual);
            renderReportByPerson(atual);
            renderReportInsights(base, atual, diasDecorridos, isCurrent);
            updateEvolutionChart(base, isCurrent);
        }

        function renderReportByBox(atual) {
            const el = document.getElementById('reportByBox');
            if (!el) return;
            const porCaixa = {};
            atual.movs.filter(m => m.type === 'withdraw').forEach(m => {
                porCaixa[m.boxName] = (porCaixa[m.boxName] || 0) + (Number(m.amount) || 0);
            });
            const rows = Object.entries(porCaixa).sort((a, b) => b[1] - a[1]);
            if (!rows.length) {
                el.innerHTML = casaEmpty('🎉', 'Nada saiu neste mês', 'Quando houver gasto, ele aparece aqui por caixinha.');
                return;
            }
            const max = rows[0][1];
            el.innerHTML = rows.map(([nome, valor], i) => {
                const box = (appState.boxes || []).find(b => b.name === nome);
                const cor = (boxArt(box || { name: nome }) || {}).color || (box && box.color) || '#f43f5e';
                const pct = atual.saiu > 0 ? Math.round(valor / atual.saiu * 100) : 0;
                return `
                <div class="report-bar-row">
                    <div class="report-bar-head">
                        <span>${escapeHtml(nome)}${i === 0 ? ' <span class="report-drain">mais drena 💧</span>' : ''}</span>
                        <strong>${formatBRL(valor)} <small>${pct}%</small></strong>
                    </div>
                    <div class="report-bar-track"><div class="report-bar-fill" style="--w:${Math.max(4, valor / max * 100)}%;background:linear-gradient(90deg,${cor},${cor}bb)"></div></div>
                </div>`;
            }).join('');
        }

        function renderReportByPerson(atual) {
            const el = document.getElementById('reportByPerson');
            if (!el) return;
            const pessoas = {};
            atual.movs.forEach(m => {
                const nome = displayUserName(m.autor, m.autorId) || 'Sem registro';
                if (!pessoas[nome]) pessoas[nome] = { entrou: 0, saiu: 0 };
                if (m.type === 'deposit') pessoas[nome].entrou += Number(m.amount) || 0;
                else if (m.type === 'withdraw') pessoas[nome].saiu += Number(m.amount) || 0;
            });
            const rows = Object.entries(pessoas).sort((a, b) => (b[1].entrou + b[1].saiu) - (a[1].entrou + a[1].saiu));
            if (!rows.length) {
                el.innerHTML = casaEmpty('👥', 'Sem movimentação no mês', 'Quem aportar ou gastar aparece aqui.');
                return;
            }
            const max = Math.max(...rows.map(([, v]) => Math.max(v.entrou, v.saiu)), 1);
            el.innerHTML = rows.map(([nome, v]) => `
                <div class="report-person">
                    <div class="report-person-head"><span class="report-avatar">${escapeHtml(nome.charAt(0).toUpperCase())}</span><strong>${escapeHtml(nome)}</strong></div>
                    <div class="report-bar-row">
                        <div class="report-bar-head"><span>aportou</span><strong class="text-emerald-600 dark:text-emerald-400">${formatBRL(v.entrou)}</strong></div>
                        <div class="report-bar-track"><div class="report-bar-fill" style="--w:${Math.max(v.entrou ? 4 : 0, v.entrou / max * 100)}%;background:linear-gradient(90deg,#16a34a,#4ade80)"></div></div>
                    </div>
                    <div class="report-bar-row">
                        <div class="report-bar-head"><span>gastou</span><strong class="text-rose-600 dark:text-rose-400">${formatBRL(v.saiu)}</strong></div>
                        <div class="report-bar-track"><div class="report-bar-fill" style="--w:${Math.max(v.saiu ? 4 : 0, v.saiu / max * 100)}%;background:linear-gradient(90deg,#e11d48,#fb7185)"></div></div>
                    </div>
                </div>`).join('')
                + (pessoas['Sem registro'] ? '<p class="text-[11px] text-slate-400 mt-2">“Sem registro” = movimentação antiga, de antes do cadastro de usuários.</p>' : '');
        }

        function renderReportInsights(base, atual, diasDecorridos, isCurrent) {
            const el = document.getElementById('reportInsights');
            if (!el) return;
            const gastos = atual.movs.filter(m => m.type === 'withdraw');
            const mediaDia = diasDecorridos > 0 ? atual.saiu / diasDecorridos : 0;
            const maior = gastos.slice().sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))[0];
            const diasComGasto = new Set(gastos.map(m => dayjs(m.timestamp).date()));
            const diasSemGastar = Math.max(0, diasDecorridos - diasComGasto.size);
            let sequencia = 0;
            if (isCurrent) {
                for (let d = dayjs().date(); d >= 1; d--) {
                    if (diasComGasto.has(d)) break;
                    sequencia++;
                }
            }

            // Previsão do Aluguel: falta ÷ ritmo estimado (entradas do mês × % da caixinha)
            const aluguel = (appState.boxes || []).find(b => normalizeText(b.name).includes('aluguel'));
            let aluguelHtml = '';
            if (aluguel && aluguel.target > 0) {
                const falta = Math.max(0, aluguel.target - (aluguel.balance || 0));
                const pctMeta = Math.min(100, Math.round((aluguel.balance || 0) / aluguel.target * 100));
                let previsao;
                if (falta <= 0) previsao = 'Meta fechada 🎉';
                else {
                    const ritmoDia = diasDecorridos > 0 ? (atual.entrou / diasDecorridos) * ((parseFloat(aluguel.pct) || 0) / 100) : 0;
                    previsao = ritmoDia > 0
                        ? `nesse ritmo fecha por volta de <strong>${dayjs().add(Math.ceil(falta / ritmoDia), 'day').format('DD/MM')}</strong>`
                        : 'sem entradas no mês pra prever o fechamento';
                }
                aluguelHtml = `
                <div class="report-insight is-wide">
                    <span class="report-insight-icon">🏠</span>
                    <div class="flex-1">
                        <p class="report-insight-title">Aluguel: ${formatBRL(aluguel.balance || 0)} de ${formatBRL(aluguel.target)} (${pctMeta}%)</p>
                        <div class="report-bar-track mt-1.5"><div class="report-bar-fill" style="--w:${pctMeta}%;background:linear-gradient(90deg,#2563eb,#60a5fa)"></div></div>
                        <p class="report-insight-sub">${falta > 0 ? `Faltam <strong>${formatBRL(falta)}</strong> — ${previsao}.` : previsao}</p>
                    </div>
                </div>`;
            }

            el.innerHTML = aluguelHtml + `
                <div class="report-insight">
                    <span class="report-insight-icon">📅</span>
                    <div><p class="report-insight-title">${formatBRL(mediaDia)}/dia</p>
                    <p class="report-insight-sub">gasto médio por dia no mês</p></div>
                </div>
                <div class="report-insight">
                    <span class="report-insight-icon">💸</span>
                    <div><p class="report-insight-title">${maior ? formatBRL(Number(maior.amount) || 0) : '—'}</p>
                    <p class="report-insight-sub">${maior ? `maior gasto: ${escapeHtml(maior.description || maior.boxName)} · ${dayjs(maior.timestamp).format('DD/MM')}${displayUserName(maior.autor, maior.autorId) ? ' · ' + escapeHtml(displayUserName(maior.autor, maior.autorId)) : ''}` : 'nenhum gasto no mês'}</p></div>
                </div>
                <div class="report-insight">
                    <span class="report-insight-icon">🌿</span>
                    <div><p class="report-insight-title">${diasSemGastar} dia(s) sem gastar</p>
                    <p class="report-insight-sub">${isCurrent ? `sequência atual: ${sequencia} dia(s)` : 'no mês fechado'}</p></div>
                </div>`;
        }

        function updateEvolutionChart(base, isCurrent) {
            const canvas = document.getElementById('evolutionChart');
            if (!canvas || typeof Chart === 'undefined') return;
            const totalAgora = (appState.boxes || []).reduce((a, b) => a + (b.balance || 0), 0);
            const ultimoDia = isCurrent ? dayjs().date() : base.daysInMonth();
            // Âncora no total atual e volta pelo histórico: o fim da curva é o saldo real de hoje.
            const netApos = (limite) => (appState.history || []).reduce((acc, m) => {
                const d = dayjs(m.timestamp);
                if (!d.isValid() || !d.isAfter(limite)) return acc;
                return acc + (m.type === 'deposit' ? (Number(m.amount) || 0) : -(Number(m.amount) || 0));
            }, 0);
            const labels = [], dados = [];
            for (let dia = 1; dia <= ultimoDia; dia++) {
                const fimDoDia = base.date(dia).endOf('day');
                labels.push(String(dia));
                dados.push(Math.round((totalAgora - netApos(fimDoDia)) * 100) / 100);
            }
            const isDark = document.documentElement.classList.contains('dark');
            const ctx = canvas.getContext('2d');
            const grad = ctx.createLinearGradient(0, 0, 0, 220);
            grad.addColorStop(0, 'rgba(34,197,94,.38)');
            grad.addColorStop(1, 'rgba(34,197,94,0)');
            if (evolutionChartInstance) evolutionChartInstance.destroy();
            evolutionChartInstance = new Chart(ctx, {
                type: 'line',
                data: { labels, datasets: [{ data: dados, borderColor: '#22c55e', backgroundColor: grad, fill: true, tension: .45, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4, pointBackgroundColor: '#22c55e' }] },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    interaction: { intersect: false, mode: 'index' },
                    animation: { duration: 700, easing: 'easeOutQuart' },
                    plugins: {
                        legend: { display: false },
                        tooltip: { callbacks: { title: (items) => `Dia ${items[0].label}`, label: (c) => ` Guardado: ${formatBRL(c.raw)}` } }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { maxTicksLimit: 8, color: isDark ? '#94a3b8' : '#64748b', font: { size: 10, family: 'Inter' } } },
                        y: { grid: { color: isDark ? 'rgba(148,163,184,.12)' : 'rgba(100,116,139,.12)' }, ticks: { maxTicksLimit: 5, color: isDark ? '#94a3b8' : '#64748b', font: { size: 10, family: 'Inter' }, callback: (v) => 'R$ ' + v } }
                    }
                }
            });
        }

        async function shareReport() {
            const base = reportBaseDate();
            const atual = monthStats(base);
            const mes = base.format('MMMM [de] YYYY');
            const porCaixa = {};
            atual.movs.filter(m => m.type === 'withdraw').forEach(m => {
                porCaixa[m.boxName] = (porCaixa[m.boxName] || 0) + (Number(m.amount) || 0);
            });
            const top = Object.entries(porCaixa).sort((a, b) => b[1] - a[1])[0];
            const texto = [
                `🏡 Pé-de-Meia — ${mes.charAt(0).toUpperCase() + mes.slice(1)}`,
                `⬇️ Entrou: ${formatBRL(atual.entrou)}`,
                `⬆️ Saiu: ${formatBRL(atual.saiu)}`,
                `${atual.sobrou < 0 ? '📉 Faltou' : '🐷 Sobrou'}: ${formatBRL(Math.abs(atual.sobrou))}`,
                top ? `💧 Mais drenou: ${top[0]} (${formatBRL(top[1])})` : '',
                `💰 Total guardado hoje: ${formatBRL((appState.boxes || []).reduce((a, b) => a + (b.balance || 0), 0))}`
            ].filter(Boolean).join('\n');
            try {
                if (navigator.share) { await navigator.share({ title: 'Pé-de-Meia — relatório do mês', text: texto }); return; }
                throw new Error('sem share');
            } catch (e) {
                try {
                    await navigator.clipboard.writeText(texto);
                    showAlert('Copiado', 'Resumo do mês copiado. É só colar onde quiser.', 'success');
                } catch (_) {
                    showAlert('Resumo do mês', texto, 'info');
                }
            }
        }

        let pendingAporte = null;
        // null = todas marcadas (padrão). Depois que a pessoa mexe, vira um
        // conjunto com os ids marcados e sobrevive às re-renderizações.
        let aporteSelectedIds = null;

        // Caixinha sem porcentagem (pct 0, ex.: Clementina) fica fora do
        // aporte global/direcionado: só depósito/retirada manual nela.
        function boxForaAporte(box) {
            return !(parseFloat(box && box.pct) > 0);
        }
        function aporteBoxes() {
            return appState.boxes.filter(box => !boxForaAporte(box));
        }
        function aporteIsSelected(box) {
            if (boxForaAporte(box)) return false;
            return aporteSelectedIds === null || aporteSelectedIds.has(String(box.id));
        }

        function openAporteModal() {
            renderAporteSelection();
            document.getElementById('aporteModal').classList.remove('hidden');
            setTimeout(() => document.getElementById('globalDepositInput').focus(), 100);
        }

        function closeAporteModal() {
            document.getElementById('aporteModal').classList.add('hidden');
        }

        function renderAporteSelection() {
            const container = document.getElementById('aporteBoxSelection');
            if (!container) return;
            const boxes = aporteBoxes();
            const selected = boxes.filter(aporteIsSelected);
            const sumPct = selected.reduce((acc, b) => acc + (parseFloat(b.pct) || 0), 0);
            container.innerHTML = boxes.map(box => {
                const checked = aporteIsSelected(box);
                const pct = parseFloat(box.pct) || 0;
                const eff = checked && sumPct > 0 && selected.length < boxes.length
                    ? ` → ${Math.round(pct / sumPct * 100)}%` : '';
                return `
                    <label class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-bold cursor-pointer transition-all ${checked ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-200' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400'}">
                        <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleAporteBox('${box.id}', this.checked)" class="accent-brand-600 w-3.5 h-3.5">
                        ${escapeHtml(box.name)} <span class="font-semibold opacity-70">${pct}%${eff}</span>
                    </label>`;
            }).join('') || '<span class="text-[11px] text-slate-400 italic">Nenhuma caixinha ainda.</span>';
        }

        function toggleAporteBox(id, checked) {
            if (aporteSelectedIds === null) {
                aporteSelectedIds = new Set(aporteBoxes().map(b => String(b.id)));
            }
            if (checked) aporteSelectedIds.add(String(id)); else aporteSelectedIds.delete(String(id));
            renderAporteSelection();
        }

        function setAporteSelection(all) {
            aporteSelectedIds = all ? null : new Set();
            renderAporteSelection();
        }

        function computeAllocations(totalDeposit, selectedBoxes) {
            // Defesa: caixinha sem % nunca entra na divisão, nem se vier marcada.
            selectedBoxes = (selectedBoxes || []).filter(box => !boxForaAporte(box));
            let remainingDeposit = totalDeposit;
            let allocations = {};
            appState.boxes.forEach(b => allocations[b.id] = 0);
            let overflowOccurred = false;

            // Quebrados sempre vão para a Reserva (regra do Wellington),
            // mesmo se ela estiver desmarcada: desmarcada, ela recebe só
            // os quebrados e não entra na divisão principal. Sem caixa de
            // reserva, os quebrados vão para a marcada de menor %.
            const reserveBox = aporteBoxes().find(b => /^reserva$/i.test((b.name || '').trim()))
                || aporteBoxes().find(b => b.isReserve)
                || null;
            const smallestSelected = [...selectedBoxes].sort((a, b) => (parseFloat(a.pct) || 0) - (parseFloat(b.pct) || 0))[0];
            const fractionBox = reserveBox || smallestSelected;
            // Excedente de teto (todas as marcadas cheias) fica entre as
            // marcadas; não é quebrado, então não vai pra desmarcada.
            const overflowBox = selectedBoxes.find(b => b === reserveBox) || smallestSelected;

            let maxIterations = 50;
            while (remainingDeposit > 0.001 && maxIterations > 0) {
                maxIterations--;
                let eligibleBoxes = selectedBoxes.filter(b => {
                    if (b.isReserve) return true;
                    if (!b.target || b.target <= 0) return true;
                    return (b.balance + allocations[b.id]) < b.target - 0.0001;
                });

                if (eligibleBoxes.length === 0) {
                    // Todas as marcadas encheram a meta: o excedente fica
                    // entre as marcadas (nunca vai pra desmarcada) e cai em
                    // quem recebe os quebrados.
                    allocations[overflowBox.id] += remainingDeposit;
                    remainingDeposit = 0;
                    overflowOccurred = true;
                    break;
                }

                const sumEligiblePct = eligibleBoxes.reduce((acc, b) => acc + (parseFloat(b.pct) || 0), 0);
                const effectiveSumPct = sumEligiblePct > 0 ? sumEligiblePct : eligibleBoxes.length;

                let roundAllocated = 0;
                let newlyFilledInThisRound = false;

                for (let box of eligibleBoxes) {
                    const boxPct = parseFloat(box.pct) || (100 / eligibleBoxes.length);
                    let share = remainingDeposit * (boxPct / effectiveSumPct);

                    if (!box.isReserve && box.target && box.target > 0) {
                        const currentVal = box.balance + allocations[box.id];
                        const spaceLeft = Math.max(0, box.target - currentVal);
                        if (share >= spaceLeft) {
                            allocations[box.id] += spaceLeft;
                            roundAllocated += spaceLeft;
                            newlyFilledInThisRound = true;
                            overflowOccurred = true;
                        } else {
                            allocations[box.id] += share;
                            roundAllocated += share;
                        }
                    } else {
                        allocations[box.id] += share;
                        roundAllocated += share;
                    }
                }
                remainingDeposit -= roundAllocated;
                if (!newlyFilledInThisRound) { remainingDeposit = 0; break; }
            }

            // Nada de dinheiro quebrado: cada marcada recebe reais inteiros
            // e a soma de todos os quebrados vai para a Reserva.
            const totalCents = Math.round(totalDeposit * 100);
            let allocatedCents = 0;
            selectedBoxes.forEach(box => {
                if (!reserveBox && box === fractionBox) return;
                const whole = Math.floor((allocations[box.id] || 0) + 1e-9);
                allocations[box.id] = whole;
                allocatedCents += whole * 100;
            });
            const fractions = Math.max(0, totalCents - allocatedCents) / 100;
            if (reserveBox && selectedBoxes.includes(reserveBox)) {
                allocations[reserveBox.id] += fractions;
            } else {
                allocations[fractionBox.id] = fractions;
            }

            return { allocations, overflowOccurred, fractionBox };
        }

        function handleGlobalDeposit(e) {
            e.preventDefault();
            const input = document.getElementById('globalDepositInput');
            const totalDeposit = parseFloat(input.value);

            if (!totalDeposit || totalDeposit <= 0) return;
            if (aporteBoxes().length === 0) {
                showAlert('Atenção', 'Crie ao menos uma caixa com porcentagem primeiro!', 'warning');
                return;
            }
            const selectedBoxes = appState.boxes.filter(aporteIsSelected);
            if (selectedBoxes.length === 0) {
                showAlert('Atenção', 'Marque ao menos uma caixinha para este aporte!', 'warning');
                return;
            }

            const { allocations, overflowOccurred, fractionBox } = computeAllocations(totalDeposit, selectedBoxes);
            pendingAporte = { totalDeposit, allocations, overflowOccurred, fractionBox, selectedIds: selectedBoxes.map(b => String(b.id)) };
            closeAporteModal();
            showAportePreview(totalDeposit, allocations, overflowOccurred, fractionBox, pendingAporte.selectedIds);
        }

        function showAportePreview(total, allocations, overflowOccurred, fractionBox, selectedIds) {
            const selected = new Set(selectedIds || []);
            const directed = selected.size < aporteBoxes().length;
            document.getElementById('aportePreviewTotalText').innerText = `Aporte total: ${formatBRL(total)}`;
            document.getElementById('aportePreviewNoticeBox').innerHTML = overflowOccurred ?
                `<div class="font-bold text-amber-600 dark:text-amber-400"><i class="fa-solid fa-bolt"></i> Transbordamento!</div><p>Alguma caixinha marcada vai encher a meta e o excedente redistribui entre as marcadas; os quebrados vão para ${escapeHtml(fractionBox.name)}.</p>` :
                `<div class="font-bold text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-circle-check"></i> ${directed ? 'Aporte direcionado' : 'Distribuição proporcional'}</div><p>${directed ? 'A porcentagem redistribui só entre as marcadas. ' : ''}Cada caixinha recebe em reais inteiros; os quebrados vão para ${escapeHtml(fractionBox.name)}.</p>`;

            document.getElementById('aportePreviewList').innerHTML = aporteBoxes().map(box => {
                const inAporte = selected.has(String(box.id));
                const rec = allocations[box.id] || 0;
                const newBalance = (box.balance || 0) + rec;
                const fillsTarget = inAporte && !box.isReserve && box.target > 0 && (box.balance || 0) < box.target && newBalance >= box.target - 0.001;
                const targetText = box.target > 0 ? ` de ${formatBRL(box.target)}` : '';
                const scaleMax = Math.max(box.balance || 0, newBalance, 0);
                const beforePct = boxLivePct(box, box.balance || 0, scaleMax);
                const afterPct = boxLivePct(box, newBalance, scaleMax);
                const pctText = box.target > 0 ? ` · ${fmtBoxPct(beforePct)} → ${fmtBoxPct(afterPct)}` : '';
                return `
                    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 ${rec > 0 ? '' : 'opacity-50'}">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-3">
                                ${boxIconHtml(box, 'box-icon-sm')}
                                <div>
                                    <h5 class="font-bold text-xs text-slate-800 dark:text-white">${escapeHtml(box.name)} <span class="text-[10px] font-semibold text-slate-400">${parseFloat(box.pct) || 0}%</span>${box.isReserve ? ' <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">RESERVA</span>' : ''}</h5>
                                    <span class="text-[10px] text-slate-400">${inAporte ? `${formatBRL(box.balance || 0)} → <strong class="text-slate-600 dark:text-slate-200">${formatBRL(newBalance)}</strong>${targetText}${pctText}${fillsTarget ? ' <span class="font-bold text-emerald-600 dark:text-emerald-400">· enche a meta 🎉</span>' : ''}` : (rec > 0 ? `só os quebrados · ${formatBRL(box.balance || 0)} → <strong class="text-slate-600 dark:text-slate-200">${formatBRL(newBalance)}</strong>${pctText}` : 'fora deste aporte')}</span>
                                </div>
                            </div>
                            <span class="font-extrabold text-xs ${rec > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">+ ${formatBRL(rec)}</span>
                        </div>
                        <div class="aporte-live-track"><div class="aporte-live-fill ${box.target > 0 && newBalance >= box.target ? 'is-full' : ''}" data-from-width="${beforePct}" data-to-width="${afterPct}" style="width: ${beforePct}%"></div></div>
                    </div>
                `;
            }).join('');
            document.getElementById('aportePreviewModal').classList.remove('hidden');
            // Barrinhas enchem do antes pro depois ao abrir o modal.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                document.querySelectorAll('#aportePreviewList .aporte-live-fill').forEach(fill => {
                    fill.style.width = fill.dataset.toWidth + '%';
                });
            }));
        }

        function closeAportePreview() {
            pendingAporte = null;
            document.getElementById('aportePreviewModal').classList.add('hidden');
            openAporteModal(); // voltar e ajustar: valor e seleção continuam lá
        }

        async function confirmAportePreview() {
            if (!pendingAporte) return;
            const { totalDeposit, allocations, overflowOccurred, fractionBox, selectedIds } = pendingAporte;
            pendingAporte = null;
            document.getElementById('aportePreviewModal').classList.add('hidden');
            let bateuMeta = false;
            for (let box of appState.boxes) {
                const addedAmount = allocations[box.id] || 0;
                if (addedAmount > 0) {
                    const antes = box.balance || 0;
                    box.balance = antes + addedAmount;
                    if (box.target && antes < box.target && box.balance >= box.target) bateuMeta = true;
                    if (supabaseClient) {
                        const boxQueryId = isNaN(box.id) ? box.id : Number(box.id);
                        await supabaseClient.from('caixas_financeiras').update({ balance: box.balance }).eq('id', boxQueryId);
                    }
                }
            }

            if (supabaseClient) {
                const directed = selectedIds.length < appState.boxes.length;
                const names = appState.boxes.filter(b => selectedIds.includes(String(b.id))).map(b => b.name).join(', ');
                await supabaseClient.from('historico_movimentacoes').insert([{
                    id: 'h_' + Date.now(), box_name: 'Aporte Global Inteligente', type: 'deposit', amount: totalDeposit,
                    description: directed ? `Direcionado: ${names}` : (overflowOccurred ? 'Com transbordamento automático' : 'Proporcional por porcentagem'), timestamp: new Date().toISOString()
                }]);
            }

            loadFromSupabase();
            document.getElementById('globalDepositInput').value = '';
            playAporteSound();
            if (bateuMeta) casaConfetti();
            showSpilloverReport(totalDeposit, allocations, overflowOccurred, fractionBox, selectedIds);
        }

        function showSpilloverReport(total, allocations, overflowOccurred, fractionBox, selectedIds) {
            const selected = new Set(selectedIds || appState.boxes.map(b => String(b.id)));
            document.getElementById('spilloverTotalText').innerText = `Aporte Total: ${formatBRL(total)}`;
            document.getElementById('spilloverNoticeBox').innerHTML = overflowOccurred ?
                `<div class="font-bold text-amber-600 dark:text-amber-400"><i class="fa-solid fa-bolt"></i> Transbordamento ativado!</div><p>Excedente redistribuído entre as caixinhas marcadas; quebrados para ${escapeHtml(fractionBox ? fractionBox.name : 'a Reserva')}.</p>` :
                `<div class="font-bold text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-circle-check"></i> Distribuição completa</div><p>Valores em reais inteiros; os quebrados foram para ${escapeHtml(fractionBox ? fractionBox.name : 'a Reserva')}.</p>`;

            document.getElementById('spilloverBreakdownList').innerHTML = appState.boxes.filter(box => selected.has(String(box.id)) || (allocations[box.id] || 0) > 0).map(box => {
                const rec = allocations[box.id] || 0;
                return `
                    <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <div class="flex items-center gap-3">
                            ${boxIconHtml(box, 'box-icon-sm')}
                            <div>
                                <h5 class="font-bold text-xs text-slate-800 dark:text-white">${escapeHtml(box.name)}</h5>
                                <span class="text-[10px] text-slate-400">Novo saldo: ${formatBRL(box.balance)}</span>
                            </div>
                        </div>
                        <span class="font-extrabold text-xs text-emerald-600 dark:text-emerald-400">+ ${formatBRL(rec)}</span>
                    </div>
                `;
            }).join('');
            document.getElementById('spilloverReportModal').classList.remove('hidden');
        }

        function closeSpilloverReportModal() { document.getElementById('spilloverReportModal').classList.add('hidden'); }

        // Caixinha enchendo/esvaziando ao vivo no modal: conforme digita o
        // valor, a barrinha mostra antes → depois (saldo e % da meta).
        // Entrada enche verde (trecho novo listrado); saída mostra em rosa
        // o trecho que vai sair. É só prévia: não mexe em saldo nenhum.
        function boxLivePct(box, balance, scaleMax) {
            if (box.target && box.target > 0) {
                return Math.min(100, Math.max(0, (balance / box.target) * 100));
            }
            const scale = Math.max(scaleMax || 0, 1);
            return Math.min(100, Math.max(0, (balance / scale) * 100));
        }

        function fmtBoxPct(pct) {
            return (Math.round(pct * 10) / 10).toString().replace('.', ',') + '%';
        }

        function updateTxPreview() {
            const preview = document.getElementById('txBoxPreview');
            if (!preview) return;
            const box = appState.boxes.find(b => b.id == document.getElementById('txBoxId').value);
            if (!box) return;
            const type = document.getElementById('txType').value;
            const amount = Math.max(0, parseFloat(document.getElementById('txAmountInput').value) || 0);
            const before = box.balance || 0;
            const after = type === 'deposit' ? before + amount : before - amount;
            const scaleMax = Math.max(before, after, 0);
            const beforePct = boxLivePct(box, before, scaleMax);
            const afterPct = boxLivePct(box, after, scaleMax);
            const hasTarget = box.target && box.target > 0;
            const fillsTarget = hasTarget && before < box.target && after >= box.target;
            const overBalance = type === 'withdraw' && amount > before;

            preview.classList.toggle('is-withdraw', type === 'withdraw');
            preview.classList.toggle('is-full', hasTarget && after >= box.target);

            const iconSlot = document.getElementById('txPreviewIcon');
            if (iconSlot.dataset.boxId !== String(box.id)) {
                iconSlot.dataset.boxId = String(box.id);
                iconSlot.innerHTML = boxIconHtml(box, 'box-icon-lg');
            }
            document.getElementById('txPreviewName').innerText = box.name;

            const deltaEl = document.getElementById('txPreviewDelta');
            deltaEl.innerText = amount > 0
                ? `${type === 'deposit' ? '+' : '−'} ${formatBRL(amount)}${fillsTarget ? ' · enche a meta 🎉' : ''}`
                : (hasTarget ? `meta ${formatBRL(box.target)}` : 'sem meta');

            // Base = trecho que fica; listrado = trecho que entra (verde)
            // ou que sai (rosa). A transição do CSS anima o encher/esvaziar.
            const baseEl = document.getElementById('txPreviewBase');
            const changeEl = document.getElementById('txPreviewChange');
            const lowPct = Math.min(beforePct, afterPct);
            const highPct = Math.max(beforePct, afterPct);
            baseEl.style.width = lowPct + '%';
            changeEl.style.left = lowPct + '%';
            changeEl.style.width = (highPct - lowPct) + '%';

            const pctText = (pct) => hasTarget ? ` · ${fmtBoxPct(pct)}` : '';
            document.getElementById('txPreviewBefore').innerHTML =
                `antes <strong>${formatBRL(before)}</strong>${pctText(beforePct)}`;
            const afterEl = document.getElementById('txPreviewAfter');
            afterEl.innerHTML = overBalance
                ? `<span class="is-over">passa do saldo ⚠️</span>`
                : `depois <strong>${formatBRL(after)}</strong>${pctText(afterPct)}`;
        }

        function openTxModal(boxId, type) {
            const box = appState.boxes.find(b => b.id == boxId);
            if (!box) return;
            document.getElementById('txBoxId').value = box.id;
            document.getElementById('txModalSubtitle').innerText = box.name;
            document.getElementById('txAmountInput').value = '';
            document.getElementById('txDescInput').value = '';
            setTxType(type);
            updateTxPreview();
            document.getElementById('txModal').classList.remove('hidden');
        }

        function closeTxModal() { document.getElementById('txModal').classList.add('hidden'); }

        function setTxType(type) {
            document.getElementById('txType').value = type;
            const btnDep = document.getElementById('btnTypeDeposit');
            const btnWit = document.getElementById('btnTypeWithdraw');
            const submitBtn = document.getElementById('txSubmitBtn');

            if (type === 'deposit') {
                btnDep.className = 'py-2 text-xs font-bold rounded-lg transition-all bg-emerald-500 text-white shadow-sm';
                btnWit.className = 'py-2 text-xs font-bold rounded-lg transition-all text-slate-600 dark:text-slate-400';
                submitBtn.className = 'w-1/2 py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-md';
                submitBtn.innerText = 'Confirmar Entrada';
            } else {
                btnWit.className = 'py-2 text-xs font-bold rounded-lg transition-all bg-rose-500 text-white shadow-sm';
                btnDep.className = 'py-2 text-xs font-bold rounded-lg transition-all text-slate-600 dark:text-slate-400';
                submitBtn.className = 'w-1/2 py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs shadow-md';
                submitBtn.innerText = 'Confirmar Saída';
            }
            const descLabel = document.getElementById('txDescLabel');
            if (descLabel) descLabel.innerHTML = type === 'withdraw'
                ? 'Pra onde foi? <span class="text-rose-500">(obrigatório)</span>'
                : 'Descrição';
            const descInput = document.getElementById('txDescInput');
            if (descInput) descInput.placeholder = type === 'withdraw' ? 'Ex: Mercado, farmácia, conta de luz...' : 'Ex: Salário, bico...';
            updateTxPreview();
        }

        async function handleTxSubmit(e) {
            e.preventDefault();
            const boxId = document.getElementById('txBoxId').value;
            const type = document.getElementById('txType').value;
            const amount = parseFloat(document.getElementById('txAmountInput').value);
            const desc = document.getElementById('txDescInput').value.trim();

            const box = appState.boxes.find(b => b.id == boxId);
            if (!box || !amount || amount <= 0) return;

            // Trava da casa: retirada sem dizer pra onde foi não salva.
            if (type === 'withdraw' && desc.length < 3) {
                showAlert('Pra onde foi?', 'Retirada sem descrição não salva. Conta pra onde foi esse dinheiro.', 'warning');
                const descInput = document.getElementById('txDescInput');
                if (descInput) descInput.focus();
                return;
            }

            if (type === 'withdraw' && amount > box.balance) {
                showAlert('Erro', `Saldo insuficiente. Disponível: ${formatBRL(box.balance)}.`, 'error');
                return;
            }

            box.balance = type === 'deposit' ? box.balance + amount : box.balance - amount;

            if (supabaseClient) {
                const boxQueryId = isNaN(box.id) ? box.id : Number(box.id);
                await supabaseClient.from('caixas_financeiras').update({ balance: box.balance }).eq('id', boxQueryId);
                const histData = {
                    id: 'h_' + Date.now(), box_name: box.name, type: type, amount: amount, description: desc, timestamp: new Date().toISOString()
                };
                if (window.APP_CONFIG.recursos && window.APP_CONFIG.recursos.comprovante) {
                    if (window.pendingReceiptPath) histData.comprovante_url = window.pendingReceiptPath;
                    const { data: { user } } = await supabaseClient.auth.getUser();
                    if (user) histData.autor = user.email;
                }
                window.pendingReceiptPath = null;
                await supabaseClient.from('historico_movimentacoes').insert([histData]);
            }

            loadFromSupabase();
            closeTxModal();
            showAlert('Sucesso', `${type === 'deposit' ? 'Aporte' : 'Gasto'} registrado com sucesso!`, 'success');
        }

        function openBoxModal(boxId = null) {
            document.getElementById('boxIdInput').value = boxId || '';
            const modalTitle = document.getElementById('boxModalTitle');
            if (boxId) {
                const box = appState.boxes.find(b => b.id == boxId);
                if (!box) return;
                modalTitle.innerText = 'Editar Caixa';
                document.getElementById('boxNameInput').value = box.name;
                document.getElementById('boxPctInput').value = box.pct;
                document.getElementById('boxTargetInput').value = box.target || '';
                document.getElementById('boxIsReserveInput').checked = !!box.isReserve;
                const iconIdx = ICON_PALETTE.findIndex(p => p.icon === box.icon);
                selectIcon(iconIdx >= 0 ? iconIdx : 0);
            } else {
                modalTitle.innerText = 'Criar Nova Caixa';
                document.getElementById('boxNameInput').value = '';
                document.getElementById('boxPctInput').value = '';
                document.getElementById('boxTargetInput').value = '';
                document.getElementById('boxIsReserveInput').checked = false;
                selectIcon(0);
            }
            toggleReserveCheckboxUI();
            document.getElementById('boxModal').classList.remove('hidden');
        }

        function toggleReserveCheckboxUI() {
            const isReserve = document.getElementById('boxIsReserveInput').checked;
            const targetInput = document.getElementById('boxTargetInput');
            if (isReserve) { targetInput.value = ''; targetInput.disabled = true; targetInput.placeholder = 'Sem limite (Reserva)'; }
            else { targetInput.disabled = false; targetInput.placeholder = 'Sem limite'; }
        }

        function closeBoxModal() { document.getElementById('boxModal').classList.add('hidden'); }

        async function saveBox(e) {
            e.preventDefault();
            const id = document.getElementById('boxIdInput').value;
            const name = document.getElementById('boxNameInput').value.trim();
            const pct = parseFloat(document.getElementById('boxPctInput').value) || 0;
            const targetVal = parseFloat(document.getElementById('boxTargetInput').value);
            const isReserve = document.getElementById('boxIsReserveInput').checked;
            const iconObj = ICON_PALETTE[selectedIconIndex];

            if (!name) return;

            const boxData = {
                name: name,
                pct: pct,
                target: isReserve ? null : (targetVal > 0 ? targetVal : null),
                is_reserve: isReserve,
                icon: iconObj.icon,
                color: iconObj.color
            };

            if (supabaseClient) {
                if (id) {
                    const boxQueryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('caixas_financeiras').update(boxData).eq('id', boxQueryId);
                } else {
                    boxData.id = 'b_' + Date.now();
                    boxData.balance = 0;
                    await supabaseClient.from('caixas_financeiras').insert([boxData]);
                }
            }

            loadFromSupabase();
            closeBoxModal();
            showAlert('Sucesso', 'Caixa salva com sucesso!', 'success');
        }

        function editBox(id) { openBoxModal(id); }

        async function deleteBox(id) {
            const box = appState.boxes.find(b => b.id == id);
            if (!box) return;

            const result = await Swal.fire({
                title: 'Tem certeza?',
                text: `Excluir a caixa "${box.name}"?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, excluir',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                if (supabaseClient) {
                    const boxQueryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('caixas_financeiras').delete().eq('id', boxQueryId);
                }
                loadFromSupabase();
                showAlert('Removido', 'Caixa removida.', 'info');
            }
        }

        function updateBoxLinkDropdown(selectedId = '') {
            const selectEl = document.getElementById('pantryBoxLinkInput');
            if (tomSelectInstance) {
                tomSelectInstance.destroy();
            }

            selectEl.innerHTML = `<option value="">Nenhuma (Independente)</option>` + appState.boxes.map(b => `<option value="${b.id}" ${b.id == selectedId ? 'selected' : ''}>${escapeHtml(b.name)}</option>`).join('');
            
            tomSelectInstance = new TomSelect('#pantryBoxLinkInput', {
                create: false,
                sortField: { field: "text", direction: "asc" }
            });
        }

        function openPantryModal(itemId = null) {
            document.getElementById('pantryIdInput').value = itemId || '';
            const modalTitle = document.getElementById('pantryModalTitle');

            let linkedBoxId = '';
            if (itemId !== null && itemId !== undefined && itemId !== '') {
                const item = appState.pantry.find(p => p.id == itemId);
                if (!item) return;
                modalTitle.innerText = 'Editar Mantimento';
                document.getElementById('pantryNameInput').value = item.name;
                document.getElementById('pantryQtyInput').value = item.qty;
                document.getElementById('pantryIdealInput').value = item.ideal;
                document.getElementById('pantryUnitInput').value = item.unit;
                const categorySelect = document.getElementById('pantryCategoryInput');
                categorySelect.value = shelfOf(item);
                categorySelect.dataset.touched = '1';
                linkedBoxId = item.boxId || '';
            } else {
                modalTitle.innerText = 'Adicionar Mantimento';
                document.getElementById('pantryNameInput').value = '';
                document.getElementById('pantryQtyInput').value = '1';
                document.getElementById('pantryIdealInput').value = '3';
                document.getElementById('pantryUnitInput').value = 'un';
                const categorySelect = document.getElementById('pantryCategoryInput');
                categorySelect.value = 'outros';
                delete categorySelect.dataset.touched;
                linkedBoxId = '';
            }

            updateBoxLinkDropdown(linkedBoxId);
            document.getElementById('pantryModal').classList.remove('hidden');
        }

        function closePantryModal() { document.getElementById('pantryModal').classList.add('hidden'); }

        async function savePantryItem(e) {
            e.preventDefault();
            const id = document.getElementById('pantryIdInput').value;
            const name = document.getElementById('pantryNameInput').value.trim();
            const qty = parseInt(document.getElementById('pantryQtyInput').value) || 0;
            const ideal = parseInt(document.getElementById('pantryIdealInput').value) || 1;
            const unit = document.getElementById('pantryUnitInput').value;
            const boxId = document.getElementById('pantryBoxLinkInput').value || null;

            if (!name) return;

            const category = document.getElementById('pantryCategoryInput').value || suggestCategoryByName(name);
            const itemData = { name, qty, ideal, unit, box_id: boxId, category };

            if (supabaseClient) {
                if (id) {
                    const queryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('despensa_mantimentos').update(itemData).eq('id', queryId);
                } else {
                    itemData.id = 'p_' + Date.now();
                    await supabaseClient.from('despensa_mantimentos').insert([itemData]);
                }
            }

            loadFromSupabase();
            closePantryModal();
            showAlert('Sucesso', 'Mantimento salvo com sucesso!', 'success');
        }

        function editPantryItem(id) { openPantryModal(id); }

        async function deletePantryItem(id) {
            const item = appState.pantry.find(p => p.id == id);
            if (!item) return;

            const result = await Swal.fire({
                title: 'Tem certeza?',
                text: `Remover "${item.name}" da despensa?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, remover',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                if (supabaseClient) {
                    const queryId = isNaN(id) ? id : Number(id);
                    await supabaseClient.from('despensa_mantimentos').delete().eq('id', queryId);
                }
                loadFromSupabase();
                showAlert('Removido', 'Mantimento removido.', 'info');
            }
        }

        async function clearHistory() {
            const result = await Swal.fire({
                title: 'Limpar Histórico?',
                text: 'Deseja limpar todo o histórico de movimentações?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#e11d48',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, limpar',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                if (supabaseClient) {
                    await supabaseClient.from('historico_movimentacoes').delete().neq('id', 'abc');
                }
                loadFromSupabase();
                showAlert('Limpo', 'Histórico limpo com sucesso.', 'info');
            }
        }

        function initChart() {
            const ctx = document.getElementById('boxesChart').getContext('2d');
            const isDark = document.documentElement.classList.contains('dark');

            chartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: [],
                    datasets: [{ data: [], backgroundColor: [], borderWidth: 2, borderColor: isDark ? '#1e293b' : '#ffffff' }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false, position: 'bottom', labels: { boxWidth: 10, padding: 10, font: { size: 11, family: 'Inter' }, color: isDark ? '#cbd5e1' : '#475569' } },
                        tooltip: { callbacks: { label: function(context) { return ` ${context.label}: ${formatBRL(context.raw)}`; } } }
                    },
                    cutout: '70%'
                }
            });
            updateChart();
        }

        function updateChart() {
            if (!chartInstance) return;
            const boxesWithBalance = appState.boxes.filter(b => (b.balance || 0) > 0);
            const noDataEl = document.getElementById('noChartData');

            if (boxesWithBalance.length === 0) {
                chartInstance.data.labels = [];
                chartInstance.data.datasets[0].data = [];
                chartInstance.update();
                noDataEl.classList.remove('hidden');
                return;
            }

            noDataEl.classList.add('hidden');
            const legendEl = document.getElementById('chartLegendValues');
            if (legendEl) {
                const total = boxesWithBalance.reduce((a, b) => a + (b.balance || 0), 0);
                legendEl.innerHTML = boxesWithBalance.slice().sort((a, b) => (b.balance || 0) - (a.balance || 0)).map(b => `
                    <div class="flex items-center justify-between text-xs">
                        <span class="flex items-center gap-2 text-slate-600 dark:text-slate-300"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${b.color}"></span>${escapeHtml(b.name)}</span>
                        <strong class="text-slate-800 dark:text-white">${formatBRL(b.balance || 0)} <small class="text-slate-400 font-semibold">${total > 0 ? Math.round((b.balance || 0) / total * 100) : 0}%</small></strong>
                    </div>`).join('');
            }
            chartInstance.data.labels = boxesWithBalance.map(b => b.name);
            chartInstance.data.datasets[0].data = boxesWithBalance.map(b => b.balance);
            chartInstance.data.datasets[0].backgroundColor = boxesWithBalance.map(b => b.color);
            chartInstance.data.datasets[0].borderColor = document.documentElement.classList.contains('dark') ? '#1e293b' : '#ffffff';
            chartInstance.update();
        }

        // Alerta Padronizado via SweetAlert2 (Item 6 da Stack)
        function showAlert(title, text, icon = 'info') {
            Swal.fire({
                title: title,
                text: text,
                icon: icon,
                confirmButtonColor: '#16a34a',
                timer: icon === 'success' || icon === 'info' ? 2500 : undefined,
                timerProgressBar: icon === 'success' || icon === 'info'
            });
        }

        function escapeHtml(str) {
            return String(str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&quot;");
        }

        // ===== Atalhos rápidos =====
        function quickDeposit() {
            switchTab('visao');
            setTimeout(openAporteModal, 150);
        }

        function openQuickExpense() {
            if (!appState.boxes || appState.boxes.length === 0) {
                showAlert('Atenção', 'Crie uma caixinha primeiro para registrar um gasto.', 'warning');
                return;
            }
            const select = document.getElementById('quickExpenseBox');
            select.innerHTML = [...appState.boxes]
                .sort((a, b) => (b.balance || 0) - (a.balance || 0))
                .map(b => `<option value="${b.id}">${b.name} — ${formatBRL(b.balance || 0)}</option>`)
                .join('');
            document.getElementById('quickExpenseAmount').value = '';
            document.getElementById('quickExpenseDesc').value = '';
            document.getElementById('quickExpenseModal').classList.remove('hidden');
            setTimeout(() => document.getElementById('quickExpenseAmount').focus(), 100);
        }

        function closeQuickExpense() {
            document.getElementById('quickExpenseModal').classList.add('hidden');
        }

        async function handleQuickExpense(e) {
            e.preventDefault();
            if (document.getElementById('quickExpenseDesc').value.trim().length < 3) {
                showAlert('Pra onde foi?', 'Retirada sem descrição não salva. Conta pra onde foi esse dinheiro.', 'warning');
                document.getElementById('quickExpenseDesc').focus();
                return;
            }
            document.getElementById('txBoxId').value = document.getElementById('quickExpenseBox').value;
            document.getElementById('txAmountInput').value = document.getElementById('quickExpenseAmount').value;
            document.getElementById('txDescInput').value = document.getElementById('quickExpenseDesc').value;
            setTxType('withdraw');
            closeQuickExpense();
            const fileInput = document.getElementById('quickExpenseReceipt');
            const file = fileInput && fileInput.files && fileInput.files[0];
            if (file && supabaseClient && window.APP_CONFIG.recursos && window.APP_CONFIG.recursos.comprovante) {
                try {
                    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
                    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
                    const { error } = await supabaseClient.storage.from('comprovantes').upload(path, file);
                    if (!error) window.pendingReceiptPath = path;
                } catch (err) { console.warn('Comprovante não subiu:', err); }
                fileInput.value = '';
            }
            await handleTxSubmit(e);
        }


        // ===== Alertas da Visão Geral =====
        function renderAlerts() {
            const card = document.getElementById('alertsCard');
            const list = document.getElementById('alertsList');
            if (!card || !list) return;
            const alerts = [];
            const today = dayjs().startOf('day');

            if (currentUserShowOrdersDebts === true) (appState.debts || []).filter(d => !d.paid && d.dueDate).forEach(d => {
                const due = dayjs(d.dueDate).startOf('day');
                const days = due.diff(today, 'day');
                if (days < 0) alerts.push({ icon: 'fa-triangle-exclamation', color: 'text-rose-600', tab: 'dividas', text: `<strong>${escapeHtml(d.name)}</strong> venceu há ${Math.abs(days)} dia(s) — ${formatBRL(d.amount)}` });
                else if (days === 0) alerts.push({ icon: 'fa-clock', color: 'text-rose-600', tab: 'dividas', text: `<strong>${escapeHtml(d.name)}</strong> vence <strong>hoje</strong> — ${formatBRL(d.amount)}` });
                else if (days <= 3) alerts.push({ icon: 'fa-clock', color: 'text-amber-600', tab: 'dividas', text: `<strong>${escapeHtml(d.name)}</strong> vence em ${days} dia(s) — ${formatBRL(d.amount)}` });
            });

            PANTRY_SHELVES.forEach(shelf => {
                const items = (appState.pantry || []).filter(item => shelfOf(item) === shelf.id && (item.qty <= 0 || (item.ideal && item.qty < item.ideal * 0.4)));
                if (items.length === 0) return;
                const critical = items.filter(i => i.qty <= 0).length;
                alerts.push({
                    icon: 'fa-basket-shopping',
                    color: critical ? 'text-rose-600' : 'text-amber-600',
                    tab: 'despensa',
                    text: `${shelf.icon} <strong>${shelf.label}</strong>: ${items.map(i => escapeHtml(i.name)).join(', ')} ${critical ? '— tem item esgotado' : 'está acabando'}`
                });
            });

            if (typeof clemAlertsData === 'function') alerts.push(...clemAlertsData());
            const pendingOrders = (appState.orders || []).filter(o => o.status === 'pending');
            if (pendingOrders.length > 0 && currentUserShowOrdersDebts === true) {
                alerts.push({ icon: 'fa-cart-shopping', color: 'text-amber-600', tab: 'pedidos', text: `${pendingOrders.length} pedido(s) pendente(s) na lista` });
            }

            if (alerts.length === 0) { card.classList.add('hidden'); list.innerHTML = ''; return; }
            card.classList.remove('hidden');
            list.innerHTML = alerts.slice(0, 6).map(a => `
                <button onclick="switchTab('${a.tab}')" class="w-full text-left flex items-center gap-2 p-2 rounded-lg bg-white/60 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-900 transition-colors text-slate-700 dark:text-slate-200">
                    <i class="fa-solid ${a.icon} ${a.color}"></i><span>${a.text}</span>
                </button>`).join('');
        }

        // ===== Backup / Exportação =====
        function downloadFile(filename, content, type) {
            const blob = new Blob([content], { type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        function exportBackupJSON() {
            const backup = {
                exportadoEm: new Date().toISOString(),
                caixinhas: appState.boxes,
                despensa: appState.pantry,
                pedidos: appState.orders,
                dividas: appState.debts,
                historico: appState.history,
                clementina: (typeof currentUserShowClementina !== 'undefined' && currentUserShowClementina === true && typeof clementinaState !== 'undefined') ? clementinaState : null
            };
            downloadFile(`app-da-casa-backup-${dayjs().format('YYYY-MM-DD')}.json`, JSON.stringify(backup, null, 2), 'application/json');
            showAlert('Backup pronto', 'Arquivo completo baixado. Guarde ele num lugar seguro.', 'success');
        }

        function exportBackupCSV() {
            const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const lines = ['Data;Caixinha;Tipo;Valor;Descricao'];
            (appState.history || []).forEach(item => {
                lines.push([
                    dayjs(item.timestamp).format('DD/MM/YYYY HH:mm'),
                    esc(item.boxName),
                    item.type === 'deposit' ? 'Entrada' : 'Saida',
                    (Number(item.amount) || 0).toFixed(2).replace('.', ','),
                    esc(item.description || '')
                ].join(';'));
            });
            lines.push('', 'Caixinha;Porcentagem;Saldo;Meta');
            (appState.boxes || []).forEach(b => {
                lines.push([esc(b.name), b.pct, (b.balance || 0).toFixed(2).replace('.', ','), b.target ? b.target.toFixed(2).replace('.', ',') : ''].join(';'));
            });
            downloadFile(`app-da-casa-${dayjs().format('YYYY-MM-DD')}.csv`, '\ufeff' + lines.join('\n'), 'text/csv;charset=utf-8');
            showAlert('Planilha pronta', 'Histórico e saldos exportados. Abre no Excel ou Google Planilhas.', 'success');
        }


        // ===== Login =====
        function updateAuthUI(session) {
            currentUserEmail = (session && session.user && session.user.email) || null;
            currentUserId = (session && session.user && session.user.id) || null;
            currentUserShowPhrase = null;
            currentUserShowOrdersDebts = null;
            if (typeof setShowClementina === 'function') setShowClementina(false);
            if (currentUserId) {
                try {
                    const cached = localStorage.getItem('casa_mostrar_frase_' + currentUserId);
                    if (cached !== null) currentUserShowPhrase = cached === '1';
                    // Fail-closed: cache local nunca mostra as abas; só a
                    // preferência true confirmada no banco libera a exibição.
                } catch (e) {}
            }
            applyOrdersDebtsVisibility();
            renderGreeting();
            const recursos = (window.APP_CONFIG && window.APP_CONFIG.recursos) || {};
            const loginScreen = document.getElementById('loginScreen');
            const logoutBtn = document.getElementById('logoutBtn');
            if (recursos.loginObrigatorio && !session) {
                loginScreen.classList.remove('hidden');
                loginScreen.classList.add('flex');
            } else {
                loginScreen.classList.add('hidden');
                loginScreen.classList.remove('flex');
            }
            if (logoutBtn) logoutBtn.classList.toggle('hidden', !session);
        }

        async function handleLogin(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            const errorEl = document.getElementById('loginError');
            const btn = document.getElementById('loginBtn');
            errorEl.classList.add('hidden');
            btn.disabled = true;
            btn.innerText = 'Entrando...';
            const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
            btn.disabled = false;
            btn.innerText = 'Entrar';
            if (error) {
                errorEl.innerText = 'E-mail ou senha incorretos. Confira e tente de novo.';
                errorEl.classList.remove('hidden');
            }
        }

        async function logoutApp() {
            if (supabaseClient) await supabaseClient.auth.signOut();
            location.reload();
        }


        // Gato laranja na borda da saudação, com horário de gato:
        // de dia passeia, come e bebe; das 22h às 6h dorme 💤.
        // Poses geradas em js/cat.js; sem movimento se a pessoa pediu menos.
        (function initHouseCat() {
            const cat = document.getElementById('houseCat');
            const img = document.getElementById('houseCatImg');
            const zzz = document.getElementById('houseCatZzz');
            if (!cat || !img || !window.CASA_CAT) return;
            Object.values(window.CASA_CAT).forEach(src => { const i = new Image(); i.src = src; });
            const walkFrames = window.CASA_CAT_ANDANDO || [window.CASA_CAT.andando];
            walkFrames.forEach(src => { const i = new Image(); i.src = src; });
            let walkTimer = null, walkFrame = 0, timer = null, mode = '';
            function startWalkFrames() { stopWalkFrames(); walkTimer = setInterval(() => { walkFrame = (walkFrame + 1) % walkFrames.length; img.src = walkFrames[walkFrame]; }, 170); }
            function stopWalkFrames() { if (walkTimer) { clearInterval(walkTimer); walkTimer = null; } }
            function later(fn, ms) { clearTimeout(timer); timer = setTimeout(fn, ms); }
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            let side = 'left';
            function pose(name, cls) {
                img.src = window.CASA_CAT[name];
                cat.className = 'house-cat ' + cls + (side === 'left' && name === 'andando' ? ' is-flipped' : '');
                if (zzz) zzz.hidden = name !== 'dormindo';
            }
            // Horário do gato: dorme das 22h às 6h (hora do aparelho).
            function isNight() { const h = new Date().getHours(); return h >= 22 || h < 6; }
            function msUntilWake() {
                const now = new Date(); const wake = new Date(now);
                wake.setHours(6, 0, 0, 0);
                if (wake <= now) wake.setDate(wake.getDate() + 1);
                return wake - now;
            }
            function sleepNight() {
                if (mode === 'night') { later(sleepNight, Math.min(msUntilWake() + 500, 60000)); return; }
                mode = 'night'; stopWalkFrames();
                // Ajeita no cantinho com transição suave e dorme.
                cat.style.transitionDuration = '1.2s';
                cat.style.left = 'calc(96% - 112px)'; side = 'right';
                pose('dormindo', 'is-sleeping');
                later(() => { if (isNight()) sleepNight(); else wake(); }, Math.min(msUntilWake() + 500, 60000));
            }
            function wake() {
                mode = 'day';
                // Acorda com uma pausa pra espreguiçar (comendo) e volta a passear.
                pose('comendo', 'is-eating');
                later(walk, 3500);
            }
            if (reduce) { side = 'right'; cat.style.left = '72%'; pose('dormindo', 'is-sleeping'); return; }
            const pauses = [['dormindo', 'is-sleeping', 6500], ['comendo', 'is-eating', 5200], ['bebendo', 'is-drinking', 5200]];
            let pauseIdx = Math.floor(Math.random() * pauses.length);
            function walk() {
                if (isNight()) { sleepNight(); return; }
                mode = 'day';
                const pane = document.querySelector('[data-pane="visao"]');
                if (document.hidden || (pane && pane.hidden)) { later(walk, 3000); return; }
                const target = side === 'left' ? 'right' : 'left';
                side = target;
                pose('andando', 'is-walking'); startWalkFrames();
                const secs = 6.5 + Math.random() * 2.5;
                cat.style.transitionDuration = secs + 's';
                cat.style.left = target === 'right' ? 'calc(96% - 86px)' : '4%';
                later(pause, secs * 1000 + 250);
            }
            function pause() {
                stopWalkFrames();
                if (isNight()) { sleepNight(); return; }
                const [name, cls, ms] = pauses[pauseIdx++ % pauses.length];
                cat.style.transitionDuration = '.45s';
                if (side === 'right') cat.style.left = name === 'dormindo' ? 'calc(96% - 112px)' : 'calc(96% - 86px)';
                pose(name, cls);
                later(walk, ms);
            }
            if (isNight()) {
                cat.style.left = 'calc(96% - 112px)'; side = 'right';
                sleepNight();
            } else {
                cat.style.left = '4%';
                pose('andando', 'is-walking'); startWalkFrames();
                later(walk, 900);
            }
        })();

// ===== Modais padronizados: fechar com Esc ou tocando no fundo =====
        (function () {
            const casaModals = {
                configModal: () => closeConfigModal(),
                boxModal: () => closeBoxModal(),
                txModal: () => closeTxModal(),
                pantryModal: () => closePantryModal(),
                orderModal: () => closeOrderModal(),
                orderFromPantryModal: () => closeOrderFromPantryModal(),
                debtModal: () => closeDebtModal(),
                aporteModal: () => closeAporteModal(),
                aportePreviewModal: () => { pendingAporte = null; document.getElementById('aportePreviewModal').classList.add('hidden'); },
                spilloverReportModal: () => closeSpilloverReportModal(),
                quickExpenseModal: () => closeQuickExpense()
            };
            Object.entries(casaModals).forEach(([id, close]) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.setAttribute('role', 'dialog');
                el.setAttribute('aria-modal', 'true');
                el.addEventListener('click', (e) => { if (e.target === el) close(); });
            });
            document.addEventListener('keydown', (e) => {
                if (e.key !== 'Escape') return;
                // Fecha só o modal aberto mais recente na ordem do documento
                const open = Object.keys(casaModals)
                    .map(id => document.getElementById(id))
                    .filter(el => el && !el.classList.contains('hidden'));
                if (open.length) casaModals[open[open.length - 1].id]();
            });
        })();
