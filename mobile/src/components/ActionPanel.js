import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Field, Pill, styles as ui } from './UI';
import { C } from '../config/theme';
import { appendParavetRecord, createDealerRecord, createDiagnosticSample, createFarmerFarm, createFarmerVaccination, createTreatment, createVetRecord, createVeterinaryAssistance, publishLabResult, submitFarmerMortality, createAdvisory, saveSystemSettings } from '../services/data';

const today = () => new Date().toISOString().slice(0, 10);
const idOf = (x) => String(x?._recordId || x?.id || x?.animalId || '');
const caseIdOf = (x) => String(x?.caseId || x?.id || '');

const Chips = ({ values, value, onChange }) => (
  <View style={s.wrap}>{values.map((v) => <Pressable key={v} onPress={() => onChange(v)} style={[s.chip, value === v && s.chipActive]}><Text style={[s.chipText, value === v && s.chipTextActive]}>{v}</Text></Pressable>)}</View>
);

const AnimalPicker = ({ animals = [], value, onChange }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.smallLabel}>SELECT ANIMAL</Text>
    {!animals.length ? <Text style={ui.muted}>No animals are available in this workspace.</Text> : animals.map((a, i) => {
      const id = idOf(a);
      return <Pressable key={id || i} onPress={() => onChange(id)} style={[s.animal, value === id && s.animalActive]}><Text style={s.animalTitle}>{a.name || a.animalName || a.animalId || `Animal ${i + 1}`}</Text><Text style={s.animalMeta}>{[a.species || a.category, a.breed, a.tagNumber || a.billaNumber || a.animalId].filter(Boolean).join(' • ')}</Text></Pressable>;
    })}
  </View>
);

const CasePicker = ({ cases = [], value, onChange }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={s.smallLabel}>SELECT HEALTH CASE</Text>
    {!cases.length ? <Text style={ui.muted}>No authorized health cases are available.</Text> : cases.map((item, i) => {
      const id = caseIdOf(item);
      return <Pressable key={id || i} onPress={() => onChange(id)} style={[s.animal, value === id && s.animalActive]}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={s.animalTitle}>{id || `Case ${i + 1}`}</Text>{item.status ? <Pill>{String(item.status)}</Pill> : null}</View><Text style={s.animalMeta}>{[item.farmerName, item.species || item.animalType, item.priority].filter(Boolean).join(' • ')}</Text><Text style={s.animalMeta}>{Array.isArray(item.symptoms) ? item.symptoms.join(', ') : item.details || ''}</Text></Pressable>;
    })}
  </View>
);

