import {normalizeLanguage} from './languages.js?v=099';
export const SCHEMA_VERSION = 2;
export const GUARDIAN_ROLES = [
  'Emergency Coordinator','Child Guardian','Medical Guardian','Finance Guardian','Home Guardian',
  'Pet Guardian','Business Guardian','Digital Guardian','Legal Contact','Community Guardian'
];
export const GUARDIAN_STATUSES = ['Invited','Accepted','Needs review','Declined','Revoked','Expired'];
export const DISCLOSURE_STAGES = [
  {stage:0,id:'normal',label:'Stage 0 · Normal',summary:'Role is known. Instructions stay hidden.'},
  {stage:1,id:'concern',label:'Stage 1 · Concern',summary:'Coordinator is notified. No sensitive packet is released.'},
  {stage:2,id:'verified',label:'Stage 2 · Verified emergency',summary:'Assigned operational instructions are released.'},
  {stage:3,id:'extended',label:'Stage 3 · Extended incapacity',summary:'Assigned home, finance, legal, or business instructions may be released.'},
  {stage:4,id:'final',label:'Stage 4 · Death or permanent incapacity',summary:'Final packets follow the plan and applicable law.'}
];

const uid = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const asArray = value => Array.isArray(value) ? value : [];
const asObject = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const clean = value => typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
const dateOnly = value => {
  const text = clean(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
};
const plusDays = days => {
  const date = new Date(); date.setDate(date.getDate() + days);
  return date.toISOString().slice(0,10);
};

export function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: { displayName:'', country:'Bangladesh', preferredLanguage:'en', scenario:'' },
    onboarding: { started:false, completed:false, skipped:false, step:0, scenario:'', draftName:'' },
    dependents: [],
    guardians: [],
    responsibilities: [],
    passport: {
      name:'', blood:'', allergies:'', medicine:'', conditions:'', communicationNeeds:'',
      mobilityNeeds:'', contact:'', coordinator:'', language:'', instructions:'',
      reviewDate:'', version:1
    },
    audit: [],
    settings: { language:'en', theme:'system', demoMode:false, lastReviewedAt:'' }
  };
}

