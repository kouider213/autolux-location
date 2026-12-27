import SeoLanding from './SeoLanding';
import ImportTools from './ImportTools';
import ImportModels from './ImportModels';

export default function ImportLanding({ first, models = false, ...p }) {
  return <SeoLanding {...p} country>{models && <ImportModels pageLang={p.pageLang} />}<ImportTools pageLang={p.pageLang} first={first} /></SeoLanding>;
}
