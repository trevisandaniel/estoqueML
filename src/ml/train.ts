import * as tf from "@tensorflow/tfjs";

import { Inventory } from "../types/inventory";

import {
    TrainingConfig,
    TrainingProgress,
    TrainingResult
} from "../types/training";

import {
    createSamples,
    splitDataset
} from "./preprocess";

import {
    fitScaler,
    normalizeSamples
} from "./normalize";

import { createTensors } from "./tensors";
import { createModel } from "./model";

export async function trainModel(
    dataset: Inventory[],
    config: TrainingConfig,
    onProgress?: (progress: TrainingProgress) => void
): Promise<TrainingResult> {

    await tf.ready();

    // 1. Preparar os dados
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
    const model = createModel(config.learningRate);

    const history: TrainingProgress[] = [];

    try {

        // 5. Executar o treinamento
        await model.fit(
            trainTensors.xs,
            trainTensors.ys,
            {
                epochs: config.epochs,
                batchSize: config.batchSize,
                shuffle: true,
                verbose: 0,

                validationData: [
                    validationTensors.xs,
                    validationTensors.ys
                ],

                callbacks: {
                    onEpochEnd: async (epoch, logs) => {

                        const progress: TrainingProgress = {
                            epoch: epoch + 1,
                            totalEpochs: config.epochs,
                            loss: logs?.loss ?? 0,
                            mae: logs?.mae ?? 0,
                            valLoss: logs?.val_loss ?? 0,
                            valMae: logs?.val_mae ?? 0
                        };

                        history.push(progress);

                        onProgress?.(progress);

                        await tf.nextFrame();
                    }
                }
            }
        );

        // 6. Retornar o modelo treinado
        return {
            model,
            scaler,
            history
        };

    } catch (error) {

        model.dispose();

        throw error;

    } finally {

        // 7. Liberar os tensores
        tf.dispose([
            trainTensors.xs,
            trainTensors.ys,
            validationTensors.xs,
            validationTensors.ys
        ]);
    }
}