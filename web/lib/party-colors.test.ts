import assert from "node:assert/strict";
import test from "node:test";

import { NEUTRAL, partyColor } from "./party-colors";

test("only the DMK itself gets the DMK's colour, by name or by code", () => {
  const dmk = partyColor("DMK");
  assert.equal(partyColor("Dravida Munnetra Kazhagam"), dmk);
  const aiadmk = partyColor("All India Anna Dravida Munnetra Kazhagam");
  assert.ok(aiadmk !== dmk && aiadmk !== NEUTRAL);
  assert.equal(partyColor("ADMK"), aiadmk, "ECI's result reports use the code ADMK");
  for (const name of ["Marumalarchi Dravida Munnetra Kazhagam", "MDMK", "Anna Puratchi Thalaivar Amma Dravida Munnetra Kazhagam"]) assert.equal(partyColor(name), NEUTRAL, name);
});
