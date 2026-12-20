import {
  DISCLOSURE_STAGES, GUARDIAN_ROLES,
  createEmptyState, duplicateResponsibilities, exportPlan,
  guardianVisibility, guardianWarnings, guardianConsentActive, migrateState, parseImport, playbookTemplates,
  responsibilityStatus, upsertRecord, resolveWorkspace
} from './core.js?v=099';
import { locales, translate } from './locales.js?v=099';
import {languages,normalizeLanguage} from './languages.js?v=099';
import {newSalt,deriveVaultKey,sealVault,openVault as decryptVault} from './vault.js?v=099';
import {taskSummary,taskTiming,reviewDue,mergeChecklist,validDay,calendarDay,calendarDays,nextDueDate} from './planner.js?v=099';

const STORAGE_KEY = 'everhold-plan-v2';
const LEGACY_KEY = 'everhold-demo-v1';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
const clone = value => JSON.parse(JSON.stringify(value));
const uid = () => crypto.randomUUID();

let storageFailed = false;
function readStorage(key) { try { return localStorage.getItem(key); } catch { storageFailed=true; return null; } }
function writeStorage(key,value) { try { localStorage.setItem(key,value); return true; } catch { storageFailed=true; return false; } }
function removeStorage(key) { try { localStorage.removeItem(key); return true; } catch { storageFailed=true; showStorageNotice(); return false; } }
function showStorageNotice() { const notice=$('storageNotice'); if (!notice) return; notice.hidden=!storageFailed; notice.textContent=language === 'bn' ? 'ব্রাউজারে তথ্য সংরক্ষণ বা মুছতে সমস্যা হয়েছে। পৃষ্ঠা বন্ধ করার আগে ব্যাকআপ নিন।' : 'Browser storage is unavailable or an operation failed. Export a backup before closing this page.'; }
let state=createEmptyState();
const VAULT_KEY='everhold-encrypted-v1';
let vaultKey=null,vaultSalt=null,vaultRaw=null,saveQueue=Promise.resolve(),saveFailed=false,pendingSaves=0,vaultDestination='prepare',vaultBusy=false,vaultRestoreRequired=false,vaultLocking=false;
let language = normalizeLanguage(readStorage('everhold-language') || state.settings.language);
let undoSnapshot = null;
let pendingUndoSnapshot = null;
function beginUndo() { pendingUndoSnapshot = clone(state); }


let toastTimer;

