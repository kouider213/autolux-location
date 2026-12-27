export { default } from '../components/ImportLanding';
import { importProps } from '../lib/importPages';

export const getStaticProps = () => ({ props: importProps('/quelle-voiture-importer-algerie') });
