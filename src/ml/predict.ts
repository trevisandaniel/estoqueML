import * as tf from "@tensorflow/tfjs";

import { Inventory } from "../types/inventory";
import { Scaler } from "../types/scaler";
import { PredictionResult } from "../types/prediction";

import { normalize, denormalize } from "./normalize";

import {
    getPeriod,
    parsePeriod
} from "./preprocess";

export async function predictProduct(
    model: tf.LayersModel,
    scaler: Scaler,
    dataset: Inventory[],
    codproduto: number
): Promise<PredictionResult> {

    // 1. Recuperar o histórico do produto
    const history = dataset
        .filter(item => item.codproduto === codproduto)
        .sort((a, b) =>
            a.ano - b.ano || a.mes - b.mes
        );

    if (history.length < 3) {
        throw new Error(
            "Histórico insuficiente para previsão"
        );
    }

    // 2. Recuperar os últimos três meses
    const lag1 = history[history.length - 1];
    const lag2 = history[history.length - 2];
    const lag3 = history[history.length - 3];

    const lastPeriod = getPeriod(
        lag1.ano,
        lag1.mes
    );

    // 3. Verificar a continuidade dos meses
    if (
        getPeriod(lag2.ano, lag2.mes) !== lastPeriod - 1 ||
        getPeriod(lag3.ano, lag3.mes) !== lastPeriod - 2
    ) {
        throw new Error(
            "O produto não possui três meses consecutivos"
        );
    }

    // 4. Verificar se o produto está atualizado
    const datasetLastPeriod = dataset.reduce(
        (max, item) => Math.max(
            max,
            getPeriod(item.ano, item.mes)
        ),
        -Infinity
    );

    if (lastPeriod !== datasetLastPeriod) {
        throw new Error(
            "O histórico do produto está desatualizado"
        );
    }

    // 5. Determinar o próximo mês
    const forecast = parsePeriod(lastPeriod + 1);

    // 6. Construir as features
    const features = [
        forecast.mes,
        lag1.vendas,
        lag2.vendas,
        lag3.vendas
    ];

    // 7. Normalizar as features
    const normalized = features.map(
        (value, index) =>
            normalize(value, scaler.features[index])
    );

    // 8. Executar a previsão
    const prediction = tf.tidy(() => {
        const xs = tf.tensor2d([normalized]);

        return model.predict(xs) as tf.Tensor;
    });

    try {
        const values = await prediction.data();

        // 9. Desnormalizar o resultado
        const vendasPrevistas = Math.max(
            0,
            denormalize(values[0], scaler.target)
        );

        // 10. Retornar o resultado
        return {
            codproduto: lag1.codproduto,
            descricao: lag1.descricao,
            subgrupo: lag1.subgrupo,
            ano: forecast.ano,
            mes: forecast.mes,
            estoqueAtual: lag1.estoqueAtual,
            vendasUltimoMes: lag1.vendas,
            vendasPrevistas: Math.round(vendasPrevistas)
        };

    } finally {
        prediction.dispose();
    }
}