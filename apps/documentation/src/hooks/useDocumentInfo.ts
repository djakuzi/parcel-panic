import {useEffect,useState} from 'react';
export type DocInfo={text:string;path:string;date:string;route:string};
type Manifest={revision:string;sourceRef:string;documents:Record<string,DocInfo>};
export async function loadManifest(base:string):Promise<Manifest>{const r=await fetch(base+'pp-documents.json');if(!r.ok)throw Error('Document metadata unavailable');return r.json()}
export function useDocumentInfo(base:string,id:string){const [info,setInfo]=useState<{doc:DocInfo;revision:string;sourceRef:string}|null>(null);useEffect(()=>{let active=true;setInfo(null);void loadManifest(base).then(m=>{if(active&&m.documents[id])setInfo({doc:m.documents[id],revision:m.revision,sourceRef:m.sourceRef})}).catch(()=>{});return()=>{active=false}},[base,id]);return info;}
