import {validShareToken} from './grocery-sharing.js?v=1';
import {refsFor,reduceCommand} from './grocery-core.js?v=7';

export async function connectGuest({config,token,onState}){
 if(!validShareToken(token))throw Error('This shopping link is invalid.');
 const version='13.3.0',[apps,authSdk,sdk]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${version}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`),import(`https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`)]);
 const app=apps.initializeApp(config.firebase,'lists-guest-'+token),auth=authSdk.getAuth(app),db=sdk.getFirestore(app);
 // Separate Firebase app/persistence keeps the household Google account untouched.
 try{await authSdk.setPersistence(auth,authSdk.browserLocalPersistence);}catch{await authSdk.setPersistence(auth,authSdk.inMemoryPersistence);}await auth.authStateReady();if(!auth.currentUser)await authSdk.signInAnonymously(auth);
 if(!auth.currentUser.isAnonymous)throw Error('This guest session could not be opened.');
 const uid=auth.currentUser.uid,shareRef=sdk.doc(db,'groceryShares',token);let share,rows=[],loaded=false,shareReady=false,busy=false,closed=false,disposed=false,timer,stops=[],error='';
 const emit=()=>{if(!disposed)onState({share,rows,ready:loaded&&shareReady&&navigator.onLine&&!closed,busy,closed,error});};
 function finish(message){if(disposed||closed)return;closed=true;error=message;rows=[];clearTimeout(timer);stops.forEach(stop=>stop());stops=[];emit();}
 function fail(failure){if(failure.code==='permission-denied'||failure.code==='not-found')finish('This shopping link has expired or been revoked.');else{error='Connection lost. Reconnect to continue shopping.';loaded=false;emit();}}
 function accept(value){share=value;if(value.revoked||value.expiresAt.toMillis()<=Date.now()){finish('This shopping link has expired or been revoked.');return false;}clearTimeout(timer);timer=setTimeout(()=>finish('This shopping link has expired.'),Math.min(2147483647,Math.max(1,value.expiresAt.toMillis()-Date.now())));return true;}
 const snapshot=await sdk.getDocFromServer(shareRef);if(!snapshot.exists())throw Error('This shopping link is unavailable.');if(!accept(snapshot.data()))return {command:async()=>{throw Error(error);},dispose(){disposed=true;}};
 try{await sdk.setDoc(sdk.doc(db,'groceryGuestSessions',uid),{shareId:token});}catch(failure){clearTimeout(timer);throw failure;}
 const root=(collection,id)=>sdk.doc(db,'listSpaces',share.space,'environments',share.environment,collection,id);
 stops.push(sdk.onSnapshot(shareRef,{includeMetadataChanges:true},snapshot=>{if(closed)return;if(!snapshot.exists()){finish('This shopping link is unavailable.');return;}shareReady=!snapshot.metadata.fromCache;if(accept(snapshot.data()))emit();},fail));
 const query=sdk.query(sdk.collection(db,'listSpaces',share.space,'environments',share.environment,'groceries'),sdk.where('type','in',['item','catalog','store']));
 stops.push(sdk.onSnapshot(query,{includeMetadataChanges:true},snapshot=>{if(closed)return;rows=snapshot.docs.map(doc=>({collection:'groceries',id:doc.id,...doc.data()}));loaded=!snapshot.metadata.fromCache;error='';emit();},fail));
 function online(){if(closed)return;error='';void sdk.enableNetwork(db).catch(fail);emit();}
 function offline(){loaded=false;shareReady=false;error='Offline. Reconnect before making changes.';void sdk.disableNetwork(db).catch(()=>{});emit();}
 window.addEventListener('online',online);window.addEventListener('offline',offline);if(!navigator.onLine)offline();emit();
 function writable(){if(closed||disposed||share.expiresAt.toMillis()<=Date.now())throw Error('This shopping link has expired or been revoked.');if(!navigator.onLine||!loaded||!shareReady)throw Error('Reconnect before making changes.');}
 return {
  async command(draft){
   writable();if(busy)throw Error('Wait for the current change to finish.');
   if(!['write','purchase','undo'].includes(draft.action)||draft.action==='write'&&(!share.allowAdd||!draft.rows?.length||draft.rows.some(row=>row.kind!=='add'||row.increase)))throw Error('This shopping link does not allow that change.');
   const prefix='guest-'+uid+'-',id=prefix+crypto.randomUUID(),command={...draft,id,at:Date.now(),rememberDefaults:false,...(draft.action==='purchase'?{purchaseId:prefix+crypto.randomUUID(),storeId:share.storeId||''}:{})};
   if(command.action==='undo'&&!command.purchaseId.startsWith(prefix))throw Error('Only your purchases can be undone here.');
   busy=true;error='';emit();
   try{
    const refs=refsFor(command).map(([collection,id])=>root(collection,id)),receipt=root('groceryCommands',id);
    const results=await sdk.runTransaction(db,async tx=>{writable();const [received,...snapshots]=await Promise.all([tx.get(receipt),...refs.map(ref=>tx.get(ref))]);writable();const values=snapshots.flatMap((snap,index)=>snap.exists()?[{collection:refsFor(command)[index][0],id:snap.id,...snap.data()}]:[]);if(received.exists())return values;const changes=reduceCommand(values,command,{reconcile:true});for(const {collection,id,...data}of changes)tx.set(root(collection,id),{...data,updatedAt:sdk.serverTimestamp()});tx.set(receipt,{actor:uid,createdAt:sdk.serverTimestamp()});return changes;});
    return {command,results};
   }catch(failure){if(failure.code==='permission-denied')finish('This shopping link has expired or been revoked.');throw failure;}
   finally{busy=false;emit();}
  },
  dispose(){if(disposed)return;disposed=true;clearTimeout(timer);stops.forEach(stop=>stop());window.removeEventListener('online',online);window.removeEventListener('offline',offline);rows=[];}
 };
}