function setVaultStatus(message){$('vaultSaveStatus').textContent=message;$('vaultStatusTop').textContent=message;document.body.dataset.saveError=String(saveFailed);}
function hasLegacy(){return !!(readStorage(STORAGE_KEY)||readStorage(LEGACY_KEY));}
function consentLabel(status){return status==='Accepted'?'Consent recorded by you (unverified)':status==='Invited'?'Proposed — no invitation sent':status;}
function verifiedPayload(payload){const result=parseImport(JSON.stringify(payload));if(!result.ok)throw Error('Invalid plan in backup');if(result.state.settings.demoMode)throw Error('Example plans cannot be imported into the vault');return result.state;}
async function storeEncrypted(raw,expected){
 if(!navigator.locks)throw Error('This browser lacks safe local write coordination');
 await navigator.locks.request(VAULT_KEY,()=>{if(readStorage(VAULT_KEY)!==expected)throw Error('Vault changed in another tab');if(!writeStorage(VAULT_KEY,raw))throw Error('Could not write encrypted vault');});
}
function persist(action,{undo=false}={}){
 if(!vaultKey){render();return Promise.resolve(false);}if(vaultLocking)return Promise.resolve(false);
 if(undo){undoSnapshot=pendingUndoSnapshot||clone(state);pendingUndoSnapshot=null;}
 if(action)state.audit.unshift({at:new Date().toISOString(),action});
 state.audit=state.audit.slice(0,100);state.settings.language=language;state.settings.theme=theme;
 const payload=exportPlan(state),key=vaultKey,salt=vaultSalt;pendingSaves++;setVaultStatus('Saving encrypted changes…');
 saveQueue=saveQueue.then(async()=>{if(saveFailed||vaultKey!==key)throw Error('Save paused');const raw=await sealVault(key,salt,payload);await storeEncrypted(raw,vaultRaw);vaultRaw=raw;return true;}).catch(()=>{saveFailed=true;return false;}).then(ok=>{pendingSaves--;setVaultStatus(saveFailed?'Save failed — export an encrypted backup before closing.':pendingSaves?'Saving encrypted changes…':'Encrypted changes saved');return ok;});
 $('undoAction').disabled=!undoSnapshot;render();return saveQueue;
}
function updateVaultAccess(){const unlocked=!!vaultKey;document.body.dataset.vault=unlocked?'unlocked':'locked';$('readinessLocked').hidden=unlocked;$('readinessDetails').hidden=!unlocked;$('vaultAccessText').textContent=unlocked?'Lock':'Vault';$('vaultAccess').setAttribute('aria-label',unlocked?'Lock private vault':'Open private vault');$('removeLegacy').hidden=!hasLegacy();if(!unlocked)setVaultStatus('Vault locked');}
function showVault(destination='prepare',restore=false){
 vaultDestination=destination;vaultRestoreRequired=restore;const existing=!!readStorage(VAULT_KEY);
 $('vaultForm').reset();$('vaultTitle').textContent=restore?'Restore encrypted backup':existing?'Unlock your local vault':'Create your local vault';
 $('vaultDescription').textContent=existing?'Enter your original passphrase to unlock this device-local plan.':'Create your own encrypted plan. No account, cloud sync or automatic sharing.';
 $('vaultConfirmLabel').hidden=existing||restore;$('vaultConfirm').hidden=existing||restore;$('vaultConfirm').required=!existing&&!restore;
 $('legacyNotice').hidden=existing||restore||!hasLegacy();$('vaultMessage').textContent='';$('vaultSubmit').textContent=restore?'Restore vault':existing?'Unlock vault':'Create vault';openDialog('vaultDialog');
}
$('vaultRestoreFile').addEventListener('change',()=>{const restore=!!$('vaultRestoreFile').files[0],existing=!!readStorage(VAULT_KEY);$('vaultConfirmLabel').hidden=restore||existing;$('vaultConfirm').hidden=restore||existing;$('vaultConfirm').required=!restore&&!existing;});
$('closeVault').addEventListener('click',()=>{if(!vaultBusy)$('vaultDialog').close();});
$('vaultDialog').addEventListener('cancel',event=>{if(vaultBusy)event.preventDefault();});
$('vaultForm').addEventListener('submit',async event=>{
 event.preventDefault();if(vaultBusy)return;vaultBusy=true;$('vaultSubmit').disabled=true;$('closeVault').disabled=true;$('vaultMessage').textContent='Opening encrypted workspace…';
 let passphrase=$('vaultPassphrase').value;
 try{
  if(!crypto.subtle||!navigator.locks)throw Error('A secure browser with Web Crypto and Web Locks is required');
  const existing=readStorage(VAULT_KEY),file=$('vaultRestoreFile').files[0];if(vaultRestoreRequired&&!file)throw Error('Choose an encrypted backup file first.');let opened,raw;
  if(file){if(file.size>8*1024*1024)throw Error('Backup too large');raw=await file.text();opened=await decryptVault(raw,passphrase);opened.state=verifiedPayload(opened.payload);if(existing&&!confirm('Replace the current encrypted vault? Export a backup first if needed.'))throw Error('Restore cancelled');await storeEncrypted(raw,existing);}
  else if(existing){raw=existing;opened=await decryptVault(raw,passphrase);opened.state=verifiedPayload(opened.payload);}
  else{if(passphrase!==$('vaultConfirm').value)throw Error('Passphrases do not match');const salt=newSalt(),key=await deriveVaultKey(passphrase,salt);let initial=createEmptyState();if($('migrateLegacy').checked){const old=readStorage(STORAGE_KEY)||readStorage(LEGACY_KEY);if(!old)throw Error('Old records no longer available');const candidate=migrateState(JSON.parse(old));if(candidate.settings.demoMode)throw Error('An old example plan cannot be migrated. Uncheck import to start empty.');initial=candidate;initial.guardians.forEach(g=>{if(g.status==='Accepted')g.status='Needs review';});initial.audit=[];}initial.settings.demoMode=false;raw=await sealVault(key,salt,exportPlan(initial));await storeEncrypted(raw,null);opened={key,salt,state:initial};}
  vaultKey=opened.key;vaultSalt=opened.salt;vaultRaw=raw;state=opened.state;state.settings.demoMode=false;undoSnapshot=null;pendingUndoSnapshot=null;saveFailed=false;saveQueue=Promise.resolve();pendingSaves=0;$('vaultForm').reset();$('vaultDialog').close();updateVaultAccess();setVaultStatus('Encrypted vault unlocked');render();navigateWorkspace(vaultDestination);
 }catch(error){$('vaultMessage').textContent=error?.name==='OperationError'?'Unable to unlock: wrong passphrase or damaged backup.':String(error.message||'Unable to open vault');}
 finally{passphrase='';$('vaultPassphrase').value='';$('vaultConfirm').value='';vaultBusy=false;$('vaultSubmit').disabled=false;$('closeVault').disabled=false;}
});
async function lockVault(){if(!vaultKey||vaultLocking||vaultBusy)return;vaultLocking=true;try{await saveQueue;if(saveFailed&&!confirm('Some changes could not be saved. Export a backup first. Lock anyway and discard unsaved changes?'))return;vaultKey=null;vaultSalt=null;vaultRaw=null;state=createEmptyState();undoSnapshot=null;pendingUndoSnapshot=null;saveFailed=false;document.querySelectorAll('form').forEach(form=>form.reset());render();location.replace(location.pathname+'#dashboard');location.reload();}finally{vaultLocking=false;}}
$('vaultAccess').addEventListener('click',()=>vaultKey?lockVault():showVault());
$('openReadinessVault').addEventListener('click',()=>showVault('dashboard'));
$('lockVault').addEventListener('click',lockVault);
$('restoreVault').addEventListener('click',async()=>{if(vaultLocking||vaultBusy)return;await saveQueue;if(vaultLocking||vaultBusy)return;if(saveFailed){toast('Export an encrypted backup before restoring.');return;}showVault('data',true);});
$('removeLegacy').addEventListener('click',()=>{if(!vaultKey||vaultLocking||vaultBusy||!confirm('Remove old unencrypted records? This cannot be undone. Your encrypted vault remains.'))return;const first=removeStorage(STORAGE_KEY),second=removeStorage(LEGACY_KEY);updateVaultAccess();toast(first&&second?'Old unencrypted records removed.':'Could not remove all old records.');});
window.addEventListener('storage',event=>{if(event.key===VAULT_KEY&&vaultKey&&event.newValue!==vaultRaw){saveFailed=true;setVaultStatus('Vault changed in another tab. Export your current changes before locking.');}});
window.addEventListener('beforeunload',event=>{if(pendingSaves||saveFailed||(vaultKey&&(vaultBusy||vaultLocking))){event.preventDefault();event.returnValue='';}});
function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>el.classList.remove('show'), 3600);
}
function t(key) { return translate(language, key); }
function applyLanguage() {
  document.documentElement.lang = language === 'bn' ? 'bn' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { const key=el.dataset.i18n; el.textContent=t(key); const actual=locales[language]?.[key] ? language : 'en'; el.lang=actual; el.dir=languages.find(item=>item.code===actual)?.dir || 'ltr'; });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $('languageCurrent').textContent = language.toUpperCase();
  $('languageToggle').title = languages.find(item=>item.code===language)?.name || 'English';
  $('languageToggle').setAttribute('aria-label', t('languageTitle')+' — '+(languages.find(item=>item.code===language)?.name || 'English'));
  $('languageCurrent').lang=language;
  $('languageCurrent').dir=languages.find(item=>item.code===language)?.dir || 'ltr';
  writeStorage('everhold-language', language);
}
function statusLabel(status) {
  return {
    ready:t('statusReady'),'missing-owner':t('statusOwner'),'missing-backup':t('statusBackup'),
    stale:t('statusStale'),blocked:t('statusBlocked'),completed:t('statusCompleted')
  }[status] || status;
}
function statusClass(status) {
  return status === 'ready' || status === 'completed' ? 'good' : status === 'blocked' ? 'danger-badge' : 'warn';
}

