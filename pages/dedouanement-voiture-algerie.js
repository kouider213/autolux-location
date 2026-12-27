export { default } from '../components/ImportLanding';
import { importProps } from '../lib/importPages';

export const getStaticProps = () => ({ props: importProps('/dedouanement-voiture-algerie') });
