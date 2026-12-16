import * as tf from "@tensorflow/tfjs-node";

export function createModel(): tf.Sequential {
    const model = tf.sequential();

    // Primeira camada oculta
    model.add(tf.layers.dense({
        inputShape: [4],
        units: 8,
        activation: "relu"
    }));

    // Segunda camada oculta
    model.add(tf.layers.dense({
        units: 4,
        activation: "relu"
    }));

    // Camada de saída
    model.add(tf.layers.dense({
        units: 1,
        activation: "linear"
    }));

    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: "meanSquaredError",
        metrics: ["mae"]
    });

    return model;
}