function render() {
  applyLanguage();
  showStorageNotice();
  const summary=taskSummary(state.responsibilities);
  $('readinessScore').textContent=summary.percent;
  $('readinessRingText').textContent=summary.percent+'%';
  $('readinessRing').dataset.score=String(summary.percent);
  $('dialProgress').setAttribute('stroke-dasharray',summary.percent+' '+(100-summary.percent));
  $('milestoneCount').textContent=summary.completed+' / '+summary.total;
  $('readinessRing').setAttribute('aria-label',summary.completed+' of '+summary.total+' tasks completed');
  $('readinessBar').value=summary.percent;
  $('readinessBar').setAttribute('aria-label','Task completion');
  $('nextActionText').textContent=!summary.total?'Create your first responsibility.':summary.overdue?summary.overdue+' overdue tasks need attention.':summary.today?summary.today+' tasks due today.':summary.review?summary.review+' reviews due.':summary.open?summary.open+' open tasks to organize.':'All recorded tasks are completed. Review your plan for changes.';
  $('nextActionLink').href='#prepare';$('nextActionLink').textContent=t('continue');
  $('readinessChecklist').innerHTML=[['Open',summary.open],['Completed',summary.completed],['Due today',summary.today],['Overdue',summary.overdue],['Reviews due',summary.review],['Blocked',summary.blocked]].map(([label,count])=>`<li><span>${esc(label)}</span><strong>${count}</strong></li>`).join('');
  renderWorkBoard(summary);
  $('statDependents').textContent = state.dependents.length;
  $('statGuardians').textContent = state.guardians.filter(g=>guardianConsentActive(g)).length;
  $('statResponsibilities').textContent = state.responsibilities.length;
  $('statPlaybooks').textContent = summary.completed;
  $('guidedButton').textContent=t('guidedButton');updateVaultAccess();
  renderGraph(); renderDependents(); renderGuardians(); renderResponsibilities();
  renderPlaybooks(); renderStages(); renderPassport(); renderAudit(); renderOptions();
}

