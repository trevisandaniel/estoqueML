import assert from "node:assert/strict";
import { replenishment } from "./replenishment";
import { calculateMetrics } from "./metrics";

assert.deepEqual(replenishment(106, 150, 20), {
    reserve: 30, purchase: 74, days: 21, level: "low"
});
assert.equal(replenishment(150, 150, 20).level, "warning");
assert.equal(replenishment(180, 150, 20).level, "ok");
assert.equal(replenishment(0, 0, 20).days, null);
assert.equal(replenishment(20, 11, 10).reserve, 2);
assert.equal(replenishment(200, 150, 0).purchase, 0);
assert.deepEqual(calculateMetrics([10, 20], [13, 17]), { mae: 3, rmse: 3, wape: 20 });
assert.equal(calculateMetrics([0], [5]).wape, null);
