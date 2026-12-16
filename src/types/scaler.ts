export interface MinMax {
    min: number;
    max: number;
}

export interface Scaler {
    features: MinMax[];
    target: MinMax;
}