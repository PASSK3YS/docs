const test = require("node:test");
const assert = require("node:assert/strict");
const { compile } = require("../assets/sieve-rules.js");
const rule = (field, value, op = "is", header = "") => ({
  field,
  value,
  op,
  header,
});
const model = {
  logic: "allof",
  action: "label",
  target: "Receipts",
  rules: [rule("subject", "receipt\ninvoice", "contains")],
  exceptions: [],
};
test("alternatives, ASCII case and quoting", () => {
  const result = compile({ ...model, target: 'Orders "new"\\test' });
  assert.match(result.evaluate({ subject: "INVOICE #43" }), /^Matches/);
  assert.match(result.evaluate({ subject: "parcel" }), /^No match/);
  assert.ok(result.script.includes('fileinto "Orders \\"new\\"\\\\test";'));
  assert.ok(
    result.script.includes('header :contains "Subject" ["receipt", "invoice"]'),
  );
});
test("domain boundaries and exceptions outside the any group", () => {
  const result = compile({
    ...model,
    logic: "anyof",
    rules: [...model.rules, rule("domain", "example.org", "domain")],
    exceptions: [
      rule("subject", "password", "contains"),
      rule("from", "alerts@example.org"),
    ],
  });
  for (const domain of ["example.org", "orders.EXAMPLE.org"])
    assert.match(result.evaluate({ from: "shop@" + domain }), /^Matches/);
  for (const domain of ["notexample.org", "example.org.invalid"])
    assert.match(result.evaluate({ from: "shop@" + domain }), /^No match/);
  assert.match(result.evaluate({ subject: "password receipt" }), /^Skipped/);
  assert.match(result.evaluate({ from: "alerts@example.org" }), /^Skipped/);
  assert.ok(result.script.includes("not anyof"));
  assert.ok(result.script.includes('["example.org", "*.example.org"]'));
});
test("multiple recipients, delivery address, flags and no filing", () => {
  const result = compile({
    ...model,
    action: "none",
    star: true,
    seen: true,
    rules: [rule("cc", "a@example.org"), rule("recipient", "b@example.org")],
  });
  const m = { cc: "other@example.org, a@example.org" };
  assert.match(result.evaluate(m), /^No match/);
  assert.match(
    result.evaluate({ ...m, "Envelope recipient": "b@example.org" }),
    /^Matches/,
  );
  assert.ok(result.script.includes('require ["imap4flags", "envelope"];'));
  assert.ok(result.script.includes('addflag "\\\\Seen";'));
  assert.ok(result.script.includes('addflag "\\\\Flagged";'));
  assert.ok(!result.script.includes("fileinto"));
});
test("incomplete or malformed filters never produce scripts", () => {
  for (const change of [
    { target: " " },
    { target: "A\nB" },
    { rules: [] },
    { action: "none" },
    { rules: [rule("custom", "", "exists", "X:bad")] },
    { rules: [rule("domain", "*.example.org", "domain")] },
    { rules: [rule("from", "bad")] },
    { exceptions: [rule("subject", " ")] },
  ])
    assert.throws(() => compile({ ...model, ...change }));
});
