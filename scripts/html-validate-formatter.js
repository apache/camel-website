// html-validate formatter used by scripts/html-validate.js (check:html).
//
// Errors are printed in full, in the usual stylish format. Warnings are only
// counted: rules set to "warn" in .htmlvalidate.json (wcag/h30, wcag/h63) still
// fire on every page of the docs content, and printing each one would add
// hundreds of thousands of lines to the CI log. Instead the counts go on one
// marker line, which the runner sums across shards and prints as a summary.

const { formatterFactory } = require('html-validate');

const MARKER = '@@check-html-warnings ';
const stylish = formatterFactory('stylish');

module.exports = (results) => {
  const warnings = {};
  const errors = [];

  for (const result of results) {
    const seen = new Set();
    const errorMessages = [];
    for (const message of result.messages) {
      if (message.severity >= 2) {
        errorMessages.push(message);
        continue;
      }
      const count = (warnings[message.ruleId] ??= { messages: 0, files: 0 });
      count.messages++;
      if (!seen.has(message.ruleId)) {
        seen.add(message.ruleId);
        count.files++;
      }
    }
    if (errorMessages.length) {
      errors.push({ ...result, messages: errorMessages, errorCount: errorMessages.length, warningCount: 0 });
    }
  }

  const out = [];
  if (errors.length) out.push(stylish(errors));
  out.push(MARKER + JSON.stringify(warnings));
  return out.join('\n');
};

module.exports.MARKER = MARKER;
