import * as tf from "@tensorflow/tfjs-node";
import { Sample } from "../types/sample";

export function createTensors(samples: Sample[]) {
    const xs = tf.tensor2d(
        samples.map(sample => sample.features)
    );

    const ys = tf.tensor2d(
        samples.map(sample => [sample.target])
    )

    return { xs, ys };
}