function renderGraph() {
  const accepted = state.guardians.filter(g=>guardianConsentActive(g)).length;
  const ready = state.responsibilities.filter(r=>responsibilityStatus(r,state)==='ready').length;
  $('continuityGraph').innerHTML = `
    <div class="graph-node">${state.dependents.length}<small>${esc(t('dependents'))}</small></div><span class="graph-link" aria-hidden="true">→</span>
    <div class="graph-node">${ready}/${state.responsibilities.length}<small>Arrangements recorded</small></div><span class="graph-link" aria-hidden="true">→</span>
    <div class="graph-node">${accepted}<small>${esc(t('statGuardians'))}</small></div><span class="graph-link" aria-hidden="true">→</span>
    <div class="graph-node">${state.passport.name ? '✓' : '○'}<small>Planning card</small></div>`;
  $('continuityGraph').setAttribute('aria-label', `${state.dependents.length} dependents, ${ready} of ${state.responsibilities.length} responsibilities ready, ${accepted} owner-recorded consents`);
  $('continuityList').innerHTML = state.responsibilities.length
    ? state.responsibilities.slice(0,8).map(r=>`<li>${esc(r.dependent || 'General')} → ${esc(r.title)} → ${esc(r.owner || 'missing owner')} / backup ${esc(r.backup || 'missing')}</li>`).join('')
    : '<li>No continuity links yet. Add your own responsibility.</li>';
}
function empty(message) { return `<div class="empty">${esc(message)}</div>`; }
function renderDependents() {
  $('dependentList').innerHTML = state.dependents.length ? state.dependents.map(d=>`
    <article class="item-card">
      <h4>${esc(d.name)}</h4><p>${esc(d.note || 'No note yet.')}</p>
      ${d.routine?`<p><strong>Routine:</strong> ${esc(d.routine)}</p>`:''}
      ${d.importantNeeds?`<p><strong>Needs:</strong> ${esc(d.importantNeeds)}</p>`:''}
      <div class="meta"><span class="badge">${esc(d.type)}</span>${d.relationship?`<span class="badge">${esc(d.relationship)}</span>`:''}${d.reviewDate?`<span class="badge">Review ${esc(d.reviewDate)}</span>`:''}</div>
      <div class="card-actions"><button class="secondary" data-edit="dependents" data-id="${esc(d.id)}">${esc(t('edit'))}</button><button class="ghost" data-delete="dependents" data-id="${esc(d.id)}">${esc(t('remove'))}</button></div>
    </article>`).join('') : empty('No dependents yet. Add a child, parent, partner, pet, business, property, or travel plan.');
}
function visibilitySummary(guardian) {
  const v = guardianVisibility(guardian, guardian.disclosureStage);
  const visible = [
    v.canSeeRole && 'role', v.canSeeContact && 'contact',
    v.canSeeAssignedInstructions && 'assigned instructions',
    v.canSeeSensitivePacket && 'sensitive packet', v.canSeeFinalPacket && 'final packet'
  ].filter(Boolean);
  return visible.length ? visible.join(', ') : 'nothing while revoked, declined, or expired';
}
function renderGuardians() {
  const warnings = guardianWarnings(state);
  $('guardianWarnings').innerHTML = warnings.map(w=>`<p>⚠ ${esc(w)}</p>`).join('');
  $('guardianList').innerHTML = state.guardians.length ? state.guardians.map(g=>`
    <article class="item-card">
      <h4>${esc(g.name)}</h4>
      <p>${esc(g.scope || 'Scope not recorded yet.')}</p>
      <p>${esc(g.contact || 'No contact recorded')} · ${esc(g.contactMethod)}</p>
      <div class="meta">
        <span class="badge">${esc(g.role)}</span>
        <span class="badge ${guardianConsentActive(g)?'good':['Revoked','Declined','Expired'].includes(g.status)||g.status==='Accepted'?'danger-badge':'warn'}">${esc(consentLabel(g.status==='Accepted'&&!guardianConsentActive(g)?'Expired':g.status))}</span>
        <span class="badge">Up to stage ${g.disclosureStage}</span>
        ${g.reviewDate?`<span class="badge">Review ${esc(g.reviewDate)}</span>`:''}${g.expiresAt?`<span class="badge ${g.expiresAt<calendarDay()?'warn':''}">${esc(t('consentExpiry'))}: ${esc(g.expiresAt)}</span>`:''}
      </div>
      <details><summary>Intended scope (no access granted)</summary>
        <p>Proposed scope at the recorded stage: ${esc(visibilitySummary(g))}.</p>
        <p>Assigned: ${esc(g.assignedDependents.join(', ') || 'No dependents assigned')}.</p>
        ${g.invitationNote?`<p>Invitation draft: ${esc(g.invitationNote)}</p>`:''}
      </details>
      <div class="card-actions">
        ${g.status==='Accepted'?`<button class="ghost" data-guardian-status="Revoked" data-id="${esc(g.id)}">Revoke</button>`:''}
        <button class="secondary" data-edit="guardians" data-id="${esc(g.id)}">${esc(t('edit'))}</button>
        <button class="ghost" data-delete="guardians" data-id="${esc(g.id)}">${esc(t('remove'))}</button>
      </div>
    </article>`).join('') : empty('No helpers recorded. Speak directly with prospective helpers before recording consent.');
}
let calendarOffset=0;
function renderCalendar(){
  const start=new Date();start.setDate(start.getDate()+calendarOffset);
  const days=calendarDays(calendarDay(start));const items=state.responsibilities.filter(r=>!r.completedAt);
  $('calendarRange').textContent=days[0]+' — '+days.at(-1);
  $('taskCalendar').innerHTML=days.map(day=>{
    const due=items.filter(r=>r.dueDate===day),reviews=items.filter(r=>r.reviewDate===day&&(!r.lastReviewedAt||calendarDay(new Date(r.lastReviewedAt))<day));
    const date=new Date(day+'T12:00:00');const label=new Intl.DateTimeFormat(language,{weekday:'short',month:'short',day:'numeric'}).format(date);
    const entry=(r,kind)=>`<button class="calendar-item" type="button" data-edit="responsibilities" data-id="${esc(r.id)}"><span>${esc(kind)}</span> ${esc(r.title)}</button>`;
    return `<div class="calendar-day" data-today="${day===calendarDay()}"><strong>${esc(label)}</strong>${due.map(r=>entry(r,t('calendarTask'))).join('')}${reviews.map(r=>entry(r,t('calendarReview'))).join('')}${!due.length&&!reviews.length?'<span class="calendar-empty">—</span>':''}</div>`;
  }).join('');
}
function renderWorkBoard(summary=taskSummary(state.responsibilities)){
  renderCalendar();
  $('workMetrics').innerHTML=[['Open',summary.open,'open'],['Due today',summary.today,'today'],['Overdue',summary.overdue,'overdue'],['Reviews due',summary.review,'review'],['Completed',summary.completed,'completed']].map(([label,count,tone])=>`<div class="work-metric" data-tone="${tone}"><strong>${count}</strong><span>${label}</span></div>`).join('');
  const items=state.responsibilities.filter(r=>!r.completedAt&&(taskTiming(r)==='overdue'||taskTiming(r)==='today'||reviewDue(r))).sort((a,b)=>(a.dueDate||a.reviewDate||'9999').localeCompare(b.dueDate||b.reviewDate||'9999'));
  $('workAgenda').innerHTML=items.length?items.slice(0,8).map(r=>`<div class="agenda-row"><div><strong>${esc(r.title)}</strong><small>${esc([taskTiming(r)==='overdue'?'Overdue':taskTiming(r)==='today'?'Due today':'',reviewDue(r)?'Review due':'',r.dueDate||r.reviewDate].filter(Boolean).join(' · '))}</small></div><button type="button" class="secondary compact" data-edit="responsibilities" data-id="${esc(r.id)}">Review task</button></div>`).join('')+(items.length>8?`<p class="microcopy">Showing 8 of ${items.length}. Use the task filters below for the full list.</p>`:''):empty(summary.total?'No due or overdue items on this device today.':'No tasks yet. Create your own responsibilities to start.');
}
function renderResponsibilities() {
  const query = ($('responsibilitySearch').value || '').trim().toLowerCase();
  const statusFilter = $('responsibilityStatusFilter').value;
  const groupBy = $('responsibilityGroup').value;
  const duplicates = new Set(duplicateResponsibilities(state.responsibilities));
  let items = state.responsibilities.map(r=>({...r,_status:responsibilityStatus(r,state)}))
    .filter(r=>JSON.stringify(r).toLowerCase().includes(query))
    .filter(r=>!statusFilter || r._status===statusFilter)
    .filter(r=>!$('taskTimingFilter').value||taskTiming(r)===$('taskTimingFilter').value)
    .filter(r=>!$('priorityFilter').value||(r.priority||'normal')===$('priorityFilter').value)
    .sort((a,b)=>{const rank={high:0,normal:1,low:2};const sort=$('taskSort').value;return Number(!!a.completedAt)-Number(!!b.completedAt)||(sort==='priority'?rank[a.priority||'normal']-rank[b.priority||'normal']:sort==='title'?a.title.localeCompare(b.title):0)||(a.dueDate||'9999').localeCompare(b.dueDate||'9999');});
  const warnings = [];
  if (duplicates.size) warnings.push(`${duplicates.size} possible duplicate responsibility found. Review before relying on it.`);
  const stale = items.filter(r=>reviewDue(r)).length;
  if (stale) warnings.push(`${stale} responsibility review date has passed.`);
  $('responsibilityWarnings').innerHTML = warnings.map(w=>`<p>⚠ ${esc(w)}</p>`).join('');
  const card = r => `
    <article class="item-card">
      <h4>${esc(r.title)}</h4><p>${esc(r.instructions || 'No instructions yet.')}</p>
      <div class="meta">
        <span class="badge ${statusClass(r._status)}">${esc(statusLabel(r._status))}</span>
        <span class="badge">${esc(t(r.priority==='high'?'priorityHigh':r.priority==='low'?'priorityLow':'priorityNormal'))}</span><span class="badge">${esc(r.category)}</span><span class="badge">${esc(r.dependent || 'General')}</span>
        <span class="badge">Owner: ${esc(r.owner || 'Missing')}</span><span class="badge">Backup: ${esc(r.backup || 'Missing')}</span>
        <span class="badge">${esc(r.trigger)} · Stage ${r.disclosureStage}</span>
        ${r.dueDate?`<span class="badge ${taskTiming(r)==='overdue'?'warn':''}">Due ${esc(r.dueDate)} · ${esc(taskTiming(r))}</span>`:''}
        ${reviewDue(r)?'<span class="badge warn">Review due</span>':''}
        ${r.deadline?`<span class="badge">${esc(r.deadline)}</span>`:''}
        ${duplicates.has(r.id)?'<span class="badge warn">Possible duplicate</span>':''}
      </div>
      <details><summary>Full instructions and safeguards</summary>
        ${r.documentLocation?`<p><strong>Documents:</strong> ${esc(r.documentLocation)}</p>`:''}
        ${r.contacts?`<p><strong>Contacts:</strong> ${esc(r.contacts)}</p>`:''}
        ${r.costResponsibility?`<p><strong>Cost:</strong> ${esc(r.costResponsibility)}</p>`:''}
        ${r.reviewDate?`<p><strong>Review:</strong> ${esc(r.reviewDate)}</p>`:''}
        ${r.checklist.length?`<div class="task-checklist">${r.checklist.map((item,index)=>`<label><input type="checkbox" data-task-check="${esc(r.id)}" data-check-index="${index}" ${item.done?'checked':''} ${r.completedAt?'disabled':''}><span>${esc(item.label)}</span></label>`).join('')}</div>`:''}
        ${r.lastReviewedAt?`<p>Last reviewed: ${esc(r.lastReviewedAt.slice(0,10))}</p>`:''}
        ${r.repeatRule?`<p>${esc(t('repeatSchedule'))}: ${esc(t({daily:'repeatDaily',weekly:'repeatWeekly',monthly:'repeatMonthly'}[r.repeatRule]))}</p>`:''}
        ${r.blockedReason?`<p><strong>${esc(t('blockedReason'))}:</strong> ${esc(r.blockedReason)}</p>`:''}
        ${r.completionHistory?.length?`<details><summary>${esc(t('completionHistory'))} (${r.completionHistory.length})</summary><ul>${r.completionHistory.slice(0,20).map(entry=>`<li>${esc(t(entry.event==='reopened'?'historyReopened':'historyCompleted'))} · ${esc(entry.at.slice(0,10))}${entry.dueDate?' · '+esc(entry.dueDate):''}</li>`).join('')}</ul></details>`:''}
      </details>
      <div class="card-actions">
        ${!r.completedAt?`<button class="secondary" data-complete-responsibility="${esc(r.id)}">Mark completed</button><button class="ghost" data-review-task="${esc(r.id)}">Record review</button>`:`<button class="secondary" data-reopen-task="${esc(r.id)}">Reopen task</button>${r.repeatRule&&nextDueDate(r.dueDate,r.repeatRule,r.repeatAnchor)?`<button class="primary" data-next-task="${esc(r.id)}">${esc(t('scheduleNext'))}</button>`:''}`}
        <button class="secondary" data-edit="responsibilities" data-id="${esc(r.id)}">${esc(t('edit'))}</button>
        <button class="ghost" data-delete="responsibilities" data-id="${esc(r.id)}">${esc(t('remove'))}</button>
      </div>
    </article>`;
  if (!items.length) { $('responsibilityList').innerHTML = empty('No matching responsibilities. Add the first concrete task someone must complete for you.'); return; }
  if (!groupBy) { $('responsibilityList').innerHTML = items.map(card).join(''); return; }
  const groups = new Map();
  items.forEach(item=>{
    const key = item[groupBy] || 'Unassigned';
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(item);
  });
  $('responsibilityList').innerHTML = [...groups.entries()].map(([name,group]) =>
    `<section aria-label="${esc(name)}"><h4>${esc(name)} (${group.length})</h4><div class="card-list">${group.map(card).join('')}</div></section>`
  ).join('');
}
function renderPlaybooks(){
 $('playbookList').innerHTML=playbookTemplates.map((p,i)=>`<article class="item-card action-card"><span class="action-number">${String(i+1).padStart(2,'0')}</span><h4>${esc(p.title)}</h4><p><strong>Planning context:</strong> ${esc(p.trigger)}</p><p>Discuss this situation with the relevant people. Write down concrete responsibilities, confirm who is willing to help and review gaps before relying on any arrangement.</p><div class="card-actions"><a class="button secondary" href="#prepare">Organize responsibilities</a></div></article>`).join('');
}
function renderStages() {
  $('stageList').innerHTML = DISCLOSURE_STAGES.map(stage =>
    `<li><strong>${esc(stage.label)}</strong><span>${esc(stage.summary)}</span></li>`
  ).join('');
}
function renderPassport() {
  const labels = [['name',t('cardRole')],['language',t('preferredLanguage')],['instructions',t('cardGeneral')],['reviewDate',t('reviewDate')]];
  $('passportPreview').innerHTML = labels.map(([key,label])=>`<dt>${esc(label)}</dt><dd>${esc(state.passport[key] || '—')}</dd>`).join('');
  $('passportVersion').textContent = `v${state.passport.version || 1}`;
  const form = $('passportForm');
  labels.forEach(([key])=>{ if (form.elements[key]) form.elements[key].value = state.passport[key] || ''; });
}
function renderAudit() {
  $('auditList').innerHTML = state.audit.length
    ? state.audit.map(item=>`<li><time datetime="${esc(item.at)}">${esc(new Date(item.at).toLocaleString(language==='bn'?'bn-BD':'en-GB'))}</time> — ${esc(item.action)}</li>`).join('')
    : '<li>No audit events yet.</li>';
}
function renderOptions() {
  $('guardianRole').innerHTML = GUARDIAN_ROLES.map(role=>`<option>${esc(role)}</option>`).join('');
  $('dependentOptions').innerHTML = state.dependents.map(d=>`<option value="${esc(d.name)}"></option>`).join('');
  $('guardianOptions').innerHTML = state.guardians.map(g=>`<option value="${esc(g.name)}"></option>`).join('');
}

