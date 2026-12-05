import {useEffect,useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import type {Props} from '@theme/DocItem/Content';
import OriginalContent from '@theme-original/DocItem/Content';
import {useReadingMode} from '../../../hooks/useReadingMode';
import {useReadingProgress} from '../../../hooks/useReadingProgress';
import {useDocumentInfo} from '../../../hooks/useDocumentInfo';
import {useBranchNavigation} from '../../../hooks/useBranchNavigation';
import {recordRecent} from '../../../navigation/recentDocuments';
import SectionCards from '../../../components/home/SectionCards';
import RecentDocuments from '../../../components/home/RecentDocuments';
export default function DocItemContent(props:Props){
 const {metadata}=useDoc(); const {siteConfig}=useDocusaurusContext(); const base=siteConfig.baseUrl;
 const {reading,toggle}=useReadingMode(); const progress=useReadingProgress(metadata.permalink); const info=useDocumentInfo(base,metadata.id); const branch=useBranchNavigation(base,metadata.id); const [copied,setCopied]=useState('');
 useEffect(()=>{recordRecent(base,metadata.permalink,metadata.title);setCopied('')},[base,metadata.permalink,metadata.title]);
 return <><div className="pp-reading-progress" aria-hidden="true" style={{transform:'scaleX('+progress+')'}}/><div className="pp-doc-toolbar"><button type="button" aria-pressed={reading} onClick={toggle}>{reading?'Выйти из режима чтения':'Режим чтения'}</button><button type="button" disabled={branch.busy} onClick={()=>void branch.switchBranch()}>Версия: {branch.label}</button></div><OriginalContent {...props}/>{metadata.id==='docs/index'&&<><SectionCards/><RecentDocuments base={base}/></>}{info&&<footer className="pp-doc-info">Ветка: {info.sourceRef}{info.doc.date&&' · Обновлено: '+info.doc.date} · <a href={'https://github.com/djakuzi/parcel-panic/blob/'+info.revision+'/'+info.doc.path}>Исходник</a> · <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(info.doc.text);setCopied('Скопировано')}catch{setCopied('Не удалось скопировать')}}}>Копировать Markdown</button><span role="status"> {copied}</span></footer>}</>;
}
