// Fabrique de balises du site : la même que React, avec les textes choisis depuis Dzaryx (lib/tx.js). Branchée par jsconfig.json + next.config.js.
import { Fragment, jsx as j, jsxs as js } from 'react/jsx-runtime';
import { txProps } from '../lib/tx';
export { Fragment };
export const jsx = (t, p, k) => j(t, txProps(t, p), k);
export const jsxs = (t, p, k) => js(t, txProps(t, p), k);
