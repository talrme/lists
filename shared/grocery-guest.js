import {config} from '../config.js?v=lists-95c4f';
import {connectGuest} from './grocery-guest-client.js?v=1';
import {createGuestShopping} from './grocery-guest-ui.js?v=1';

const shopping=createGuestShopping({host:document.querySelector('#guest-shopping'),config,token:location.hash.slice(1),connect:connectGuest});
void shopping.start();
window.addEventListener('pagehide',()=>shopping.dispose());
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