function normalizeDependent(input = {}) {
  const d = asObject(input);
  return {
    id: clean(d.id) || uid(), name: clean(d.name), type: clean(d.type) || 'Other',
    relationship: clean(d.relationship), note: clean(d.note), routine: clean(d.routine),
    importantNeeds: clean(d.importantNeeds), reviewDate: dateOnly(d.reviewDate)
  };
}
function normalizeGuardian(input = {}) {
  const g = asObject(input);
  const status = GUARDIAN_STATUSES.includes(g.status) ? g.status : 'Invited';
  const stage = Number.isInteger(g.disclosureStage) ? Math.min(4, Math.max(0, g.disclosureStage)) : 2;
  return {
    id: clean(g.id) || uid(), name: clean(g.name),
    role: GUARDIAN_ROLES.includes(g.role) ? g.role : clean(g.role) || 'Community Guardian',
    contact: clean(g.contact), contactMethod: clean(g.contactMethod) || 'Phone',
    status, scope: clean(g.scope), assignedDependents: asArray(g.assignedDependents).map(clean).filter(Boolean),
    disclosureStage: stage, reviewDate: dateOnly(g.reviewDate), expiresAt: dateOnly(g.expiresAt),
    invitationNote: clean(g.invitationNote), revokedAt: clean(g.revokedAt)
  };
}
function normalizeResponsibility(input = {}) {
  const r = asObject(input);
  return {
    id: clean(r.id) || uid(), title: clean(r.title), category: clean(r.category) || 'Care',
    dependent: clean(r.dependent), owner: clean(r.owner), backup: clean(r.backup),
    trigger: clean(r.trigger) || 'Unreachable',
    disclosureStage: Number.isInteger(r.disclosureStage) ? Math.min(4, Math.max(0, r.disclosureStage)) : 2,
    priority: ['low','normal','high'].includes(r.priority) ? r.priority : 'normal',
    repeatRule: ['daily','weekly','monthly'].includes(r.repeatRule) ? r.repeatRule : '',
    repeatAnchor: Number.isInteger(r.repeatAnchor) && r.repeatAnchor>=1 && r.repeatAnchor<=31 ? r.repeatAnchor : 0,
    completionHistory: asArray(r.completionHistory).filter(item=>item && typeof item==='object' && typeof item.at==='string' && Number.isFinite(Date.parse(item.at))).slice(0,200).map(item=>({at:clean(item.at),dueDate:dateOnly(item.dueDate),event:item.event==='reopened'?'reopened':'completed'})),
    dueDate: dateOnly(r.dueDate), deadline: clean(r.deadline), recurrence: clean(r.recurrence), instructions: clean(r.instructions),
    documentLocation: clean(r.documentLocation), contacts: clean(r.contacts),
    costResponsibility: clean(r.costResponsibility), reviewDate: dateOnly(r.reviewDate),
    checklist: asArray(r.checklist).map(item => typeof item === 'string'
      ? {label:item, done:false}
      : {label:clean(item?.label), done:Boolean(item?.done)}).filter(item => item.label),
    attachmentsNote: clean(r.attachmentsNote), blockedReason: clean(r.blockedReason),
    completedAt: clean(r.completedAt), lastReviewedAt: clean(r.lastReviewedAt)
  };
}
function normalizePassport(input = {}) {
  const p = asObject(input); const empty = createEmptyState().passport;
  return {
    ...empty,
    name:clean(p.name), blood:clean(p.blood), allergies:clean(p.allergies), medicine:clean(p.medicine),
    conditions:clean(p.conditions), communicationNeeds:clean(p.communicationNeeds),
    mobilityNeeds:clean(p.mobilityNeeds), contact:clean(p.contact), coordinator:clean(p.coordinator),
    language:clean(p.language), instructions:clean(p.instructions), reviewDate:dateOnly(p.reviewDate),
    version:Number.isInteger(p.version) && p.version > 0 ? p.version : 1
  };
}

export function migrateState(input) {
  const raw = asObject(input);
  const source = asObject(raw.state || raw);
  if (!Object.keys(source).length) return createEmptyState();
  const empty = createEmptyState();
  const profile = asObject(source.profile);
  const onboarding = asObject(source.onboarding);
  const settings = asObject(source.settings);
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      displayName: clean(profile.displayName || source.passport?.name),
      country: clean(profile.country) || 'Bangladesh',
      preferredLanguage: normalizeLanguage(profile.preferredLanguage),
      scenario: clean(profile.scenario)
    },
    onboarding: {
      started:Boolean(onboarding.started), completed:Boolean(onboarding.completed),
      skipped:Boolean(onboarding.skipped), step:Number.isInteger(onboarding.step) ? onboarding.step : 0,
      scenario:clean(onboarding.scenario), draftName:clean(onboarding.draftName)
    },
    dependents: asArray(source.dependents).map(normalizeDependent),
    guardians: asArray(source.guardians).map(normalizeGuardian),
    responsibilities: asArray(source.responsibilities).map(normalizeResponsibility),
    passport: normalizePassport(source.passport),
    audit: asArray(source.audit).map(item => ({
      at: clean(item?.at) || new Date().toISOString(), action: clean(item?.action)
    })).filter(item => item.action).slice(0,100),
    settings: {
      language:normalizeLanguage(settings.language),
      theme:['system','light','dark'].includes(settings.theme) ? settings.theme : 'system',
      demoMode:Boolean(settings.demoMode), lastReviewedAt:clean(settings.lastReviewedAt)
    }
  };
}

