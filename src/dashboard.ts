import Chart from "chart.js/auto";
import type { Inventory } from "./types/inventory";
import type { PredictionResult } from "./types/prediction";
import type { evaluateModel } from "./ml/evaluate";
import { getPeriod, parsePeriod } from "./ml/preprocess";
import { replenishment } from "./ml/replenishment";

const details = document.getElementById("product-details")!;
const evaluation = document.getElementById("evaluation")!;
const months = document.querySelector<HTMLSelectElement>("#months")!;
const stock = document.querySelector<HTMLInputElement>("#show-stock")!;
const margin = document.querySelector<HTMLInputElement>("#margin")!;
const status = document.getElementById("stock-status")!;
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const options = {
    maintainAspectRatio: false,
    animation: false,
    scales: { y: { beginAtZero: true, title: { display: true, text: "Unidades" } } },
    interaction: { mode: "index", intersect: false }
} as const;

function periodLabel({ mes, ano }: { mes: number; ano: number }) {
    return String(mes).padStart(2, "0") + "/" + ano;
}

export function clearDetails() {
    Chart.getChart("forecast-chart")?.destroy();
    details.hidden = true;
    months.onchange = stock.onchange = margin.oninput = null;
}

export function showDetails(prediction: PredictionResult, dataset: Inventory[]) {
    const { codproduto, estoqueAtual, vendasPrevistas } = prediction;
    const sales = new Map(dataset
        .filter(item => item.codproduto === codproduto)
        .map(item => [getPeriod(item.ano, item.mes), item.vendas]));
    const next = getPeriod(prediction.ano, prediction.mes);

    function draw() {
        Chart.getChart("forecast-chart")?.destroy();
        const count = Number(months.value);
        const periods = Array.from({ length: count + 1 }, (_, i) => next - count + i);
        const actual = periods.map(period => sales.get(period) ?? null);
        const forecast = actual.map((value, i) =>
            i === count ? vendasPrevistas : i === count - 1 ? value : null
        );
        new Chart("forecast-chart", {
            type: "line",
            options,
            data: {
                labels: periods.map(period => periodLabel(parsePeriod(period))),
                datasets: [
                    { label: "Vendas reais", data: actual, borderColor: "#2563eb", backgroundColor: "#2563eb" },
                    { label: "Previsão", data: forecast, borderColor: "#059669", backgroundColor: "#059669", borderDash: [6, 4] },
                    ...(stock.checked ? [{
                        label: "Estoque atual", data: periods.map(() => estoqueAtual),
                        borderColor: "#d97706", borderWidth: 2, pointRadius: 0
                    }] : [])
                ]
            }
        });
    }

    function updateOrder() {
        const order = replenishment(estoqueAtual, vendasPrevistas, margin.valueAsNumber);
        const valid = margin.validity.valid && Number.isFinite(order.purchase);
        document.getElementById("coverage")!.textContent = order.days === null
            ? "Sem demanda" : order.days + (order.days === 1 ? " dia" : " dias");
        document.getElementById("reserve")!.textContent = valid ? number.format(order.reserve) + " un." : "—";
        document.getElementById("purchase")!.textContent = valid ? number.format(order.purchase) + " un." : "—";
        status.dataset.level = valid ? order.level : "warning";
        status.textContent = valid ? {
            low: "Risco de ruptura",
            warning: "Atenção · estoque abaixo da margem de segurança",
            ok: "Estoque suficiente"
        }[order.level] : "Informe uma margem válida de 0% ou mais.";
    }

    details.hidden = false;
    months.onchange = stock.onchange = draw;
    margin.oninput = updateOrder;
    draw();
    updateOrder();
}

export function clearEvaluation() {
    Chart.getChart("test-chart")?.destroy();
    evaluation.hidden = true;
}

export function showEvaluation(
    { metrics, results }: Awaited<ReturnType<typeof evaluateModel>>,
    period: ReturnType<typeof parsePeriod>,
    dataset: Inventory[]
) {
    const names = new Map(dataset.map(item => [item.codproduto, item.descricao]));
    document.getElementById("test-period")!.textContent =
        `Teste em ${periodLabel(period)} · Produtos avaliados: ${results.length}. Este mês ficou fora do treino e da validação.`;
    document.getElementById("mae")!.textContent = number.format(metrics.mae) + " un.";
    document.getElementById("rmse")!.textContent = number.format(metrics.rmse) + " un.";
    document.getElementById("wape")!.textContent = metrics.wape === null
        ? "Sem vendas" : number.format(metrics.wape) + "%";

    evaluation.hidden = false;
    const plot = evaluation.querySelector<HTMLElement>(".plot")!;
    plot.style.minWidth = results.length * 110 + "px";
    new Chart("test-chart", {
        type: "bar",
        options,
        data: {
            labels: results.map(r => r.codproduto + " · " + names.get(r.codproduto)),
            datasets: [
                { label: "Vendas reais", data: results.map(r => r.real), backgroundColor: "#2563eb" },
                { label: "Previsão", data: results.map(r => r.previsto), backgroundColor: "#059669" }
            ]
        }
    });
}
