/* =======================================================
   FOOD CYCLE — SPA Script
   Dados mockados + renderização dinâmica por seção
   ======================================================= */

// -------------------------------------------------------
// DADOS MOCKADOS
// -------------------------------------------------------

const clientes = [
  { id: 1, nome: "Restaurante Sabor Divino", endereco: "Rua das Flores, 123", responsavel: "Carlos Pereira", plano: "Básico",  status: "Ativo"   },
  { id: 2, nome: "Cantina da Nona",          endereco: "Av. Principal, 456",   responsavel: "Maria Rossi",    plano: "Premium", status: "Ativo"   },
  { id: 3, nome: "Bistrô Aconchego",         endereco: "Praça Central, 789",   responsavel: "Ana Costa",      plano: "Básico",  status: "Inativo" }
];

const coletas = [
  { id: 101, clienteId: 1, data: "2024-08-05", motorista: "João Silva",  pesoKg: 150, status: "Concluída" },
  { id: 102, clienteId: 2, data: "2024-08-06", motorista: "Pedro Alves", pesoKg: 200, status: "Agendada"  },
  { id: 103, clienteId: 1, data: "2024-08-07", motorista: "João Silva",  pesoKg: 0,   status: "Pendente"  }
];

const lotesCompostagem = [
  { id: "LOTE-A01", dataInicio: "2024-07-01", status: "Pronto",      temperatura: 25, umidade: 45, previsaoFim: "2024-07-31" },
  { id: "LOTE-B02", dataInicio: "2024-07-15", status: "Em processo", temperatura: 65, umidade: 60, previsaoFim: "2024-08-15" },
  { id: "LOTE-C03", dataInicio: "2024-08-01", status: "Em processo", temperatura: 58, umidade: 62, previsaoFim: "2024-08-31" }
];

const vendas = [
  { id: 1, cliente: "Fazenda Sol Nascente", produto: "Adubo Orgânico Premium", quantidadeSacos: 50, valor: 1250.00, data: "2024-08-02" },
  { id: 2, cliente: "Horta Comunitária",    produto: "Adubo Orgânico Premium", quantidadeSacos: 20, valor:  500.00, data: "2024-08-03" }
];

// -------------------------------------------------------
// HELPERS
// -------------------------------------------------------

/**
 * Retorna o nome do cliente a partir do clienteId.
 */
function getNomeCliente(clienteId) {
  const cliente = clientes.find(c => c.id === clienteId);
  return cliente ? cliente.nome : "—";
}

/**
 * Formata uma data ISO (YYYY-MM-DD) para dd/mm/aaaa.
 */
