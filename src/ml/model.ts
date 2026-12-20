import * as tf from "@tensorflow/tfjs";

export function createModel(
    learningRate: number = 0.001
): tf.Sequential {

    const model = tf.sequential();

    model.add(tf.layers.dense({
        inputShape: [4],
        units: 8,
        activation: "relu"
    }));

    model.add(tf.layers.dense({
        units: 4,
        activation: "relu"
    }));

    model.add(tf.layers.dense({
        units: 1,
        activation: "linear"
    }));

    model.compile({
        optimizer: tf.train.adam(learningRate),
        loss: "meanSquaredError",
        metrics: ["mae"]
    });

    return model;
}