export function validateState(input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {ok:false, errors:['Plan must be a JSON object.']};
  }
  const source = input.state && typeof input.state === 'object' ? input.state : input;
  if (source.schemaVersion !== undefined && source.schemaVersion !== SCHEMA_VERSION && source.schemaVersion !== 1) errors.push('schemaVersion must be 1 or 2.');
  if (input.schemaVersion !== undefined && input.schemaVersion !== SCHEMA_VERSION && input.schemaVersion !== 1) errors.push('schemaVersion must be 1 or 2.');
  for (const key of ['dependents','guardians','responsibilities','audit']) {
    if (source[key] !== undefined && !Array.isArray(source[key])) errors.push(`${key} must be a list.`);
  }
  if (source.passport !== undefined && (!source.passport || typeof source.passport !== 'object' || Array.isArray(source.passport))) {
    errors.push('passport must be an object.');
  }
  const ids = new Set();
  const checkIds = (items, label) => asArray(items).forEach((item,index) => {
    if (!item || typeof item !== 'object') { errors.push(`${label} ${index+1} must be an object.`); return; }
    if (item.id) {
      if (ids.has(item.id)) errors.push(`Duplicate id: ${item.id}.`);
      ids.add(item.id);
    }
  });
  checkIds(source.dependents,'Dependent'); checkIds(source.guardians,'Guardian'); checkIds(source.responsibilities,'Responsibility');
  asArray(source.dependents).forEach((d,i)=>{ if(typeof d?.name !== 'string' || !clean(d.name)) errors.push(`Dependent ${i+1} needs a name.`); });
  asArray(source.guardians).forEach((g,i)=>{
    if(typeof g?.name !== 'string' || !clean(g.name)) errors.push(`Guardian ${i+1} needs a name.`);
    if(g?.status && !GUARDIAN_STATUSES.includes(g.status)) errors.push(`Guardian ${i+1} has an invalid status.`);
    if(g?.disclosureStage !== undefined && (!Number.isInteger(g.disclosureStage) || g.disclosureStage < 0 || g.disclosureStage > 4)) errors.push(`Guardian ${i+1} has an invalid disclosure stage.`);
  });
  asArray(source.responsibilities).forEach((r,i)=>{
    if(typeof r?.title !== 'string' || !clean(r.title)) errors.push(`Responsibility ${i+1} needs a title.`);
    if(r?.disclosureStage !== undefined && (!Number.isInteger(r.disclosureStage) || r.disclosureStage < 0 || r.disclosureStage > 4)) errors.push(`Responsibility ${i+1} has an invalid disclosure stage.`);
  });
  return {ok:errors.length===0, errors};
}

export function guardianVisibility(guardian, stage = 0) {
  const blocked = !guardian || ['Revoked','Declined','Expired'].includes(guardian.status);
  const current = Number.isFinite(stage) ? Math.min(4, Math.max(0, Math.floor(stage))) : 0;
  const allowedStage = Number.isInteger(guardian?.disclosureStage) ? guardian.disclosureStage : 2;
  const accepted = guardian?.status === 'Accepted';
  return {
    canSeeRole: !blocked,
    canSeeContact: !blocked && current >= 1 && allowedStage >= 1,
    canSeeAssignedInstructions: !blocked && accepted && current >= 2 && allowedStage >= 2,
    canSeeSensitivePacket: !blocked && accepted && current >= 3 && allowedStage >= 3,
    canSeeFinalPacket: !blocked && accepted && current >= 4 && allowedStage >= 4
  };
}

export function guardianConsentActive(guardian, now = new Date()) {
  if(guardian?.status!=='Accepted')return false;
  if(!guardian.expiresAt)return true;
  const expires=new Date(guardian.expiresAt+'T23:59:59.999');
  return Number.isFinite(expires.getTime())&&expires>=now;
}
export function responsibilityStatus(responsibility, state = createEmptyState(), now = new Date()) {
  const r = asObject(responsibility);
  if (r.completedAt) return 'completed';
  if (r.blockedReason) return 'blocked';
  const acceptedNames = new Set(asArray(state.guardians).filter(g=>guardianConsentActive(g,now)).map(g=>clean(g.name).toLowerCase()));
  if (!clean(r.owner) || !acceptedNames.has(clean(r.owner).toLowerCase())) return 'missing-owner';
  if (!clean(r.backup) || clean(r.backup).toLowerCase() === clean(r.owner).toLowerCase() || !acceptedNames.has(clean(r.backup).toLowerCase())) return 'missing-backup';
  if (r.reviewDate && new Date(`${r.reviewDate}T23:59:59`) < now && !(Date.parse(r.lastReviewedAt)>=Date.parse(r.reviewDate+'T00:00:00'))) return 'stale';
  return 'ready';
}

