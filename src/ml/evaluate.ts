import * as tf from "@tensorflow/tfjs";

import { Sample } from "../types/sample";
import { Scaler } from "../types/scaler";

import { normalize, denormalize } from "./normalize";
import { calculateMetrics } from "./metrics";

export async function evaluateModel(
    model: tf.LayersModel,
    samples: Sample[],
    scaler: Scaler
) {
    const xs = tf.tensor2d(
        samples.map(sample =>
            sample.features.map(
                (value, index) =>
                    normalize(value, scaler.features[index])
            )
        )
    );

    const output = model.predict(xs) as tf.Tensor;

    try {
        const predictions = Array.from(
            await output.data()
        ).map(value =>
            Math.max(0, denormalize(value, scaler.target))
        );

        const actual = samples.map(
            sample => sample.target
        );

        const results = samples.map((sample, index) => ({
            codproduto: sample.codproduto,
            real: sample.target,
            previsto: predictions[index],
            erro: Math.abs(
                sample.target - predictions[index]
            )
        }));

        const metrics = calculateMetrics(
            actual,
            predictions
        );

        return { results, metrics };

    } finally {
        xs.dispose();
        output.dispose();
    }
}