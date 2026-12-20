import { evaluateModel } from "./ml/evaluate";
import { showEvaluation, clearEvaluation, showDetails, clearDetails } from "./dashboard";
import Chart from "chart.js/auto";
import { trainModel } from "./ml/train";
import { predictProduct } from "./ml/predict";
import type { TrainingResult } from "./types/training";
import "./style.css";

import type { Inventory } from "./types/inventory";

import {
    loadDataset,
    loadCustomDataset,
    getPeriod,
    createSamples,
    splitDataset
} from "./ml/preprocess";

let dataset: Inventory[] = [];

// Elementos da interface
const fileInput = document.querySelector<HTMLInputElement>(
    "#dataset-file"
)!;

const defaultButton = document.querySelector<HTMLButtonElement>(
    "#default-dataset"
)!;

const trainButton = document.querySelector<HTMLButtonElement>(
    "#train-button"
)!;

const status = document.querySelector<HTMLElement>(
    "#dataset-status"
)!;

// Atualizar conteúdo de um elemento
function setText(id: string, value: string | number) {
    document.getElementById(id)!.textContent = String(value);
}

// Exibir informações do dataset
function updateDatasetInfo() {

    const products = new Set(
        dataset.map(item => item.codproduto)
    );

    const periods = new Set(
        dataset.map(item => getPeriod(item.ano, item.mes))
    );

    const { forecastPeriod } = splitDataset(
        createSamples(dataset)
    );

    setText("total-records", dataset.length);
    setText("total-products", products.size);
    setText("total-months", periods.size);

    const forecast = `${String(forecastPeriod.mes)
        .padStart(2, "0")}/${forecastPeriod.ano}`;

    setText(
        "dataset-period",
        `Período da previsão: ${forecast}`
    );

    trainButton.disabled = false;
}

// Carregar um dataset
async function selectDataset(
    loader: () => Promise<Inventory[]>,
    name: string
) {
    trainButton.disabled = true;
    defaultButton.disabled = true;
    fileInput.disabled = true;

    resetTraining();
    status.textContent = "Carregando dataset...";

    try {
        dataset = await loader();

        updateDatasetInfo();

        status.textContent = `${name} carregado com sucesso.`;

    } catch (error) {

        dataset = [];

        setText("total-records", 0);
        setText("total-products", 0);
        setText("total-months", 0);
        setText("dataset-period", "");

        status.textContent = error instanceof Error
            ? error.message
            : "Erro ao carregar dataset.";

    } finally {
        defaultButton.disabled = false;
        fileInput.disabled = false;
    }
}

// Importação de arquivo personalizado
fileInput.addEventListener("change", async () => {

    const file = fileInput.files?.[0];

    if (!file) return;

    await selectDataset(
        () => loadCustomDataset(file),
        file.name
    );

    fileInput.value = "";
});

// Restaurar dataset padrão
defaultButton.addEventListener("click", async () => {

    await selectDataset(
        loadDataset,
        "Dataset padrão"
    );
});

const epochs = document.querySelector<HTMLInputElement>("#epochs")!;
const batchSize = document.querySelector<HTMLInputElement>("#batch-size")!;
const learningRate = document.querySelector<HTMLInputElement>("#learning-rate")!;
const progress = document.querySelector<HTMLProgressElement>("#training-progress")!;
const products = document.querySelector<HTMLSelectElement>("#product-select")!;
let result: TrainingResult | undefined;

function clearForecast() {
    clearDetails();
    setText("current-stock", "--");
    setText("last-sales", "--");
    setText("forecast-sales", "--");
    setText("forecast-period", "");
}

function resetTraining() {
    result?.model.optimizer.dispose();
    result?.model.dispose();
    result = undefined;
    clearEvaluation();
    progress.value = 0;
    setText("training-status", "Aguardando treinamento...");
    products.disabled = true;
    products.replaceChildren(new Option("Treine o modelo primeiro", ""));
    Chart.getChart("loss-chart")?.destroy();
    Chart.getChart("mae-chart")?.destroy();
    clearForecast();
}

function showHistory({ history }: TrainingResult) {
    for (const [metric, validation, label] of [
        ["loss", "valLoss", "MSE"],
        ["mae", "valMae", "MAE"]
    ] as const) {
        new Chart(metric + "-chart", {
            type: "line",
            options: { animation: false },
            data: {
                labels: history.map(p => p.epoch),
                datasets: [
                    { label: label + " · treino", data: history.map(p => p[metric]) },
                    { label: label + " · validação", data: history.map(p => p[validation]) }
                ]
            }
        });
    }
}

trainButton.addEventListener("click", async () => {
    const fields = [epochs, batchSize, learningRate];
    if (!fields.every(field => field.reportValidity())) return;

    const controls = [...fields, trainButton, fileInput, defaultButton];
    resetTraining();
    for (const control of controls) control.disabled = true;
    setText("training-status", "Preparando treinamento...");

    try {
        result = await trainModel(dataset, {
            epochs: epochs.valueAsNumber,
            batchSize: batchSize.valueAsNumber,
            learningRate: learningRate.valueAsNumber
        }, ({ epoch, totalEpochs, loss, valLoss }) => {
            if (!Number.isFinite(loss) || !Number.isFinite(valLoss)) {
                throw new Error("Treinamento instável. Reduza a taxa de aprendizado.");
            }
            progress.value = 100 * epoch / totalEpochs;
            setText("training-status", `Época ${epoch}/${totalEpochs} · Loss ${loss.toFixed(5)}`);
        });

        setText("training-status", "Avaliando o modelo...");
        const { test, testPeriod } = splitDataset(createSamples(dataset));
        const evaluation = await evaluateModel(result.model, test, result.scaler);
        showEvaluation(evaluation, testPeriod, dataset);
        showHistory(result);
        products.replaceChildren(new Option("Selecione um produto", ""));
        const names = new Map(dataset.map(item => [item.codproduto, item.descricao]));
        for (const [code, name] of names) {
            products.add(new Option(`${code} — ${name}`, String(code)));
        }
        products.disabled = false;
        setText("training-status", `Treinamento concluído em ${result.history.length} épocas.`);
    } catch (error) {
        resetTraining();
        setText("training-status", error instanceof Error ? error.message : "Erro ao treinar.");
    } finally {
        for (const control of controls) control.disabled = false;
    }
});

products.addEventListener("change", async () => {
    clearForecast();
    const current = result;
    const code = products.value;
    if (!current || !code) return;

    try {
        const prediction = await predictProduct(current.model, current.scaler, dataset, Number(code));
        if (result !== current || products.value !== code) return;

        const { estoqueAtual, vendasUltimoMes, vendasPrevistas, mes, ano } = prediction;
        setText("current-stock", estoqueAtual);
        setText("last-sales", vendasUltimoMes);
        setText("forecast-sales", vendasPrevistas);
        setText("forecast-period", `Previsão para ${String(mes).padStart(2, "0")}/${ano}`);
        showDetails(prediction, dataset);
    } catch (error) {
        if (result !== current || products.value !== code) return;
        setText("forecast-period", error instanceof Error ? error.message : "Erro na previsão.");
    }
});

selectDataset(loadDataset, "Dataset padrão");
