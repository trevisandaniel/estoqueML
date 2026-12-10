import * as tf from "@tensorflow/tfjs-node";

async function main() {
    await tf.ready();

    console.log("TensorFlow:", tf.version.tfjs);
    console.log("Backend:", tf.getBackend());

    const tensor = tf.tensor1d([10, 20, 30, 40, 50]);

    const media = tensor.mean();

    console.log("Média:", media.dataSync()[0]);

    tensor.dispose();
    media.dispose();
}

main().catch(console.error);