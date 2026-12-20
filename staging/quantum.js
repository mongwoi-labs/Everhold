// Experimental offline E2EE package format. Native WebCrypto only; no downgrade.
// Not an HPKE implementation, nor an independently reviewed protocol.
const FORMAT='everhold-pq-package-v1';
const ID='everhold-pq-identity-v1';
const KEM='MLKEM768-X25519',SIG='ML-DSA-65',AEAD='AES-GCM';
const LIMIT=1024*1024;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const subtle=()=>globalThis.crypto?.subtle;
function b64(data){
 const bytes=new Uint8Array(data);let text='';
 for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(text);
}
function decode(value,min,max=min){
 if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('Invalid encoding');
 const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 if(bytes.length<min||bytes.length>max||b64(bytes)!==value)throw Error('Invalid encoding length');
 return bytes;
}
function object(raw,limit){
 if(typeof raw!=='string'||raw.length>limit)throw Error('Invalid package size');
 const value=JSON.parse(raw);
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid package');
 return value;
}
function canonical(raw,value){
 if(JSON.stringify(value)!==raw)throw Error('Noncanonical or unexpected fields');
 return value;
}
function hex(buffer){return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');}
function fingerprintShape(value){return typeof value==='string'&&/^[a-f0-9]{128}$/.test(value);}
function native(){
 const s=subtle();
 if(!s||typeof s.encapsulateKey!=='function'||typeof s.decapsulateKey!=='function')throw Error('Native hybrid PQC unavailable; no fallback');
 return s;
}
export async function readIdentity(raw,verifiedFingerprint){
 const v=object(raw,10000);
 if(v.format!==ID||v.kem!==KEM||v.signature!==SIG)throw Error('Unsupported identity');
 decode(v.encryptionKey,1216);decode(v.signingKey,1952);
 const value=canonical(raw,{format:ID,kem:KEM,signature:SIG,encryptionKey:v.encryptionKey,signingKey:v.signingKey});
 const fingerprint=hex(await native().digest('SHA-512',encoder.encode(raw)));
 if(!fingerprintShape(verifiedFingerprint)||fingerprint!==verifiedFingerprint)throw Error('Identity fingerprint not verified');
 return Object.freeze({...value,fingerprint});
}
export async function createIdentity(){
 const s=native();
 const encryption=await s.generateKey(KEM,false,['encapsulateKey','decapsulateKey']);
 const signing=await s.generateKey(SIG,false,['sign','verify']);
 if(encryption.privateKey.extractable||signing.privateKey.extractable)throw Error('Private key export is forbidden');
 const publicIdentity=JSON.stringify({format:ID,kem:KEM,signature:SIG,encryptionKey:b64(await s.exportKey('raw-public',encryption.publicKey)),signingKey:b64(await s.exportKey('raw-public',signing.publicKey))});
 const fingerprint=hex(await s.digest('SHA-512',encoder.encode(publicIdentity)));
 // Secret handles remain inside this closure; no persistent key storage or recovery.
 let disposed=false;
 function check(){if(disposed)throw Error('Identity session ended');}
 async function seal(plaintext,recipientRaw,verifiedRecipient){
  check();
  if(typeof plaintext!=='string')throw Error('Text payload required');
  const data=encoder.encode(plaintext);
  if(data.length===0||data.length>LIMIT)throw Error('Payload too large or empty');
  try{
   const recipient=await readIdentity(recipientRaw,verifiedRecipient);check();
   if(recipient.fingerprint===fingerprint)throw Error('Use a distinct recipient');
   const key=await s.importKey('raw-public',decode(recipient.encryptionKey,1216),KEM,false,['encapsulateKey']);
   const result=await s.encapsulateKey(KEM,key,{name:AEAD,length:256},false,['encrypt']);
   if(result.sharedKey.extractable||result.sharedKey.algorithm.length!==256)throw Error('Unexpected shared key');
   const nonce=crypto.getRandomValues(new Uint8Array(12));
   const header={format:FORMAT,kem:KEM,signature:SIG,cipher:'AES-256-GCM',sender:fingerprint,recipient:recipient.fingerprint,encapsulation:b64(result.ciphertext),nonce:b64(nonce)};
   decode(header.encapsulation,1120);
   const encrypted=await s.encrypt({name:AEAD,iv:nonce,tagLength:128,additionalData:encoder.encode(JSON.stringify(header))},result.sharedKey,data);
   const body={...header,data:b64(encrypted)};
   const signature=b64(await s.sign(SIG,signing.privateKey,encoder.encode(JSON.stringify(body))));
   decode(signature,3309);check();
   return JSON.stringify({...body,proof:signature});
  }finally{data.fill(0);}
 }
 async function open(raw,senderRaw,verifiedSender){
  check();
  const sender=await readIdentity(senderRaw,verifiedSender);check();
  const v=object(raw,2*LIMIT+16000);
  if(v.format!==FORMAT||v.kem!==KEM||v.signature!==SIG||v.cipher!=='AES-256-GCM'||v.sender!==sender.fingerprint||v.recipient!==fingerprint)throw Error('Wrong identities or algorithms');
  const encapsulation=decode(v.encapsulation,1120),nonce=decode(v.nonce,12),data=decode(v.data,17,LIMIT+16),proof=decode(v.proof,3309);
  const header={format:FORMAT,kem:KEM,signature:SIG,cipher:'AES-256-GCM',sender:sender.fingerprint,recipient:fingerprint,encapsulation:v.encapsulation,nonce:v.nonce};
  const body={...header,data:v.data};
  canonical(raw,{...body,proof:v.proof});
  const verifyKey=await s.importKey('raw-public',decode(sender.signingKey,1952),SIG,false,['verify']);
  if(!await s.verify(SIG,verifyKey,proof,encoder.encode(JSON.stringify(body))))throw Error('Sender signature invalid');
  check();
  const key=await s.decapsulateKey(KEM,encryption.privateKey,encapsulation,{name:AEAD,length:256},false,['decrypt']);
  if(key.extractable||key.algorithm.length!==256)throw Error('Unexpected shared key');
  const plain=new Uint8Array(await s.decrypt({name:AEAD,iv:nonce,tagLength:128,additionalData:encoder.encode(JSON.stringify(header))},key,data));
  try{check();return decoder.decode(plain);}finally{plain.fill(0);}
 }
 return Object.freeze({publicIdentity,fingerprint,seal,open,dispose(){disposed=true;}});
}