function openDialog(id) {
  const dialog = $(id);
  if (!dialog.open) dialog.showModal();
}
function fillForm(formId, item, titleKey, addKey) {
  const form = $(formId);
  form.reset();
  Object.entries(item || {}).forEach(([key,value])=>{
    if (!form.elements[key]) return;
    form.elements[key].value = key === 'assignedDependents' ? (value || []).join(', ')
      : key === 'checklist' ? (value || []).map(entry=>entry.label).join('\n') : value ?? '';
  });
  const title = form.querySelector('h2');
  title.textContent = t(item?.id ? titleKey : addKey);
}
function openEditor(collection, item=null) {
  if(vaultLocking)return;
  if(!vaultKey){showVault(collection==='guardians'?'protect':'prepare');return;}
  const map = {
    dependents:['dependentDialog','dependentForm','editDependentTitle','addDependentTitle'],
    guardians:['guardianDialog','guardianForm','editGuardianTitle','addGuardianTitle'],
    responsibilities:['responsibilityDialog','responsibilityForm','editResponsibilityTitle','addResponsibilityTitle']
  };
  const [dialogId,formId,editKey,addKey] = map[collection];
  fillForm(formId,item,editKey,addKey);
  openDialog(dialogId);
}
function upsert(collection, data, label) {
  beginUndo();
  const index = data.id ? state[collection].findIndex(item=>item.id===data.id) : -1;
  state[collection] = upsertRecord(state[collection],data,uid);
  persist(`${label} ${index>=0?'updated':'added'}: ${data.name || data.title}`, {undo:true});
  toast(`${label} recorded; check encrypted save status in Your data.`);
}

