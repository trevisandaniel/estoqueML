import { Sample } from "../types/sample";
import { MinMax, Scaler } from "../types/scaler";

export function fitScaler(samples: Sample[]): Scaler {
    if(samples.length === 0) {
        throw new Error("Dataset vazio");
    }

    const featureCount = samples[0].features.length;
    const features: MinMax[] = [];

    for (let i = 0; i < featureCount; i++) {
        const values = samples.map(
            sample => sample.features[i]
        );

        features.push({
            min: Math.min(...values),
            max: Math.max(...values)
        });
    }

    const targets = samples.map(sample => sample.target);

    return {
        features,
        target: {
            min: Math.min(...targets),
            max: Math.max(...targets)
        }
    }
}

export function normalize(
    value: number,
    range: MinMax
): number {
    const { min, max } = range;

    if(max === min){
        return 0;
    }

    return (value - min) / (max - min);
}

export function denormalize(
    value: number,
    range: MinMax
): number {
    const { min, max } = range;

    return value * (max - min) + min;
}

export function normalizeSamples(
    samples: Sample[],
    scaler: Scaler
): Sample[] {

    return samples.map(sample => ({
        ...sample,

        features: sample.features.map(
            (value, index) =>
                normalize(value, scaler.features[index])
        ),

        target: normalize(
            sample.target,
            scaler.target
        )
    }));
}