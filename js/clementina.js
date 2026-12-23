// Módulo da Clementina — só na conta do Wellington.
// A tela é fail-closed (aba nasce oculta) e o banco tem RLS por dono +
// preferência mostrar_clementina: a Mila não acessa estes dados, só a caixinha.
// Dinheiro passa por RPC transacional/idempotente no Supabase.

let currentUserShowClementina = null;
let clementinaState = {
    config: null,
    fuel: [],
    maintenance: [],
    problems: [],
    cleanings: [],
    inspections: [],
    loaded: false,
    loading: false
};
let clemRequestIds = {};

const CLEM_CLEANING_ITEMS = [
    ['lavar', 'Lavar a moto'],
    ['rodas', 'Rodas e pneus'],
    ['corrente', 'Limpar e lubrificar a corrente'],
    ['banco', 'Banco e plásticos'],
    ['espelhos', 'Espelhos e painel'],
    ['secar', 'Secar bem']
];

const CLEM_INSPECTION_GROUPS = [
    ['Mecânica simples', [
        ['oleo', 'Nível do óleo'],
        ['vazamentos', 'Vazamentos'],
        ['corrente', 'Corrente: folga e lubrificação'],
        ['pneus', 'Pneus: pressão e desgaste'],
        ['freio_dianteiro', 'Freio dianteiro'],
        ['freio_traseiro', 'Freio traseiro'],
        ['cabos', 'Cabos'],
        ['parafusos', 'Parafusos e folgas']
    ]],
    ['Elétrica', [
        ['farol', 'Farol'],
        ['lanterna', 'Lanterna e luz de freio'],
        ['setas', 'Setas'],
        ['buzina', 'Buzina'],
        ['bateria', 'Bateria'],
        ['fusivel', 'Fusível'],
        ['conectores', 'Conectores'],
        ['aterramento', 'Aterramento'],
        ['chicote', 'Chicote'],
        ['interruptores', 'Interruptores'],
        ['lampadas', 'Lâmpadas']
    ]]
];

function clemBox() {
    return (appState.boxes || []).find(b => b.id === 'b_clementina' || normalizeText(b.name) === 'clementina') || null;
}
function clemBalance() {
    const box = clemBox();
    return box ? Number(box.balance) || 0 : 0;
}
function clemNum(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}
function clemFmtKm(value) {
    const n = clemNum(value);
    if (n === null) return '—';
    return n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km';
}
function clemFmtLiters(value) {
    const n = clemNum(value);
    if (n === null) return '—';
    return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) + ' L';
}
function clemFmtDate(value) {
    if (!value) return '—';
    const d = dayjs(value);
    return d.isValid() ? d.format('DD/MM/YYYY') : '—';
}
function clemToday() { return dayjs().format('YYYY-MM-DD'); }
function clemRequestId(kind) {
    if (!clemRequestIds[kind]) {
        clemRequestIds[kind] = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
                const r = Math.random() * 16 | 0;
                return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
            });
    }
    return clemRequestIds[kind];
}
function clemClearRequest(kind) { delete clemRequestIds[kind]; }

function applyClementinaVisibility() {
    const show = currentUserShowClementina === true;
    document.querySelectorAll('[data-tab="clementina"]').forEach(el => {
        el.hidden = !show;
        el.classList.toggle('hidden', !show);
    });
    if (!show) {
        document.querySelectorAll('[data-pane="clementina"]').forEach(el => {
            el.hidden = true;
            el.classList.remove('active');
        });
        const active = document.querySelector('.finance-tab.is-active');
        if (active && active.dataset.tab === 'clementina' && typeof switchTab === 'function') switchTab('visao');
    }
}
function setShowClementina(value) {
    currentUserShowClementina = value === true;
    applyClementinaVisibility();
}

async function loadClementinaData() {
    if (!supabaseClient || currentUserShowClementina !== true || clementinaState.loading) return;
    clementinaState.loading = true;
    try {
        const [cfg, fuel, maint, problems, cleanings, inspections] = await Promise.all([
            supabaseClient.from('clementina_config').select('*').eq('owner_id', currentUserId).maybeSingle(),
            supabaseClient.from('clementina_abastecimentos').select('*').order('data', { ascending: false }).order('criado_em', { ascending: false }),
            supabaseClient.from('clementina_manutencoes').select('*').order('data', { ascending: false }).order('criado_em', { ascending: false }),
            supabaseClient.from('clementina_problemas').select('*').order('criado_em', { ascending: false }),
            supabaseClient.from('clementina_limpezas').select('*').order('data', { ascending: false }).limit(12),
            supabaseClient.from('clementina_vistorias').select('*').order('data', { ascending: false }).limit(12)
        ]);
        const firstError = [cfg, fuel, maint, problems, cleanings, inspections].find(r => r.error);
        if (firstError) throw firstError.error;
        clementinaState.config = cfg.data || null;
        clementinaState.fuel = fuel.data || [];
        clementinaState.maintenance = maint.data || [];
        clementinaState.problems = problems.data || [];
        clementinaState.cleanings = cleanings.data || [];
        clementinaState.inspections = inspections.data || [];
        clementinaState.loaded = true;
    } catch (err) {
        console.error('Clementina:', err);
    } finally {
        clementinaState.loading = false;
    }
}

