export const nailColors = {
  Pink:'#E59AB2','Baby Pink':'#F4C2C2','Dusty Pink':'#C9909E','Hot Pink':'#FF69B4',
  Fuchsia:'#D92184',Rose:'#D37D8A',Mauve:'#B784A7',Nude:'#D6B89B',
  Beige:'#D4BEA0',Ivory:'#FFFFF0',Cream:'#FFF0CF',White:'#FFFFFF',
  Peach:'#FFCBA4',Coral:'#FF7F6E',Orange:'#F28C28',Terracotta:'#C76B50',
  Red:'#C62838','Cherry Red':'#B21835',Burgundy:'#800020',Wine:'#722F37',
  Brown:'#8B5E3C',Chocolate:'#5C3317',Caramel:'#B9804B',Taupe:'#A58D7F',
  Yellow:'#F7D64A',Mustard:'#C7A32C',Gold:'#D4AF37','Rose Gold':'#B76E79',
  Silver:'#C0C0C0',Gray:'#91949A',Charcoal:'#45464B',Black:'#161619',
  Mint:'#AFCBB1',Sage:'#A3B18A',Green:'#4F8A50',Olive:'#80804A',
  Emerald:'#167D57',Teal:'#237D82',Turquoise:'#40C9C1','Sky Blue':'#A9D5EE',
  Blue:'#7D9BBD','Royal Blue':'#4169E1',Navy:'#1F3159',Lavender:'#C4B3E7',
  Lilac:'#C8A2C8',Purple:'#AE94D3',Plum:'#703A67',Violet:'#8057B3','Multi-color':'#D8AAD0',
};
const htmlEscape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function normalizeNailColor(value, allowAny = false) {
  if(typeof value !== 'string') return null;
  if(Object.hasOwn(nailColors,value) || (allowAny && value === 'Any')) return value;
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : null;
}
const colorBackground = color => color==='Multi-color'?'conic-gradient(#e59ab2,#ffd36b,#83bda5,#7d9bbd,#ae94d3,#e59ab2)':nailColors[color]||(color==='Any'?nailColors.Pink:color);
export function colorControl(id, selected, allowAny = false) {
  const color=normalizeNailColor(selected,allowAny)||'Pink';
  const custom=color.startsWith('#'), hex=custom?color:nailColors[color]||nailColors.Pink;
  const choices=[...(allowAny?['Any']:[]),...Object.keys(nailColors)];
  return `<div class="color-control" data-color-control="${id}"><label for="${id}-color">${allowAny?'Favorite color':'Nail color'}</label><div class="color-select-row"><span class="color-preview" data-color-swatch style="background:${colorBackground(color)}" aria-hidden="true"></span><select id="${id}-color" data-color-choice aria-label="${allowAny?'Favorite color':'Nail color'}">${choices.map(c=>`<option value="${c}" ${color===c?'selected':''}>${c}</option>`).join('')}<option value="Custom" ${custom?'selected':''}>Custom color…</option></select></div><input type="hidden" name="color" data-color-value value="${htmlEscape(color)}"><div class="custom-color-fields" data-color-custom ${custom?'':'hidden'}><label for="${id}-color-picker">Pick any color<input id="${id}-color-picker" type="color" data-color-picker value="${hex}" ${custom?'':'disabled'}></label><label for="${id}-color-hex">HEX code<input id="${id}-color-hex" type="text" data-color-hex value="${hex}" pattern="#[0-9A-Fa-f]{6}" maxlength="7" placeholder="#RRGGBB" required ${custom?'':'disabled'} autocomplete="off" spellcheck="false" title="Enter # followed by six hexadecimal characters, for example #A352C7."></label></div><p class="color-selection" data-color-label>${color==='Any'?'Open to any color':htmlEscape(color)}</p></div>`;
}
// One delegated listener also supports forms rendered after navigation.
if(typeof document !== 'undefined') {
  const updateColor = event => {
    const field=event.target,root=field.closest?.('[data-color-control]');
    if(!root || !field.matches('[data-color-choice],[data-color-picker],[data-color-hex]'))return;
    const choice=root.querySelector('[data-color-choice]'), picker=root.querySelector('[data-color-picker]'), hex=root.querySelector('[data-color-hex]');
    const custom=choice.value==='Custom';
    root.querySelector('[data-color-custom]').hidden=!custom;picker.disabled=!custom;hex.disabled=!custom;
    if(field===picker)hex.value=picker.value.toUpperCase();
    const color=normalizeNailColor(custom?hex.value:choice.value,true);
    if(!color)return;
    if(custom)picker.value=color;
    root.querySelector('[data-color-value]').value=color;
    root.querySelector('[data-color-swatch]').style.background=colorBackground(color);
    root.querySelector('[data-color-label]').textContent=color==='Any'?'Open to any color':color;
    root.dispatchEvent(new CustomEvent('fourward:colorchange',{bubbles:true,detail:{id:root.dataset.colorControl,color}}));
  };
  document.addEventListener('input',updateColor);
  document.addEventListener('change',updateColor);
}