function formatarData(dataISO) {
  if (!dataISO) return "—";
  const [ano, mes, dia] = dataISO.split("-");
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata um valor numérico como moeda brasileira (R$).
 */
function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/**
 * Gera a classe CSS do badge de acordo com o status/texto.
 */
function badgeClass(texto) {
  const map = {
    "Ativo":       "badge-ativo",
    "Inativo":     "badge-inativo",
    "Concluída":   "badge-concluida",
    "Agendada":    "badge-agendada",
    "Pendente":    "badge-pendente",
    "Pronto":      "badge-pronto",
    "Em processo": "badge-processo",
    "Básico":      "badge-basico",
    "Premium":     "badge-premium"
  };
  return map[texto] || "badge-pendente";
}

/**
 * Gera o HTML de um badge de status.
 */
function badge(texto) {
  return `<span class="badge ${badgeClass(texto)}">${texto}</span>`;
}

// -------------------------------------------------------
// GRÁFICOS (Canvas 2D — sem dependências externas)
// -------------------------------------------------------

/**
 * Desenha um gráfico de rosca (donut) no <canvas> indicado.
 * Popula automaticamente o elemento #legend-{canvasId} com a legenda HTML.
 */
function drawDonutChart(canvasId, data, colors, labels) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx    = canvas.getContext("2d");
  const cx     = canvas.width  / 2;
  const cy     = canvas.height / 2;
  const radius = Math.min(cx, cy) - 12;
  const hole   = radius * 0.56;
  const total  = data.reduce((a, b) => a + b, 0) || 1;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let angle = -Math.PI / 2;
  data.forEach((val, i) => {
    if (val === 0) return;
    const sweep = (val / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth   = 2.5;
    ctx.stroke();
    angle += sweep;
  });

  // Hole
  ctx.beginPath();
  ctx.arc(cx, cy, hole, 0, 2 * Math.PI);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Center text
  ctx.fillStyle    = "#1a2e25";
  ctx.font         = "bold 26px Segoe UI, sans-serif";
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(total, cx, cy - 10);
  ctx.fillStyle = "#718f82";
  ctx.font      = "12px Segoe UI, sans-serif";
  ctx.fillText("coletas", cx, cy + 13);

  // Legend
  const legendEl = document.getElementById("legend-" + canvasId);
  if (legendEl) {
    legendEl.innerHTML = labels.map((label, i) => {
      const pct = Math.round((data[i] / total) * 100);
      return `
        <div class="legend-item">
          <span class="legend-dot" style="background:${colors[i]}"></span>
          <span>${label}</span>
          <span class="legend-value">${data[i]} (${pct}%)</span>
        </div>`;
    }).join("");
  }
}

/**
 * Desenha um gráfico de barras verticais no <canvas> indicado.
 * O canvas é redimensionado para preencher seu container.
 */
function drawBarChart(canvasId, data, barLabels, colors, valueLabels) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  // Ajusta largura ao container
  canvas.width = Math.floor(canvas.parentElement.getBoundingClientRect().width) || 400;

  const ctx  = canvas.getContext("2d");
  const pad  = { top: 30, right: 24, bottom: 52, left: 58 };
  const cW   = canvas.width  - pad.left - pad.right;
  const cH   = canvas.height - pad.top  - pad.bottom;
  const maxV = Math.max(...data, 1);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grid lines + Y labels
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const y   = pad.top + cH - (i / steps) * cH;
    const val = Math.round((i / steps) * maxV);
    ctx.beginPath();
    ctx.strokeStyle = "#e5ede8";
    ctx.lineWidth   = 1;
    ctx.setLineDash([4, 4]);
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + cW, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle    = "#718f82";
    ctx.font         = "11px Segoe UI, sans-serif";
    ctx.textAlign    = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(val, pad.left - 7, y);
  }

  // X baseline
  ctx.beginPath();
  ctx.strokeStyle = "#c8ddd0";
  ctx.lineWidth   = 1.5;
  ctx.moveTo(pad.left,      pad.top + cH);
  ctx.lineTo(pad.left + cW, pad.top + cH);
  ctx.stroke();

  // Bars
  const slot     = cW / data.length;
  const barW     = Math.min(slot * 0.52, 72);
  const colorArr = Array.isArray(colors) ? colors : [colors];

  data.forEach((val, i) => {
    const barH = (val / maxV) * cH;
    const x    = pad.left + i * slot + (slot - barW) / 2;
    const y    = pad.top  + cH - barH;
    const r    = Math.min(5, barW / 4);

    // Rounded-top bar
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + barW - r, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
    ctx.lineTo(x + barW, pad.top + cH);
    ctx.lineTo(x,        pad.top + cH);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = colorArr[i % colorArr.length];
    ctx.fill();

    // Value label on top of bar
    ctx.fillStyle    = "#1a2e25";
    ctx.font         = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign    = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(valueLabels ? valueLabels[i] : val, x + barW / 2, y - 4);

    // X-axis label (split long names to two lines)
    ctx.fillStyle    = "#4a6358";
    ctx.font         = "11px Segoe UI, sans-serif";
    ctx.textBaseline = "top";
    const lbl   = barLabels[i] || "";
    const words = lbl.split(" ");
    const yLbl  = pad.top + cH + 8;
    if (words.length <= 2) {
      ctx.fillText(lbl, x + barW / 2, yLbl);
    } else {
      const mid = Math.ceil(words.length / 2);
      ctx.fillText(words.slice(0, mid).join(" "), x + barW / 2, yLbl);
      ctx.fillText(words.slice(mid).join(" "),    x + barW / 2, yLbl + 14);
    }
  });
}

/**
 * Inicializa todos os gráficos do Dashboard após inserção no DOM.
 */
function initDashboardCharts() {
  // Donut — Status das Coletas
  drawDonutChart(
    "chart-status-coletas",
    [
      coletas.filter(c => c.status === "Concluída").length,
      coletas.filter(c => c.status === "Agendada").length,
      coletas.filter(c => c.status === "Pendente").length
    ],
    ["#1565c0", "#f57f17", "#6d4c41"],
    ["Concluída", "Agendada", "Pendente"]
  );

  // Barras — Resíduos por Cliente (kg totalizados por cliente)
  const kgData = clientes.map(cl =>
    coletas
      .filter(c => c.clienteId === cl.id && c.pesoKg > 0)
      .reduce((acc, c) => acc + c.pesoKg, 0)
  );
  drawBarChart(
    "chart-kg-cliente",
    kgData,
    clientes.map(c => c.nome.split(" ").slice(0, 2).join(" ")),
    ["#40916c", "#52b788", "#74c69d"],
    kgData.map(v => v > 0 ? v + " kg" : "0 kg")
  );

  // Barras — Receita por Venda (R$)
  drawBarChart(
    "chart-receita-vendas",
    vendas.map(v => v.valor),
    vendas.map(v => v.cliente.split(" ").slice(0, 2).join(" ")),
    ["#1b4332", "#2d6a4f"],
    vendas.map(v => formatarMoeda(v.valor))
  );
}

