import data from "../../public/data/dataset.json";
import { validateDataset } from "./validate";
import * as tf from "@tensorflow/tfjs";

import {
    createSamples,
    splitDataset
} from "./preprocess";

import {
    fitScaler,
    normalizeSamples
} from "./normalize";

import { createTensors } from "./tensors";

async function main() {
    await tf.ready();

    const dataset = validateDataset(data);
    const samples = createSamples(dataset);

    const { train, validation, test } =
        splitDataset(samples);

    const scaler = fitScaler(train);

    const trainTensors = createTensors(
        normalizeSamples(train, scaler)
    );

    const validationTensors = createTensors(
        normalizeSamples(validation, scaler)
    );

    const testTensors = createTensors(
        normalizeSamples(test, scaler)
    );

    console.log("Treinamento:");
    console.log("X:", trainTensors.xs.shape);
    console.log("Y:", trainTensors.ys.shape);

    console.log("\nValidação:");
    console.log("X:", validationTensors.xs.shape);
    console.log("Y:", validationTensors.ys.shape);

    console.log("\nTeste:");
    console.log("X:", testTensors.xs.shape);
    console.log("Y:", testTensors.ys.shape);

    console.log("\nPrimeira entrada:");

    const firstSample = trainTensors.xs.slice(
        [0, 0], [1, 4]
    );

    firstSample.print();

    firstSample.dispose();

    tf.dispose([
        trainTensors.xs,
        trainTensors.ys,
        validationTensors.xs,
        validationTensors.ys,
        testTensors.xs,
        testTensors.ys
    ]);
}

main().catch(console.error);