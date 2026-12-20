import data from "../../public/data/dataset.json";
import { validateDataset } from "./validate";
import { createSamples, splitDataset } from "./preprocess";

const dataset = validateDataset(data);
const samples = createSamples(dataset);
const { train, validation, test } = splitDataset(samples);

console.log("Registros: ", dataset.length);
console.log("Amostras: ", samples.length);
console.log("Treino: ", train.length);
console.log("Validação: ", validation.length);
console.log("Teste: ", test.length);

console.log("\nAmostras de validação: ");
console.table(validation);

console.log("\nAmostras de teste: ");
console.table(test);