// -------------------------------------------------------
// SEÇÃO: DASHBOARD
// -------------------------------------------------------

function renderDashboard() {
  const totalAtivos    = clientes.filter(c => c.status === "Ativo").length;
  const totalResiduos  = coletas.filter(c => c.status === "Concluída").reduce((acc, c) => acc + c.pesoKg, 0);
  const lotesAndamento = lotesCompostagem.filter(l => l.status === "Em processo").length;
  const receitaTotal   = vendas.reduce((acc, v) => acc + v.valor, 0);

  const proxColetas = coletas
    .filter(c => c.status === "Agendada" || c.status === "Pendente")
    .slice(0, 3);

  const proximasHTML = proxColetas.length > 0
    ? proxColetas.map(c => `
        <div class="collection-item">
          <div class="collection-item-left">
            <span class="collection-item-client">${getNomeCliente(c.clienteId)}</span>
            <span class="collection-item-details">Motorista: ${c.motorista} &nbsp;|&nbsp; ID #${c.id}</span>
          </div>
          <div class="collection-item-right">
            <span class="collection-item-date">${formatarData(c.data)}</span>
            ${badge(c.status)}
          </div>
        </div>
      `).join("")
    : `<div class="empty-state">
         <div class="empty-state-icon">&#128666;</div>
         <p class="empty-state-text">Nenhuma coleta agendada.</p>
       </div>`;

  return `
    <div class="page-header">
      <h2 class="page-title"><span class="page-title-icon">&#9783;</span> Dashboard</h2>
      <p class="page-subtitle">Visão geral das operações — dados atualizados em tempo real.</p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon-wrap green">&#128101;</div>
        <div class="kpi-body">
          <div class="kpi-label">Clientes Ativos</div>
          <div class="kpi-value">${totalAtivos}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-wrap teal">&#9878;</div>
        <div class="kpi-body">
          <div class="kpi-label">Resíduos Coletados</div>
          <div class="kpi-value">${totalResiduos}<span class="kpi-unit">kg</span></div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-wrap green">&#127807;</div>
        <div class="kpi-body">
          <div class="kpi-label">Lotes em Andamento</div>
          <div class="kpi-value">${lotesAndamento}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon-wrap brown">&#128179;</div>
        <div class="kpi-body">
          <div class="kpi-label">Receita de Vendas</div>
          <div class="kpi-value" style="font-size:20px">${formatarMoeda(receitaTotal)}</div>
        </div>
      </div>
    </div>

    <div class="charts-grid">

      <div class="chart-card">
        <h3 class="chart-title">&#128202; Status das Coletas</h3>
        <div class="chart-canvas-wrap">
          <canvas id="chart-status-coletas" width="200" height="200"></canvas>
        </div>
        <div class="chart-legend" id="legend-chart-status-coletas"></div>
      </div>

      <div class="chart-card">
        <h3 class="chart-title">&#9878; Resíduos por Cliente (kg)</h3>
        <div class="chart-canvas-wrap">
          <canvas id="chart-kg-cliente" height="200"></canvas>
        </div>
      </div>

      <div class="chart-card chart-full">
        <h3 class="chart-title">&#128179; Receita por Venda (R$)</h3>
        <div class="chart-canvas-wrap">
          <canvas id="chart-receita-vendas" height="200"></canvas>
        </div>
      </div>

    </div>

    <div class="section-card">
      <h3 class="section-card-title">&#128197; Próximas Coletas Agendadas</h3>
      <div class="collection-list">
        ${proximasHTML}
      </div>
    </div>
  `;
}

// -------------------------------------------------------
// SEÇÃO: GESTÃO DE COLETAS
// -------------------------------------------------------

