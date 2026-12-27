export { default } from '../components/ImportLanding';
import { importProps } from '../lib/importPages';

export const getStaticProps = () => ({ props: importProps('/voiture-moins-de-3-ans-algerie') });
