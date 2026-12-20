import data from "../../public/data/dataset.json";
import { validateDataset } from "./validate";
import {
    createSamples,
    splitDataset
} from "./preprocess";

import {
    fitScaler,
    normalizeSamples,
    denormalize
} from "./normalize";

const dataset = validateDataset(data);
const samples = createSamples(dataset);

const { train, validation, test } =
    splitDataset(samples);

// Calcula os parâmetros apenas com o treino
const scaler = fitScaler(train);

// Aplica os mesmos parâmetros aos três conjuntos
const trainNormalized = normalizeSamples(train, scaler);

const validationNormalized = normalizeSamples(
    validation,
    scaler
);

const testNormalized = normalizeSamples(test, scaler);

console.log("Scaler:");
console.log(JSON.stringify(scaler, null, 2));

console.log("\nAmostra original:");
console.log(train[0]);

console.log("\nAmostra normalizada:");
console.log(trainNormalized[0]);

console.log("\nTarget desnormalizado:");
console.log(
    denormalize(
        trainNormalized[0].target,
        scaler.target
    )
);

console.log("\nValidação:");
console.table(validationNormalized);

console.log("\nTeste:");
console.table(testNormalized);