document.addEventListener('click', event => {
  if(vaultLocking)return;
  const open = event.target.closest('[data-open-dialog]');
  if (open) {
    const collection = open.dataset.openDialog.replace('Dialog','s');
    openEditor(collection === 'responsibilitys' ? 'responsibilities' : collection);
  }
  const edit = event.target.closest('[data-edit]');
  if (edit) openEditor(edit.dataset.edit, state[edit.dataset.edit].find(item=>item.id===edit.dataset.id));
  const del = event.target.closest('[data-delete]');
  if (del) {
    if (!vaultKey || !confirm(t('confirmRemove'))) return;
    beginUndo();
    const item = state[del.dataset.delete].find(entry=>entry.id===del.dataset.id);
    state[del.dataset.delete] = state[del.dataset.delete].filter(entry=>entry.id!==del.dataset.id);
    persist(`Removed ${item?.name || item?.title || 'item'}`, {undo:true});
    toast('Removed. Undo is available in Your data.');
  }
  const guardianStatus = event.target.closest('[data-guardian-status]');
  if (guardianStatus) {
    const guardian = state.guardians.find(g=>g.id===guardianStatus.dataset.id);
    if (guardian && vaultKey) {
      if (guardianStatus.dataset.guardianStatus!=='Revoked'||!confirm(t('confirmRevoke'))) return;
      beginUndo();
      guardian.status = guardianStatus.dataset.guardianStatus;
      guardian.revokedAt = guardian.status === 'Revoked' ? new Date().toISOString() : '';
      persist(`Guardian ${guardian.status.toLowerCase()}: ${guardian.name}`, {undo:true});
      toast(`Guardian marked ${guardian.status.toLowerCase()}.`);
    }
  }
  const review=event.target.closest('[data-review-task]'),reopen=event.target.closest('[data-reopen-task]');
  if(vaultKey&&(review||reopen)){
    const item=state.responsibilities.find(r=>r.id===(review?.dataset.reviewTask||reopen?.dataset.reopenTask));
    if(item){if(!confirm(review?'Confirm you reviewed the actual arrangement.':'Reopen this completed task?'))return;beginUndo();if(review)item.lastReviewedAt=new Date().toISOString();else {item.completionHistory=[{at:new Date().toISOString(),dueDate:item.dueDate||'',event:'reopened'},...(item.completionHistory||[])].slice(0,200);item.completedAt='';}persist(review?'Responsibility reviewed':'Responsibility reopened',{undo:true});}
  }
  const next=event.target.closest('[data-next-task]');
  if(next&&vaultKey){
    const item=state.responsibilities.find(r=>r.id===next.dataset.nextTask);
    if(!item?.completedAt)return;
    const date=nextDueDate(item.dueDate,item.repeatRule,item.repeatAnchor);
    if(!date||!confirm('Schedule the next occurrence for '+date+'? Checklist items will reset. Prior completion history is retained.'))return;
    beginUndo();
    if(!(item.completionHistory||[]).some(e=>e.event==='completed'&&e.at===item.completedAt))item.completionHistory=[{at:item.completedAt,dueDate:item.dueDate||'',event:'completed'},...(item.completionHistory||[])].slice(0,200);
    item.repeatAnchor=item.repeatAnchor||Number(item.dueDate.slice(8,10));item.dueDate=date;item.completedAt='';item.checklist=item.checklist.map(entry=>({...entry,done:false}));item.blockedReason='';persist('Next responsibility occurrence scheduled',{undo:true});
  }
  const complete = event.target.closest('[data-complete-responsibility]');
  if (complete) {
    const item = state.responsibilities.find(r=>r.id===complete.dataset.completeResponsibility);
    if (item && vaultKey) {
      if(item.blockedReason||item.checklist.some(entry=>!entry.done)){toast('Resolve the block and finish checklist items before marking completed.');return;}
      if(!confirm('Confirm that this responsibility was actually completed.'))return;
      beginUndo();
      item.completedAt = new Date().toISOString();
      item.completionHistory=[{at:item.completedAt,dueDate:item.dueDate||'',event:'completed'},...(item.completionHistory||[])].slice(0,200);
      persist(`Responsibility completed: ${item.title}`, {undo:true});
      toast('Responsibility marked completed.');
    }
  }

});

