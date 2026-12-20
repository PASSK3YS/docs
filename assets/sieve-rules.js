const SieveRules = (() => {
  const fields = {
    subject: ["Subject", "Subject", "text"],
    from: ["Sender address", "From", "email"],
    domain: ["Sender domain", "From", "domain"],
    to: ["To address", "To", "email"],
    cc: ["Cc address", "Cc", "email"],
    recipient: ["Delivered to", "to", "envelope"],
    list: ["List ID", "List-Id", "text"],
    unsubscribe: ["Unsubscribe header", "List-Unsubscribe", "text"],
    custom: ["Other header", "", "text"],
  };
  const operators = {
    contains: "contains",
    is: "is exactly",
    domain: "includes subdomains",
    exists: "is present",
  };
  const options = {
    text: ["contains", "is", "exists"],
    email: ["is", "contains"],
    domain: ["domain", "is"],
    envelope: ["is", "contains"],
  };
  const lower = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const quote = (s) => '"' + s.replace(/["\\]/g, (c) => "\\" + c) + '"';
  function group(logic, tests) {
    return tests.length === 1
      ? tests[0]
      : logic +
          " (\n    " +
          tests.join(",\n").replaceAll("\n", "\n    ") +
          "\n)";
  }
  const fail = (message) => {
    throw new Error(message);
  };
  function condition(row, label) {
    const [name, header, kind] = fields[row.field];
    const key = header || row.header.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(key))
      fail(label + " needs a header name such as X-Priority.");
    if (!options[kind].includes(row.op)) fail("Choose a valid comparison.");
    const values =
      row.op === "exists"
        ? []
        : [
            ...new Set(
              row.value
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ];
    if (row.op !== "exists" && !values.length)
      fail("Enter a value for " + label.toLowerCase() + ".");
    for (const v of values) {
      if (/[\x00-\x1f\x7f]/.test(v))
        fail(label + " contains a control character.");
      if (
        kind === "domain" &&
        (v.length > 253 ||
          !v.includes(".") ||
          !v
            .split(".")
            .every((s) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s)))
      )
        fail("Enter a domain like example.org without @, wildcards or a URL.");
      if (
        (kind === "email" || kind === "envelope") &&
        row.op === "is" &&
        !/^[^\s@,<>]+@[^\s@,<>]+$/.test(v)
      )
        fail(
          "Enter one complete email address per line in " +
            label.toLowerCase() +
            ".",
        );
    }
    const test = {
      email: "address",
      domain: "address :domain",
      text: "header",
      envelope: "envelope",
    }[kind];
    const keys =
      row.op === "domain" ? values.flatMap((v) => [v, "*." + v]) : values;
    const arg =
      keys.length > 2
        ? "[\n    " + keys.map(quote).join(",\n    ") + "\n]"
        : keys.length === 1
          ? quote(keys[0])
          : "[" + keys.map(quote).join(", ") + "]";
    const code =
      row.op === "exists"
        ? "exists " + quote(key)
        : test +
          " :" +
          (row.op === "domain" ? "matches" : row.op) +
          " " +
          quote(key) +
          " " +
          arg;
    const sample =
      kind === "envelope" ? "Envelope recipient" : key.toLowerCase();
    const address = kind !== "text";
    function matches(message) {
      const raw = Object.hasOwn(message, sample) ? message[sample] : "";
      if (row.op === "exists") return !!raw.trim();
      const parts = address
        ? raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [raw];
      return parts.some((part) => {
        const input = lower(part);
        const actual =
          kind === "domain" ? input.slice(input.lastIndexOf("@") + 1) : input;
        return values.some((v) => {
          const needle = lower(v);
          if (row.op === "contains") return actual.includes(needle);
          return (
            actual === needle ||
            (row.op === "domain" && actual.endsWith("." + needle))
          );
        });
      });
    }
    const title = header ? name.toLowerCase() : key;
    const phrase =
      values.length > 3
        ? title +
          (row.op === "contains"
            ? " contains any of "
            : row.op === "domain"
              ? " matches a domain or subdomain from "
              : " matches one of ") +
          values.length +
          " values"
        : row.op === "domain"
          ? title +
            " matches " +
            values.join(" or ") +
            " (including subdomains)"
          : title +
            " " +
            operators[row.op] +
            (values.length
              ? " " + values.map((v) => "“" + v + "”").join(" or ")
              : "");
    return {
      code,
      sample,
      kind,
      address,
      matches,
      phrase,
      title: kind === "envelope" ? sample : key,
    };
  }
  function compile(model) {
    const { logic, action, star, seen } = model;
    const target = model.target.trim();
    if (
      !["allof", "anyof"].includes(logic) ||
      !["folder", "label", "none"].includes(action) ||
      !model.rules.length
    )
      fail("Add at least one condition.");
    const rules = model.rules.map((r, i) =>
      condition(r, "Condition " + (i + 1)),
    );
    const exceptions = model.exceptions.map((r, i) =>
      condition(r, "Exception " + (i + 1)),
    );
    const all = [...rules, ...exceptions];
    const filing = action !== "none";
    if (filing && (!target || /[\x00-\x1f\x7f]/.test(target)))
      fail("Enter the exact " + action + " name from Proton Mail.");
    if (!filing && !star && !seen) fail("Choose at least one action.");
    const extensions = [],
      actions = [],
      descriptions = [];
    if (filing) extensions.push("fileinto");
    if (star || seen) extensions.push("imap4flags");
    if (all.some((r) => r.kind === "envelope")) extensions.push("envelope");
    if (star) {
      actions.push("addflag " + quote("\\Flagged") + ";");
      descriptions.push("star it");
    }
    if (seen) {
      actions.push("addflag " + quote("\\Seen") + ";");
      descriptions.push("mark it as read");
    }
    if (filing) {
      actions.push("fileinto " + quote(target) + ";");
      descriptions.push(
        (action === "folder" ? "move it to the folder" : "apply the label") +
          " “" +
          target +
          "”",
      );
    }
    const base = group(
      logic,
      rules.map((r) => r.code),
    );
    const expression = exceptions.length
      ? group("allof", [
          base,
          "not " +
            group(
              "anyof",
              exceptions.map((r) => r.code),
            ),
        ])
      : base;
    const script =
      "require [" +
      extensions.map(quote).join(", ") +
      "];\n\nif " +
      expression +
      " {\n    " +
      actions.join("\n    ") +
      "\n}\n";
    const summary =
      "If " +
      rules.map((r) => r.phrase).join(logic === "allof" ? " and " : " or ") +
      ", " +
      descriptions.join(" and ") +
      ".";
    const skip = exceptions.length
      ? " Skip if " + exceptions.map((r) => r.phrase).join(" or ") + "."
      : "";
    function evaluate(message) {
      for (const item of all) {
        if (
          !item.address ||
          !Object.hasOwn(message, item.sample) ||
          !message[item.sample].trim()
        )
          continue;
        if (
          message[item.sample]
            .split(",")
            .some((value) => !/^[^\s@,<>]+@[^\s@,<>]+$/.test(value.trim()))
        )
          return (
            "Use complete email addresses for " +
            item.title +
            ", such as name@example.org."
          );
      }
      const matched = rules.map((r) => r.matches(message));
      const blocked = exceptions.findIndex((r) => r.matches(message));
      if (blocked !== -1) return "Skipped by exception " + (blocked + 1) + ".";
      if (logic === "allof" ? !matched.every(Boolean) : !matched.some(Boolean))
        return logic === "allof"
          ? "No match. Condition " +
              (matched.indexOf(false) + 1) +
              " did not match."
          : "No match. None of the conditions matched.";
      return "Matches. This filter would " + descriptions.join(" and ") + ".";
    }
    return { script, summary: summary + skip, all, evaluate };
  }
  return { fields, options, operators, compile };
})();
if (typeof window !== "undefined") window.SieveRules = SieveRules;
if (typeof module !== "undefined") module.exports = SieveRules;
