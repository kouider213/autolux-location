export { default } from '../components/ImportLanding';
import { importStatic } from '../lib/importPages';

export const getStaticProps = () => importStatic('/voiture-moins-de-3-ans-algerie');
