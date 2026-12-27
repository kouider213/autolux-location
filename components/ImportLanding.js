import SeoLanding from './SeoLanding';
import ImportTools from './ImportTools';

export default function ImportLanding({ first, ...p }) {
  return <SeoLanding {...p} country><ImportTools pageLang={p.pageLang} first={first} /></SeoLanding>;
}