export function computeReadiness(stateInput, now = new Date()) {
  const state = migrateState(stateInput);
  const accepted = state.guardians.filter(g=>guardianConsentActive(g,now));
  const statuses = state.responsibilities.map(r=>responsibilityStatus(r,state,now));
  const passportReady = Boolean(state.passport.name && state.passport.contact && (state.passport.allergies || state.passport.medicine || state.passport.conditions));
  const reviewed = Boolean(state.settings.lastReviewedAt) || state.audit.some(a=>/export|review/i.test(a.action));
  const checks = [
    {id:'dependent',label:'At least one dependent or responsibility area is recorded',done:state.dependents.length>0,weight:12,href:'#prepare'},
    {id:'coordinator',label:'Coordinator consent recorded by owner',done:accepted.some(g=>g.role==='Emergency Coordinator'),weight:18,href:'#protect'},
    {id:'guardians',label:'Owner recorded consent from at least two helpers',done:accepted.length>=2,weight:14,href:'#protect'},
    {id:'responsibilities',label:'At least three concrete responsibilities are assigned',done:state.responsibilities.length>=3,weight:16,href:'#prepare'},
    {id:'backups',label:'Every responsibility has a distinct owner and backup with recorded consent',done:state.responsibilities.length>0 && statuses.every(s=>s==='ready' || s==='completed'),weight:16,href:'#prepare'},
    {id:'passport',label:'Emergency Passport has contact and critical health information',done:passportReady,weight:14,href:'#emergency'},
    {id:'review',label:'Plan has been exported or reviewed',done:reviewed,weight:10,href:'#data'}
  ];
  const total = checks.reduce((sum,c)=>sum+c.weight,0);
  const earned = checks.filter(c=>c.done).reduce((sum,c)=>sum+c.weight,0);
  const gaps = checks.filter(c=>!c.done);
  return {
    score: Math.round(earned/total*100), checks, gaps,
    nextAction: gaps[0] ? {id:gaps[0].id,label:gaps[0].label,href:gaps[0].href} : null
  };
}

export function activationTransition(current, action) {
  if (action === 'reset') return 'idle';
  const active = ['concern','verification','stage-1','stage-2','stage-3','stage-4'];
  if (action === 'cancel-false-alarm') return active.includes(current) ? 'cancelled' : null;
  const transitions = {
    idle:{'report-concern':'concern'},
    concern:{'begin-verification':'verification'},
    verification:{verify:'stage-1'},
    'stage-1':{advance:'stage-2'},
    'stage-2':{advance:'stage-3'},
    'stage-3':{advance:'stage-4'},
    'stage-4':{complete:'completed'},
    completed:{},
    cancelled:{'report-concern':'concern'}
  };
  return transitions[current]?.[action] || null;
}

const playbook = (id,title,trigger,verification,notified,releases,immediate,first24,first7,escalation,completion) => ({
  id,title,trigger,verification,notified,releases,immediate,first24,first7,escalation,completion,
  stages:[
    `Concern: ${trigger}`,
    `Verification: ${verification}`,
    `Stage 2 release: ${releases}`,
    `First 24 hours: ${first24}`,
    `Extended care: ${first7}`,
    `Closure: ${completion}`
  ]
});

