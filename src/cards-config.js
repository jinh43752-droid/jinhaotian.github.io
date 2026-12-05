// Personal content comes from content.json; upstream rendering fields remain compatible.
const response=await fetch(new URL('../content.json',import.meta.url));
if(!response.ok)throw new Error('无法读取个人内容');
export const PERSONAL_CONTENT=await response.json();
export const PACK_BRAND = { logo: 'hello.' };
export const PACK_THEMES = [
  { name: 'CLAY', code: 'VOL.01', color: '#bb745b', highlight: '#d69b83', shadow: '#905442' },
  { name: 'APRICOT', code: 'VOL.01', color: '#cc935e', highlight: '#e8b98d', shadow: '#a77348' },
  { name: 'HONEY', code: 'VOL.01', color: '#d9b65f', highlight: '#eecf87', shadow: '#af8b48' },
  { name: 'SKY', code: 'VOL.01', color: '#9ebfcf', highlight: '#c5dce4', shadow: '#789eaf' },
  { name: 'COBALT', code: 'VOL.01', color: '#688fb5', highlight: '#92b0cc', shadow: '#486b8e' },
  { name: 'BLACK', code: 'VOL.01', color: '#252427', highlight: '#454448', shadow: '#121113' },
  { name: 'WHITE', code: 'VOL.01', color: '#f4f1eb', highlight: '#fffdf9', shadow: '#d1cbc1', darkInk: true },
];
export const PACK_PATTERNS = ['dots', 'checks', 'rays', 'diamonds'];
export const PACK_ARTWORK = ['smirk', 'grumpy', 'surprised', 'excited']
  .map(expression => `assets/personal/pack/${expression}-cutout.webp`);
export const RARITY_META={common:{rank:1,aura:'transparent',shockColor:'#ffffff',autoFlip:true},rare:{rank:2,aura:'#ac8bdb',shockColor:'#bba4ff',autoFlip:true},holo:{rank:3,aura:'#aab4e8',shockColor:'#c4b4f3',autoFlip:true},ultra:{rank:4,aura:'#dbb4a7',shockColor:'#ead1a7',autoFlip:true},secret:{rank:5,aura:'#edafcb',shockColor:'#eac0df',autoFlip:true}};
const types=['ORIGIN','GROWTH','JOURNEY','MAKING','ORBIT','PRISM','SPARK','CONNECT'];
export const CARD_POOL = PERSONAL_CONTENT.cards.map((card, index) => ({
  id: card.id,
  name: card.title,
  english: card.english,
  number: card.number,
  tag: types[index],
  trait: card.kicker,
  serial: `${card.number}/008`,
  rarity: 'holo',
  rarityMark: '✦',
  rarityLabel: index >= 4 && index <= 6 ? '精选作品' : '个人典藏',
  frameBg: `linear-gradient(145deg,color-mix(in srgb,${card.accent} 26%,#fff8ef),color-mix(in srgb,${card.accent} 42%,#fdf6ec))`,
  plaqueBg: `linear-gradient(180deg,color-mix(in srgb,${card.accent} 17%,#fff9f4),color-mix(in srgb,${card.accent} 26%,#fbf7ef))`,
  edgeColor: card.accent,
  textColor: '#302638',
  windowBg: `radial-gradient(ellipse at 30% 25%,color-mix(in srgb,${card.accent} 50%,white),${card.accent})`,
  character: { image: card.art, rigged: false },
  print: card.print,
  preview: card.preview ?? {
    summary: card.summary ?? card.kicker ?? card.title,
    topics: (card.sections ?? []).slice(0, 2).map(section => section.title),
  },
  coverArt: card.coverArt,
  artCrop: card.artCrop,
  coverCrop: card.artCrop ? card.coverCrop : undefined,
}));
