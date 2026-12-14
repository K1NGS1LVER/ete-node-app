import test from "node:test";
import assert from "node:assert/strict";
import { validOption, tally, describeVersion } from "../lib.js";

test("validOption accepts only cats and dogs", () => {
  assert.equal(validOption("cats"), true);
  assert.equal(validOption("DOGS"), true);
  assert.equal(validOption("birds"), false);
  assert.equal(validOption(""), false);
  assert.equal(validOption(undefined), false);
});

test("tally normalises counts and computes the total", () => {
  const t = tally([{ _id: "cats", count: 3 }, { _id: "dogs", count: 2 }]);
  assert.equal(t.cats, 3);
  assert.equal(t.dogs, 2);
  assert.equal(t.total, 5);
});

test("tally tolerates missing options and junk rows", () => {
  const t = tally([{ _id: "cats", count: 1 }, { _id: "birds", count: 9 }, null]);
  assert.equal(t.cats, 1);
  assert.equal(t.dogs, 0);
  assert.equal(t.total, 1);
});

test("describeVersion names the app and version", () => {
  assert.match(describeVersion(), /^cats-dogs-node \d+\.\d+\.\d+$/);
});
