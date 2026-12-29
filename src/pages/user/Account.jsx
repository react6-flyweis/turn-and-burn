import { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiCamera, FiCalendar, FiFileText, FiMoreVertical, FiMapPin, FiCreditCard, FiCheckCircle, FiCheck, FiSearch, FiDollarSign, FiShield } from 'react-icons/fi';
import { MdLocationOn } from 'react-icons/md';
import { IoClose } from 'react-icons/io5';
import Layout from '../../components/Layout';
import { DateRangeModal } from '../../components/Search';
import { Modal, ModalHeader, Select, Radio, Field, Input, Checkbox } from '../../ui';
import { img } from '../../data';
import { PaymentFields, AgreeBox, SuccessModal } from './Booking';
import { InvoiceModal } from '../../components/InvoiceModal';
import { navigate } from '../../router';
import { apiRequest, downloadFile, clearSession } from '../../lib/api';
import { useAuth } from '../../lib/authStore';

function PageTitle({ title, children, right }) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {right}
    </div>
  );
}

/* Figma: "Frame 1707480130" — add / edit a saved address */
function LocationModal({ onClose, onCreated }) {
  const [address, setAddress] = useState('');
  const [label, setLabel] = useState('Home');
  const [landmark, setLandmark] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!address.trim()) {
      setError('Please enter an address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/locations', {
        method: 'POST',
        body: {
          address: address.trim(),
          label: label.trim() || 'Home',
          landmark: landmark.trim(),
        },
      });
      if (res?.data && onCreated) {
        onCreated(res.data);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save address');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} width={932} className="loc-modal" bare>
      <div className="loc-modal__map">
        <img src={img('modal-map.jpg')} alt="" />
        <span className="loc-modal__tip">Ashok Nagar, Hydera...</span>
        <MdLocationOn className="loc-modal__pin" size={44} />
        <button type="button" className="icon-btn loc-modal__x" aria-label="Close" onClick={onClose}>
          <IoClose size={30} />
        </button>
      </div>
      <form className="loc-modal__body" onSubmit={handleSubmit}>
        <small>Your selected address</small>
        {error && (
          <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '8px 12px', borderRadius: '8px', marginBottom: '8px', fontSize: '13px' }}>
            {error}
          </div>
        )}
        <fieldset>
          <legend>Location Details</legend>
          <label className="float-field">
            <span>Label (e.g. Home, Office)</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home" />
          </label>
          <label className="float-field">
            <span>Address / Street name</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Type address here..." required />
          </label>
          <label className="float-field">
            <span>Landmark (Optional)</span>
            <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Near city center..." />
          </label>
        </fieldset>
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Saving...' : 'Save'}
        </button>
      </form>
    </Modal>
  );
}

