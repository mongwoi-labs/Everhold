import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdentity,readIdentity} from '../staging/quantum.js';
test('native hybrid KEM and ML-DSA round trip, identity binding and tamper rejection',async()=>{
 const alice=await createIdentity(),bob=await createIdentity(),eve=await createIdentity();
 const text='Non-sensitive test payload';
 assert.equal((await readIdentity(alice.publicIdentity,alice.fingerprint)).fingerprint,alice.fingerprint);
 await assert.rejects(readIdentity(alice.publicIdentity,bob.fingerprint));
 const raw=await alice.seal(text,bob.publicIdentity,bob.fingerprint);
 assert.ok(!raw.includes(text));assert.equal(await bob.open(raw,alice.publicIdentity,alice.fingerprint),text);
 assert.notEqual(raw,await alice.seal(text,bob.publicIdentity,bob.fingerprint));
 await assert.rejects(eve.open(raw,alice.publicIdentity,alice.fingerprint));
 await assert.rejects(bob.open(raw,eve.publicIdentity,eve.fingerprint));
 await assert.rejects(alice.seal(text,bob.publicIdentity,eve.fingerprint));
 await assert.rejects(alice.seal('',bob.publicIdentity,bob.fingerprint));
 const flip=value=>(value[0]==='A'?'B':'A')+value.slice(1);
 for(const field of ['encapsulation','nonce','data','proof']){
  const obj=JSON.parse(raw);obj[field]=flip(obj[field]);await assert.rejects(bob.open(JSON.stringify(obj),alice.publicIdentity,alice.fingerprint));
 }
 const downgrade=JSON.parse(raw);downgrade.kem='X25519';await assert.rejects(bob.open(JSON.stringify(downgrade),alice.publicIdentity,alice.fingerprint));
 await assert.rejects(bob.open(raw.replace('{"format":','{"format":"everhold-pq-package-v1","format":'),alice.publicIdentity,alice.fingerprint));
 bob.dispose();await assert.rejects(bob.open(raw,alice.publicIdentity,alice.fingerprint));
 alice.dispose();eve.dispose();
});