export const playbookTemplates = [
  playbook('unreachable','If I am unreachable for 24 hours','No response after agreed check-ins and waiting period','Coordinator checks last known plans, phone, workplace, and two independent contacts','Emergency coordinator, then assigned guardians','Dependent-care and home instructions only','Try agreed contact channels; check dependents are safe','Visit or send trusted local help; notify employer/school if needed','Review bills, medicine, childcare, and search/escalation options','Escalate to local authorities or consulate when risk warrants','Person is found safe or case transfers to a verified emergency playbook'),
  playbook('hospital','If I am admitted to hospital','Verified hospital admission or trusted medical contact reports admission','Confirm facility and treating team through a reliable channel','Medical guardian and emergency coordinator','Allergies, medicine, conditions, dependent and home instructions','Share Emergency Passport with care team; arrange dependent care','Notify family/employer with minimum necessary detail; collect documents','Coordinate visits, bills, work cover, and recovery needs','Escalate if condition worsens or guardian is unavailable','Discharge plan is confirmed and temporary responsibilities are handed back'),
  playbook('unconscious','If I cannot communicate','Medical team or trusted person confirms inability to communicate','Two-person confirmation where possible; verify identity and facility','Medical guardian, coordinator, legal contact','Critical health packet and assigned care instructions','Present passport; identify decision contacts without claiming legal authority','Stabilize dependents, home, pets, and urgent payments','Review legal documents with qualified professionals','Escalate through hospital, family, and lawful processes','Communication returns or lawful long-term arrangements are in place'),
  playbook('travel','If I lose phone and wallet while traveling','Traveler reports loss or misses agreed travel check-in','Verify hotel, airline, embassy/consulate, and last itinerary','Emergency coordinator and travel contact','Travel document locations and emergency contact instructions','Block cards through providers; contact hotel/embassy; arrange safe communication','Emergency funds through a trusted person; replace documents','Rebook travel, notify employer/family, recover accounts safely','Escalate to consulate or local police when needed','Traveler is safe, documented, and able to continue or return'),
  playbook('disaster','If disaster displaces my family','Flood, fire, cyclone, earthquake, conflict, or forced displacement','Confirm safe location and immediate medical/shelter needs','Coordinator, home guardian, community guardian','Shelter, dependent, pet, medicine, and document-location instructions','Move to safety; account for every dependent; preserve medicine/documents','Arrange shelter, food, charging, school/work notifications','Replace documents, claim support, repair home, restore routines','Use official relief channels and community support','Household is safely housed and critical routines are restored'),
  playbook('detained-missing','If I am detained or missing','Credible report of detention, disappearance, or unexplained absence','Verify through family, workplace, local authorities, lawyer, or consulate as appropriate','Coordinator and legal contact','Contact list and dependent-care instructions; no unnecessary sensitive details','Record timeline and last known location; contact qualified legal help','Support dependents and preserve documents/evidence lawfully','Coordinate legal, consular, employer, and family updates','Escalate through lawful human-rights and official channels','Person is located/released or case is formally transferred to qualified help'),
  playbook('home','If there is a home emergency','Fire, flood, break-in, utility failure, or unsafe home','Confirm occupants and pets are safe; contact emergency services first when needed','Home guardian and coordinator','Home access, utility, pet, and document-location instructions','Evacuate, call emergency services, secure dependents and pets','Temporary housing, landlord/insurer notification, essential repairs','Replace documents/belongings and restore utilities','Escalate to landlord, insurer, municipality, or relief services','Home is safe or household is stably rehoused'),
  playbook('business','If my business is interrupted','Owner cannot act or premises/systems are unavailable','Coordinator confirms scope and urgent client/payroll deadlines','Business guardian and finance guardian','Client status message, payroll checklist, supplier contacts','Send minimum-necessary status update; protect cash, data, and premises','Pay staff/suppliers through authorized channels; pause commitments','Recover systems, communicate timelines, review insurance/contracts','Escalate to accountant, lawyer, bank, or insurer through authorized people','Business resumes, pauses safely, or transfers under lawful authority'),
  playbook('death','If I die or permanently cannot act','Death or permanent incapacity is confirmed through lawful process','Official/legal verification; never software alone','Coordinator, legal contact, threshold guardians','Final instructions in stages according to plan and law','Care for dependents and pets; notify close family with dignity','Secure home/documents; contact lawyer, employer, bank, insurer through lawful routes','Probate/administration, memorial wishes, account closure, long-term dependent care','Use courts, lawyers, banks, and institutions through authorized representatives','Dependents are protected and lawful administration is complete')
];

