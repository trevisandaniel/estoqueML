import { readFileSync } from "node:fs";
import { Inventory } from "../types/inventory";
import { Sample } from "../types/sample";

export function loadDataset(): Inventory[] {
    const content = readFileSync(
        "data/estoque.json",
        "utf-8"
    );

    return JSON.parse(content) as Inventory[];
}

//agrupar os registros por produto para não
//misturar vendas diferentes
export function groupByProduct(
    dataset: Inventory[]
): Map<number, Inventory[]> {
    const groups = new Map<number, Inventory[]>();

    for (const item of dataset) {
        if(!groups.has(item.codproduto)) {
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

    for(const [codproduto, history] of groups) {
        history.sort((a, b) => a.ano - b.ano || a.mes - b.mes);

        for(let i = 3; i < history.length; i++) {
            const current = history[i];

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