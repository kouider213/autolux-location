export { default } from '../../../components/ImportLanding';
import dict from '../../../lib/dict-en';
import { addDict } from '../../../lib/i18n';
import { IMPORT_PAGES, importProps } from '../../../lib/importPages';

addDict('en', dict);   // menu et pied de page dans la bonne langue dès le serveur
export const getStaticPaths = () => ({ paths: IMPORT_PAGES.map((p) => p.en), fallback: false });
export const getStaticProps = ({ params }) => ({ props: importProps(`/en/import/${params.page}`, 'en') });
