import { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, RefreshCw, ShieldAlert, Trash2, XCircle } from 'lucide-react';
import { api } from '../lib/api.js';

export default function Admin() {
  const [ngos, setNgos] = useState([]);
  const [approvedNgos, setApprovedNgos] = useState([]);
  const [requests, setRequests] = useState([]);
  const [donations, setDonations] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [expandedNgoId, setExpandedNgoId] = useState('');
  const [showApprovedNgos, setShowApprovedNgos] = useState(false);
  const [pledgeDetail, setPledgeDetail] = useState('');

  async function load() {
    setError('');
    setLoading(true);
    try {
      const [ngoResult, approvedNgoResult, requestResult, overview, donationResult] = await Promise.all([
        api('/ngos/admin/review'),
        api('/ngos/admin/status/approved'),
        api('/requests/admin/review'),
        api('/admin/overview'),
        api('/donations/mine')
      ]);
      setNgos(ngoResult.ngos || []);
      setApprovedNgos(approvedNgoResult.ngos || []);
      setRequests(requestResult.requests || []);
      setDonations(donationResult.donations || []);
      setMetrics(overview.metrics);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function decideNgo(id, decision) {
    let notes = '';
    if (decision === 'rejected') {
      notes = 'Please provide valid registration evidence and resubmit.';
    }
    setBusy(`ngo:${id}`);
    setError('');
    setNotice('');
    try {
      await api(`/ngos/admin/${id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, notes })
      });
      setNotice(decision === 'under_review'
        ? 'NGO moved to more review.'
        : `NGO marked ${decision}.`);
      await load();
    } catch (decisionError) {
      setError(decisionError.message);
    } finally {
      setBusy('');
    }
  }

  async function showNgoReviewDetails(ngo) {
    setExpandedNgoId(current => current === ngo._id ? '' : ngo._id);
    if (ngo.verificationStatus !== 'under_review') {
      await decideNgo(ngo._id, 'under_review');
    }
  }

  async function decideRequest(id, decision) {
    setBusy(`request:${id}`);
    setError('');
    setNotice('');
    try {
      await api(`/requests/admin/${id}/decision`, { method: 'PATCH', body: JSON.stringify({ decision }) });
      setNotice(`Request marked ${decision}.`);
      await load();
    } catch (decisionError) {
      setError(decisionError.message);
    } finally {
      setBusy('');
    }
  }

  async function deleteRequest(request) {
    if (!window.confirm(`Remove "${request.title}" from listings? Donation history will be retained.`)) return;
    setBusy(`request:${request._id}`);
    setError('');
    setNotice('');
    try {
      await api(`/requests/${request._id}`, { method: 'DELETE' });
      setNotice('Request removed from listings. Donation history has been retained.');
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <main className="form-page">
      <div className="container admin-container">
        <div className="dashboard-top">
          <div><div className="eyebrow eyebrow-green">PLATFORM GOVERNANCE</div><h1>Admin <em>review desk.</em></h1><p>Human review remains the final decision for verification and publication.</p></div>
          <button className="btn btn-outline" onClick={load} disabled={loading}><RefreshCw size={16}/> Refresh queue</button>
        </div>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {notice && <div className="form-success" role="status">{notice}</div>}
        {metrics && (
          <>
            <div className="metric-grid">
              <button type="button" className="metric-card metric-card-button" onClick={() => { window.location.assign('/admin/users'); }}><span>Total users</span><strong>{metrics.users}</strong><small>Click to view accounts</small></button>
              <button type="button" className="metric-card metric-card-button" onClick={() => document.getElementById('ngo-review-queue')?.scrollIntoView({ behavior: 'smooth' })}><span>NGOs pending review</span><strong>{metrics.ngosPending}</strong><small>Click to view organizations</small></button>
              <button
                type="button"
                className="metric-card metric-card-button"
                onClick={() => setShowApprovedNgos(current => !current)}
                aria-expanded={showApprovedNgos}
              >
                <span>Approved NGOs</span><strong>{metrics.ngosApproved}</strong><small>Click to view organizations</small>
              </button>
              <button type="button" className="metric-card metric-card-button" onClick={() => document.getElementById('request-review-queue')?.scrollIntoView({ behavior: 'smooth' })}><span>Requests pending review</span><strong>{metrics.requestsPending}</strong><small>Click to view requests</small></button>
              <button type="button" className="metric-card metric-card-button" onClick={() => setPledgeDetail(current => current === 'money' ? '' : 'money')} aria-expanded={pledgeDetail === 'money'}><span>Money pledges (INR)</span><strong>₹{Number(metrics.moneyPledges?.amountINR || 0).toLocaleString('en-IN')}</strong><small>{metrics.moneyPledges?.count || 0} pledge records · click to view donors</small></button>
              <button type="button" className="metric-card metric-card-button" onClick={() => setPledgeDetail(current => current === 'goods' ? '' : 'goods')} aria-expanded={pledgeDetail === 'goods'}><span>Goods pledges</span><strong>{metrics.goodsPledges || 0}</strong><small>Click to view donors and items</small></button>
            </div>
            <div className="admin-role-counts" aria-label="User counts by account role">
              {Object.entries(metrics.usersByRole || {}).map(([role, count]) => <span key={role}>{role}: <strong>{count}</strong></span>)}
            </div>
          </>
        )}
        {pledgeDetail && (
          <section className="dashboard-card admin-queue approved-ngo-list">
            <div className="card-heading">
              <div><span className="eyebrow eyebrow-green">PLEDGE RECORDS</span><h2>{pledgeDetail === 'money' ? 'Money pledge donors' : 'Goods pledge donors'}</h2></div>
              <span className="pill">{donations.filter(donation => donation.type === pledgeDetail).length} records</span>
            </div>
            {donations.filter(donation => donation.type === pledgeDetail).length === 0 ? <p className="muted">No {pledgeDetail} pledge records.</p> : donations.filter(donation => donation.type === pledgeDetail).map(donation => (
              <article className="admin-item" key={donation._id}>
                <div className="admin-item-head">
                  <div className="admin-item-icon"><ShieldAlert/></div>
                  <div>
                    <strong>{donation.donor?.name || 'Donor not available'}</strong>
                    <small>{donation.donor?.email || 'Email not available'}</small>
                    <small>NGO: {donation.ngo?.legalName || 'Not available'}</small>
                  </div>
                  <span className="risk-pill risk-review">{pledgeDetail === 'money' ? `₹${Number(donation.amount || 0).toLocaleString('en-IN')}` : `${donation.items?.length || 0} item types`}</span>
                </div>
                {pledgeDetail === 'goods' && (
                  <div className="admin-item-details">
                    {(donation.items || []).map((item, index) => <span key={`${item.name}-${index}`}>{item.name}: {item.quantity} {item.unit || 'items'}</span>)}
                  </div>
                )}
              </article>
            ))}
          </section>
        )}
        {showApprovedNgos && (
          <section className="dashboard-card admin-queue approved-ngo-list">
            <div className="card-heading">
              <div><span className="eyebrow eyebrow-green">VERIFIED ORGANIZATIONS</span><h2>Approved NGOs</h2></div>
              <span className="pill">{approvedNgos.length} approved</span>
            </div>
            {approvedNgos.length === 0 ? <p className="muted">No approved NGOs yet.</p> : approvedNgos.map(ngo => (
              <article className="admin-item" key={ngo._id}>
                <div className="admin-item-head">
                  <div className="admin-item-icon"><ShieldAlert/></div>
                  <div>
                    <strong>{ngo.legalName}</strong>
                    <small>{ngo.user?.name} · {ngo.user?.email}</small>
                    {ngo.registrationNumber && <small>Registration: {ngo.registrationNumber}</small>}
                  </div>
                  <span className="risk-pill status-completed">Approved</span>
                </div>
                <div className="admin-item-details">
                  <span>Type: {ngo.registrationType || 'Not provided'}</span>
                  <span>Authority: {ngo.registrationAuthority || 'Not provided'}</span>
                  <span>Address: {ngo.registeredAddress || 'Not provided'}</span>
                  <span>Website: {ngo.website || 'Not provided'}</span>
                  <span>Cause areas: {ngo.causeAreas?.length ? ngo.causeAreas.join(', ') : 'Not provided'}</span>
                </div>
              </article>
            ))}
          </section>
        )}
        {loading && !metrics && <p className="muted">Loading dashboard metrics…</p>}
        <section id="ngo-review-queue" className="dashboard-card admin-queue">
          <div className="card-heading"><div><span className="eyebrow eyebrow-green">ORGANIZATION CHECKS</span><h2>NGO registrations</h2></div><span className="pill">{ngos.length} pending</span></div>
          {loading && ngos.length === 0 ? <p className="muted">Loading NGO reviews…</p> : ngos.length === 0 ? <p className="muted">No NGO registrations awaiting review.</p> : ngos.map(ngo => (
            <article className="admin-item" key={ngo._id}>
              <div className="admin-item-head"><div className="admin-item-icon"><ShieldAlert/></div><div><strong>{ngo.legalName}</strong><small>{ngo.user?.name} · {ngo.user?.email}</small>{ngo.verificationStatus === 'under_review' && <small>More review requested</small>}</div><span className={`risk-pill ${ngo.riskScore >= 40 ? 'risk-high' : 'risk-review'}`}>Risk score {ngo.riskScore}/100</span></div>
              <div className="admin-item-details"><span>Type: {ngo.registrationType}</span><span>Registration: {ngo.registrationNumber}</span><span>Address: {ngo.registeredAddress}</span></div>
              {ngo.verificationNotes && <div className="risk-flags">Review notes: {ngo.verificationNotes}</div>}
              {ngo.documents?.length > 0 && <div className="admin-doc-links">{ngo.documents.map((document, index) => <a href={document.fileUrl} target="_blank" rel="noreferrer" key={`${document.kind}-${index}`}>Review {document.kind.replaceAll('_', ' ')} ↗</a>)}</div>}
              {ngo.riskFlags?.length > 0 && <div className="risk-flags">Profile check flags: {ngo.riskFlags.join(' · ')}</div>}
              {expandedNgoId === ngo._id && (
                <div className="ngo-review-details">
                  <h3>Additional NGO details</h3>
                  <div className="admin-item-details">
                    <span>Registration authority: {ngo.registrationAuthority || 'Not provided'}</span>
                    <span>Website: {ngo.website || 'Not provided'}</span>
                    <span>Cause areas: {ngo.causeAreas?.length ? ngo.causeAreas.join(', ') : 'Not provided'}</span>
                    <span>Account created: {ngo.user?.createdAt ? new Date(ngo.user.createdAt).toLocaleString() : 'Not available'}</span>
                    <span>Profile submitted: {ngo.createdAt ? new Date(ngo.createdAt).toLocaleString() : 'Not available'}</span>
                  </div>
                </div>
              )}
              <div className="admin-actions">
                <button className="btn btn-primary btn-small" onClick={() => decideNgo(ngo._id, 'approved')} disabled={busy === `ngo:${ngo._id}`}><CheckCircle2 size={15}/> Approve</button>
                <button className="btn btn-outline btn-small" onClick={() => showNgoReviewDetails(ngo)} disabled={busy === `ngo:${ngo._id}`}><Clock3 size={15}/> {expandedNgoId === ngo._id ? 'Hide details' : 'More review'}</button>
                <button className="btn btn-danger btn-small" onClick={() => decideNgo(ngo._id, 'rejected')} disabled={busy === `ngo:${ngo._id}`}><XCircle size={15}/> Reject</button>
              </div>
            </article>
          ))}
        </section>
        <section id="request-review-queue" className="dashboard-card admin-queue">
          <div className="card-heading"><div><span className="eyebrow eyebrow-green">REQUEST MODERATION</span><h2>Donation requests</h2></div><span className="pill">{requests.length} pending</span></div>
          {loading && requests.length === 0 ? <p className="muted">Loading request reviews…</p> : requests.length === 0 ? <p className="muted">No donation requests awaiting review.</p> : requests.map(request => (
            <article className="admin-item" key={request._id}>
              <div className="admin-item-head"><div className="admin-item-icon"><Clock3/></div><div><strong>{request.title}</strong><small>{request.ngo?.legalName} · {request.category}</small><small>Donation type: {request.donationType === 'both' ? 'Money and goods' : request.donationType}</small></div></div>
              <p className="admin-description">{request.description}</p>
              <div className="admin-actions">
                <button className="btn btn-primary btn-small" onClick={() => decideRequest(request._id, 'approved')} disabled={busy === `request:${request._id}`}><CheckCircle2 size={15}/> Publish request</button>
                <button className="btn btn-danger btn-small" onClick={() => decideRequest(request._id, 'rejected')} disabled={busy === `request:${request._id}`}><XCircle size={15}/> Reject</button>
                <button className="btn btn-danger btn-small" onClick={() => deleteRequest(request)} disabled={busy === `request:${request._id}`}><Trash2 size={15}/> Delete request</button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
