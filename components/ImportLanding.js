import SeoLanding from './SeoLanding';
import ImportTools from './ImportTools';
import ImportModels from './ImportModels';
import { ImportCompare, ImportNav, ImportRules, ImportSteps } from './ImportPro';

/** Pages importation. kind : 'main' (accueil du service), 'calc' (douane), 'check' (droits), 'models', 'ccr'. */
export default function ImportLanding({ first, kind = '', models = false, rules, ...p }) {
  const l = { pageLang: p.pageLang }, compare = kind !== 'ccr' && first === 'calc' && !models;
  const ids = [...(models ? ['modeles'] : []), ...(compare || kind === 'main' ? ['comparer'] : []), ...(first === 'calc' ? ['calcul', 'verifier'] : ['verifier', 'calcul']), 'regles', ...(kind === 'main' ? ['modeles'] : [])];
  return (
    <SeoLanding {...p} country heroImg="/import/port.jpg">
      <ImportNav {...l} ids={ids} />
      {kind === 'main' && <ImportSteps {...l} />}
      {models && <div id="modeles" className="scroll-mt-28"><ImportModels {...l} /></div>}
      {(compare || kind === 'main') && <ImportCompare {...l} rules={rules} />}
      <ImportTools {...l} first={first} rules={rules} />
      <ImportRules {...l} rules={rules} />
      {kind === 'main' && <div id="modeles" className="scroll-mt-28"><ImportModels {...l} short /></div>}
    </SeoLanding>
  );
}
