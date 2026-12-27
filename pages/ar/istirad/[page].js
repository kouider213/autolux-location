export { default } from '../../../components/ImportLanding';
import dict from '../../../lib/dict-ar';
import { addDict } from '../../../lib/i18n';
import { IMPORT_PAGES, importStatic } from '../../../lib/importPages';

addDict('ar', dict);   // menu et pied de page dans la bonne langue dès le serveur
export const getStaticPaths = () => ({ paths: IMPORT_PAGES.map((p) => p.ar), fallback: false });
export const getStaticProps = ({ params }) => importStatic(`/ar/istirad/${params.page}`, 'ar');
