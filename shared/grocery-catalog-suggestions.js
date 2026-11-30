import {suggestions} from './grocery-catalog.js?v=2';
import {esc} from './task-fields.js?v=organizer1';

export function catalogSuggestions({root,input,list,getItems,canEdit,onChoose,onTyped}){
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);list.setAttribute('role','listbox');list.setAttribute('aria-label','Catalog suggestions');
 function hide(){list.hidden=true;list.replaceChildren();input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
 function show(){
  if(!root.isConnected||!canEdit())return;const matches=suggestions(getItems(),input.value);hide();
  list.innerHTML=matches.map((item,index)=>`<button type="button" role="option" tabindex="-1" aria-selected="false" id="${list.id}-${index}" data-catalog-choice="${esc(item.id)}"><span>${esc(item.name)}</span><small>${esc(item.category)}</small></button>`).join('');list.hidden=!matches.length;input.setAttribute('aria-expanded',String(!!matches.length));
 }
 function selected(){const id=!list.hidden?list.querySelector('[aria-selected=true]')?.dataset.catalogChoice:null;return getItems().find(item=>item.id===id&&!item.archived);}
 function choose(id){const item=getItems().find(item=>item.id===id&&!item.archived);if(item&&canEdit()&&onChoose(item)!==false){input.focus({preventScroll:true});hide();}}
 input.addEventListener('focus',show);input.addEventListener('click',show);input.addEventListener('input',show);
 input.addEventListener('keydown',event=>{
  if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='Escape'){if(!list.hidden){event.preventDefault();event.stopPropagation();hide();}return;}
  if(event.key==='Tab'){hide();return;}
  if(event.key==='Enter'){event.preventDefault();const item=selected();if(item)choose(item.id);else if(canEdit()&&onTyped()!==false)hide();return;}
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;if(list.hidden)show();const options=[...list.querySelectorAll('[data-catalog-choice]')];if(!options.length)return;
  event.preventDefault();const current=options.findIndex(option=>option.id===input.getAttribute('aria-activedescendant')),next=event.key==='ArrowDown'?Math.min(current+1,options.length-1):current<0?options.length-1:Math.max(current-1,0);
  options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===next)));input.setAttribute('aria-activedescendant',options[next].id);options[next].scrollIntoView({block:'nearest'});
 });
 list.addEventListener('click',event=>{const option=event.target.closest('[data-catalog-choice]');if(option){event.preventDefault();choose(option.dataset.catalogChoice);}});
 root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget))hide();});
 root.closest('form')?.addEventListener('pointerdown',event=>{if(!root.contains(event.target))hide();},true);
 hide();return {hide,selected};
}
