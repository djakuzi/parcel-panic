import type { Options } from '@docusaurus/plugin-content-docs';
import { readingOrder } from './readingOrder';
type Generator = NonNullable<Options['sidebarItemsGenerator']>;
export const generateSidebarItems: Generator = async ({defaultSidebarItemsGenerator,...args}) => {
  const items = await defaultSidebarItemsGenerator(args);
  type Items = typeof items;
  const position = (item: Items[number]) => {
    const id = item.type === 'doc' ? item.id : item.type === 'category' ? item.label : '';
    const rank = readingOrder.findIndex(value => id.toLowerCase().includes(value.toLowerCase()));
    return rank < 0 ? readingOrder.length : rank;
  };
  const flatten = (children: Items): Items => children.flatMap<Items[number]>(item => {
    if (item.type !== 'category') return [item];
    const nested = flatten(item.items);
    if (!item.link && ['rules','sections'].includes(item.label.toLowerCase())) return nested;
    return [{...item,items:nested}];
  }).sort((a,b)=>position(a)-position(b));
  return flatten(items).filter(item => item.type !== 'doc' || item.id !== args.item.dirName+'/index');
};
