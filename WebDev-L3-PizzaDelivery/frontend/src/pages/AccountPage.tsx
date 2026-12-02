import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit2, KeyRound, MapPin, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../store/AuthContext';
import { useSocket } from '../store/SocketContext';
import type { Address } from '../types';
import { NativeDialog } from '../components/ui/NativeDialog';

const EMPTY_ADDR = {
  label: 'Home',
  full_name: '',
  phone: '',
  flat_no: '',
  street: '',
  area: '',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '',
  landmark: '',
  delivery_instructions: '',
  is_default: false,
};

export function AccountPage() {
  const { user, refreshUser } = useAuth();
  const { pushToast } = useSocket();
  const queryClient = useQueryClient();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrError, setAddrError] = useState('');

  const { data: addresses = [], isLoading: loadingAddrs } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: () => apiRequest<Address[]>('/addresses'),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="container" style={{ paddingBlock: '3.5rem', textAlign: 'center' }}>
        <h1>Sign in to view your account</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: '0.5rem 1.25rem' }}>
          Manage your profile, passwords, and Indian delivery addresses.
        </p>
        <Link to="/login?redirect=/account" className="btn btn-primary">Sign In</Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiRequest('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone: phone || undefined }),
      });
      await refreshUser();
      pushToast('Profile Updated', 'Your personal details have been saved.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof Error ? err.message : 'Unable to save profile', 'warning');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      pushToast('Password Changed', 'Your password has been updated.', 'success');
    } catch (err) {
      pushToast('Error', err instanceof Error ? err.message : 'Unable to change password', 'warning');
    } finally {
      setSavingPass(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddrId(null);
    setAddrForm({ ...EMPTY_ADDR, full_name: user.name, phone: user.phone || '' });
    setAddrError('');
    setAddrModalOpen(true);
  };

  const openEditAddress = (addr: Address) => {
    setEditingAddrId(addr.id);
    setAddrForm({
      label: addr.label,
      full_name: addr.full_name,
      phone: addr.phone,
      flat_no: addr.flat_no,
      street: addr.street,
      area: addr.area,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      landmark: addr.landmark || '',
      delivery_instructions: addr.delivery_instructions || '',
      is_default: Boolean(addr.is_default),
    });
    setAddrError('');
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (e: FormEvent) => {
    e.preventDefault();
    setAddrError('');
    setSavingAddr(true);
    try {
      if (editingAddrId) {
        await apiRequest(`/addresses/${editingAddrId}`, {
          method: 'PATCH',
          body: JSON.stringify(addrForm),
        });
        pushToast('Address Updated', 'Delivery address saved.', 'success');
      } else {
        await apiRequest('/addresses', {
          method: 'POST',
          body: JSON.stringify(addrForm),
        });
        pushToast('Address Added', 'New delivery address saved.', 'success');
      }
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setAddrModalOpen(false);
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Unable to save address');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
    await queryClient.invalidateQueries({ queryKey: ['addresses'] });
    pushToast('Address Removed', 'Address deleted from your account.', 'info');
  };

  const handleSetDefault = async (id: string) => {
    await apiRequest(`/addresses/${id}/default`, { method: 'POST' });
    await queryClient.invalidateQueries({ queryKey: ['addresses'] });
    pushToast('Default Updated', 'Default delivery address updated.', 'success');
  };

  return (
    <div className="container" style={{ paddingBlock: '2.25rem 3.5rem' }}>
      <h1 style={{ fontSize: 'clamp(1.75rem, 1.3rem + 1.2vw, 2.3rem)', marginBottom: '1.5rem' }}>
        Account & Delivery Addresses
      </h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Profile & Security Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="surface-card" style={{ padding: '1.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <UserIcon size={18} color="var(--color-red)" />
              <h2 style={{ fontSize: '1.15rem' }}>Profile Details</h2>
            </div>
            <form onSubmit={(e) => void handleSaveProfile(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="form-field">
                <label htmlFor="prof-email">Email Address</label>
                <input id="prof-email" type="email" value={user.email} disabled style={{ background: 'var(--color-surface)' }} />
              </div>
              <div className="form-field">
                <label htmlFor="prof-name">Full Name</label>
                <input
                  id="prof-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="prof-phone">Mobile Number (10 digits)</label>
                <input
                  id="prof-phone"
                  type="tel"
                  inputMode="numeric"
                  pattern="[6-9]\d{9}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile} style={{ alignSelf: 'flex-start' }}>
                {savingProfile ? 'Saving…' : 'Save Changes'}
              </button>
            </form>
          </section>

          <section className="surface-card" style={{ padding: '1.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <KeyRound size={18} color="var(--color-red)" />
              <h2 style={{ fontSize: '1.15rem' }}>Change Password</h2>
            </div>
            <form onSubmit={(e) => void handleChangePassword(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="form-field">
                <label htmlFor="curr-pass">Current Password</label>
                <input
                  id="curr-pass"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="new-pass">New Password (min 8 chars)</label>
                <input
                  id="new-pass"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-secondary btn-sm" disabled={savingPass} style={{ alignSelf: 'flex-start' }}>
                {savingPass ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </section>
        </div>

        {/* Saved Addresses Column */}
        <section className="surface-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={18} color="var(--color-red)" />
              <h2 style={{ fontSize: '1.15rem' }}>Saved Indian Addresses</h2>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openNewAddress}>
              <Plus size={15} /> Add Address
            </button>
          </div>

          {loadingAddrs ? (
            <p style={{ color: 'var(--color-text-muted)' }}>Loading saved addresses…</p>
          ) : addresses.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
              No saved addresses yet. Add your home or office address for one-tap checkout.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${addr.is_default ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: addr.is_default ? 'var(--color-red-tint)' : 'var(--color-white)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span className="badge badge-neutral">{addr.label}</span>
                      {Boolean(addr.is_default) && <span className="badge badge-green">Default</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      {!addr.is_default && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleSetDefault(addr.id)}>
                          <Check size={14} /> Set Default
                        </button>
                      )}
                      <button type="button" className="btn btn-secondary btn-sm" aria-label="Edit address" onClick={() => openEditAddress(addr)}>
                        <Edit2 size={14} />
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" aria-label="Delete address" onClick={() => void handleDeleteAddress(addr.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <strong style={{ fontSize: '0.95rem' }}>{addr.full_name} · {addr.phone}</strong>
                  <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
                    {addr.flat_no}, {addr.street}, {addr.area}, {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                  {addr.landmark && <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Landmark: {addr.landmark}</p>}
                  {addr.delivery_instructions && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--color-red-deep)' }}>Instructions: {addr.delivery_instructions}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <NativeDialog
        open={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title={editingAddrId ? 'Edit Delivery Address' : 'Add Indian Delivery Address'}
        maxWidth={580}
      >
        <form onSubmit={(e) => void handleSaveAddress(e)} style={{ display: 'grid', gap: '0.9rem' }}>
          {addrError && <div className="alert alert-error">{addrError}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.8rem' }}>
            <div className="form-field">
              <label htmlFor="addr-label">Address Label</label>
              <select
                id="addr-label"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Hostel / PG">Hostel / PG</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="addr-fullname">Recipient Full Name</label>
              <input
                id="addr-fullname"
                autoComplete="name"
                required
                value={addrForm.full_name}
                onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-phone">10-Digit Mobile</label>
              <input
                id="addr-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="[6-9]\d{9}"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="9876543210"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.8rem' }}>
            <div className="form-field">
              <label htmlFor="addr-flat">House / Flat / Floor No.</label>
              <input
                id="addr-flat"
                autoComplete="address-line1"
                required
                value={addrForm.flat_no}
                onChange={(e) => setAddrForm({ ...addrForm, flat_no: e.target.value })}
                placeholder="Flat 402, Amber Residency"
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-street">Street / Road</label>
              <input
                id="addr-street"
                autoComplete="address-line2"
                required
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                placeholder="100 Feet Road"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.8rem' }}>
            <div className="form-field">
              <label htmlFor="addr-area">Area / Locality</label>
              <input
                id="addr-area"
                required
                value={addrForm.area}
                onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                placeholder="Koramangala"
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-city">City</label>
              <input
                id="addr-city"
                autoComplete="address-level2"
                required
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-state">State</label>
              <input
                id="addr-state"
                autoComplete="address-level1"
                required
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-pin">6-Digit Pincode</label>
              <input
                id="addr-pin"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                pattern="\d{6}"
                maxLength={6}
                required
                value={addrForm.pincode}
                onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                placeholder="560034"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.8rem' }}>
            <div className="form-field">
              <label htmlFor="addr-landmark">Landmark (optional)</label>
              <input
                id="addr-landmark"
                value={addrForm.landmark}
                onChange={(e) => setAddrForm({ ...addrForm, landmark: e.target.value })}
                placeholder="Near Metro Pillar 42"
              />
            </div>
            <div className="form-field">
              <label htmlFor="addr-inst">Delivery Instructions (optional)</label>
              <input
                id="addr-inst"
                value={addrForm.delivery_instructions}
                onChange={(e) => setAddrForm({ ...addrForm, delivery_instructions: e.target.value })}
                placeholder="Leave with security guard"
              />
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={addrForm.is_default}
              onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
            />
            Set as default delivery address
          </label>

          <button type="submit" className="btn btn-primary" disabled={savingAddr}>
            {savingAddr ? 'Saving Address…' : 'Save Address'}
          </button>
        </form>
      </NativeDialog>
    </div>
  );
}
