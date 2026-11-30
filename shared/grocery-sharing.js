export const validShareToken=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
export function newShareToken(){return [...crypto.getRandomValues(new Uint8Array(32))].map(value=>value.toString(16).padStart(2,'0')).join('');}
export function groceryShareUrl(base,token){if(!validShareToken(token))throw Error('Invalid shopping link.');const url=new URL('guest.html',base);url.search='';url.hash=token;return url.href;}

export function grocerySharing({sdk,db,getScope}){
 const ref=id=>sdk.doc(db,'groceryShares',id);
 function scope(){const value=getScope();if(!value?.uid||value.preview||!value.ready)throw Error('Return to your connected household to share groceries.');return value;}
 const same=value=>{const now=getScope();return now?.uid===value.uid&&now?.space===value.space&&now?.environment===value.environment&&now?.preview===value.preview;};
 return {
  watch(receive,fail){const current=scope();return sdk.onSnapshot(sdk.query(sdk.collection(db,'groceryShares'),sdk.where('space','==',current.space),sdk.where('environment','==',current.environment)),snapshot=>{if(same(current))receive(snapshot.docs.map(doc=>({id:doc.id,...doc.data()})).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0)));},error=>{if(same(current))fail(error);});},
  async create({days=2,allowAdd=true,storeId=''}){
   const current=scope();if(!navigator.onLine)throw Error('Connect before creating a shopping link.');if(![2,14].includes(days)||typeof allowAdd!=='boolean'||typeof storeId!=='string'||storeId.length>100)throw Error('Choose valid sharing options.');
   const id=newShareToken(),data={space:current.space,environment:current.environment,createdBy:current.uid,createdAt:sdk.serverTimestamp(),expiresAt:sdk.Timestamp.fromMillis(Date.now()+days*86400000),revoked:false,allowAdd,storeId};
   await sdk.setDoc(ref(id),data);const saved=await sdk.getDocFromServer(ref(id));if(!saved.exists())throw Error('The shopping link could not be verified.');return {id,...saved.data()};
  },
  async revoke(id){
   const current=scope();if(!navigator.onLine||!validShareToken(id))throw Error('Connect before revoking a shopping link.');
   await sdk.runTransaction(db,async tx=>{const saved=await tx.get(ref(id));if(!same(current))throw Error('Household changed. Reopen sharing.');if(!saved.exists()||saved.data().space!==current.space||saved.data().environment!==current.environment)throw Error('This link does not belong to this household.');tx.update(ref(id),{revoked:true});});
  }
 };
}
