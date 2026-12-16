import * as tf from "@tensorflow/tfjs-node";

import {
    loadDataset,
    createSamples,
    splitDataset
} from "./preprocess";

import {
    fitScaler,
    normalizeSamples
} from "./normalize";

import { createTensors } from "./tensors";
import { createModel } from "./model";

async function main() {
    await tf.ready();

    // 1. Carregar e preparar os dados
    const dataset = loadDataset();
    const samples = createSamples(dataset);

    const { train, validation } =
        splitDataset(samples);

    // 2. Normalizar os dados
    const scaler = fitScaler(train);

    const trainNormalized = normalizeSamples(
        train,
        scaler
    );

    const validationNormalized = normalizeSamples(
        validation,
        scaler
    );

    // 3. Criar os tensores
    const trainTensors = createTensors(
        trainNormalized
    );

    const validationTensors = createTensors(
        validationNormalized
    );

    // 4. Criar a rede neural
    const model = createModel();

    try {
        // 5. Treinar a rede neural
        console.log("Iniciando treinamento...\n");

        const history = await model.fit(
            trainTensors.xs,
            trainTensors.ys,
            {
                epochs: 200,
                batchSize: 16,
                shuffle: true,

                validationData: [
                    validationTensors.xs,
                    validationTensors.ys
                ],

                verbose: 0,

                callbacks: {
                    onEpochEnd: (epoch, logs) => {
                        if (
                            epoch === 0 ||
                            (epoch + 1) % 10 === 0
                        ) {
                            console.log(
                                `Epoch ${epoch + 1} | ` +
                                `Loss: ${logs?.loss.toFixed(6)} | ` +
                                `MAE: ${logs?.mae.toFixed(6)} | ` +
                                `Val Loss: ${logs?.val_loss.toFixed(6)} | ` +
                                `Val MAE: ${logs?.val_mae.toFixed(6)}`
                            );
                        }
                    }
                }
            }
        );

        console.log("\nTreinamento concluído!");

        console.log(
            "Épocas executadas:",
            history.epoch.length
        );

    } finally {
        // 6. Liberar recursos
        tf.dispose([
            trainTensors.xs,
            trainTensors.ys,
            validationTensors.xs,
            validationTensors.ys
        ]);

        model.dispose();
    }
}

main().catch(console.error);