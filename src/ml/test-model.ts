import * as tf from "@tensorflow/tfjs";
import { createModel } from "./model";

async function main() {
    await tf.ready();

    const model = createModel();

    model.summary();

    model.dispose();
}

main().catch(console.error);