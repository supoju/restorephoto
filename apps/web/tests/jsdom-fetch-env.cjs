'use strict';

// Custom Jest test environment: jsdom + Node 22 WHATWG fetch globals.
//
// Why this exists:
//   Stage 11C-FE api-client consumes WHATWG fetch globals directly so
//   the boundary module is identical at runtime and under test.
//   jest-environment-jsdom@29 + jsdom@25 do NOT expose Response etc.
//   on the test realm (jsdom upstream doesn't include them by default).
//   Adding them via setupFilesAfterEnv fails because Jest's per-test
//   sandbox is a vm.Context that hides Node's globals — even
//   (0, eval)('Response') throws ReferenceError inside the test.
//
// The fix: extend the official jest-environment-jsdom and assign the
// constructors onto the jsdom `window` from THIS file, where Node's
// globals are still in scope. The jsdom window is the test's `global`,
// so any test that does `new Response(...)` resolves through our
// polyfill.
//
// No new runtime dependency: we just re-export Node 22's native
// fetch/Response/Headers/Request/FormData. They are real globals here
// in the env-setup file. If a future Node version loses them, the
// fallback below will fail loudly rather than silently regress.
//
// Single source of truth: this env file is the ONLY place that wires
// Response etc. into the Jest jsdom realm. Tests don't have to know.

const JSDOMEnvironment = require('jest-environment-jsdom').default;

function readGlobal(name) {
  // Node 22 exposes Response/Headers/Request/fetch/FormData as real
  // globals. We capture them at env-setup time so the per-test sandbox
  // can re-expose them on its jsdom window.
  // eslint-disable-next-line no-undef
  return globalThis[name];
}

class JsdomFetchEnvironment extends JSDOMEnvironment {
  constructor(config, context) {
    super(config, context);
    const w = this.dom && this.dom.window;
    if (!w) {
      throw new Error('jsdom window missing in custom test env');
    }
    const target = w;
    const names = ['Response', 'Headers', 'Request', 'fetch', 'FormData'];
    for (const name of names) {
      const ctor = readGlobal(name);
      if (typeof ctor !== 'function') {
        throw new Error(
          'jsdom-fetch-env requires Node globals Response/Headers/Request/fetch/FormData ' +
            '(Node 18+). Missing: ' +
            name +
            '. Cannot run tests.'
        );
      }
      target[name] = ctor;
    }
  }
}

module.exports = JsdomFetchEnvironment;