export default function ActionPanel({ feature, bundle, targetItem, onDone, onClose }) {
  const kind = feature?.kind;
  const animals = bundle.animals || bundle.livestock || [];
  const cases = bundle.cases || [];
  const dealerFarmers = bundle.farmers || [];
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    animalId: targetItem?.animalId || '', caseId: targetItem?.caseId || '', vaccineName: '', date: today(), nextDueDate: '', dose: '', route: 'English', administeredBy: '', notes: '',
    probableCause: 'Epidemic Warning', description: '', healthIssue: '', assistanceType: 'Health Advisory', location: '', farmerId: '', farmerName: '', farmId: '', farmName:'', village:'', district:'All Districts', state:'Maharashtra', productType: 'Milk', quantity: '', amount: '',
    diagnosis: '', medication: '', antimicrobial: 'Yes', durationDays: '', doseMl: '', weightKg: '', sampleType: '', testRequired: '', outcome: 'NEGATIVE', findings: '', testName: '', method: '', title: '', details: '',
  });
  const set = (key) => (value) => setF((p) => ({ ...p, [key]: value }));
  const selectedAnimal = useMemo(() => animals.find((a) => idOf(a) === f.animalId), [animals, f.animalId]);
  const selectedCase = useMemo(() => cases.find((c) => caseIdOf(c) === f.caseId), [cases, f.caseId]);
  const selectedCaseAnimalId = selectedCase?.animalIds?.[0] || selectedCase?.animalId || '';
  const selectedDealerFarmer = useMemo(() => dealerFarmers.find((a) => String(a.farmerId || a.id) === String(f.farmerId)), [dealerFarmers, f.farmerId]);

  const submit = async () => {
    setBusy(true);
    try {
      if (kind === 'farmer-farm') {
        if (!f.farmName || !f.village || !f.district) throw new Error('Select the farm details.');
        await createFarmerFarm({ farmName:f.farmName, village:f.village, district:f.district, state:f.state || 'Maharashtra', status:'active' });
      } else if (kind === 'farmer-vaccination') {
        if (!f.animalId || !f.vaccineName) throw new Error('Select an animal and vaccine.');
        await createFarmerVaccination({ animalRecordId: f.animalId, vaccineName: f.vaccineName, date: f.date, nextDueDate: f.nextDueDate || undefined, dose: f.dose, route: f.route, administeredBy: f.administeredBy, notes: f.notes });
      } else if (kind === 'farmer-mortality') {
        if (!f.animalId) throw new Error('Select the animal.');
        await submitFarmerMortality({ affectedType: 'single', selectedAnimalId: f.animalId, selectedAnimalIds: [f.animalId], numberOfDeaths: 1, dateOfDeath: f.date, species: selectedAnimal?.species || selectedAnimal?.category || 'Livestock', probableCause: f.probableCause, notes: f.notes, evidenceFiles: [] });
      } else if (kind === 'farmer-assistance') {
        if (!f.animalId || !f.description) throw new Error('Select an animal and describe the problem.');
        await createVeterinaryAssistance({ animalRecordId: f.animalId, assistanceType: f.assistanceType, healthIssue: f.healthIssue || 'Livestock health concern', description: f.description, location: f.location || undefined, requestedDate: f.date, notes: f.notes });
      } else if (kind === 'dealer-purchases') {
        if (!selectedDealerFarmer || !f.quantity) throw new Error('Select a registered farmer and enter quantity.');
        if (selectedDealerFarmer.isRestricted) throw new Error(selectedDealerFarmer.restrictionReason || 'Procurement is blocked while a veterinary withdrawal is active.');
        const allowed = Array.isArray(selectedDealerFarmer.availableProducts) ? selectedDealerFarmer.availableProducts : [];
        if (allowed.length && !allowed.includes(f.productType)) throw new Error(`${f.productType} is not listed as available for this farmer.`);
        const stamp = Date.now();
        await createDealerRecord('purchases', { id:`PUR-${stamp}`, purchaseId:`PUR-${stamp}`, dealerSource:'MOBILE', farmerId:selectedDealerFarmer.farmerId || selectedDealerFarmer.id, farmerName:selectedDealerFarmer.farmerName, farmId:selectedDealerFarmer.farmId || '', farmName:selectedDealerFarmer.farmName || '', productType:f.productType, batchId:`JVR-${f.productType==='Eggs'?'EGG':'MLK'}-${String(stamp).slice(-6)}`, quantity:f.quantity, unit:f.productType==='Eggs'?'Trays / Eggs':'Litres', amount:f.amount, collectionDate:f.date, date:f.date, qualityStatus:'Verified', safetyStatus:'Safe', paymentStatus:'Pending', withdrawalVerified:true, notes:f.notes, createdAt:new Date().toISOString(), source:'MOBILE' });
      } else if (kind === 'vet-diagnosis') {
        if (!f.caseId || !f.diagnosis) throw new Error('Select a health case and record the diagnosis.');
        await createVetRecord('diagnoses', { id:`DX-${Date.now()}`, caseId:f.caseId, animalId:selectedCaseAnimalId, diagnosis:f.diagnosis, details:f.details, date:f.date, status:'Recorded', source:'MOBILE' });
      } else if (kind === 'vet-treatment') {
        if (!f.caseId || !selectedCase || !f.diagnosis || !f.medication) throw new Error('Select a health case, diagnosis and medication.');
        const antimicrobial = f.antimicrobial === 'Yes';
        await createTreatment(f.caseId, { animalId:selectedCaseAnimalId || undefined, diagnosis:f.diagnosis, medication:f.medication, antimicrobial, startedAt:f.date, durationDays:antimicrobial ? Number(f.durationDays) : undefined, dose:antimicrobial ? Number(f.doseMl) : undefined, weightKg:antimicrobial ? Number(f.weightKg) : undefined, notes:f.notes });
      } else if (kind === 'sample-create' || kind === 'para-samples') {
        if (!f.caseId || !f.sampleType) throw new Error('Select a health case and sample type.');
        const animalId = selectedCaseAnimalId || f.animalId;
        if (!animalId) throw new Error('The selected case has no linked animal.');
        await createDiagnosticSample(f.caseId, { animalId, sampleType:f.sampleType, testRequired:f.testRequired, notes:f.notes, clientSubmissionId:`mobile-sample-${Date.now()}` });
      } else if (kind === 'para-record') {
        if (!f.caseId || (!f.title && !f.details)) throw new Error('Select a case and record the field activity.');
        await appendParavetRecord(feature.collection, { caseId:f.caseId, title:f.title || feature.title, details:f.details || f.notes, date:f.date, status:'Completed', source:'MOBILE' });
      } else if (kind === 'lab-testing') {
        const sampleId = targetItem?.sampleId || targetItem?.id;
        if (!sampleId) throw new Error('Select a sample before publishing a result.');
        await publishLabResult(sampleId, { outcome:f.outcome, result:f.outcome, findings:f.findings, testName:f.testName || targetItem?.testRequired, method:f.method, notes:f.notes });
      } else if (kind === 'gov-advisory' || kind === 'advisory-create') {
        if (!f.title || !f.details) throw new Error('Enter advisory title and details.');
        await createAdvisory({
          title: f.title,
          type: f.probableCause || 'Health Advisory',
          target: f.district || 'All Districts',
          language: f.route || 'English',
          message: f.details,
          details: f.details,
          publishedAt: new Date().toISOString(),
          status: 'Published',
        });
      } else if (kind === 'sys-settings') {
        await saveSystemSettings({
          language: f.route || 'English',
          notifications: f.antimicrobial !== 'No',
          maintenanceMode: f.outcome === 'POSITIVE',
        });
      } else return;
      Alert.alert('Saved', 'The update was saved to the shared JeevRaksha backend.');
      await onDone?.(); onClose?.();
    } catch (e) { Alert.alert('Could not save', e.message); } finally { setBusy(false); }
  };

  if (!kind) return null;
  return <Card style={{ marginTop: 10 }}>
    <View style={s.panelHead}><View><Pill>Connected action</Pill><Text style={s.panelTitle}>{targetItem ? `Update ${targetItem.sampleId || targetItem.caseId || targetItem.id || ''}` : feature.title}</Text></View>{onClose ? <Pressable onPress={onClose}><Text style={s.close}>Close</Text></Pressable> : null}</View>

    {kind === 'farmer-farm' ? <><Text style={s.smallLabel}>FARM NAME</Text><Chips values={['Main Farm','Home Farm','Village Farm','Other Farm']} value={f.farmName} onChange={set('farmName')} /><Text style={s.smallLabel}>VILLAGE</Text><Field label="Village" value={f.village} onChangeText={set('village')} /><Text style={s.smallLabel}>DISTRICT</Text><Chips values={['Nashik','Ahilyanagar','Pune','Other']} value={f.district} onChange={set('district')} /><Text style={s.smallLabel}>STATE</Text><Chips values={['Maharashtra']} value={f.state || 'Maharashtra'} onChange={set('state')} /></> : null}

    {kind === 'farmer-vaccination' ? <><AnimalPicker animals={animals} value={f.animalId} onChange={set('animalId')} /><Text style={s.smallLabel}>VACCINE</Text><Chips values={['FMD vaccine','HS vaccine','PPR vaccine','Rabies vaccine','Newcastle vaccine','Other']} value={f.vaccineName} onChange={set('vaccineName')} /><Text style={s.smallLabel}>DATE</Text><Chips values={[today()]} value={f.date} onChange={set('date')} /><Field label="Dose (optional)" value={f.dose} onChangeText={set('dose')} /><Text style={s.smallLabel}>ROUTE</Text><Chips values={['IM','SC','Oral']} value={f.route} onChange={set('route')} /></> : null}

    {kind === 'farmer-mortality' ? <><AnimalPicker animals={animals} value={f.animalId} onChange={set('animalId')} /><Text style={s.smallLabel}>DATE OF DEATH</Text><Chips values={[today()]} value={f.date} onChange={set('date')} /><Text style={s.smallLabel}>PROBABLE CAUSE</Text><Chips values={['Disease','Accident','Unknown','Other']} value={f.probableCause} onChange={set('probableCause')} /><Field label="Notes (optional)" value={f.notes} onChangeText={set('notes')} multiline /></> : null}

    {kind === 'farmer-assistance' ? <><AnimalPicker animals={animals} value={f.animalId} onChange={set('animalId')} /><Text style={s.smallLabel}>ASSISTANCE TYPE</Text><Chips values={['Farm Visit','Tele-Consultation','Nearby Professional']} value={f.assistanceType} onChange={set('assistanceType')} /><Text style={s.smallLabel}>ISSUE</Text><Chips values={['Fever','Not eating','Breathing problem','Injury/Wound','Lameness','Other']} value={f.healthIssue} onChange={set('healthIssue')} /><Field label="Problem description" value={f.description} onChangeText={set('description')} multiline /></> : null}

    {kind === 'dealer-purchases' ? <><Text style={s.smallLabel}>SELECT REGISTERED FARMER</Text>{!dealerFarmers.length ? <Text style={ui.muted}>No authorized farmer directory is available.</Text> : dealerFarmers.map((farmer, i) => { const id=String(farmer.farmerId || farmer.id || i); const active=String(f.farmerId)===id; return <Pressable key={id} onPress={()=>setF(p=>({...p,farmerId:id,farmerName:farmer.farmerName||'',farmId:farmer.farmId||''}))} style={[s.animal,active&&s.animalActive,farmer.isRestricted&&s.restricted]}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={s.animalTitle}>{farmer.farmerName || `Farmer ${i+1}`}</Text>{farmer.isRestricted?<Pill tone="red">WITHDRAWAL</Pill>:<Pill>SAFE</Pill>}</View><Text style={s.animalMeta}>{[farmer.farmName,farmer.village,farmer.district].filter(Boolean).join(' • ')}</Text>{farmer.isRestricted?<Text style={s.warning}>{farmer.restrictionReason || 'Procurement blocked.'}</Text>:null}</Pressable>})}<Text style={s.smallLabel}>PRODUCT</Text><Chips values={['Milk','Eggs']} value={f.productType} onChange={set('productType')} /><Field label="Quantity" value={f.quantity} onChangeText={set('quantity')} keyboardType="decimal-pad" /><Field label="Amount (optional)" value={f.amount} onChangeText={set('amount')} keyboardType="decimal-pad" /></> : null}

    {kind === 'vet-diagnosis' ? <><CasePicker cases={cases} value={f.caseId} onChange={set('caseId')} /><Text style={s.smallLabel}>DIAGNOSIS</Text><Chips values={['FMD','HS','PPR','Newcastle Disease','Avian Influenza','Enterotoxaemia','Other / Undetermined']} value={f.diagnosis} onChange={set('diagnosis')} /><Field label="Clinical notes" value={f.details} onChangeText={set('details')} multiline /></> : null}

    {kind === 'vet-treatment' ? <><CasePicker cases={cases} value={f.caseId} onChange={set('caseId')} />{selectedCase?<Card style={{backgroundColor:C.primarySoft}}><Text style={s.animalTitle}>Selected case</Text><Text style={s.animalMeta}>{selectedCase.caseId} • {selectedCase.species || selectedCase.animalType || 'Livestock'}{selectedCaseAnimalId ? ` • ${selectedCaseAnimalId}` : ''}</Text></Card>:null}<Text style={s.smallLabel}>DIAGNOSIS</Text><Chips values={['FMD','HS','PPR','Newcastle Disease','Avian Influenza','Other / Undetermined']} value={f.diagnosis} onChange={set('diagnosis')} /><Field label="Medication" value={f.medication} onChangeText={set('medication')} placeholder="Enter prescribed medicine" /><Text style={s.smallLabel}>ANTIMICROBIAL?</Text><Chips values={['No','Yes']} value={f.antimicrobial} onChange={set('antimicrobial')} />{f.antimicrobial==='Yes'?<><Field label="Dose (ml)" value={f.doseMl} onChangeText={set('doseMl')} keyboardType="decimal-pad" /><Field label="Duration (days)" value={f.durationDays} onChangeText={set('durationDays')} keyboardType="number-pad" /><Field label="Animal weight (kg)" value={f.weightKg} onChangeText={set('weightKg')} keyboardType="decimal-pad" /></>:null}<Field label="Treatment notes" value={f.notes} onChangeText={set('notes')} multiline /></> : null}

    {kind === 'sample-create' || kind === 'para-samples' ? <><CasePicker cases={cases} value={f.caseId} onChange={set('caseId')} /><Text style={s.smallLabel}>SAMPLE TYPE</Text><Chips values={['Blood','Serum','Swab','Milk','Stool','Tissue','Other']} value={f.sampleType} onChange={set('sampleType')} /><Text style={s.smallLabel}>TEST REQUIRED</Text><Chips values={['Disease screening','PCR','Culture','Microscopy','Other']} value={f.testRequired} onChange={set('testRequired')} /><Field label="Notes (optional)" value={f.notes} onChangeText={set('notes')} multiline /></> : null}

    {kind === 'para-record' ? <><CasePicker cases={cases} value={f.caseId} onChange={set('caseId')} /><Text style={s.smallLabel}>ACTIVITY</Text><Chips values={['Field visit completed','Health assessment','Vaccination support','Treatment support','Follow-up completed']} value={f.title} onChange={set('title')} /><Field label="Field observation" value={f.details} onChangeText={set('details')} multiline /></> : null}

    {kind === 'lab-testing' ? <><Text style={ui.muted}>Sample: {targetItem?.sampleId || targetItem?.id || 'Selected sample'}</Text><Text style={s.smallLabel}>OUTCOME</Text><Chips values={['NEGATIVE','POSITIVE','INCONCLUSIVE']} value={f.outcome} onChange={set('outcome')} /><Text style={s.smallLabel}>TEST</Text><Chips values={['PCR','Culture','Microscopy','Rapid Test','Other']} value={f.testName} onChange={set('testName')} /><Field label="Findings" value={f.findings} onChangeText={set('findings')} multiline /><Field label="Method / notes" value={f.method} onChangeText={set('method')} multiline /></> : null}

    {kind === 'gov-advisory' || kind === 'advisory-create' ? <><Field label="Advisory title" value={f.title} onChangeText={set('title')} placeholder="e.g. Foot and Mouth Disease Alert" /><Text style={s.smallLabel}>TYPE</Text><Chips values={['Epidemic Warning','Weather Alert','Quarantine','Vaccination Drive','General Notice']} value={f.probableCause} onChange={set('probableCause')} /><Text style={s.smallLabel}>TARGET DISTRICT</Text><Chips values={['All Districts','Nashik','Ahilyanagar','Pune','Solapur','Other']} value={f.district} onChange={set('district')} /><Text style={s.smallLabel}>LANGUAGE</Text><Chips values={['English','Marathi','Hindi']} value={f.route} onChange={set('route')} /><Field label="Advisory message / instructions" value={f.details} onChangeText={set('details')} multiline /></> : null}

    {kind === 'sys-settings' ? <><Text style={s.smallLabel}>SYSTEM LANGUAGE</Text><Chips values={['English','Marathi','Hindi']} value={f.route} onChange={set('route')} /><Text style={s.smallLabel}>PUSH NOTIFICATIONS</Text><Chips values={['Yes','No']} value={f.antimicrobial} onChange={set('antimicrobial')} /><Text style={s.smallLabel}>MAINTENANCE MODE</Text><Chips values={['NEGATIVE','POSITIVE']} value={f.outcome} onChange={set('outcome')} /></> : null}

    <Button title={busy?'Saving…':kind==='lab-testing'?'Publish Result':kind==='gov-advisory'?'Issue Advisory':kind==='sys-settings'?'Save System Settings':'Save to JeevRaksha'} onPress={submit} disabled={busy} />
  </Card>;
}

const s = StyleSheet.create({
  wrap:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:13},chip:{paddingHorizontal:11,paddingVertical:8,borderRadius:99,borderWidth:1,borderColor:C.line,backgroundColor:'#fff'},chipActive:{backgroundColor:C.primary,borderColor:C.primary},chipText:{fontSize:11,fontWeight:'800',color:C.ink},chipTextActive:{color:'#fff'},smallLabel:{fontSize:10,fontWeight:'900',color:C.muted,letterSpacing:1,marginTop:5,marginBottom:8},animal:{borderWidth:1,borderColor:C.line,borderRadius:13,padding:11,marginBottom:7},animalActive:{borderColor:C.primary,backgroundColor:C.primarySoft},restricted:{borderColor:'#FECACA',backgroundColor:'#FEF2F2'},animalTitle:{color:C.ink,fontWeight:'800',fontSize:13},animalMeta:{color:C.muted,fontSize:11,marginTop:3},warning:{color:'#B91C1C',fontSize:11,fontWeight:'800',lineHeight:16,marginTop:6,marginBottom:8},panelHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12},panelTitle:{color:C.ink,fontWeight:'900',fontSize:17,marginTop:7},close:{color:C.primary,fontWeight:'900',fontSize:12},
});

