import {useEffect,useState} from 'react';
import {getRecent,clearRecent,type RecentDocument} from '../../navigation/recentDocuments';
export default function RecentDocuments({base}:{base:string}){const [items,setItems]=useState<RecentDocument[]>([]);useEffect(()=>setItems(getRecent(base)),[base]);return items.length?<section className="pp-recent"><h2>Недавно открытые</h2><ul>{items.map(item=><li key={item.route}><a href={item.route}>{item.title}</a></li>)}</ul><button type="button" onClick={()=>{clearRecent(base);setItems([])}}>Очистить историю</button></section>:null}
