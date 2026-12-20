import { Inventory } from "../types/inventory";
import { createSamples, splitDataset } from "./preprocess";

export function validateDataset(data: unknown): Inventory[] {

    if (!Array.isArray(data) || data.length === 0) {
        throw new Error(
            "O dataset deve ser um array JSON não vazio."
        );
    }

    const numericFields = [
        "codproduto",
        "ano",
        "mes",
        "estoqueInicial",
        "estoqueAtual",
        "vendas",
        "compras"
    ] as const;

    const records = new Set<string>();

    for (const [index, item] of data.entries()) {

        const line = index + 1;

        if (!item || typeof item !== "object") {
            throw new Error(`Registro ${line} inválido.`);
        }

        // Validar campos numéricos
        for (const field of numericFields) {
            if (
                typeof item[field] !== "number" ||
                !Number.isFinite(item[field])
            ) {
                throw new Error(
                    `Registro ${line}: campo ${field} inválido.`
                );
            }
        }

        // Validar descrição e subgrupo
        for (const field of ["descricao", "subgrupo"]) {
            if (
                typeof item[field] !== "string" ||
                !item[field].trim()
            ) {
                throw new Error(
                    `Registro ${line}: campo ${field} inválido.`
                );
            }
        }

        // Validar código do produto
        if (
            !Number.isInteger(item.codproduto) ||
            item.codproduto <= 0
        ) {
            throw new Error(
                `Registro ${line}: código do produto inválido.`
            );
        }

        // Validar período
        if (
            !Number.isInteger(item.ano) ||
            item.ano < 1 ||
            !Number.isInteger(item.mes) ||
            item.mes < 1 ||
            item.mes > 12
        ) {
            throw new Error(
                `Registro ${line}: período inválido.`
            );
        }

        // Validar movimentações
        if (item.vendas < 0 || item.compras < 0) {
            throw new Error(
                `Registro ${line}: movimentação negativa.`
            );
        }

        // Verificar registros duplicados
        const key = `${item.codproduto}-${item.ano}-${item.mes}`;

        if (records.has(key)) {
            throw new Error(
                `Registro duplicado: ${key}.`
            );
        }

        records.add(key);
    }

    const dataset = data as Inventory[];

    // Verificar se existem amostras suficientes
    const samples = createSamples(dataset);

    splitDataset(samples);

    return dataset;
}