import { Inventory } from "../types/inventory";
import { Sample } from "../types/sample";
import { validateDataset } from "./validate";

export async function loadDataset(): Promise<Inventory[]> {

    const response = await fetch(
        `${import.meta.env.BASE_URL}data/dataset.json`
    );

    if (!response.ok) {
        throw new Error("Erro ao carregar dataset padrão");
    }

    return validateDataset(await response.json());
}

export async function loadCustomDataset(
    file: File
): Promise<Inventory[]> {

    const content = await file.text();

    return validateDataset(JSON.parse(content));
}

export function getPeriod(
    ano: number,
    mes: number
): number {
    return ano * 12 + (mes - 1);
}

export function parsePeriod(period: number) {
    return {
        ano: Math.floor(period / 12),
        mes: (period % 12) + 1
    };
}

//agrupar os registros por produto para não
//misturar vendas diferentes
export function groupByProduct(
    dataset: Inventory[]
): Map<number, Inventory[]> {
    const groups = new Map<number, Inventory[]>();

    for (const item of dataset) {
        if (!groups.has(item.codproduto)) {
            groups.set(item.codproduto, []);
        }

        groups.get(item.codproduto)!.push(item);
    }

    return groups;
}

// Criar as amostras de aprendizado
export function createSamples(
    dataset: Inventory[]
): Sample[] {
    const groups = groupByProduct(dataset);
    const samples: Sample[] = [];

    for (const [codproduto, history] of groups) {
        history.sort((a, b) => a.ano - b.ano || a.mes - b.mes);

        for (let i = 3; i < history.length; i++) {
            const current = history[i];

            const period = getPeriod(
                current.ano,
                current.mes
            );

            const consecutive = [1, 2, 3].every(lag => {
                const previous = history[i - lag];

                return getPeriod(
                    previous.ano,
                    previous.mes
                ) === period - lag;
            });

            if (!consecutive) {
                continue;
            }

            samples.push({
                codproduto,
                ano: current.ano,
                mes: current.mes,
                features: [
                    current.mes,
                    history[i - 1].vendas,
                    history[i - 2].vendas,
                    history[i - 3].vendas
                ],
                target: current.vendas
            });
        }
    }

    return samples;
}

// Separar treino, validação e teste
export function splitDataset(samples: Sample[]) {
    if (samples.length === 0) {
        throw new Error("Nenhuma amostra disponível");
    }

    const lastPeriod = samples.reduce(
        (max, sample) => Math.max(
            max,
            getPeriod(sample.ano, sample.mes)
        ),
        -Infinity
    );

    const validationPeriod = lastPeriod - 1;

    const train = samples.filter(sample =>
        getPeriod(sample.ano, sample.mes)
            < validationPeriod
    );

    const validation = samples.filter(sample =>
        getPeriod(sample.ano, sample.mes)
            === validationPeriod
    );

    const test = samples.filter(sample =>
        getPeriod(sample.ano, sample.mes)
            === lastPeriod
    );

    if (!train.length || !validation.length || !test.length) {
        throw new Error(
            "Histórico insuficiente para treinamento, validação e teste"
        );
    }

    return {
        train,
        validation,
        test,
        validationPeriod: parsePeriod(validationPeriod),
        testPeriod: parsePeriod(lastPeriod),
        forecastPeriod: parsePeriod(lastPeriod + 1)
    };
}