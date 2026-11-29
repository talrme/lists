export function wholeQuantityStep(value,direction){
 const current=value==null||String(value).trim()===''||Number(value)===0?1:Number(value);
 if(![1,-1].includes(direction)||!Number.isFinite(current)||current<=0||current>9999)throw Error('Use a quantity between 0 and 9,999.');
 if(direction<0&&current<=1)return current;
 return Math.max(1,Math.min(9999,direction>0?Math.floor(current)+1:Math.ceil(current)-1));
}

export function bindQuantityStepper(form,readOnly){
 const input=form.querySelector('[name=quantity]'),buttons=[...form.querySelectorAll('[data-quantity-step]')];if(!input||!buttons.length)return;
 const sync=()=>{for(const button of buttons){try{button.disabled=readOnly()||input.validity.badInput||wholeQuantityStep(input.value,Number(button.dataset.quantityStep))===Number(input.value||1);}catch{button.disabled=true;}}};
 for(const button of buttons)button.onclick=()=>{if(readOnly()||form.dataset.saving)return;try{input.value=String(wholeQuantityStep(input.value,Number(button.dataset.quantityStep)));input.dispatchEvent(new Event('input',{bubbles:true}));}catch(error){form.querySelector('.inline-error').textContent=error.message;}};
 input.addEventListener('input',sync);sync();
}
