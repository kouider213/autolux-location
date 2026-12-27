export { default } from '../components/ImportLanding';
import { importStatic } from '../lib/importPages';

export const getStaticProps = () => importStatic('/dedouanement-voiture-algerie');
