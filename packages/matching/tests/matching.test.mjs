import test from "node:test";
import assert from "node:assert/strict";
import { matcher, fob, readiness, precisionAt3 } from "../src/index.ts";
const base = {
  description: "Arabica green beans",
  hs: "090111",
  certifications: "Organic",
  price: 6,
  maxPrice: 6,
  volume: 80,
  unit: "kg",
};
test("HS, units, capacity, price and certificates", () => {
  const other = {
    ...base,
    hs: "090112",
    volume: 100,
    certifications: "organic,ISO",
    maxPrice: 5,
    price: 4,
  };
  const fn = matcher([base, other]);
  assert.deepEqual(fn(base, other).points, [18, 20, 16, 10, 8]);
  assert.deepEqual(
    fn(base, { ...other, unit: "pcs" }).points,
    [18, 20, 0, 10, 0],
  );
});
test("cost per shipment, margin and readiness", () => {
  assert.equal(fob(12000, 800, 160000, 100, 10, 16000), 1);
  assert.equal(fob(1, 0, 0, 1, 100, 1), null);
  assert.deepEqual(readiness(["a", "b"], ["b", "b"]), {
    total: 50,
    missing: ["a"],
  });
});
test("precision@3 on ten synthetic matching scenarios", () => {
  const buyers = [
    {
      ...base,
      id: "small",
      volume: 30,
      price: 5,
      maxPrice: 7,
      certifications: "",
    },
    {
      ...base,
      id: "bulk",
      volume: 300,
      price: 4,
      maxPrice: 5,
      certifications: "",
    },
    {
      ...base,
      id: "specialty",
      volume: 80,
      price: 6,
      maxPrice: 10,
      certifications: "Organic",
    },
    {
      ...base,
      id: "premium",
      volume: 60,
      price: 8,
      maxPrice: 12,
      certifications: "Organic,Fairtrade",
    },
    {
      ...base,
      id: "roasted",
      volume: 70,
      description: "Roasted coffee",
      hs: "090121",
      certifications: "",
    },
  ];
  // Expected feasible destinations, fixed independently of ranking.
  const cases = [
    [80, 6, "Organic", ["small", "specialty"]],
    [80, 6, "", ["small"]],
    [300, 5, "", ["small", "bulk"]],
    [90, 9, "Organic,Fairtrade", ["specialty", "premium"]],
    [200, 10, "Organic", ["specialty"]],
    [500, 4, "", ["bulk"]],
    [30, 7, "Organic", ["small"]],
    [120, 8, "Organic,Fairtrade", ["specialty", "premium"]],
    [60, 11, "Organic,Fairtrade", ["premium"]],
    [300, 6, "Organic", ["small", "specialty"]],
  ];
  let sum = 0;
  for (const [volume, price, certifications, truth] of cases) {
    const seller = { ...base, volume, price, certifications },
      compare = matcher([seller, ...buyers]);
    const ids = [...buyers]
      .sort((a, b) => compare(seller, b).total - compare(seller, a).total)
      .map((x) => x.id);
    assert.ok(ids.slice(0, 3).some((id) => truth.includes(id)));
    sum += precisionAt3(ids, new Set(truth));
  }
  console.log("Synthetic mean precision@3:", (sum / cases.length).toFixed(3));
});
test("zero denominators and empty lists stay finite", () => {
  const zero = { ...base, volume: 0, price: 0, maxPrice: 0 };
  const compare = matcher([base, zero]);
  for (const [s, b] of [
    [base, zero],
    [zero, base],
    [zero, zero],
  ]) {
    const result = compare(s, b);
    assert.ok(result.points.every(Number.isFinite), "points are finite");
    assert.ok(Number.isFinite(result.total), "total is finite");
  }
  assert.equal(compare(base, zero).points[2], 0, "capacity needs a positive MOQ");
  assert.equal(compare(base, zero).points[4], 0, "price needs a positive max");
  assert.deepEqual(readiness([], []), { total: 0, missing: [] });

  const empty = { ...base, description: "" };
  assert.ok(Number.isFinite(matcher([])(empty, empty).total));
});
