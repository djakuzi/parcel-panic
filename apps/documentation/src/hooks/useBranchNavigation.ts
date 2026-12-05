import {useState} from 'react';
import {loadManifest} from './useDocumentInfo';
const main='/parcel-panic/docs/',dev=main+'development/';
export function useBranchNavigation(base:string,id:string){const [busy,setBusy]=useState(false);const other=base===dev?main:dev;return{busy,other,label:other===dev?'development':'main',async switchBranch(){setBusy(true);try{const manifest=await loadManifest(other);const route=manifest.documents[id]?.route;window.location.assign(route&&route.startsWith(other)?route:other)}catch{window.location.assign(other)}}};}
