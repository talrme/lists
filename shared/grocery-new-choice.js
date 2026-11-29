export const newChoiceValue='__lists_add_new__';
export function newChoice(select,{label,maxLength,onCreate,readOnly}){
 const form=select.form,box=document.createElement('div');box.className='grocery-new-choice';box.hidden=true;
 const id='new-choice-'+crypto.randomUUID();
 box.innerHTML=`<label for="${id}"></label><div><input id="${id}" maxlength="${maxLength}" autocomplete="off"><button type="button" class="icon-button" data-choice-add title="Add"><i data-lucide="check" aria-hidden="true"></i></button><button type="button" class="icon-button" data-choice-cancel title="Cancel"><i data-lucide="x" aria-hidden="true"></i></button></div><small role="alert" class="grocery-choice-error"></small>`;
 box.querySelector('label').textContent=label;select.after(box);
 const input=box.querySelector('input'),error=box.querySelector('[role=alert]'),add=box.querySelector('[data-choice-add]'),cancel=box.querySelector('[data-choice-cancel]');
 add.setAttribute('aria-label','Add '+label.toLowerCase());cancel.setAttribute('aria-label','Cancel '+label.toLowerCase());
 function hide(){box.hidden=true;input.required=false;input.value='';error.textContent='';}
 function finish(){
  if(box.hidden)return;if(readOnly())throw Error('Return to your household to edit.');
  const name=input.value.trim();if(!name||name.length>maxLength)throw Error('Enter '+label.toLowerCase()+'.');
  const choice=onCreate(name);let option=[...select.options].find(option=>option.value===choice.value);
  if(!option){option=new Option(choice.label,choice.value);select.insertBefore(option,[...select.options].find(option=>option.value===newChoiceValue)||null);}
  select.value=choice.value;hide();select.dispatchEvent(new Event('change',{bubbles:true}));
 }
 let previous=select.value;
 select.addEventListener('change',()=>{
  if(select.value!==newChoiceValue){previous=select.value;hide();return;}
  select.value=previous;if(readOnly()||form.dataset.saving)return;
  box.hidden=false;input.required=true;input.focus({preventScroll:true});
 });
 add.onclick=()=>{if(readOnly()||form.dataset.saving)return;try{finish();select.focus({preventScroll:true});}catch(failure){error.textContent=failure.message;}};
 cancel.onclick=()=>{hide();select.focus({preventScroll:true});};
 input.onkeydown=event=>{if(event.isComposing)return;if(event.key==='Enter'){event.preventDefault();event.stopPropagation();add.click();}else if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel.click();}};
 if(readOnly()){select.disabled=true;box.querySelectorAll('button,input').forEach(control=>control.disabled=true);}
 return {finish,cancel:hide,sync(){previous=select.value;}};
}