const scenario = (id,title,description,dependents,guardians,responsibilities,playbookIds) => ({
  id,title,description,dependents,guardians,responsibilities,playbookIds
});
const dep = (name,type,note) => ({name,type,note,reviewDate:plusDays(180)});
const guard = (name,role,scope,stage=2) => ({name,role,contact:'',contactMethod:'Phone',status:'Invited',scope,assignedDependents:[],disclosureStage:stage,reviewDate:plusDays(180)});
const resp = (title,category,dependent,owner,backup,trigger,deadline,instructions,stage=2) => ({
  title,category,dependent,owner,backup,trigger,deadline,instructions,disclosureStage:stage,
  documentLocation:'Record where the document is kept; do not store passwords or secret codes.',
  contacts:'Add trusted contact names and phone numbers.',reviewDate:plusDays(180),
  checklist:[{label:'Confirm the need',done:false},{label:'Complete the task',done:false},{label:'Report completion to coordinator',done:false}]
});

export const scenarioTemplates = [
  scenario('parent','Parent protecting children','School, medicine, routines, and trusted pickup people.',
    [dep('Child','Child','School, routine, allergies, comfort items.')],
    [guard('Emergency coordinator','Emergency Coordinator','Coordinates everyone and checks completion.',3),guard('Child guardian','Child Guardian','School pickup and daily child care.',2)],
    [resp('Collect child from school','Child care','Child','Child guardian','Emergency coordinator','Unreachable','By school closing time','Show school authorization. Take required medicine/comfort item. Message coordinator when safe.'),
     resp('Keep evening routine and medicine on track','Child care','Child','Child guardian','Emergency coordinator','Hospital','Every evening','Follow the written routine. Record medicine given and any symptoms.')],
    ['unreachable','hospital','disaster']),
  scenario('caregiver','Caregiver for aging parents','Medicine, meals, mobility, appointments, and neighbour support.',
    [dep('Parent','Parent','Medicine, mobility, doctor, daily routine.')],
    [guard('Emergency coordinator','Emergency Coordinator','Coordinates family and services.',3),guard('Medical guardian','Medical Guardian','Medicine and hospital communication.',3)],
    [resp('Give daily medicine and check wellbeing','Medical','Parent','Medical guardian','Emergency coordinator','Unreachable','At scheduled times','Check the medicine box, confirm dose, note missed doses, and call coordinator if unwell.'),
     resp('Arrange meals and home help','Home','Parent','Emergency coordinator','Medical guardian','Hospital','Within 12 hours','Contact trusted neighbour/helper. Confirm food, water, charging, and safe access.')],
    ['unreachable','hospital','home']),
  scenario('migrant-worker','Migrant worker abroad','Family at home, employer, documents, remittance, and consular help.',
    [dep('Family at home','Family','Rent, food, school, medicine, and monthly support.')],
    [guard('Home coordinator','Emergency Coordinator','Supports family at home.',3),guard('Workplace contact','Community Guardian','Employer and local help abroad.',2)],
    [resp('Support family expenses for one month','Finance','Family at home','Home coordinator','Workplace contact','Unreachable','Within 7 days','Use the agreed lawful payment route. Keep receipts. Do not share banking passwords.'),
     resp('Contact employer and consulate if missing','Legal','Family at home','Workplace contact','Home coordinator','Detained or missing','Within 24 hours','Record timeline, contact employer/consulate, and seek qualified legal help.')],
    ['unreachable','detained-missing','travel']),
  scenario('chronic-illness','Living with chronic illness or disability','Medicine, treatment, communication needs, transport, and hospital plan.',
    [dep('Myself during a flare or admission','Self','Condition, medicine, communication and mobility needs.')],
    [guard('Medical guardian','Medical Guardian','Hospital and treatment communication.',3),guard('Emergency coordinator','Emergency Coordinator','Home, dependents, and updates.',3)],
    [resp('Share critical health information with care team','Medical','Myself during a flare or admission','Medical guardian','Emergency coordinator','Hospital','Immediately after verification','Share allergies, medicine, conditions, and communication needs from Emergency Passport.'),
     resp('Arrange transport and follow-up appointments','Medical','Myself during a flare or admission','Emergency coordinator','Medical guardian','Hospital','Within 24 hours','Book trusted transport, confirm appointment, and record instructions.')],
    ['hospital','unconscious','unreachable']),
  scenario('small-business','Small-business owner','Staff, clients, payroll, suppliers, premises, and status messages.',
    [dep('Business and staff','Business','Clients, payroll, suppliers, premises, critical systems.')],
    [guard('Business guardian','Business Guardian','Client communication and operations.',3),guard('Finance guardian','Finance Guardian','Payroll and supplier checklist through authorized channels.',3)],
    [resp('Send client status update','Business','Business and staff','Business guardian','Finance guardian','Business interruption','Within 24 hours','Send the prepared minimum-necessary message. Do not share private medical details.'),
     resp('Protect payroll and supplier commitments','Finance','Business and staff','Finance guardian','Business guardian','Business interruption','Before next payroll','Use authorized banking/accounting routes only. Never share passwords.')],
    ['business','hospital','disaster']),
  scenario('pet-owner','Pet owner','Food, water, vet, boarding, medicine, and comfort routine.',
    [dep('Pet','Pet','Food, vet, medicine, behaviour, boarding contact.')],
    [guard('Pet guardian','Pet Guardian','Daily pet care and vet visits.',2),guard('Emergency coordinator','Emergency Coordinator','Backup and payment coordination.',3)],
    [resp('Feed pet and check water','Pet care','Pet','Pet guardian','Emergency coordinator','Unreachable','Morning and evening','Follow feeding notes. Check litter/water and message coordinator daily.'),
     resp('Take pet to vet if ill','Pet care','Pet','Pet guardian','Emergency coordinator','Hospital','Same day if symptoms appear','Take vet card/record location. Confirm treatment cost responsibility with coordinator.')],
    ['unreachable','travel','home']),
  scenario('disaster-household','Disaster-prone household','Shelter, documents, medicine, dependents, pets, and community help.',
    [dep('Household','Family','Shelter route, medicine, documents, school/work contacts.')],
    [guard('Emergency coordinator','Emergency Coordinator','Family accounting and shelter coordination.',3),guard('Community guardian','Community Guardian','Local shelter and relief information.',2)],
    [resp('Account for every household member and pet','Safety','Household','Emergency coordinator','Community guardian','Disaster','Immediately','Use the contact tree. Record safe locations and urgent medical needs.'),
     resp('Protect medicine and essential documents','Documents','Household','Community guardian','Emergency coordinator','Disaster','Before evacuation if safe','Take waterproof document pouch and medicine. Never re-enter an unsafe building.')],
    ['disaster','home','unreachable']),
  scenario('solo-traveler','Solo traveler','Itinerary, hotel, embassy, emergency funds, and check-ins.',
    [dep('Travel plan','Travel','Itinerary, hotel, transport, check-in times.')],
    [guard('Emergency coordinator','Emergency Coordinator','Check-ins and family updates.',3),guard('Travel contact','Community Guardian','Hotel/airline/embassy communication.',2)],
    [resp('Check missed travel check-in','Safety','Travel plan','Emergency coordinator','Travel contact','Travel emergency','Within agreed waiting period','Contact hotel/airline and last known location. Escalate if risk is credible.'),
     resp('Arrange emergency communication and funds','Travel','Travel plan','Travel contact','Emergency coordinator','Travel emergency','Within 24 hours','Use trusted lawful channels. Block lost cards through providers.')],
    ['travel','unreachable','detained-missing'])
];