document.addEventListener('change',event=>{
  const input=event.target.closest('[data-task-check]');if(!input||!vaultKey||vaultLocking)return;
  const item=state.responsibilities.find(r=>r.id===input.dataset.taskCheck),index=Number(input.dataset.checkIndex);
  if(!item||item.completedAt||!Number.isInteger(index)||!item.checklist[index])return;
  beginUndo();item.checklist[index].done=input.checked;persist('Responsibility checklist updated',{undo:true});
  // Rendering replaces the card; restore the expanded details and keyboard focus.
  const next=[...document.querySelectorAll('[data-task-check]')].find(el=>el.dataset.taskCheck===item.id&&Number(el.dataset.checkIndex)===index);
  if(next){next.closest('details').open=true;next.focus();}
});
function bindForm(id, handler) {
  $(id).addEventListener('submit', event => {
    if (event.submitter?.value === 'cancel') return;
    event.preventDefault();
    if(!vaultKey||vaultLocking)return;
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    if (('name' in data && !data.name.trim()) || ('title' in data && !data.title.trim())) { toast(t('nameRequired')); return; }
    if(handler(data)===false)return;
    event.currentTarget.closest('dialog')?.close();
    event.currentTarget.reset();
  });
}
bindForm('dependentForm', data => upsert('dependents', data, 'Dependent'));
bindForm('guardianForm', data => {if(data.status==='Accepted'&&data.expiresAt&&data.expiresAt<calendarDay()){toast('Consent expiry is already past. Choose a future date or Needs review.');return false;}if(data.status==='Accepted'&&!confirm('Confirm that you personally discussed this role and the person agreed. Everhold cannot independently verify consent.'))return false;upsert('guardians', {
  ...data, disclosureStage:Number(data.disclosureStage),
  assignedDependents:data.assignedDependents.split(',').map(x=>x.trim()).filter(Boolean)
}, 'Guardian');});
bindForm('responsibilityForm', data => {
  const existing=state.responsibilities.find(r=>r.id===data.id);
  if(data.dueDate&&!validDay(data.dueDate)){toast('Invalid due date.');return false;}
  if(existing?.completedAt){toast('Reopen this task before changing its details.');return false;}
  if(data.repeatRule&&!validDay(data.dueDate)){toast('Choose a due date for recurring responsibilities.');return false;}
  const repeatAnchor=data.repeatRule?(existing?.dueDate===data.dueDate&&existing?.repeatRule===data.repeatRule?existing.repeatAnchor||Number(data.dueDate.slice(8,10)):Number(data.dueDate.slice(8,10))):0;
  upsert('responsibilities',{...data,repeatAnchor,completionHistory:existing?.completionHistory||[],disclosureStage:Number(data.disclosureStage),checklist:mergeChecklist(existing?.checklist||[],data.checklist.split('\n').map(label=>label.trim()).filter(Boolean))},'Responsibility');
});

$('passportForm').addEventListener('submit', event => {
  event.preventDefault();
  if(!vaultKey||vaultLocking)return;
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  beginUndo();
  state.passport = {...state.passport,...data,version:(state.passport.version||1)+1};
  persist('Emergency Passport updated', {undo:true});
  toast('Card changes recorded; check encrypted save status.');
});
['responsibilitySearch','responsibilityStatusFilter','responsibilityGroup','taskTimingFilter','priorityFilter','taskSort'].forEach(id =>
  $(id).addEventListener('input', renderResponsibilities));
$('calendarPrev').addEventListener('click',()=>{calendarOffset=Math.max(-3650,calendarOffset-14);renderCalendar();});
$('calendarNext').addEventListener('click',()=>{calendarOffset=Math.min(3650,calendarOffset+14);renderCalendar();});
$('calendarToday').addEventListener('click',()=>{calendarOffset=0;renderCalendar();});
$('markReviewed').addEventListener('click', () => {
  if(!vaultKey||vaultLocking||vaultBusy||!confirm('Confirm you have actually reviewed every recorded responsibility.'))return;
  beginUndo();
  const today = new Date().toISOString();
  state.responsibilities.forEach(r=>{ r.lastReviewedAt = today; });
  state.settings.lastReviewedAt = today;
  persist('All responsibilities reviewed', {undo:true});
  toast('Responsibilities marked reviewed.');
});

/* Start a blank, user-authored plan. */
function startPlanning(){if(vaultKey)navigateWorkspace('prepare');else showVault('prepare');}
$('startGuided').addEventListener('click',startPlanning);
$('guidedButton').addEventListener('click',startPlanning);

/* Data */
function download(filename, content, type='application/json') {
  const blob = new Blob([content],{type});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),0);
}
$('exportData').addEventListener('click',async()=>{if(!vaultKey||vaultLocking||vaultBusy)return;try{await saveQueue;if(!vaultKey||vaultLocking||vaultBusy)return;const raw=await sealVault(vaultKey,vaultSalt,exportPlan(state));download('everhold-encrypted-backup.json',raw);toast('Encrypted backup exported. Keep your passphrase separately.');}catch{toast('Could not create encrypted backup.');}});
$('undoAction').addEventListener('click',()=>{if(!vaultKey||!undoSnapshot||vaultLocking||vaultBusy)return;const current=clone(state);state=undoSnapshot;undoSnapshot=current;persist('Undo applied');toast('Undo recorded; check save status.');});
$('deleteData').addEventListener('click',async()=>{
 if(!vaultKey||vaultLocking||vaultBusy||!confirm('Permanently delete this encrypted vault? Keep an encrypted backup first.'))return;
 vaultLocking=true;
 try{await saveQueue;if(saveFailed)throw Error('Unsaved changes');await navigator.locks.request(VAULT_KEY,()=>{if(readStorage(VAULT_KEY)!==vaultRaw)throw Error('Vault changed in another tab');if(!removeStorage(VAULT_KEY))throw Error('Delete failed');});vaultKey=null;vaultSalt=null;vaultRaw=null;state=createEmptyState();undoSnapshot=null;pendingUndoSnapshot=null;saveFailed=false;document.querySelectorAll('form').forEach(form=>form.reset());render();location.replace(location.pathname+'#dashboard');location.reload();}
 catch{toast('Could not delete vault. Export a backup and resolve any unsaved changes first.');}finally{vaultLocking=false;}
});
$('changePassphrase').addEventListener('click',()=>{if(!vaultKey||vaultBusy||vaultLocking)return;$('rekeyForm').reset();$('rekeyMessage').textContent='';openDialog('rekeyDialog');});
$('rekeyCancel').addEventListener('click',()=>{if(!vaultBusy)$('rekeyDialog').close();});
$('rekeyDialog').addEventListener('cancel',event=>{if(vaultBusy)event.preventDefault();});
$('rekeyDialog').addEventListener('close',()=>$('rekeyForm').reset());
$('rekeyForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!vaultKey||vaultBusy||vaultLocking)return;
 const old=$('rekeyOld').value,next=$('rekeyNew').value;
 if(next!==$('rekeyConfirm').value||next===old){$('rekeyMessage').textContent='Choose a different new passphrase and repeat it exactly.';return;}
 vaultBusy=true;vaultLocking=true;$('rekeySubmit').disabled=true;$('rekeyCancel').disabled=true;$('rekeyMessage').textContent='Re-encrypting local vault…';
 try{
  await saveQueue;if(saveFailed)throw Error('Export a backup and resolve unsaved changes first.');
  const original=vaultRaw;if(!original)throw Error('Vault unavailable');
  await decryptVault(original,old);
  const salt=newSalt(),key=await deriveVaultKey(next,salt);
  const raw=await sealVault(key,salt,exportPlan(state));
  await storeEncrypted(raw,original);
  vaultKey=key;vaultSalt=salt;vaultRaw=raw;undoSnapshot=null;pendingUndoSnapshot=null;
  $('undoAction').disabled=true;setVaultStatus('Encrypted changes saved');$('rekeyDialog').close();toast('Vault passphrase changed. Export a new encrypted backup.');
 }catch(error){$('rekeyMessage').textContent=error?.name==='OperationError'?'Current passphrase is incorrect.':String(error.message||'Could not change passphrase');}
 finally{$('rekeyForm').reset();vaultBusy=false;vaultLocking=false;$('rekeySubmit').disabled=false;$('rekeyCancel').disabled=false;}
});
$('printPassport').addEventListener('click',()=>{if(vaultKey&&confirm('Print this unencrypted reference card? Check that it contains no identifying or sensitive details.'))window.print();});
$('passportViewToggle').addEventListener('click', event => {
  const wallet = $('passportCard').classList.toggle('wallet');
  event.currentTarget.textContent = wallet ? t('fullView') : t('walletView');
  event.currentTarget.setAttribute('aria-pressed',String(wallet));
});

