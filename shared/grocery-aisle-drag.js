export function aisleDrag({node,canMove,read,onOrder,motion}){
 const list=node.querySelector('#store-location-rows');let disposed=false,dragging=false;
 const sortable=new window.Sortable(list,{
  draggable:'.store-location',handle:'[data-location-drag]',filter:()=>!canMove(),preventOnFilter:false,
  forceFallback:true,fallbackOnBody:false,fallbackTolerance:4,delay:150,delayOnTouchOnly:true,touchStartThreshold:6,
  animation:motion.enabled('reorder')?180:0,scrollSensitivity:55,scrollSpeed:10,
  ghostClass:'store-aisle-placeholder',chosenClass:'store-aisle-chosen',fallbackClass:'store-aisle-float',
  onChoose(){if(!disposed&&canMove()){read();sortable.option('animation',motion.enabled('reorder')?180:0);}},
  onMove(){return !disposed&&canMove();},
  onStart(){dragging=true;},
  onEnd(){
   dragging=false;if(disposed||!canMove())return;
   const ids=[...list.children].filter(row=>row.matches('.store-location:not(.store-aisle-float)')).map(row=>row.dataset.locationId);
   onOrder(ids);
  }
 });
 return {isDragging:()=>dragging,dispose(){if(disposed)return;disposed=true;dragging=false;sortable.destroy();}};
}