export function buildScenarioPlan(templateId) {
  const template = scenarioTemplates.find(item=>item.id===templateId);
  if (!template) return null;
  const dependents = template.dependents.map(item=>normalizeDependent({...item,id:uid()}));
  const guardians = template.guardians.map(item=>normalizeGuardian({...item,id:uid(),assignedDependents:dependents.map(d=>d.name)}));
  const responsibilities = template.responsibilities.map(item=>normalizeResponsibility({...item,id:uid()}));
  return {
    dependents, guardians, responsibilities,
    passport: createEmptyState().passport,
    audit: [{at:new Date().toISOString(),action:`Scenario starter created: ${template.title}`}],
    playbookIds:[...template.playbookIds]
  };
}

export function exportPlan(state, exportedAt = new Date().toISOString()) {
  return {
    product:'Everhold', protocol:'Continuum Protocol', schemaVersion:SCHEMA_VERSION,
    exportedAt, state:migrateState(state)
  };
}

export function parseImport(text) {
  let parsed;
  try { parsed = JSON.parse(text); }
  catch { return {ok:false, errors:['File is not valid JSON.']}; }
  const validation = validateState(parsed);
  if (!validation.ok) return {ok:false, errors:validation.errors};
  return {ok:true, errors:[], state:migrateState(parsed)};
}