function renderColetas() {
  const linhas = coletas.map(c => `
    <tr>
      <td>#${c.id}</td>
      <td>${getNomeCliente(c.clienteId)}</td>
      <td>${formatarData(c.data)}</td>
      <td>${c.motorista}</td>
      <td>${c.pesoKg > 0 ? c.pesoKg + " kg" : "—"}</td>
      <td>${badge(c.status)}</td>
    </tr>
  `).join("");

  return `
    <div class="page-header">
      <h2 class="page-title"><span class="page-title-icon">&#128667;</span> Gestão de Coletas</h2>
      <p class="page-subtitle">Acompanhe todas as coletas de resíduos orgânicos agendadas e realizadas.</p>
    </div>

    <div class="section-card">
      <h3 class="section-card-title">&#128203; Todas as Coletas</h3>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID da Coleta</th>
              <th>Cliente</th>
              <th>Data</th>
              <th>Motorista</th>
              <th>Peso</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${linhas}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// -------------------------------------------------------
// SEÇÃO: PROCESSO DE COMPOSTAGEM
// -------------------------------------------------------

function renderCompostagem() {
  const cards = lotesCompostagem.map(lote => {
    const statusClass = lote.status === "Pronto" ? "status-pronto" : "status-processo";

    return `
      <div class="lote-card ${statusClass}">
        <div class="lote-card-header">
          <span class="lote-id">${lote.id}</span>
          ${badge(lote.status)}
        </div>

        <div class="lote-info-grid">
          <div class="lote-info-item">
            <div class="lote-info-label">Temperatura</div>
            <div class="lote-info-value">${lote.temperatura}<span class="lote-info-unit">°C</span></div>
          </div>
          <div class="lote-info-item">
            <div class="lote-info-label">Umidade</div>
            <div class="lote-info-value">${lote.umidade}<span class="lote-info-unit">%</span></div>
          </div>
        </div>

        <div class="lote-dates">
          <div class="lote-date-row">
            <span>Início</span>
            <span>${formatarData(lote.dataInicio)}</span>
          </div>
          <div class="lote-date-row">
            <span>Previsão de Término</span>
            <span>${formatarData(lote.previsaoFim)}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="page-header">
      <h2 class="page-title"><span class="page-title-icon">&#127807;</span> Processo de Compostagem</h2>
      <p class="page-subtitle">Monitore temperatura, umidade e estágio de cada lote de compostagem.</p>
    </div>

    <div class="lotes-grid">
      ${cards}
    </div>
  `;
}

// -------------------------------------------------------
// SEÇÃO: VENDAS DE ADUBO
// -------------------------------------------------------

function renderVendas() {
  const linhas = vendas.map(v => `
    <tr>
      <td>${v.cliente}</td>
      <td>${v.produto}</td>
      <td>${v.quantidadeSacos} sacos</td>
      <td class="currency">${formatarMoeda(v.valor)}</td>
      <td>${formatarData(v.data)}</td>
    </tr>
  `).join("");

  const totalVendas = vendas.reduce((acc, v) => acc + v.valor, 0);

  return `
    <div class="page-header">
      <h2 class="page-title"><span class="page-title-icon">&#128179;</span> Vendas de Adubo</h2>
      <p class="page-subtitle">Histórico de vendas de adubo orgânico para agricultores e produtores.</p>
    </div>

    <div class="section-card">
      <h3 class="section-card-title">&#128203; Histórico de Vendas</h3>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Produto</th>
              <th>Quantidade</th>
              <th>Valor (R$)</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            ${linhas}
          </tbody>
          <tfoot>
            <tr style="background:#f0f4f0; border-top: 2px solid #b7e4c7;">
              <td colspan="3" style="padding:12px 16px; font-weight:700; color:#2d6a4f; font-size:13px; text-transform:uppercase; letter-spacing:.5px;">Total de Receita</td>
              <td style="padding:12px 16px; font-weight:700; font-size:15px;" class="currency">${formatarMoeda(totalVendas)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}

// -------------------------------------------------------
// NAVEGAÇÃO — SPA
// -------------------------------------------------------

const renderMap = {
  dashboard:   renderDashboard,
  coletas:     renderColetas,
  compostagem: renderCompostagem,
  vendas:      renderVendas
};

function navigateTo(sectionId) {
  // Atualiza link ativo na barra lateral
  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.section === sectionId);
  });

  // Renderiza o conteúdo da seção
  const mainEl = document.getElementById("main-content");
  const renderFn = renderMap[sectionId];

  if (renderFn) {
    mainEl.innerHTML = renderFn();
    mainEl.scrollTop = 0;
    if (sectionId === "dashboard") {
      initDashboardCharts();
    }
  }
}

// -------------------------------------------------------
// INICIALIZAÇÃO
// -------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  // Vincula cliques na navegação lateral
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(link.dataset.section);
    });
  });

  // Renderiza o Dashboard como tela inicial
  navigateTo("dashboard");
});