function clemActiveFuel() {
    return (clementinaState.fuel || []).filter(f => !f.cancelado_em)
        .slice().sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.criado_em).localeCompare(String(b.criado_em)));
}
function clemActiveMaintenance() {
    return (clementinaState.maintenance || []).filter(m => !m.cancelado_em);
}
function clemMedian(values) {
    if (!values.length) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
function clemForecast() {
    const cfg = clementinaState.config || {};
    const manual = clemNum(cfg.consumo_manual_km_l) || 40;
    const fuel = clemActiveFuel();
    const last = fuel.length ? fuel[fuel.length - 1] : null;

    // Consumo real aproximado: km rodados entre abastecimentos com km
    // dividido pelos litros colocados no abastecimento seguinte.
    let realKm = 0, realLiters = 0, realSamples = 0;
    for (let i = 1; i < fuel.length; i++) {
        const prevKm = clemNum(fuel[i - 1].km), km = clemNum(fuel[i].km), liters = clemNum(fuel[i].litros);
        if (prevKm !== null && km !== null && liters > 0 && km > prevKm) {
            realKm += km - prevKm;
            realLiters += liters;
            realSamples++;
        }
    }
    const realConsumption = realSamples >= 2 && realLiters > 0 ? realKm / realLiters : null;
    const consumption = realConsumption || manual;

    const intervals = [];
    for (let i = 1; i < fuel.length; i++) {
        const days = dayjs(fuel[i].data).diff(dayjs(fuel[i - 1].data), 'day');
        if (days > 0) intervals.push(days);
    }
    const frequencyDays = clemMedian(intervals);

    let kmPerDay = null;
    const withKm = fuel.filter(f => clemNum(f.km) !== null);
    if (withKm.length >= 2) {
        const first = withKm[0], latest = withKm[withKm.length - 1];
        const days = dayjs(latest.data).diff(dayjs(first.data), 'day');
        const kmDiff = clemNum(latest.km) - clemNum(first.km);
        if (days > 0 && kmDiff > 0) kmPerDay = kmDiff / days;
    }

    let autonomyKm = null, remainingLiters = null, daysLeft = null, nextFuelDate = null;
    if (last) {
        const lastLiters = clemNum(last.litros) || 0;
        const currentKm = clemNum(cfg.km_atual);
        const lastKm = clemNum(last.km);
        if (currentKm !== null && lastKm !== null && currentKm >= lastKm) {
            remainingLiters = Math.max(0, lastLiters - ((currentKm - lastKm) / consumption));
            autonomyKm = remainingLiters * consumption;
            if (kmPerDay) daysLeft = autonomyKm / kmPerDay;
        } else {
            autonomyKm = lastLiters * consumption;
            remainingLiters = lastLiters;
        }
        if (daysLeft !== null) nextFuelDate = dayjs().add(Math.max(0, Math.round(daysLeft)), 'day');
        else if (frequencyDays) nextFuelDate = dayjs(last.data).add(Math.round(frequencyDays), 'day');
    }

    const last30 = fuel.filter(f => dayjs(f.data).isAfter(dayjs().subtract(30, 'day')));
    const avgFuelValue = fuel.length ? fuel.reduce((acc, f) => acc + (clemNum(f.valor) || 0), 0) / fuel.length : null;
    let forecast30 = null;
    if (frequencyDays && avgFuelValue) forecast30 = avgFuelValue * (30 / frequencyDays);
    else if (last30.length) forecast30 = last30.reduce((acc, f) => acc + (clemNum(f.valor) || 0), 0);

    return {
        manual, realConsumption, realSamples, consumption, last, frequencyDays,
        kmPerDay, autonomyKm, remainingLiters, daysLeft, nextFuelDate,
        avgFuelValue, forecast30
    };
}

function clemAlertsData() {
    if (currentUserShowClementina !== true || !clementinaState.loaded) return [];
    const cfg = clementinaState.config || {};
    const alerts = [];
    const today = dayjs().startOf('day');
    const currentKm = clemNum(cfg.km_atual);
    const oilKm = clemNum(cfg.proxima_troca_oleo_km);
    if (oilKm !== null && currentKm !== null) {
        const left = oilKm - currentKm;
        if (left <= 300) alerts.push({ icon: 'fa-oil-can', color: left < 0 ? 'text-rose-600' : 'text-amber-600', tab: 'clementina',
            text: left < 0 ? `🏍️ <strong>Clementina</strong>: troca de óleo vencida há ${clemFmtKm(Math.abs(left))}` : `🏍️ <strong>Clementina</strong>: óleo em ${clemFmtKm(left)}` });
    }
    if (cfg.proxima_troca_oleo_data) {
        const days = dayjs(cfg.proxima_troca_oleo_data).startOf('day').diff(today, 'day');
        if (days <= 7) alerts.push({ icon: 'fa-oil-can', color: days < 0 ? 'text-rose-600' : 'text-amber-600', tab: 'clementina',
            text: days < 0 ? `🏍️ <strong>Clementina</strong>: óleo venceu há ${Math.abs(days)} dia(s)` : `🏍️ <strong>Clementina</strong>: óleo em ${days} dia(s)` });
    }
    if (cfg.proxima_limpeza) {
        const days = dayjs(cfg.proxima_limpeza).startOf('day').diff(today, 'day');
        if (days <= 2) alerts.push({ icon: 'fa-soap', color: days < 0 ? 'text-rose-600' : 'text-amber-600', tab: 'clementina',
            text: days < 0 ? `🏍️ <strong>Clementina</strong>: limpeza atrasada há ${Math.abs(days)} dia(s)` : `🏍️ <strong>Clementina</strong>: limpeza ${days === 0 ? 'hoje' : 'em ' + days + ' dia(s)'}` });
    }
    const pendingProblems = (clementinaState.problems || []).filter(p => p.status === 'pendente').length;
    if (pendingProblems) alerts.push({ icon: 'fa-screwdriver-wrench', color: 'text-amber-600', tab: 'clementina',
        text: `🏍️ <strong>Clementina</strong>: ${pendingProblems} problema(s) a corrigir` });
    const forecast = clemForecast();
    if (forecast.nextFuelDate) {
        const days = forecast.nextFuelDate.startOf('day').diff(today, 'day');
        if (days <= 2) alerts.push({ icon: 'fa-gas-pump', color: days < 0 ? 'text-rose-600' : 'text-amber-600', tab: 'clementina',
            text: days < 0 ? '🏍️ <strong>Clementina</strong>: gasolina pode ter acabado' : `🏍️ <strong>Clementina</strong>: abastecer ${days === 0 ? 'hoje' : 'em ' + days + ' dia(s)'}` });
    }
    return alerts;
}

function renderClemChecklists() {
    const cleaning = document.getElementById('clemCleaningChecklist');
    if (cleaning && !cleaning.dataset.ready) {
        cleaning.innerHTML = CLEM_CLEANING_ITEMS.map(([key, label]) => `
            <label class="clem-check"><input type="checkbox" value="${key}"> <span>${label}</span></label>`).join('');
        cleaning.dataset.ready = '1';
    }
    const inspection = document.getElementById('clemInspectionChecklist');
    if (inspection && !inspection.dataset.ready) {
        inspection.innerHTML = CLEM_INSPECTION_GROUPS.map(([group, items]) => `
            <div class="clem-check-group"><h4>${group}</h4>
                ${items.map(([key, label]) => `<label class="clem-check"><input type="checkbox" value="${key}"> <span>${label}</span></label>`).join('')}
            </div>`).join('');
        inspection.dataset.ready = '1';
    }
    const cleaningDate = document.getElementById('clemCleaningDate');
    if (cleaningDate && !cleaningDate.value) cleaningDate.value = clemToday();
    const inspectionDate = document.getElementById('clemInspectionDate');
    if (inspectionDate && !inspectionDate.value) inspectionDate.value = clemToday();
}

function clemChecklistValues(containerId) {
    const result = {};
    document.querySelectorAll(`#${containerId} input[type="checkbox"]`).forEach(input => {
        result[input.value] = input.checked;
    });
    return result;
}
function clemChecklistCount(checklist) {
    const values = Object.values(checklist || {});
    return { done: values.filter(Boolean).length, total: values.length };
}

function renderClementina() {
    renderClemChecklists();
    const balanceEl = document.getElementById('clemBalance');
    if (!balanceEl) return;
    const cfg = clementinaState.config || {};
    const balance = clemBalance();
    balanceEl.innerText = privacyBRL(balance);

    const price = clemNum(cfg.preco_litro);
    document.getElementById('clemFuelPriceLabel').innerText = price ? formatBRL(price) + '/L' : 'não cadastrado';
    const priceInput = document.getElementById('clemFuelPriceInput');
    if (document.activeElement !== priceInput) priceInput.value = price || '';

    const setIfIdle = (id, value) => {
        const el = document.getElementById(id);
        if (el && document.activeElement !== el) el.value = value === null || value === undefined ? '' : value;
    };
    setIfIdle('clemKmInput', cfg.km_atual);
    setIfIdle('clemManualConsumptionInput', cfg.consumo_manual_km_l || 40);
    setIfIdle('clemTankInput', cfg.capacidade_tanque_l);
    setIfIdle('clemCleaningIntervalInput', cfg.limpeza_intervalo_dias || 15);
    setIfIdle('clemOilKmInput', cfg.proxima_troca_oleo_km);
    setIfIdle('clemOilDateInput', cfg.proxima_troca_oleo_data);

    const forecast = clemForecast();
    const currentKm = clemNum(cfg.km_atual);
    const oilKm = clemNum(cfg.proxima_troca_oleo_km);
    const oilText = oilKm !== null
        ? (currentKm !== null ? `${clemFmtKm(Math.max(0, oilKm - currentKm))} restantes` : `em ${clemFmtKm(oilKm)}`)
        : (cfg.proxima_troca_oleo_data ? clemFmtDate(cfg.proxima_troca_oleo_data) : 'não cadastrada');
    const pendingProblems = (clementinaState.problems || []).filter(p => p.status === 'pendente').length;

    document.getElementById('clemKpis').innerHTML = [
        ['Km atual', currentKm !== null ? clemFmtKm(currentKm) : 'cadastrar', currentKm !== null ? 'painel da Clementina' : 'quando olhar, sem pressa'],
        ['Consumo usado', forecast.consumption.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km/L',
            forecast.realConsumption ? `real, ${forecast.realSamples} trecho(s)` : `manual, referência ${forecast.manual} km/L`],
        ['Próxima troca de óleo', oilText, cfg.proxima_troca_oleo_data ? clemFmtDate(cfg.proxima_troca_oleo_data) : 'km/data editáveis na base'],
        ['Problemas abertos', String(pendingProblems), pendingProblems ? 'checklist abaixo' : 'nada pendente 🎉']
    ].map(([label, value, sub]) => `
        <div class="clem-kpi"><span>${label}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(sub)}</small></div>`).join('');

    const alerts = clemAlertsData();
    document.getElementById('clemAlerts').innerHTML = alerts.length ? `
        <div class="clem-alert-box">${alerts.map(a => `<p><i class="fa-solid ${a.icon} ${a.color}"></i> ${a.text}</p>`).join('')}</div>` : '';

    const forecastEl = document.getElementById('clemForecast');
    if (!forecast.last) {
        forecastEl.innerHTML = casaEmpty('⛽', 'Sem abastecimento ainda', 'Cadastre o preço do litro, deposite na caixinha e registre o primeiro.');
    } else {
        const missing = forecast.forecast30 !== null ? Math.max(0, forecast.forecast30 - balance) : null;
        forecastEl.innerHTML = `
            <div class="clem-forecast-grid">
                <div><span>Último abastecimento</span><strong>${clemFmtDate(forecast.last.data)}</strong><small>${formatBRL(forecast.last.valor)} · ${clemFmtLiters(forecast.last.litros)}</small></div>
                <div><span>Frequência</span><strong>${forecast.frequencyDays ? 'a cada ' + Math.round(forecast.frequencyDays) + ' dia(s)' : 'aprendendo'}</strong><small>${forecast.kmPerDay ? forecast.kmPerDay.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km/dia' : 'registre km pra refinar'}</small></div>
                <div><span>Autonomia estimada</span><strong>${forecast.autonomyKm !== null ? clemFmtKm(forecast.autonomyKm) : '—'}</strong><small>${forecast.remainingLiters !== null ? clemFmtLiters(forecast.remainingLiters) + ' estimados' : ''}</small></div>
                <div><span>Próxima gasolina</span><strong>${forecast.nextFuelDate ? forecast.nextFuelDate.format('DD/MM/YYYY') : '—'}</strong><small>previsão, não promessa</small></div>
                <div><span>Gasto previsto / 30 dias</span><strong>${forecast.forecast30 !== null ? formatBRL(forecast.forecast30) : '—'}</strong><small>${missing !== null ? (missing > 0 ? 'faltam ' + formatBRL(missing) + ' na caixinha' : 'caixinha cobre 🎉') : ''}</small></div>
                <div><span>Custo por km</span><strong>${price ? formatBRL(price / forecast.consumption) : '—'}</strong><small>${price ? 'pelo preço cadastrado' : 'cadastre o preço do litro'}</small></div>
            </div>`;
    }

    const fuelDesc = (clementinaState.fuel || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
    document.getElementById('clemFuelList').innerHTML = fuelDesc.length ? fuelDesc.slice(0, 10).map(f => `
        <div class="clem-row ${f.cancelado_em ? 'is-cancelled' : ''}">
            <div><strong>${escapeHtml(f.descricao)}</strong><small>${clemFmtDate(f.data)}${f.km !== null && f.km !== undefined ? ' · ' + clemFmtKm(f.km) : ''} · ${formatBRL(f.preco_litro)}/L${f.cancelado_em ? ' · cancelado/estornado' : ''}</small></div>
            <div class="clem-row-side"><strong>− ${formatBRL(f.valor)}</strong><small>${clemFmtLiters(f.litros)}</small>
            ${f.cancelado_em ? '' : `<button type="button" title="Cancelar e estornar" onclick="cancelClemEntry('abastecimento','${f.id}')"><i class="fa-solid fa-rotate-left"></i></button>`}</div>
        </div>`).join('') : '<p class="clem-empty-line">Nenhum abastecimento registrado.</p>';

    const maint = (clementinaState.maintenance || []).slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
    document.getElementById('clemMaintenanceList').innerHTML = maint.length ? maint.slice(0, 10).map(m => `
        <div class="clem-row ${m.cancelado_em ? 'is-cancelled' : ''}">
            <div><strong>${escapeHtml(m.descricao)}</strong><small>${clemFmtDate(m.data)}${m.km !== null && m.km !== undefined ? ' · ' + clemFmtKm(m.km) : ''}${m.proxima_km ? ' · próxima ' + clemFmtKm(m.proxima_km) : ''}${m.proxima_data ? ' · próxima ' + clemFmtDate(m.proxima_data) : ''}${m.cancelado_em ? ' · cancelada/estornada' : ''}</small></div>
            <div class="clem-row-side"><strong>− ${formatBRL(m.valor)}</strong>
            ${m.cancelado_em ? '' : `<button type="button" title="Cancelar e estornar" onclick="cancelClemEntry('manutencao','${m.id}')"><i class="fa-solid fa-rotate-left"></i></button>`}</div>
        </div>`).join('') : '<p class="clem-empty-line">Nenhuma manutenção registrada.</p>';

    const problems = (clementinaState.problems || []).slice().sort((a, b) =>
        (a.status === b.status ? String(b.criado_em).localeCompare(String(a.criado_em)) : a.status === 'pendente' ? -1 : 1));
    document.getElementById('clemProblemList').innerHTML = problems.length ? problems.map(p => `
        <div class="clem-row ${p.status === 'resolvido' ? 'is-done' : ''}">
            <label class="clem-problem-check">
                <input type="checkbox" ${p.status === 'resolvido' ? 'checked' : ''} onchange="toggleClemProblem('${p.id}', this.checked)">
                <span><strong>${escapeHtml(p.titulo)}</strong>${p.detalhes ? `<small>${escapeHtml(p.detalhes)}</small>` : ''}<small>${p.status === 'resolvido' ? 'resolvido ' + clemFmtDate(p.resolvido_em) : 'pendente desde ' + clemFmtDate(p.criado_em)}</small></span>
            </label>
            <button type="button" class="clem-icon-btn" title="Excluir" onclick="deleteClemProblem('${p.id}')"><i class="fa-solid fa-trash-can"></i></button>
        </div>`).join('') : '<p class="clem-empty-line">Nenhum problema na lista. Clementina em dia 🎉</p>';

    document.getElementById('clemCleaningSub').innerText =
        `Última: ${clemFmtDate(cfg.ultima_limpeza)} · Próxima: ${clemFmtDate(cfg.proxima_limpeza)} · a cada ${cfg.limpeza_intervalo_dias || 15} dia(s)`;
    document.getElementById('clemCleaningList').innerHTML = (clementinaState.cleanings || []).length
        ? clementinaState.cleanings.slice(0, 6).map(c => {
            const count = clemChecklistCount(c.checklist);
            return `<div class="clem-row"><div><strong>Limpeza ${clemFmtDate(c.data)}</strong><small>${count.done}/${count.total} itens${c.observacoes ? ' · ' + escapeHtml(c.observacoes) : ''}</small></div><small>próxima ${clemFmtDate(c.proxima_data)}</small></div>`;
        }).join('')
        : '<p class="clem-empty-line">Nenhuma limpeza registrada.</p>';

    document.getElementById('clemInspectionList').innerHTML = (clementinaState.inspections || []).length
        ? clementinaState.inspections.slice(0, 6).map(v => {
            const count = clemChecklistCount(v.checklist);
            return `<div class="clem-row"><div><strong>Vistoria ${clemFmtDate(v.data)}</strong><small>${count.done}/${count.total} verificados${v.km !== null && v.km !== undefined ? ' · ' + clemFmtKm(v.km) : ''}${v.observacoes ? ' · ' + escapeHtml(v.observacoes) : ''}</small></div></div>`;
        }).join('')
        : '<p class="clem-empty-line">Nenhuma vistoria registrada.</p>';
}

async function clemRefresh(message) {
    await loadFromSupabase();
    if (message) showAlert('Clementina 🏍️', message, 'success');
}
function clemError(err) {
    console.error(err);
    showAlert('Clementina', (err && err.message) ? err.message : 'Não consegui salvar. Confira e tente de novo.', 'error');
}

async function saveClemFuelPrice(e) {
    e.preventDefault();
    const price = parseFloat(document.getElementById('clemFuelPriceInput').value);
    if (!price || price <= 0) { showAlert('Preço do litro', 'Informe um preço maior que zero.', 'warning'); return; }
    try {
        const { error } = await supabaseClient.from('clementina_config')
            .upsert({ owner_id: currentUserId, preco_litro: price, atualizado_em: new Date().toISOString() }, { onConflict: 'owner_id' });
        if (error) throw error;
        await clemRefresh('Preço do litro salvo: ' + formatBRL(price) + '/L.');
    } catch (err) { clemError(err); }
}

async function saveClemConfig(e) {
    e.preventDefault();
    const valueOrNull = id => {
        const raw = document.getElementById(id).value;
        return raw === '' ? null : parseFloat(raw);
    };
    const km = valueOrNull('clemKmInput');
    const payload = {
        owner_id: currentUserId,
        km_atual: km,
        km_atualizado_em: km !== null ? new Date().toISOString() : null,
        consumo_manual_km_l: parseFloat(document.getElementById('clemManualConsumptionInput').value) || 40,
        capacidade_tanque_l: valueOrNull('clemTankInput'),
        limpeza_intervalo_dias: parseInt(document.getElementById('clemCleaningIntervalInput').value, 10) || 15,
        proxima_troca_oleo_km: valueOrNull('clemOilKmInput'),
        proxima_troca_oleo_data: document.getElementById('clemOilDateInput').value || null,
        atualizado_em: new Date().toISOString()
    };
    try {
        const { error } = await supabaseClient.from('clementina_config')
            .upsert(payload, { onConflict: 'owner_id' });
        if (error) throw error;
        await clemRefresh('Base da Clementina salva.');
    } catch (err) { clemError(err); }
}

function openClemModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeClemModal(id) { document.getElementById(id).classList.add('hidden'); }
function openClemDepositModal() {
    document.getElementById('clemDepositAmount').value = '';
    document.getElementById('clemDepositDesc').value = '';
    clemClearRequest('deposito');
    openClemModal('clemDepositModal');
}
async function submitClemDeposit(e) {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('clemDepositAmount').value);
    const desc = document.getElementById('clemDepositDesc').value.trim();
    try {
        const { data, error } = await supabaseClient.rpc('clementina_depositar', {
            p_valor: amount, p_descricao: desc || null, p_client_request_id: clemRequestId('deposito')
        });
        if (error) throw error;
        clemClearRequest('deposito');
        closeClemModal('clemDepositModal');
        await clemRefresh(data && data.duplicado ? 'Esse depósito já estava registrado.' : 'Depósito entrou na caixinha.');
    } catch (err) { clemError(err); }
}

function openClemFuelModal() {
    const cfg = clementinaState.config || {};
    const price = clemNum(cfg.preco_litro);
    document.getElementById('clemFuelDate').value = clemToday();
    document.getElementById('clemFuelKm').value = cfg.km_atual || '';
    document.getElementById('clemFuelAmount').value = '';
    document.getElementById('clemFuelDesc').value = '';
    document.getElementById('clemFuelPriceHint').innerText = price
        ? 'Preço cadastrado: ' + formatBRL(price) + '/L · saldo ' + formatBRL(clemBalance())
        : 'Cadastre o preço do litro na caixa separada antes.';
    clemClearRequest('abastecimento');
    updateClemFuelPreview();
    openClemModal('clemFuelModal');
}
function updateClemFuelPreview() {
    const el = document.getElementById('clemFuelPreview');
    const submit = document.getElementById('clemFuelSubmit');
    if (!el) return;
    const cfg = clementinaState.config || {};
    const price = clemNum(cfg.preco_litro);
    const amount = parseFloat(document.getElementById('clemFuelAmount').value) || 0;
    const balance = clemBalance();
    if (!price) {
        el.innerHTML = '⚠️ Sem preço do litro cadastrado, não dá pra calcular os litros.';
        el.classList.add('is-warning');
        if (submit) submit.disabled = true;
        return;
    }
    const liters = amount > 0 ? amount / price : 0;
    const insufficient = amount > balance;
    el.classList.toggle('is-warning', insufficient);
    el.innerHTML = amount > 0
        ? `<strong>${clemFmtLiters(liters)}</strong> entram · autonomia estimada <strong>${clemFmtKm(liters * clemForecast().consumption)}</strong><br>` +
          (insufficient
              ? `⚠️ Saldo insuficiente: caixinha tem ${formatBRL(balance)}. Deposite antes — ela não fica negativa.`
              : `Saldo depois: <strong>${formatBRL(balance - amount)}</strong>`)
        : 'Digite o valor total pra ver os litros.';
    if (submit) submit.disabled = insufficient;
}
async function submitClemFuel(e) {
    e.preventDefault();
    try {
        const { data, error } = await supabaseClient.rpc('clementina_registrar_abastecimento', {
            p_data: document.getElementById('clemFuelDate').value || clemToday(),
            p_valor: parseFloat(document.getElementById('clemFuelAmount').value),
            p_km: document.getElementById('clemFuelKm').value === '' ? null : parseFloat(document.getElementById('clemFuelKm').value),
            p_descricao: document.getElementById('clemFuelDesc').value.trim() || null,
            p_client_request_id: clemRequestId('abastecimento')
        });
        if (error) throw error;
        clemClearRequest('abastecimento');
        closeClemModal('clemFuelModal');
        await clemRefresh(data && data.duplicado ? 'Esse abastecimento já estava registrado.' :
            'Abastecimento registrado: ' + clemFmtLiters(data.litros) + ' saíram da caixinha.');
    } catch (err) { clemError(err); }
}

function openClemMaintenanceModal() {
    const cfg = clementinaState.config || {};
    document.getElementById('clemMaintenanceDate').value = clemToday();
    document.getElementById('clemMaintenanceKm').value = cfg.km_atual || '';
    document.getElementById('clemMaintenanceDesc').value = '';
    document.getElementById('clemMaintenanceAmount').value = '';
    document.getElementById('clemMaintenanceNextKm').value = '';
    document.getElementById('clemMaintenanceNextDate').value = '';
    clemClearRequest('manutencao');
    updateClemMaintenancePreview();
    openClemModal('clemMaintenanceModal');
}
function updateClemMaintenancePreview() {
    const el = document.getElementById('clemMaintenancePreview');
    const submit = document.getElementById('clemMaintenanceSubmit');
    if (!el) return;
    const amount = parseFloat(document.getElementById('clemMaintenanceAmount').value) || 0;
    const balance = clemBalance();
    const insufficient = amount > balance;
    el.classList.toggle('is-warning', insufficient);
    el.innerHTML = amount > 0
        ? (insufficient
            ? `⚠️ Saldo insuficiente: caixinha tem ${formatBRL(balance)}. Deposite antes — ela não fica negativa.`
            : `Saldo depois: <strong>${formatBRL(balance - amount)}</strong>`)
        : `Saldo da caixinha: <strong>${formatBRL(balance)}</strong>`;
    if (submit) submit.disabled = insufficient;
}
async function submitClemMaintenance(e) {
    e.preventDefault();
    const numOrNull = id => document.getElementById(id).value === '' ? null : parseFloat(document.getElementById(id).value);
    try {
        const { data, error } = await supabaseClient.rpc('clementina_registrar_manutencao', {
            p_data: document.getElementById('clemMaintenanceDate').value || clemToday(),
            p_descricao: document.getElementById('clemMaintenanceDesc').value.trim(),
            p_valor: parseFloat(document.getElementById('clemMaintenanceAmount').value),
            p_km: numOrNull('clemMaintenanceKm'),
            p_proxima_km: numOrNull('clemMaintenanceNextKm'),
            p_proxima_data: document.getElementById('clemMaintenanceNextDate').value || null,
            p_client_request_id: clemRequestId('manutencao')
        });
        if (error) throw error;
        clemClearRequest('manutencao');
        closeClemModal('clemMaintenanceModal');
        await clemRefresh(data && data.duplicado ? 'Essa manutenção já estava registrada.' : 'Manutenção registrada e paga pela caixinha.');
    } catch (err) { clemError(err); }
}

async function cancelClemEntry(type, id) {
    const result = await Swal.fire({
        title: 'Cancelar e estornar?',
        text: 'O valor volta pra caixinha e o estorno fica no histórico.',
        icon: 'question', showCancelButton: true,
        confirmButtonText: 'Estornar', cancelButtonText: 'Voltar',
        confirmButtonColor: '#ea580c'
    });
    if (!result.isConfirmed) return;
    try {
        const { data, error } = await supabaseClient.rpc('clementina_cancelar_lancamento', {
            p_tipo: type, p_id: id, p_client_request_id: clemRequestId('estorno-' + id)
        });
        if (error) throw error;
        clemClearRequest('estorno-' + id);
        await clemRefresh(data && data.duplicado ? 'Esse lançamento já estava estornado.' : 'Valor estornado pra caixinha.');
    } catch (err) { clemError(err); }
}

async function saveClemProblem(e) {
    e.preventDefault();
    const title = document.getElementById('clemProblemTitle').value.trim();
    const details = document.getElementById('clemProblemDetails').value.trim();
    try {
        const { error } = await supabaseClient.from('clementina_problemas')
            .insert([{ owner_id: currentUserId, titulo: title, detalhes: details || null }]);
        if (error) throw error;
        document.getElementById('clemProblemTitle').value = '';
        document.getElementById('clemProblemDetails').value = '';
        await clemRefresh('Problema entrou no checklist.');
    } catch (err) { clemError(err); }
}
async function toggleClemProblem(id, resolved) {
    try {
        const { error } = await supabaseClient.from('clementina_problemas')
            .update({
                status: resolved ? 'resolvido' : 'pendente',
                resolvido_em: resolved ? new Date().toISOString() : null,
                atualizado_em: new Date().toISOString()
            }).eq('id', id);
        if (error) throw error;
        await clemRefresh(resolved ? 'Problema resolvido 🎉' : 'Problema voltou pra lista.');
    } catch (err) { clemError(err); renderClementina(); }
}
async function deleteClemProblem(id) {
    const result = await Swal.fire({
        title: 'Excluir do checklist?', icon: 'warning', showCancelButton: true,
        confirmButtonText: 'Excluir', cancelButtonText: 'Voltar', confirmButtonColor: '#e11d48'
    });
    if (!result.isConfirmed) return;
    try {
        const { error } = await supabaseClient.from('clementina_problemas').delete().eq('id', id);
        if (error) throw error;
        await clemRefresh('Item excluído.');
    } catch (err) { clemError(err); }
}

async function saveClemCleaning(e) {
    e.preventDefault();
    const date = document.getElementById('clemCleaningDate').value || clemToday();
    const interval = (clementinaState.config && clementinaState.config.limpeza_intervalo_dias) || 15;
    const next = dayjs(date).add(interval, 'day').format('YYYY-MM-DD');
    try {
        const { error } = await supabaseClient.from('clementina_limpezas').insert([{
            owner_id: currentUserId,
            data: date,
            checklist: clemChecklistValues('clemCleaningChecklist'),
            observacoes: document.getElementById('clemCleaningNotes').value.trim() || null,
            proxima_data: next
        }]);
        if (error) throw error;
        const { error: cfgError } = await supabaseClient.from('clementina_config')
            .upsert({ owner_id: currentUserId, ultima_limpeza: date, proxima_limpeza: next, atualizado_em: new Date().toISOString() }, { onConflict: 'owner_id' });
        if (cfgError) throw cfgError;
        document.querySelectorAll('#clemCleaningChecklist input').forEach(i => { i.checked = false; });
        document.getElementById('clemCleaningNotes').value = '';
        await clemRefresh('Limpeza registrada. Próxima em ' + clemFmtDate(next) + '.');
    } catch (err) { clemError(err); }
}

async function saveClemInspection(e) {
    e.preventDefault();
    const kmRaw = document.getElementById('clemInspectionKm').value;
    try {
        const { error } = await supabaseClient.from('clementina_vistorias').insert([{
            owner_id: currentUserId,
            data: document.getElementById('clemInspectionDate').value || clemToday(),
            km: kmRaw === '' ? null : parseFloat(kmRaw),
            checklist: clemChecklistValues('clemInspectionChecklist'),
            observacoes: document.getElementById('clemInspectionNotes').value.trim() || null
        }]);
        if (error) throw error;
        if (kmRaw !== '') {
            await supabaseClient.from('clementina_config')
                .upsert({ owner_id: currentUserId, km_atual: parseFloat(kmRaw), km_atualizado_em: new Date().toISOString(), atualizado_em: new Date().toISOString() }, { onConflict: 'owner_id' });
        }
        document.querySelectorAll('#clemInspectionChecklist input').forEach(i => { i.checked = false; });
        document.getElementById('clemInspectionNotes').value = '';
        await clemRefresh('Vistoria registrada 🔎');
    } catch (err) { clemError(err); }
}
