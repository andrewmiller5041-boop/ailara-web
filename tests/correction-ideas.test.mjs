import test from "node:test";
import assert from "node:assert/strict";
import { FEATURES } from "../src/formcheck/config.js";
import { COMPENSATIONS, IDEAS_PHASES, IDEAS_NOTE } from "../src/formcheck/corrective.js";

test("correction ideas are on, and the muscle-cause claims stay off", () => {
  assert.equal(FEATURES.correctionIdeas, true);
  assert.equal(FEATURES.causeClaims, false);
});

test("every pattern has a reason, a way to check it again and all four kinds of idea", () => {
  for (const [id, c] of Object.entries(COMPENSATIONS)) {
    assert.ok(c.matters && c.matters.length > 40, `${id}: matters`);
    assert.ok(c.retest && c.retest.length > 40, `${id}: retest`);
    for (const ph of IDEAS_PHASES) assert.ok(Array.isArray(c.plan[ph.id]) && c.plan[ph.id].length > 0, `${id}: ${ph.id}`);
  }
  assert.deepEqual(IDEAS_PHASES.map((p) => p.id), ["inhibit", "lengthen", "activate", "integrate"]);
});

test("the text makes no injury forecast and no claim about which muscles are tight or weak", () => {
  const forecast = /\b(will|would|can|could|may|might)\s+(cause|lead to|result in)\b|injur|damage|\btear|herniat|arthritis|degenerat|chronic/i;
  const muscleClaim = /\b(tight|weak|overactive|underactive|short|lengthened)\s+(calves|glutes|hip flexors|lats|pecs|muscles|adductors)\b/i;
  for (const [id, c] of Object.entries(COMPENSATIONS)) {
    for (const f of ["matters", "retest"]) {
      assert.doesNotMatch(c[f], forecast, `${id}.${f} reads like a forecast: ${c[f]}`);
      assert.doesNotMatch(c[f], muscleClaim, `${id}.${f} names a muscle as tight or weak`);
      assert.ok(!c[f].includes("\u2014"), `${id}.${f} has an em dash`);
    }
  }
  for (const ph of IDEAS_PHASES) {
    assert.doesNotMatch(`${ph.label} ${ph.what}`, /tight|weak|overactive|underactive/i, `heading for ${ph.id} claims a cause`);
    assert.ok(!`${ph.label}${ph.what}${ph.dose}`.includes("\u2014"));
  }
  assert.ok(!IDEAS_NOTE.includes("\u2014"));
  assert.match(IDEAS_NOTE, /not a prescription or a diagnosis/);
  assert.match(IDEAS_NOTE, /can't predict an injury/);
  assert.match(IDEAS_NOTE, /stop if anything hurts/i);
});