export function duplicateResponsibilities(responsibilities) {
  const seen = new Map(); const duplicates = [];
  for (const item of asArray(responsibilities)) {
    const key = `${clean(item.title).toLowerCase()}|${clean(item.dependent).toLowerCase()}|${clean(item.owner).toLowerCase()}`;
    if (seen.has(key)) duplicates.push(item.id);
    else seen.set(key,item.id);
  }
  return duplicates;
}

export function guardianWarnings(stateInput, now = new Date()) {
  const state = migrateState(stateInput); const warnings = [];
  const accepted = state.guardians.filter(g=>guardianConsentActive(g,now));
  if (!accepted.some(g=>g.role==='Emergency Coordinator')) warnings.push('No coordinator with owner-recorded consent.');
  if (accepted.length === 1) warnings.push('Only one helper has owner-recorded consent: discuss a backup role.');
  const ownerCounts = new Map();
  state.responsibilities.forEach(r=>{ if(r.owner) ownerCounts.set(r.owner,(ownerCounts.get(r.owner)||0)+1); });
  ownerCounts.forEach((count,name)=>{
    if (state.responsibilities.length >= 3 && count / state.responsibilities.length > 0.7) warnings.push(`${name} owns most responsibilities. Spread critical work.`);
  });
  state.guardians.forEach(g=>{
    if (g.reviewDate && new Date(`${g.reviewDate}T23:59:59`) < now && !['Revoked','Declined'].includes(g.status)) warnings.push(`${g.name} needs guardian review.`);
    if(g.status==='Accepted'&&!guardianConsentActive(g,now)) warnings.push(`${g.name} has expired recorded consent. Discuss and review before relying on it.`);
    if (guardianConsentActive(g,now) && !g.contact) warnings.push(`${g.name} has no contact method recorded.`);
  });
  return warnings;
}

/** Insert or update records without allowing a blank form ID to replace a generated one. */
export function upsertRecord(records, data, makeId = uid) {
  const id = clean(data.id);
  const index = id ? records.findIndex(item => item.id === id) : -1;
  if (index >= 0) return records.map((item,i)=>i===index ? {...item,...data,id} : item);
  return [...records,{...data,id:makeId()}];
}
/** Only known workspace hashes are routable; the skip link does not change the view. */
export function resolveWorkspace(hash, current = 'dashboard') {
  const known = ['dashboard','guide','prepare','protect','practice','emergency','data'];
  if (hash === '#app') return known.includes(current) ? current : 'dashboard';
  const candidate = String(hash || '').replace(/^#/, '');
  return known.includes(candidate) ? candidate : 'dashboard';
}
