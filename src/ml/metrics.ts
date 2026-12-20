export function calculateMetrics(
    actual: number[],
    predicted: number[]
) {
    if (
        actual.length === 0 ||
        actual.length !== predicted.length
    ) {
        throw new Error("Dados inválidos para avaliação");
    }

    const errors = actual.map(
        (value, index) => value - predicted[index]
    );

    const absoluteError = errors.reduce(
        (sum, error) => sum + Math.abs(error),
        0
    );

    const squaredError = errors.reduce(
        (sum, error) => sum + error ** 2,
        0
    );

    const totalActual = actual.reduce(
        (sum, value) => sum + Math.abs(value),
        0
    );

    const mae = absoluteError / actual.length;

    const rmse = Math.sqrt(
        squaredError / actual.length
    );

    const wape = totalActual === 0
        ? null
        : (absoluteError / totalActual) * 100;

    return { mae, rmse, wape };
}