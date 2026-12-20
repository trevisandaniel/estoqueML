export function replenishment(stock: number, demand: number, margin: number) {
    const reserve = Math.ceil(demand * margin / 100);
    const purchase = Math.max(0, Math.ceil(demand + reserve - stock));
    const days = demand > 0 ? Math.floor(Math.max(0, stock) * 30 / demand) : null;
    const level: "low" | "warning" | "ok" = stock < demand ? "low" : purchase > 0 ? "warning" : "ok";
    return { reserve, purchase, days, level };
}