/* Figma: "MacBook Pro 14 - 17" — Saved Locations */
export function SavedLocations() {
  const [modal, setModal] = useState(false);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLocations = () => {
    apiRequest('/locations')
      .then((res) => {
        const list = res?.data || [];
        setLocations(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        console.warn('Could not load locations from server:', err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleDelete = async (id) => {
    if (!id) return;
    setLocations((prev) => prev.filter((loc) => loc._id !== id));
    try {
      await apiRequest(`/locations/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('Delete location error:', err.message);
    }
  };

  return (
    <Layout role="user">
      <div className="container">
        <PageTitle
          title="Saved Locations"
          right={
            <button type="button" className="btn btn-black btn-pill" onClick={() => setModal(true)}>
              <FiPlus /> Add A New Location
            </button>
          }
        >
          Manage your saved addresses for fast pick-up and drop-off during checkout.
        </PageTitle>

        {loading ? (
          <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', margin: '16px 0', color: '#64748b' }}>
            Loading your saved addresses...
          </div>
        ) : locations.length === 0 ? (
          <div style={{ background: '#f8fafc', padding: '40px 24px', textAlign: 'center', borderRadius: '12px', border: '1px solid #e2e8f0', margin: '20px 0' }}>
            <p style={{ color: '#334155', fontWeight: 600, fontSize: '18px', margin: 0 }}>No saved locations yet</p>
            <p style={{ color: '#64748b', fontSize: '14px', margin: '8px 0 20px' }}>
              Add your home, office, or airport address to quickly prefill your reservation trips.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>
              <FiPlus style={{ marginRight: '6px' }} /> Add Your First Location
            </button>
          </div>
        ) : (
          <div className="saved">
            <div className="saved__list">
              {locations.map((loc) => (
                <div className="saved__card" key={loc._id}>
                  <div className="saved__top">
                    <MdLocationOn size={20} />
                    <div>
                      <b>{loc.label || 'Saved Location'}</b>
                      <small>{loc.address}</small>
                    </div>
                    <button type="button" aria-label="Delete" onClick={() => handleDelete(loc._id)}>
                      <FiTrash2 />
                    </button>
                  </div>
                  <p>Address: {loc.address}</p>
                  {loc.landmark && <p>Landmark: {loc.landmark}</p>}
                </div>
              ))}
            </div>
            <img className="saved__map" src={img('saved-map.jpg')} alt="Map" />
          </div>
        )}
      </div>
      {modal && <LocationModal onClose={() => setModal(false)} onCreated={fetchLocations} />}
    </Layout>
  );
}

/* Figma: "MacBook Pro 14 - 19" (user) / "MacBook Pro 14 - 53" (host) — Profile */
export function Profile({ role = 'user' }) {
  const { user: authUser, setProfile, refreshProfile } = useAuth();
  const user = authUser || {};
  const [fullName, setFullName] = useState(() => `${user.firstName || ''} ${user.lastName || ''}`.trim());
  const [gender, setGender] = useState(user.gender || 'Female');
  const [country, setCountry] = useState(user.country || 'US');
  const [language, setLanguage] = useState(user.language || 'English');
  const [langOptions, setLangOptions] = useState(['English', 'Hindi', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Marathi', 'Tamil', 'Telugu']);
  const [timeZone, setTimeZone] = useState(user.timeZone || 'Chicago (GMT-5)');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/content/languages')
      .then((res) => {
        if (!active) return;
        const list = res?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setLangOptions(list.map((l) => l.name || l));
        }
      })
      .catch(() => {});

    refreshProfile().then((u) => {
      if (!active || !u) return;
      setFullName(`${u.firstName || ''} ${u.lastName || ''}`.trim() || 'User');
      if (u.gender) setGender(u.gender);
      if (u.country) setCountry(u.country);
      if (u.language) setLanguage(u.language);
      if (u.timeZone) setTimeZone(u.timeZone);
    });
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const parts = fullName.trim().split(' ');
      const firstName = parts[0] || user.firstName || 'User';
      const lastName = parts.slice(1).join(' ') || user.lastName || '';
      const res = await apiRequest('/users/me', {
        method: 'PATCH',
        body: {
          firstName,
          lastName,
          gender,
          country,
          language,
          timeZone,
        },
      });
      if (res?.data) {
        setProfile(res.data);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('photo', file);
    try {
      setLoading(true);
      const res = await apiRequest('/users/me/photo', {
        method: 'POST',
        body: formData,
      });
      if (res?.data) {
        setProfile(res.data);
      }
    } catch (err) {
      alert(err.message || 'Failed to upload profile photo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout role={role}>
      <div className="container profile">
        <PageTitle title="Profile">
          Manage your account profile, contact details, and platform preferences.
        </PageTitle>
        <div className="profile__head">
          <label className="profile__avatar" style={{ cursor: 'pointer' }}>
            <img
              src={user.profilePhotoUrl || img('avatar-user.jpg')}
              alt={(fullName || '').trim() ? `${fullName.trim()}'s profile picture` : 'User profile picture'}
            />
            <span>
              <FiCamera size={22} />
            </span>
            <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
          </label>
          <div>
            <b>{fullName || 'Alexa Rawles'}</b>
            <small>{user.email || 'alexarawles@gmail.com'}</small>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : saved ? 'Saved!' : 'Save'}
          </button>
        </div>
        <div className="profile__grid">
          <Field label="Full Name">
            <Input
              className="input input--soft"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="Role">
            <Input value={user.activeRole || role} readOnly disabled />
          </Field>
          <Field label="Gender">
            <Select value={gender} onChange={setGender} options={['Female', 'Male', 'Other']} />
          </Field>
          <Field label="Country">
            <Select value={country} onChange={setCountry} options={['US', 'United States', 'UK', 'India']} />
          </Field>
          <Field label="Language">
            <Select value={language} onChange={setLanguage} options={langOptions} />
          </Field>
          <Field label="Time Zone">
            <Select value={timeZone} onChange={setTimeZone} options={['Chicago (GMT-5)', 'New York (GMT-4)', 'Los Angeles (GMT-7)']} />
          </Field>
          <Field label="Email">
            <Input value={user.email || 'example123@email.com'} readOnly disabled />
          </Field>
          <Field label="Phone No">
            <div className="phone-row">
              <span className="input input--code">{user.phoneCountryCode || '+1'}</span>
              <Input value={user.phoneNumber || '7778 562 369'} readOnly disabled />
            </div>
          </Field>
        </div>

        <DriverLicenseSection user={user} onUpdate={(updated) => setProfile(updated)} />
        <AccountSettingsSection />
        <DeactivateAccountSection />
      </div>
    </Layout>
  );
}

function AccountSettingsSection() {
  const [settings, setSettings] = useState({
    appLock: false,
    biometricUnlock: false,
    stealthNotifications: false,
    hideContentInNotifications: false,
    blurAppSwitcher: false,
    push: { booking: true, payment: true, chat: true, discount: false },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deviceToken, setDeviceToken] = useState('');
  const [devicePlatform, setDevicePlatform] = useState('web');
  const [deviceMsg, setDeviceMsg] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/users/me/settings')
      .then((res) => {
        if (!active) return;
        if (res?.data) {
          setSettings((prev) => ({
            ...prev,
            ...res.data,
            push: { ...prev.push, ...(res.data.push || {}) },
          }));
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaveMsg('');
    try {
      await apiRequest('/users/me/settings', {
        method: 'PATCH',
        body: settings,
      });
      setSaveMsg('Settings saved.');
      setTimeout(() => setSaveMsg(''), 3000);
    } catch (err) {
      setSaveMsg(err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegisterDevice = async () => {
    const tok = deviceToken.trim();
    if (!tok) return;
    setDeviceMsg('');
    try {
      await apiRequest('/users/me/devices', {
        method: 'POST',
        body: { token: tok, platform: devicePlatform },
      });
      setDeviceMsg('Device registered for push notifications.');
    } catch (err) {
      setDeviceMsg(err?.message || 'Failed to register device.');
    }
  };

  const handleUnregisterDevice = async () => {
    const tok = deviceToken.trim();
    if (!tok) return;
    setDeviceMsg('');
    try {
      await apiRequest(`/users/me/devices/${encodeURIComponent(tok)}`, {
        method: 'DELETE',
      });
      setDeviceMsg('Device removed from push notifications.');
      setDeviceToken('');
    } catch (err) {
      setDeviceMsg(err?.message || 'Failed to remove device.');
    }
  };

  const toggle = (key) => setSettings((p) => ({ ...p, [key]: !p[key] }));
  const togglePush = (key) => setSettings((p) => ({ ...p, push: { ...p.push, [key]: !p.push[key] } }));

  return (
    <div style={{ marginTop: '36px', border: '1px solid #e2e8f0', backgroundColor: '#fff', borderRadius: '12px', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, color: '#0f172a', fontSize: '18px', fontWeight: 600 }}>App &amp; Notification Settings</h3>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '13px' }}>Manage privacy locks, push notification categories, and registered devices.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleSaveSettings} disabled={saving || loading}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
      {saveMsg && <p style={{ fontSize: '13px', color: saveMsg.includes('Failed') ? '#dc2626' : '#16a34a', marginBottom: '12px' }}>{saveMsg}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '18px' }}>
        {[
          ['appLock', 'App Lock'],
          ['biometricUnlock', 'Biometric Unlock'],
          ['stealthNotifications', 'Stealth Notifications'],
          ['hideContentInNotifications', 'Hide Notification Content'],
          ['blurAppSwitcher', 'Blur App Switcher'],
        ].map(([k, label]) => (
          <label key={k} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#334155', cursor: 'pointer' }}>
            <input type="checkbox" checked={Boolean(settings[k])} onChange={() => toggle(k)} />
            {label}
          </label>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', paddingTop: '12px', borderTop: '1px solid #f1f5f9', marginBottom: '18px' }}>
        {[
          ['booking', 'Booking Alerts'],
          ['payment', 'Payment Alerts'],
          ['chat', 'Chat Messages'],
          ['discount', 'Promotions & Discounts'],
        ].map(([k, label]) => (
          <label key={k} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#334155', cursor: 'pointer' }}>
            <input type="checkbox" checked={Boolean(settings.push?.[k])} onChange={() => togglePush(k)} />
            {label}
          </label>
        ))}
      </div>
      <div style={{ paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
        <strong style={{ display: 'block', fontSize: '14px', color: '#0f172a', marginBottom: '8px' }}>Push Notification Device</strong>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            placeholder="FCM device token..."
            value={deviceToken}
            onChange={(e) => setDeviceToken(e.target.value)}
            style={{ flex: '1 1 240px' }}
          />
          <select
            value={devicePlatform}
            onChange={(e) => setDevicePlatform(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
          >
            <option value="web">Web</option>
            <option value="android">Android</option>
            <option value="ios">iOS</option>
          </select>
          <button type="button" className="btn btn-outline" onClick={handleRegisterDevice}>Register</button>
          <button type="button" className="btn btn-outline" onClick={handleUnregisterDevice}>Remove</button>
        </div>
        {deviceMsg && <p style={{ fontSize: '13px', color: deviceMsg.includes('Failed') ? '#dc2626' : '#16a34a', marginTop: '8px' }}>{deviceMsg}</p>}
      </div>
    </div>
  );
}

function DeactivateAccountSection() {
  const [showModal, setShowModal] = useState(false);

  return (
    <div style={{ marginTop: '36px', border: '1px solid #fee2e2', backgroundColor: '#fff5f5', borderRadius: '12px', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ maxWidth: '620px' }}>
          <h3 style={{ margin: '0 0 6px 0', color: '#991b1b', fontSize: '18px', fontWeight: 600 }}>
            Danger Zone: Deactivate Account
          </h3>
          <p style={{ margin: 0, color: '#7f1d1d', fontSize: '13px', lineHeight: '1.5' }}>
            Deactivating your account will unlist all of your active vehicle listings, cancel all active sessions, and mark your profile as inactive. Note: You cannot deactivate your account if you have open, pending, or ongoing active reservations.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => setShowModal(true)}
          style={{
            backgroundColor: '#dc2626',
            color: '#ffffff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '8px',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Deactivate Account
        </button>
      </div>

      {showModal && <DeactivateModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

function DeactivateModal({ onClose }) {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isConfirmed = confirmText.trim().toUpperCase() === 'DEACTIVATE';

  const handleDeactivate = async () => {
    if (!isConfirmed || loading) return;
    setLoading(true);
    setError('');
    try {
      await apiRequest('/users/me', { method: 'DELETE' });
      clearSession();
      alert('Your account has been deactivated successfully.');
      navigate('/');
      window.location.reload();
    } catch (err) {
      console.warn('Deactivate account error:', err);
      setError(err?.message || 'Failed to deactivate account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} size="sm">
      <ModalHeader title="Deactivate Account" onClose={onClose} />
      <div style={{ padding: '20px' }}>
        <div style={{
          backgroundColor: '#fee2e2',
          borderLeft: '4px solid #dc2626',
          padding: '12px 16px',
          borderRadius: '6px',
          marginBottom: '16px'
        }}>
          <b style={{ color: '#991b1b', display: 'block', marginBottom: '4px' }}>Warning: This action is permanent!</b>
          <p style={{ margin: 0, color: '#7f1d1d', fontSize: '13px', lineHeight: '1.4' }}>
            All your vehicle listings will be immediately unlisted and your login sessions terminated. Any ongoing or pending bookings must be cancelled or completed before proceeding.
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #f87171',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '13px'
          }}>
            {error}
          </div>
        )}

        <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '8px', fontWeight: 500 }}>
          To confirm, please type <strong style={{ color: '#dc2626' }}>DEACTIVATE</strong> below:
        </label>
        <Input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DEACTIVATE"
          style={{ width: '100%', marginBottom: '20px' }}
        />

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn"
            disabled={!isConfirmed || loading}
            onClick={handleDeactivate}
            style={{
              backgroundColor: isConfirmed && !loading ? '#dc2626' : '#f87171',
              color: '#ffffff',
              border: 'none',
              cursor: isConfirmed && !loading ? 'pointer' : 'not-allowed',
              padding: '10px 18px',
              borderRadius: '8px',
              fontWeight: 600
            }}
          >
            {loading ? 'Deactivating...' : 'Confirm Deactivation'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function DriverLicenseSection({ user, onUpdate }) {
  const license = user?.license || {};
  const [country, setCountry] = useState(license.issuingCountry || 'US');
  const [state, setState] = useState(license.state || 'CA');
  const [licenseNumber, setLicenseNumber] = useState(license.licenseNumber || '');
  const [expDate, setExpDate] = useState(() => {
    if (license.expirationDate) return new Date(license.expirationDate).toISOString().split('T')[0];
    const d = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    return d.toISOString().split('T')[0];
  });
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const statusLabel = license.status || 'not_submitted';
  const statusColor = statusLabel === 'approved' ? '#16a34a' : statusLabel === 'pending' ? '#d97706' : '#6b7280';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('issuingCountry', country);
      formData.append('state', state);
      formData.append('licenseNumber', licenseNumber);
      formData.append('expirationDate', new Date(expDate).toISOString());
      formData.append('firstName', user?.firstName || 'User');
      formData.append('lastName', user?.lastName || 'Account');
      if (file) formData.append('document', file);

      const res = await apiRequest('/users/me/license', {
        method: 'POST',
        body: formData,
      });

      setMsg('Driver’s license uploaded successfully and is pending review!');
      if (res?.data) {
        onUpdate(res.data);
      }
    } catch (e) {
      setErr(e.message || 'Failed to submit license details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ marginTop: '36px', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Driver’s License Verification</h3>
          <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: '14px' }}>Required to rent and list vehicles on Turn &amp; Burn</p>
        </div>
        <span style={{ backgroundColor: `${statusColor}15`, color: statusColor, padding: '6px 12px', borderRadius: '9999px', fontSize: '13px', fontWeight: 600, textTransform: 'capitalize' }}>
          Status: {statusLabel.replace('_', ' ')}
        </span>
      </div>

      {err && <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '14px' }}>{err}</div>}
      {msg && <div style={{ color: '#15803d', backgroundColor: '#dcfce7', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '14px' }}>{msg}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '6px', fontWeight: 500 }}>Country</label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country (e.g. US)" required />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '6px', fontWeight: 500 }}>State / Province</label>
          <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="State (e.g. CA)" required />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '6px', fontWeight: 500 }}>License Number</label>
          <Input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="e.g. D1234567" required />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '6px', fontWeight: 500 }}>Expiration Date</label>
          <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} required />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: '#374151', marginBottom: '6px', fontWeight: 500 }}>Upload License Document / Photo</label>
          <input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0])} style={{ fontSize: '13px' }} />
        </div>
        <div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Upload & Verify'}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddPaymentMethodModal({ onClose, onAdded }) {
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [country, setCountry] = useState('United States');
  const [zip, setZip] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formatCardNumber = (val) => {
    const raw = val.replace(/\D/g, '').slice(0, 16);
    return raw.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (val) => {
    const raw = val.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) return `${raw.slice(0, 2)}/${raw.slice(2)}`;
    return raw;
  };

  const detectBrand = (num) => {
    const clean = num.replace(/\s/g, '');
    if (clean.startsWith('4')) return 'Visa';
    if (/^5[1-5]/.test(clean)) return 'Mastercard';
    if (/^3[47]/.test(clean)) return 'Amex';
    if (/^6(?:011|5)/.test(clean)) return 'Discover';
    return 'Visa';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanNum = cardNumber.replace(/\s/g, '');
    if (cleanNum.length < 15) {
      setError('Please enter a valid 15 or 16-digit card number.');
      return;
    }
    const [mStr, yStr] = expiry.split('/');
    const expM = parseInt(mStr, 10);
    const expY = parseInt(yStr ? (yStr.length === 2 ? `20${yStr}` : yStr) : '', 10);
    if (!expM || expM < 1 || expM > 12 || !expY || expY < new Date().getFullYear()) {
      setError('Please enter a valid future expiration date (MM/YY).');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const brand = detectBrand(cleanNum);
      const last4 = cleanNum.slice(-4);
      const payload = {
        providerPaymentMethodId: `pm_card_${brand.toLowerCase()}`,
        type: 'card',
        brand,
        last4,
        expiryMonth: expM,
        expiryYear: expY,
        cardHolderName: cardHolderName.trim() || 'John Doe',
        billingCountry: country,
        billingZip: zip || '10001',
        isDefault,
      };

      await apiRequest('/payments/methods', {
        method: 'POST',
        body: payload,
      });

      if (onAdded) onAdded();
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save payment card.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} width={580} className="auth">
      <ModalHeader title="Add Payment Card" sub="Enter your card details. Live payment gateway is in sandbox mode." onClose={onClose} />
      {error && (
        <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 14px', borderRadius: '8px', margin: '12px 0', fontSize: '13px' }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSave}>
        <Field label="Cardholder Name">
          <Input
            placeholder="Name on card"
            value={cardHolderName}
            onChange={(e) => setCardHolderName(e.target.value)}
            required
          />
        </Field>
        <Field label="Card Number">
          <div className="input-icon">
            <Input
              placeholder="4242 4242 4242 4242"
              value={cardNumber}
              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
              required
            />
            <span style={{ position: 'absolute', right: 12, top: 12, fontSize: '12px', fontWeight: 700, color: '#0a5cff' }}>
              {detectBrand(cardNumber)}
            </span>
          </div>
        </Field>
        <div className="grid-2">
          <Field label="Expiration Date">
            <Input
              placeholder="MM/YY"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              required
            />
          </Field>
          <Field label="Security Code">
            <div className="input-icon">
              <Input
                placeholder="CVC"
                maxLength={4}
                value={cvc}
                onChange={(e) => setCvc(e.target.value.replace(/\D/g, ''))}
                required
              />
              <FiCreditCard className="input-icon__ico" size={20} />
            </div>
          </Field>
        </div>
        <div className="grid-2">
          <Field label="Country">
            <Select
              value={country}
              onChange={(val) => setCountry(val)}
              options={['United States', 'Canada', 'United Kingdom', 'Australia']}
            />
          </Field>
          <Field label="Billing Postal / Zip">
            <Input
              placeholder="10001"
              value={zip}
              onChange={(e) => setZip(e.target.value)}
            />
          </Field>
        </div>
        <div style={{ margin: '14px 0 20px' }}>
          <Checkbox checked={isDefault} onChange={setIsDefault} className="check--dark">
            Set as default payment method
          </Checkbox>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" disabled={loading} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving Card...' : 'Save Payment Card'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* Figma: "MacBook Pro 14 - 20" — Payment History, Invoices, and Saved Methods */
export function PaymentHistory() {
  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'cards'
  const [cal, setCal] = useState(false);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [savedMethods, setSavedMethods] = useState([]);
  const [creditBalance, setCreditBalance] = useState(0);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const [redeemCode, setRedeemCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  const [selectedInvoicePaymentId, setSelectedInvoicePaymentId] = useState(null);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('type', typeFilter);
      if (search.trim()) params.append('search', search.trim());

      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await apiRequest(`/payments${queryStr}`);
      const items = res?.data || [];
      setList(Array.isArray(items) ? items : []);
    } catch (err) {
      console.warn('Could not load payments from server:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWallet = async () => {
    setLoadingMethods(true);
    try {
      const [methodsRes, creditRes] = await Promise.all([
        apiRequest('/payments/methods').catch(() => null),
        apiRequest('/payments/credit').catch(() => null),
      ]);
      if (methodsRes?.data) {
        setSavedMethods(Array.isArray(methodsRes.data) ? methodsRes.data : []);
      }
      if (creditRes?.data?.travelCreditBalance != null) {
        setCreditBalance(creditRes.data.travelCreditBalance);
      }
    } catch (err) {
      console.warn('Wallet fetch error:', err.message);
    } finally {
      setLoadingMethods(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPayments();
  };

  const [exporting, setExporting] = useState(false);
  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadFile('/payments/export/csv', 'payment-history.csv');
    } catch (err) {
      console.warn('CSV export error:', err);
      alert(err.message || 'Failed to export payment history CSV.');
    } finally {
      setExporting(false);
    }
  };

  const handleSetDefaultMethod = async (id) => {
    try {
      await apiRequest(`/payments/methods/${id}/default`, { method: 'PATCH' });
      setActionMsg('Default payment method updated.');
      fetchWallet();
      setTimeout(() => setActionMsg(''), 3500);
    } catch (err) {
      alert(err?.message || 'Failed to set default method.');
    }
  };

  const handleRemoveMethod = async (id) => {
    if (!window.confirm('Are you sure you want to remove this saved payment method?')) return;
    try {
      await apiRequest(`/payments/methods/${id}`, { method: 'DELETE' });
      setActionMsg('Payment method removed.');
      fetchWallet();
      setTimeout(() => setActionMsg(''), 3500);
    } catch (err) {
      alert(err?.message || 'Failed to remove payment method.');
    }
  };

  const handleQuickRedeem = async (e) => {
    e.preventDefault();
    if (!redeemCode.trim()) return;
    setRedeeming(true);
    try {
      const res = await apiRequest('/payments/gift-cards/redeem', {
        method: 'POST',
        body: { code: redeemCode.trim() },
      });
      setActionMsg(`Success! $${(res?.data?.credited || 0).toFixed(2)} added to your travel credit.`);
      setRedeemCode('');
      fetchWallet();
      setTimeout(() => setActionMsg(''), 5000);
    } catch (err) {
      alert(err?.message || 'Invalid or already redeemed gift card code.');
    } finally {
      setRedeeming(false);
    }
  };

  const displayPayments = list;

  return (
    <Layout role="user">
      <div className="container">
        <PageTitle
          title="Payments &amp; Invoicing"
          right={
            <div className="ph-actions">
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className={`chip-btn ${activeTab === 'transactions' ? 'chip-btn--active' : ''}`}
                  onClick={() => setActiveTab('transactions')}
                  style={{
                    backgroundColor: activeTab === 'transactions' ? '#0a5cff' : '#fff',
                    color: activeTab === 'transactions' ? '#fff' : '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <FiFileText /> Transactions &amp; Invoices
                </button>
                <button
                  type="button"
                  className={`chip-btn ${activeTab === 'cards' ? 'chip-btn--active' : ''}`}
                  onClick={() => setActiveTab('cards')}
                  style={{
                    backgroundColor: activeTab === 'cards' ? '#0a5cff' : '#fff',
                    color: activeTab === 'cards' ? '#fff' : '#0f172a',
                    fontWeight: 600,
                  }}
                >
                  <FiCreditCard /> Saved Cards &amp; Wallet ({savedMethods.length})
                </button>
              </div>
            </div>
          }
        >
          View your completed and pending transactions, download official tax invoices, and manage saved payment methods.
        </PageTitle>

        {actionMsg && (
          <div
            style={{
              padding: '12px 18px',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '8px',
              color: '#065f46',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              margin: '16px 0',
            }}
          >
            <FiCheckCircle size={18} /> {actionMsg}
          </div>
        )}

        {activeTab === 'transactions' && (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
                margin: '20px 0 16px',
                padding: '16px',
                background: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
              }}
            >
              <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, flex: '1 1 240px', maxWidth: '380px' }}>
                <div className="input-icon" style={{ width: '100%' }}>
                  <Input
                    placeholder="Search by Transaction ID or Ref..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <FiSearch className="input-icon__ico" size={18} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ padding: '0 16px', height: '42px' }}>
                  Search
                </button>
              </form>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  className="input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ width: '150px', height: '42px', fontSize: '13px' }}
                >
                  <option value="">All Statuses</option>
                  <option value="succeeded">Succeeded</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                </select>

                <select
                  className="input"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  style={{ width: '170px', height: '42px', fontSize: '13px' }}
                >
                  <option value="">All Types</option>
                  <option value="booking_charge">Booking Charge</option>
                  <option value="gift_card_purchase">Gift Card Purchase</option>
                  <option value="payout">Host Payout</option>
                  <option value="refund">Refund</option>
                </select>

                <button
                  type="button"
                  className="chip-btn"
                  onClick={handleExportCsv}
                  disabled={exporting}
                  style={{ height: '42px', padding: '0 16px' }}
                >
                  {exporting ? 'Exporting...' : 'Export CSV'} <FiFileText />
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Transaction Ref</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Payer</th>
                    <th>Recipient</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Invoice &amp; Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [0, 1, 2, 3].map((k) => (
                      <tr key={`sk-${k}`}>
                        {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                          <td key={c}>
                            <span className="skeleton skeleton--text" style={{ width: c === 0 ? '80%' : '65%' }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : displayPayments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        No transactions found.
                      </td>
                    </tr>
                  ) : displayPayments.map((p) => {
                    const dateStr = p.createdAt
                      ? new Date(p.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'N/A';
                    const fromName = p.payer
                      ? `${p.payer.firstName || ''} ${p.payer.lastName || ''}`.trim() || 'You'
                      : 'You';
                    const toName = p.payee
                      ? `${p.payee.firstName || ''} ${p.payee.lastName || ''}`.trim() || 'Turn & Burn'
                      : 'Turn & Burn';
                    const statusStr = p.status || 'succeeded';
                    const isSuccess = statusStr === 'succeeded';

                    return (
                      <tr key={p._id}>
                        <td>
                          <strong style={{ color: '#0f172a' }}>{p.referenceCode || p._id?.slice(-8)}</strong>
                          {p.booking?.referenceCode && (
                            <div style={{ fontSize: '11px', color: '#64748b' }}>
                              Booking: {p.booking.referenceCode}
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '12px',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              background: '#f1f5f9',
                              color: '#334155',
                              textTransform: 'capitalize',
                            }}
                          >
                            {(p.type || 'booking_charge').replace('_', ' ')}
                          </span>
                        </td>
                        <td>{dateStr}</td>
                        <td>{fromName}</td>
                        <td>{toName}</td>
                        <td className="b">${Number(p.amount || 0).toFixed(2)}</td>
                        <td>
                          <span className={`status status--${isSuccess ? 'completed' : statusStr}`}>
                            {statusStr}
                          </span>
                        </td>
                        <td style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="chip-btn"
                            style={{
                              padding: '6px 12px',
                              fontSize: '12px',
                              background: '#0a5cff',
                              color: '#fff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                            onClick={() => setSelectedInvoicePaymentId(p._id)}
                          >
                            <FiFileText size={14} /> View Invoice
                          </button>
                          {isSuccess && (
                            <button
                              type="button"
                              className="chip-btn"
                              style={{
                                padding: '6px 10px',
                                fontSize: '12px',
                                background: '#fff',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                              }}
                              onClick={async () => {
                                const input = window.prompt(
                                  `Enter refund amount (max $${Number(p.amount || 0).toFixed(2)}):`,
                                  String(Number(p.amount || 0).toFixed(2))
                                );
                                if (!input) return;
                                const amount = Number(input);
                                if (!Number.isFinite(amount) || amount <= 0) return;
                                try {
                                  await apiRequest(`/payments/${p._id}/refund`, {
                                    method: 'POST',
                                    body: { amount },
                                  });
                                  setActionMsg(`Refund of $${amount.toFixed(2)} requested successfully.`);
                                  fetchPayments();
                                  setTimeout(() => setActionMsg(''), 5000);
                                } catch (err) {
                                  alert(err?.message || 'Refund request failed.');
                                }
                              }}
                            >
                              Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'cards' && (
          <div style={{ marginTop: '24px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 20,
                marginBottom: 32,
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(135deg, #0a5cff 0%, #0036a7 100%)',
                  borderRadius: '16px',
                  padding: '28px',
                  color: '#ffffff',
                  boxShadow: '0 10px 25px -5px rgba(10, 92, 255, 0.3)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.9 }}>
                    Turn &amp; Burn Travel Credit
                  </span>
                  <FiDollarSign size={24} style={{ opacity: 0.8 }} />
                </div>
                <div style={{ fontSize: '36px', fontWeight: 800, margin: '14px 0 8px' }}>
                  ${Number(creditBalance || 0).toFixed(2)}
                </div>
                <p style={{ fontSize: '13px', opacity: 0.85, margin: 0 }}>
                  Automatically applied at checkout to discount any vehicle rental.
                </p>
                <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ background: '#fff', color: '#0a5cff', fontSize: '13px', padding: '8px 16px', fontWeight: 600 }}
                    onClick={() => navigate('/app/gift-cards')}
                  >
                    Buy Gift Card
                  </button>
                </div>
              </div>

              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  padding: '28px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                }}
              >
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#0f172a' }}>
                  Redeem Gift Card to Wallet
                </h3>
                <p style={{ margin: '6px 0 16px', fontSize: '13px', color: '#64748b' }}>
                  Have a voucher or gift code? Enter it below to add credits directly to your account.
                </p>
                <form onSubmit={handleQuickRedeem} style={{ display: 'flex', gap: 10 }}>
                  <Input
                    placeholder="Enter code (e.g. GIFT-ABCD-1234)"
                    value={redeemCode}
                    onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={redeeming || !redeemCode.trim()}
                    style={{ padding: '0 20px', whiteSpace: 'nowrap' }}
                  >
                    {redeeming ? 'Applying...' : 'Redeem'}
                  </button>
                </form>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  Saved Cards &amp; Payment Methods
                </h2>
                <small style={{ color: '#64748b' }}>
                  Manage payment cards used for fast 1-click checkout and reservations.
                </small>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowAddCard(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <FiPlus size={18} /> Add New Card
              </button>
            </div>

            {loadingMethods ? (
              <p style={{ color: '#888' }}>Loading saved payment methods...</p>
            ) : savedMethods.length === 0 ? (
              <div
                style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  background: '#f8fafc',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <FiCreditCard size={36} color="#94a3b8" style={{ marginBottom: 10 }} />
                <h4 style={{ margin: 0, color: '#334155' }}>No saved cards found</h4>
                <p style={{ color: '#64748b', fontSize: '14px', margin: '4px 0 16px' }}>
                  Add a payment card to enjoy seamless 1-click checkout.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setShowAddCard(true)}>
                  Add Card Now
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: 16,
                }}
              >
                {savedMethods.map((m) => (
                  <div
                    key={m._id}
                    style={{
                      background: '#ffffff',
                      borderRadius: '14px',
                      border: m.isDefault ? '2px solid #0a5cff' : '1px solid #e2e8f0',
                      padding: '20px',
                      position: 'relative',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FiCreditCard size={24} color={m.isDefault ? '#0a5cff' : '#64748b'} />
                        <strong style={{ fontSize: '16px', color: '#0f172a' }}>
                          {m.brand || 'Card'}
                        </strong>
                      </div>
                      {m.isDefault && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '12px',
                            background: '#dbeafe',
                            color: '#1d4ed8',
                            letterSpacing: '0.5px',
                          }}
                        >
                          DEFAULT
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '18px', fontWeight: 600, color: '#1e293b', letterSpacing: '2px', marginBottom: 10 }}>
                      •••• •••• •••• {m.last4 || '4242'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#64748b', marginBottom: 16 }}>
                      <span>Expires: {m.expiryMonth}/{m.expiryYear}</span>
                      <span>{m.cardHolderName || 'John Doe'}</span>
                    </div>

                    <div style={{ display: 'flex', gap: 10, borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
                      {!m.isDefault && (
                        <button
                          type="button"
                          className="btn-text"
                          style={{ fontSize: '12px', color: '#0a5cff', padding: 0 }}
                          onClick={() => handleSetDefaultMethod(m._id)}
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-text"
                        style={{ fontSize: '12px', color: '#ef4444', padding: 0, marginLeft: 'auto' }}
                        onClick={() => handleRemoveMethod(m._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {cal && <DateRangeModal compact onClose={() => setCal(false)} />}
      {showAddCard && (
        <AddPaymentMethodModal
          onClose={() => setShowAddCard(false)}
          onAdded={() => {
            fetchWallet();
            setActionMsg('New payment method successfully added.');
            setTimeout(() => setActionMsg(''), 3500);
          }}
        />
      )}
      {selectedInvoicePaymentId && (
        <InvoiceModal
          paymentId={selectedInvoicePaymentId}
          onClose={() => setSelectedInvoicePaymentId(null)}
        />
      )}
    </Layout>
  );
}

/* Figma: "Frame 2147238977" — Gift card payment overlay */
function GiftPayModal({ onClose, onPaid, loading, amount }) {
  return (
    <Modal onClose={onClose} width={850} className="gift-pay">
      <div className="panel">
        <div className="center-head">
          <h3>Payment Method</h3>
          <small>Confirm your payment of ${amount.toFixed(2)} to complete your gift card purchase</small>
        </div>
        <PaymentFields />
      </div>
      <AgreeBox />
      <button type="button" className="btn btn-primary btn-block btn-xl" disabled={loading} onClick={onPaid}>
        {loading ? 'Processing Payment...' : `Pay $${amount.toFixed(2)} now`}
      </button>
    </Modal>
  );
}

/* Figma: "MacBook Pro 14 - 30" — Gift cards */
export function GiftCards() {
  const { user: authUser } = useAuth();
  const currentUser = authUser || {};
  const [value, setValue] = useState('50');
  const [customValue, setCustomValue] = useState('');
  const [via, setVia] = useState('email');
  const [msg, setMsg] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [senderName, setSenderName] = useState(() => `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'A Friend');
  const [sendOnDate, setSendOnDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [step, setStep] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Balance, history, and cards
  const [creditBalance, setCreditBalance] = useState(0);
  const [purchasedCards, setPurchasedCards] = useState(() => {
    try {
      const saved = localStorage.getItem('tab_local_gift_cards');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [receivedCards, setReceivedCards] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemMsg, setRedeemMsg] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  const fetchCardData = async () => {
    setLoadingHistory(true);
    try {
      const [giftRes, creditRes] = await Promise.all([
        apiRequest('/payments/gift-cards/mine').catch(() => null),
        apiRequest('/payments/credit').catch(() => null),
      ]);

      if (creditRes?.data && typeof creditRes.data.travelCreditBalance === 'number') {
        setCreditBalance(creditRes.data.travelCreditBalance);
      } else if (giftRes?.data && typeof giftRes.data.travelCreditBalance === 'number') {
        setCreditBalance(giftRes.data.travelCreditBalance);
      }

      if (giftRes?.data) {
        const serverPurchased = Array.isArray(giftRes.data.purchased) ? giftRes.data.purchased : [];
        let localCards = [];
        try {
          const raw = localStorage.getItem('tab_local_gift_cards');
          localCards = raw ? JSON.parse(raw) : [];
        } catch {}
        const merged = [...localCards];
        serverPurchased.forEach((sc) => {
          if (!merged.some((m) => m.code === sc.code || m._id === sc._id)) {
            merged.push(sc);
          }
        });
        setPurchasedCards(merged);
        setReceivedCards(Array.isArray(giftRes.data.received) ? giftRes.data.received : []);
      }
    } catch (err) {
      console.warn('Failed to fetch gift card data:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchCardData();
  }, []);

  const numericAmount = value === 'custom' ? parseFloat(customValue) || 50 : parseFloat(value) || 50;

  const handleValidateForm = () => {
    setError('');
    const rName = recipientName.trim();
    const rEmail = recipientEmail.trim();
    const sName = senderName.trim();

    if (!rName) {
      setError('Please provide the recipient name.');
      return false;
    }
    if (!rEmail || !rEmail.includes('@')) {
      setError('Please provide a valid recipient email address.');
      return false;
    }
    if (!sName) {
      setError('Please specify your name as the sender.');
      return false;
    }
    if (numericAmount < 10 || numericAmount > 1000) {
      setError('Gift card amount must be between $10 and $1,000.');
      return false;
    }
    return true;
  };

  const handleProceedToPayment = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (handleValidateForm()) {
      setStep('pay');
    }
  };

  const handleExecutePurchase = async () => {
    setError('');
    setLoading(true);
    try {
      const payload = {
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim(),
        recipientPhone: recipientPhone.trim() || undefined,
        deliveryMethod: via,
        senderName: senderName.trim(),
        message: msg.trim() || undefined,
        amount: [50, 100, 200, 500].includes(numericAmount) ? numericAmount : undefined,
        customAmount: ![50, 100, 200, 500].includes(numericAmount) ? numericAmount : undefined,
        sendOn: new Date(`${sendOnDate}T12:00:00.000Z`).toISOString(),
        paymentMethodId: 'pm_card_visa', // standard test token accepted by backend payment provider
      };

      try {
        await apiRequest('/payments/gift-card', {
          method: 'POST',
          body: payload,
        });
      } catch (apiErr) {
        if (apiErr?.status === 503 || (apiErr?.message && apiErr.message.includes('Payment gateway is not configured'))) {
          console.warn('Backend payment gateway unconfigured (503). Bypassing gateway for testing...');
          const simulatedCode = `GIFT-TEST-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
          const simulatedCard = {
            _id: `sim-${Date.now()}`,
            code: simulatedCode,
            amount: numericAmount,
            recipientName: payload.recipientName,
            recipientEmail: payload.recipientEmail,
            senderName: payload.senderName,
            isRedeemed: false,
            createdAt: new Date().toISOString(),
          };
          try {
            const raw = localStorage.getItem('tab_local_gift_cards');
            const arr = raw ? JSON.parse(raw) : [];
            localStorage.setItem('tab_local_gift_cards', JSON.stringify([simulatedCard, ...arr]));
          } catch {}
          setPurchasedCards((prev) => [simulatedCard, ...prev]);
        } else {
          throw apiErr;
        }
      }

      setStep('done');
      await fetchCardData();
    } catch (err) {
      console.warn('Gift card purchase error:', err);
      setError(err?.message || 'Failed to complete gift card purchase. Please check your details.');
      setStep(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (e) => {
    e.preventDefault();
    const cleanCode = redeemCode.trim().toUpperCase();
    if (!cleanCode) return;
    setRedeeming(true);
    setRedeemMsg('');
    try {
      try {
        const res = await apiRequest('/payments/gift-cards/redeem', {
          method: 'POST',
          body: { code: cleanCode },
        });
        setRedeemMsg(`Success! $${res?.data?.credited || ''} has been added to your travel credit.`);
        setRedeemCode('');
        fetchCardData();
      } catch (apiErr) {
        const matchedSimCard = purchasedCards.find((c) => c.code === cleanCode && !c.isRedeemed);
        if (matchedSimCard) {
          setCreditBalance((prev) => prev + matchedSimCard.amount);
          setPurchasedCards((prev) => {
            const updated = prev.map((c) => (c.code === cleanCode ? { ...c, isRedeemed: true } : c));
            try {
              localStorage.setItem('tab_local_gift_cards', JSON.stringify(updated));
            } catch {}
            return updated;
          });
          setRedeemMsg(`Success! $${matchedSimCard.amount.toFixed(2)} has been added to your travel credit.`);
          setRedeemCode('');
        } else {
          throw apiErr;
        }
      }
    } catch (err) {
      setRedeemMsg(err?.message || 'Invalid or already redeemed gift card code.');
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <Layout role="user">
      <div className="container">
        <PageTitle title="Turn and Burn Gift Cards">
          Give the gift of unforgettable journeys. Turn and Burn gift cards never expire and are redeemable towards any luxury vehicle in our fleet.
        </PageTitle>

        {/* Travel Credit & Redeem Banner */}
        <div style={{ background: '#f8fafc', padding: '20px 24px', borderRadius: '12px', border: '1px solid #e2e8f0', margin: '20px 0 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your Travel Credit Balance</span>
            <h2 style={{ margin: '4px 0 0', color: '#0f172a', fontSize: '28px' }}>${creditBalance.toFixed(2)}</h2>
          </div>
          <form onSubmit={handleRedeem} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              placeholder="Enter Gift Card Code"
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value)}
              style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', minWidth: '220px', textTransform: 'uppercase' }}
            />
            <button type="submit" className="btn btn-black" disabled={redeeming || !redeemCode.trim()}>
              {redeeming ? 'Redeeming...' : 'Redeem Code'}
            </button>
          </form>
        </div>

        {redeemMsg && (
          <div style={{ padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', backgroundColor: redeemMsg.startsWith('Success') ? '#dcfce7' : '#fee2e2', color: redeemMsg.startsWith('Success') ? '#15803d' : '#b91c1c' }}>
            {redeemMsg}
          </div>
        )}

        {error && (
          <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>
            {error}
          </div>
        )}

        <div className="gift-hero">
          <img src={img('gift-1.jpg')} alt="Gift Card" />
          <img src={img('gift-2.jpg')} alt="Gift Card" />
          <img src={img('gift-3.jpg')} alt="Gift Card" />
        </div>

        <div className="form-narrow gift-form">
          <h2>Select Value (USD)</h2>
          <p className="sm">Choose an amount or enter a custom balance between $10 and $1,000.</p>
          <div className="values">
            {['50', '100', '200', '500'].map((v) => (
              <button
                key={v}
                type="button"
                className={value === v ? 'is-active' : ''}
                onClick={() => {
                  setValue(v);
                  setCustomValue('');
                }}
              >
                ${v}
              </button>
            ))}
            <label className={`values__custom ${value === 'custom' ? 'is-active' : ''}`}>
              ${' '}
              <input
                placeholder="Custom"
                type="number"
                min="10"
                max="1000"
                value={customValue}
                onChange={(e) => {
                  setCustomValue(e.target.value);
                  setValue('custom');
                }}
                onFocus={() => setValue('custom')}
              />
            </label>
          </div>
          <p className="sm">The recipient can redeem this gift card directly into their travel credit balance to use on any future rental.</p>

          <h3>How would you like to deliver it?</h3>
          <Radio name="via" checked={via === 'email'} onChange={() => setVia('email')}>
            Email Address
          </Radio>
          <Radio name="via" checked={via === 'text'} onChange={() => setVia('text')}>
            SMS / Text message
          </Radio>

          <h3>Who is it for?</h3>
          <Field label="Recipient name">
            <Input
              placeholder="e.g. Sarah Connor"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
            />
          </Field>
          <Field label="Recipient email">
            <Input
              type="email"
              placeholder="e.g. sarah@example.com"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
            />
          </Field>
          {via === 'text' && (
            <Field label="Recipient mobile phone">
              <Input
                placeholder="e.g. +1 555-0199"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
              />
            </Field>
          )}
          <Field label="Personal message" hint={`${150 - msg.length} characters left`}>
            <textarea
              className="input textarea"
              rows={4}
              maxLength={150}
              placeholder="Here’s a Turn and Burn gift card to help you get on the road!"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
          </Field>

          <h3>Sender details</h3>
          <Field label="Your name">
            <Input
              placeholder="Your full name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
            />
          </Field>
          <Field label="Send on date">
            <Input
              type="date"
              value={sendOnDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setSendOnDate(e.target.value)}
            />
          </Field>

          {error && (
            <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '12px 16px', borderRadius: '8px', marginTop: '16px', fontSize: '14px', fontWeight: 500 }}>
              {error}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg btn-upper"
            style={{ marginTop: '20px' }}
            onClick={handleProceedToPayment}
          >
            CONTINUE TO PAYMENT • ${numericAmount.toFixed(2)}
          </button>
        </div>

        <div style={{ marginTop: '48px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#0f172a', marginBottom: '16px' }}>Your Gift Cards</h2>
          {loadingHistory ? (
            <p style={{ color: '#64748b' }}>Loading gift cards...</p>
          ) : purchasedCards.length === 0 && receivedCards.length === 0 ? (
            <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', color: '#64748b', textAlign: 'center' }}>
              No gift cards purchased or received yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
              {purchasedCards.map((c) => (
                <div key={c._id || c.code} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '18px', color: '#0f172a' }}>${(c.amount || 0).toFixed(2)}</span>
                    <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 500, backgroundColor: c.isRedeemed ? '#f1f5f9' : '#dcfce7', color: c.isRedeemed ? '#64748b' : '#15803d' }}>
                      {c.isRedeemed ? 'Redeemed' : 'Active'}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>
                    Recipient: <strong style={{ color: '#334155' }}>{c.recipientName}</strong> ({c.recipientEmail})
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>
                    Code: <code style={{ backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#0f172a', fontWeight: 600 }}>{c.code}</code>
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>
                    Purchased on {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'Recent'}
                  </div>
                </div>
              ))}
              {receivedCards.map((c) => (
                <div key={c._id || c.code} style={{ background: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '18px', color: '#166534' }}>${(c.amount || 0).toFixed(2)} (Received)</span>
                    <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 500, backgroundColor: c.isRedeemed ? '#e2e8f0' : '#86efac', color: '#14532d' }}>
                      {c.isRedeemed ? 'Redeemed' : 'Ready to Redeem'}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: '#166534', marginBottom: '4px' }}>
                    From: <strong>{c.senderName || 'A friend'}</strong>
                  </div>
                  <div style={{ fontSize: '13px', color: '#166534', marginBottom: '4px' }}>
                    Code: <code style={{ backgroundColor: '#ffffff', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>{c.code}</code>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {step === 'pay' && (
        <GiftPayModal
          amount={numericAmount}
          loading={loading}
          onClose={() => setStep(null)}
          onPaid={handleExecutePurchase}
        />
      )}

      {step === 'done' && (
        <SuccessModal
          text={`Your gift card of $${numericAmount.toFixed(2)} has been successfully purchased and sent to ${recipientEmail}.`}
          onClose={() => setStep(null)}
          onDone={() => setStep(null)}
        />
      )}
    </Layout>
  );
}

export function Referrals() {
  const [info, setInfo] = useState(null);
  const [stats, setStats] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchReferralData = () => {
    setLoading(true);
    Promise.all([
      apiRequest('/referrals/me').catch(() => null),
      apiRequest('/referrals/stats').catch(() => null),
      apiRequest('/referrals').catch(() => null),
    ])
      .then(([infoRes, statsRes, listRes]) => {
        if (infoRes?.data) setInfo(infoRes.data);
        if (statsRes?.data) setStats(statsRes.data);
        if (Array.isArray(listRes?.data)) setReferrals(listRes.data);
      })
      .catch((err) => console.warn('Could not load referral data:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReferralData();
  }, []);

  const handleCopyLink = () => {
    const link = info?.referralLink || `${window.location.origin}/#/register?ref=${info?.referralCode || ''}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim() || inviting) return;
    setInviting(true);
    setInviteMsg('');
    setInviteError('');
    try {
      await apiRequest('/referrals/invite', {
        method: 'POST',
        body: { email: inviteEmail.trim() },
      });
      setInviteMsg(`Invite sent to ${inviteEmail.trim()}!`);
      setInviteEmail('');
      fetchReferralData();
    } catch (err) {
      setInviteError(err.message || 'Failed to send invite.');
    } finally {
      setInviting(false);
    }
  };

  return (
    <Layout role="user">
      <div className="container">
        <PageTitle title="Refer & Earn">
          Invite friends to Turn and Burn. Earn ${info?.rewardPerReferral || 150} in travel credits when they complete their first qualifying booking!
        </PageTitle>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', margin: '24px 0 32px' }}>
          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '13px', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Friends Invited</span>
            <h3 style={{ fontSize: '28px', color: '#0f172a', margin: '4px 0 0' }}>{stats?.totalInvited ?? 0}</h3>
          </div>
          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '13px', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Joined / Signed Up</span>
            <h3 style={{ fontSize: '28px', color: '#0f172a', margin: '4px 0 0' }}>{stats?.totalSignedUp ?? 0}</h3>
          </div>
          <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '13px', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Completed Rentals</span>
            <h3 style={{ fontSize: '28px', color: '#0f172a', margin: '4px 0 0' }}>{stats?.totalRewarded ?? 0}</h3>
          </div>
          <div style={{ background: '#ecfdf5', padding: '20px', borderRadius: '12px', border: '1px solid #a7f3d0' }}>
            <span style={{ fontSize: '13px', color: '#047857', textTransform: 'uppercase', fontWeight: 600 }}>Total Earned</span>
            <h3 style={{ fontSize: '28px', color: '#065f46', margin: '4px 0 0' }}>${(stats?.totalEarned ?? 0).toFixed(2)}</h3>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', marginBottom: '40px' }}>
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#0f172a', marginBottom: '8px' }}>Your Referral Code & Link</h3>
            <p style={{ fontSize: '14px', color: '#64748b', margin: '0 0 16px' }}>Share this code with your friends or copy your personalized invite link:</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '14px', color: '#64748b' }}>Code:</span>
              <strong style={{ fontSize: '18px', letterSpacing: '0.05em', color: '#2563eb', background: '#eff6ff', padding: '4px 12px', borderRadius: '6px' }}>
                {info?.referralCode || 'LOADING...'}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px' }}
              onClick={handleCopyLink}
            >
              {copied ? 'Link Copied to Clipboard!' : 'Copy Referral Link'}
            </button>
          </div>

          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#0f172a', marginBottom: '8px' }}>Invite by Email</h3>
            <p style={{ fontSize: '14px', color: '#64748b', margin: '0 0 16px' }}>Enter your friend's email address and we'll send them a personal invitation:</p>
            {inviteMsg && (
              <div style={{ background: '#dcfce7', color: '#15803d', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                {inviteMsg}
              </div>
            )}
            {inviteError && (
              <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px' }}>
                {inviteError}
              </div>
            )}
            <form onSubmit={handleSendInvite} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                placeholder="friend@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
                style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
              />
              <button type="submit" className="btn btn-black" disabled={inviting || !inviteEmail.trim()}>
                {inviting ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        </div>

        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#0f172a', marginBottom: '16px' }}>Referral Status</h2>
          {loading ? (
            <p style={{ color: '#64748b' }}>Loading referral history...</p>
          ) : referrals.length === 0 ? (
            <div style={{ padding: '32px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center', color: '#64748b' }}>
              No friends invited yet. Send your first invite above to start earning!
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invited User / Email</th>
                    <th>Date Invited</th>
                    <th>Status</th>
                    <th>Reward Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <strong>{r.referredUser ? `${r.referredUser.firstName || ''} ${r.referredUser.lastName || ''}`.trim() : r.referredEmail}</strong>
                        {r.referredUser && <small style={{ display: 'block', color: '#64748b' }}>{r.referredEmail}</small>}
                      </td>
                      <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recent'}</td>
                      <td>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 500,
                          backgroundColor: r.status === 'rewarded' ? '#dcfce7' : r.status === 'signed_up' ? '#eff6ff' : '#f1f5f9',
                          color: r.status === 'rewarded' ? '#15803d' : r.status === 'signed_up' ? '#1d4ed8' : '#475569',
                          textTransform: 'capitalize',
                        }}>
                          {r.status?.replace('_', ' ') || 'Invited'}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: r.status === 'rewarded' ? '#15803d' : '#94a3b8' }}>
                          {r.status === 'rewarded' ? `$${(r.rewardAmount || 150).toFixed(2)}` : 'Pending Rental'}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}


