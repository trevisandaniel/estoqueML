import type * as tf from "@tensorflow/tfjs";
import type { Scaler } from "./scaler";

export interface TrainingConfig {
    epochs: number;
    batchSize: number;
    learningRate: number;
}

export interface TrainingProgress {
    epoch: number;
    totalEpochs: number;
    loss: number;
    mae: number;
    valLoss: number;
    valMae: number;
}

export interface TrainingResult {
    model: tf.LayersModel;
    scaler: Scaler;
    history: TrainingProgress[];
}