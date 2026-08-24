// Setup file for Stage 11C-FE tests. Runs after the test framework is
// installed but before each test file is evaluated.
//
// The fetch globals (Response, Headers, Request, fetch, FormData) are
// installed by tests/jsdom-fetch-env.cjs at environment-setup time, so
// this file only needs to wire jest-dom matchers. Any defensive
// re-installation here would be redundant.
import '@testing-library/jest-dom';