/* Appearance is a persistent preference; system follows the OS. */
const mediaTheme=matchMedia('(prefers-color-scheme: dark)');
let theme=['light','dark','system'].includes(readStorage('everhold-theme')) ? readStorage('everhold-theme') : state.settings.theme;
function applyTheme() {
  if(!['light','dark','system'].includes(theme)) theme='system';
  const dark=theme==='dark'||(theme==='system'&&mediaTheme.matches);
  document.body.classList.toggle('dark',dark);
  document.body.classList.toggle('light',!dark);
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.querySelector('meta[name="theme-color"]').content=dark?'#101e2b':'#f5f5ef';
  $('themeToggle').setAttribute('aria-pressed',String(dark));
  $('themeToggle').setAttribute('aria-label',dark?t('themeLight'):t('themeDark'));
  $('themeToggle').title=dark?t('themeLight'):t('themeDark');
  $('themeState').textContent=dark?t('themeDark'):t('themeLight');
  $('systemTheme').checked=theme==='system';
  state.settings.theme=theme;
}
$('themeToggle').addEventListener('click',()=>{theme=document.documentElement.dataset.theme==='dark'?'light':'dark';writeStorage('everhold-theme',theme);applyTheme();persist();});
$('systemTheme').addEventListener('change',()=>{theme=$('systemTheme').checked?'system':document.documentElement.dataset.theme;writeStorage('everhold-theme',theme);applyTheme();persist();});
mediaTheme.addEventListener?.('change',()=>{if(theme==='system')applyTheme();});
function renderLanguagePicker(){
  const query=$('languageSearch').value.trim().toLocaleLowerCase();
  const filtered=languages.filter(item=>[item.name,item.english,item.code].some(s=>s.toLocaleLowerCase().includes(query)));
  $('languageList').innerHTML=filtered.map(item=>`<button class="language-card" type="button" data-language="${esc(item.code)}" aria-pressed="${item.code===language}"><span class="language-code" aria-hidden="true">${esc(item.code.toUpperCase())}</span><span><strong lang="${esc(item.code)}" dir="${item.dir}">${esc(item.name)}</strong><small>${esc(item.english)} · ${item.coverage==='existing'?'Broader interface':'Core interface'}</small></span><span aria-hidden="true">${item.code===language?'✓':'→'}</span></button>`).join('');
  $('languageEmpty').hidden=filtered.length>0;
}
$('languageToggle').addEventListener('click',()=>{$('languageSearch').value='';renderLanguagePicker();openDialog('languageDialog');$('languageSearch').focus();});
$('languageSearch').addEventListener('input',renderLanguagePicker);
$('languageList').addEventListener('click',event=>{
  const button=event.target.closest('[data-language]');if(!button)return;
  language=normalizeLanguage(button.dataset.language);
  state.settings.language=language;state.profile.preferredLanguage=language;
  persist();applyTheme();$('languageDialog').close();$('languageToggle').focus();
});

applyTheme();
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)$('releaseNotice').hidden=false;hadController=true;});
  navigator.serviceWorker.register('service-worker.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});
  $('reloadRelease').addEventListener('click',()=>{if(vaultKey||pendingSaves||saveFailed){toast('Save or export your changes and lock the vault before reloading.');return;}location.reload();});
}

// Content is never hidden pending an animation or scroll observer.
/* Keep navigation available and location explicit on every viewport. */
function updateNavigationLocation() {
  let workspace=resolveWorkspace(location.hash,document.body.dataset.workspace);
  if(!vaultKey&&!['dashboard','guide'].includes(workspace)){const requested=workspace;workspace='dashboard';history.replaceState(null,'',location.pathname+'#dashboard');showVault(requested);}
  document.body.dataset.workspace = workspace;
  document.querySelectorAll('[data-workspace]').forEach(section => { section.hidden = section.dataset.workspace !== workspace; });
  $('workspaceBack').hidden = workspace === 'dashboard';
  $('workspaceDemo').hidden = workspace === 'dashboard';
  const links = [...document.querySelectorAll('.topnav a')];
  const active = links.find(link => link.getAttribute('href') === '#'+workspace) || links[0];
  links.forEach(link => {
    if (link === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function navigateWorkspace(workspace) { if (location.hash !== '#'+workspace) location.hash=workspace; else updateNavigationLocation(); }
window.addEventListener('hashchange', () => { updateNavigationLocation(); if (location.hash !== '#app') { const heading=document.querySelector('[data-workspace="'+document.body.dataset.workspace+'"] h1, [data-workspace="'+document.body.dataset.workspace+'"] h2'); if (heading) { heading.tabIndex=-1; heading.focus({preventScroll:true}); } window.scrollTo({top:0,behavior:'instant'}); } });
updateNavigationLocation();

// A history restore must not restore an unlocked view from the back-forward cache.
window.addEventListener('pagehide',event=>{if(event.persisted&&vaultKey){vaultKey=null;vaultSalt=null;vaultRaw=null;state=createEmptyState();undoSnapshot=null;pendingUndoSnapshot=null;document.querySelectorAll('form').forEach(form=>form.reset());render();}});
window.addEventListener('pageshow',event=>{if(event.persisted){location.replace(location.pathname+'#dashboard');location.reload();}});
