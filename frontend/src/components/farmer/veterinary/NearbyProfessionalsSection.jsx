import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Stethoscope, UserRound, UserRoundCog } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { farmerDataService } from '../../../services/farmerDataService';

export const getAvailabilityBadge = (status) => {
  switch (status) {
    case 'Available':
      return <span className="rtype-badge rtype-green">Available</span>;
    case 'Busy':
      return <span className="rtype-badge rtype-orange">Busy</span>;
    default:
      return <span className="rtype-badge rtype-neutral">Offline</span>;
  }
};

const RoleIcon = ({ role }) => role === 'Veterinarian'
  ? <Stethoscope size={24} strokeWidth={2} />
  : <UserRoundCog size={24} strokeWidth={2} />;

const NearbyProfessionalsSection = ({ onRequestVisitWithProf, onToastNotice }) => {
  const { user } = useAuth();
  const [roleFilter, setRoleFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [talukaFilter, setTalukaFilter] = useState('All');
  const [villageFilter, setVillageFilter] = useState('All');

  const [professionals, setProfessionals] = useState([]);
  const [assignedVetIds, setAssignedVetIds] = useState([]);
  const [assigningId, setAssigningId] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!user?.id) return;
      try {
        const [items, myVets] = await Promise.all([
          farmerDataService.fetchAssignedProfessionals(user.id),
          farmerDataService.getMyPrivateVet().catch(() => null),
        ]);
        if (mounted) {
          setProfessionals(items || []);
          if (myVets?.assignedVeterinarians) {
            setAssignedVetIds(myVets.assignedVeterinarians.map((v) => String(v._id || v.id || v)));
          }
        }
      } catch (error) {
        console.error('[JeevRaksha] Failed to load veterinary professionals:', error);
        if (mounted) setProfessionals([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  const handleTogglePrivateVet = async (prof) => {
    const profId = String(prof._id || prof.id);
    const isAssigned = assignedVetIds.includes(profId);
    setAssigningId(profId);
    try {
      if (isAssigned) {
        await farmerDataService.unassignPrivateVet(profId);
        setAssignedVetIds((prev) => prev.filter((id) => id !== profId));
        onToastNotice && onToastNotice(`Unassigned ${prof.name} as your private veterinarian.`);
      } else {
        await farmerDataService.assignPrivateVet(profId);
        setAssignedVetIds((prev) => [...prev, profId]);
        onToastNotice && onToastNotice(`Assigned ${prof.name} as your dedicated private veterinarian!`);
      }
    } catch (err) {
      console.error('[JeevRaksha] Failed to toggle private vet:', err);
      onToastNotice && onToastNotice(err.message || 'Failed to update private vet assignment.');
    } finally {
      setAssigningId(null);
    }
  };

  const states = [...new Set(professionals.map((p) => p.state).filter(Boolean))].sort();
  const districts = [...new Set(professionals.filter((p) => stateFilter === 'All' || p.state === stateFilter).map((p) => p.district).filter(Boolean))].sort();
  const talukas = [...new Set(professionals.filter((p) => (stateFilter === 'All' || p.state === stateFilter) && (districtFilter === 'All' || p.district === districtFilter)).map((p) => p.taluka).filter(Boolean))].sort();
  const villages = [...new Set(professionals.filter((p) => (stateFilter === 'All' || p.state === stateFilter) && (districtFilter === 'All' || p.district === districtFilter) && (talukaFilter === 'All' || p.taluka === talukaFilter)).map((p) => p.villageArea || p.village).filter(Boolean))].sort();

  const filteredList = professionals.filter((item) => {
    if (roleFilter !== 'All' && item.role !== roleFilter) return false;
    if (availFilter !== 'All' && item.availability !== availFilter) return false;
    if (stateFilter !== 'All' && item.state !== stateFilter) return false;
    if (districtFilter !== 'All' && item.district !== districtFilter) return false;
    if (talukaFilter !== 'All' && item.taluka !== talukaFilter) return false;
    if (villageFilter !== 'All' && (item.villageArea || item.village) !== villageFilter) return false;
    return true;
  });

  return (
    <div className="dash-section-wrapper" style={{ marginBottom: '24px' }}>
      <div className="section-title-block flex-between" style={{ marginBottom: '14px' }}>
        <div>
          <h3 className="dash-section-title">Assigned & Nearby Veterinary Professionals</h3>
          <p className="dash-section-subtitle">Veterinarians and paraveterinary workers assigned to your region or explicitly designated by you.</p>
        </div>

        {professionals.length > 0 && (
          <div className="flex-align" style={{ gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={stateFilter} onChange={(e) => { setStateFilter(e.target.value); setDistrictFilter('All'); setTalukaFilter('All'); setVillageFilter('All'); }}>
              <option value="All">State: All</option>{states.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={districtFilter} onChange={(e) => { setDistrictFilter(e.target.value); setTalukaFilter('All'); setVillageFilter('All'); }}>
              <option value="All">District: All</option>{districts.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            {talukas.length > 0 && (
              <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={talukaFilter} onChange={(e) => { setTalukaFilter(e.target.value); setVillageFilter('All'); }}>
                <option value="All">Taluka: All</option>{talukas.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            )}
            <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={villageFilter} onChange={(e) => setVillageFilter(e.target.value)}>
              <option value="All">Village/Area: All</option>{villages.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>

            <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="All">All Roles</option>
              <option value="Veterinarian">Veterinarians</option>
              <option value="Paraveterinary Worker">Paravets</option>
            </select>
            <select className="hfilter-select" style={{ height: '38px', fontSize: '0.82rem' }} value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
            </select>
          </div>
        )}
      </div>

      {filteredList.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e1ebe6', borderRadius: '16px', padding: '32px 20px', textAlign: 'center', color: '#64748b' }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: '#ecfdf5', color: '#00a651', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
            <UserRound size={26} />
          </div>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#102A43', marginBottom: '4px' }}>No veterinary professional found for selected location</h4>
          <p style={{ fontSize: '13px' }}>Adjust filters or submit an assistance request to be matched with an available veterinary officer.</p>
        </div>
      ) : (
        <div className="professionals-2grid">
          {filteredList.map((prof) => {
            const profId = String(prof._id || prof.id);
            const isAssignedPrivate = assignedVetIds.includes(profId);
            return (
              <div key={prof.id} className="professional-profile-card">
                <div className="flex-between" style={{ marginBottom: '1rem' }}>
                  <div className="flex-align" style={{ gap: '1rem' }}>
                    <div className={`prof-avatar-circle ${prof.colorClass}`} aria-hidden="true"><RoleIcon role={prof.role} /></div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#102A43', margin: 0 }}>{prof.name}</h4>
                        {isAssignedPrivate && (
                          <span style={{ background: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D', padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800 }}>
                            ⭐ My Private Vet
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#00A83B', fontWeight: 700, margin: '2px 0 0 0' }}>{prof.role}</p>
                      <span style={{ fontSize: '0.82rem', color: '#64748b' }}>{prof.institution} • {prof.location}</span>
                    </div>
                  </div>
                  {getAvailabilityBadge(prof.availability)}
                </div>

                <div className="flex-between" style={{ borderTop: '1px solid #edf2ef', paddingTop: '0.85rem', marginTop: '0.5rem', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} /> {prof.distance || 'Region'}
                  </span>
                  <div className="flex-align" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
                    {prof.role === 'Veterinarian' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePrivateVet(prof)}
                        disabled={assigningId === profId}
                        style={{
                          height: '36px',
                          padding: '0 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          background: isAssignedPrivate ? '#FEF2F2' : '#FFFBEB',
                          color: isAssignedPrivate ? '#DC2626' : '#B45309',
                          border: isAssignedPrivate ? '1px solid #FECDD3' : '1px solid #FDE68A',
                        }}
                      >
                        {assigningId === profId
                          ? '⏳ Updating...'
                          : isAssignedPrivate
                            ? '✕ Remove Private Vet'
                            : '⭐ Select as My Private Vet'}
                      </button>
                    )}
                    <button type="button" className="btn-hfilter-clear" style={{ height: '36px', padding: '0 0.85rem', fontSize: '0.82rem' }} onClick={() => onToastNotice && onToastNotice(`Contacting ${prof.name} (${prof.phone})`)}>
                      <Phone size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Contact
                    </button>
                    <button type="button" className="btn-view-record-primary" style={{ height: '36px', padding: '0 0.85rem', fontSize: '0.82rem' }} onClick={() => onRequestVisitWithProf(prof)}>
                      {prof.role === 'Veterinarian' ? 'Select & Request Visit' : 'Select & Request Assistance'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NearbyProfessionalsSection;

