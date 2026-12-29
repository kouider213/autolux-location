import { Fragment, jsxDEV as d } from 'react/jsx-dev-runtime';
import { txProps } from '../lib/tx';
export { Fragment };
export const jsxDEV = (t, p, ...r) => d(t, txProps(t, p), ...r);
