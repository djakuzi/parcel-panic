import Link from '@docusaurus/Link';
import {sections,groups} from '../../navigation/sections';
import {getDocumentSlug} from '../../config/documents';
export default function SectionCards(){return <div className="pp-sections">{groups.map(group=><section key={group}><h2>{group}</h2><div className="pp-section-grid">{sections.filter(s=>s.group===group).map(s=><Link key={s.dir} to={getDocumentSlug(s.dir+'/index.md')||'/'} className="pp-section-card"><strong>{s.title}</strong><span>{s.description}</span></Link>)}</div></section>)}</div>}
