import { useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, Navigation } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../api/client';
import { useCart } from '../../store/CartContext';
import type { DeliveryZone } from '../../types';
import { NativeDialog } from './NativeDialog';

interface LocationModalProps {
  open: boolean;
  onClose: () => void;
}

export function LocationModal({ open, onClose }: LocationModalProps) {
  const { location, setLocation } = useCart();
  const [pincode, setPincode] = useState('');
  const [checkResult, setCheckResult] = useState<{ serviceable: boolean; zone: DeliveryZone | null } | null>(null);
  const [checking, setChecking] = useState(false);

  const { data: zones = [] } = useQuery<DeliveryZone[]>({
    queryKey: ['delivery-zones'],
    queryFn: () => apiRequest<DeliveryZone[]>('/delivery-zones'),
    enabled: open,
  });

  const handlePincodeCheck = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) return;
    setChecking(true);
    try {
      const res = await apiRequest<{ serviceable: boolean; zone: DeliveryZone | null }>(
        `/delivery-zones?pincode=${encodeURIComponent(pincode.trim())}`
      );
      setCheckResult(res);
      if (res.serviceable && res.zone) {
        setLocation({
          city: res.zone.city,
          area: res.zone.area,
          pincode: res.zone.pincode,
          estimated_minutes: res.zone.estimated_minutes,
        });
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Select Delivery Location"
      subtitle="Configurable demo delivery zones across major Indian cities"
      maxWidth={540}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <form onSubmit={(e) => void handlePincodeCheck(e)} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end' }}>
          <div className="form-field" style={{ flex: 1 }}>
            <label htmlFor="check-pincode">Check Pincode Availability</label>
            <input
              id="check-pincode"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 560034"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={checking || pincode.length !== 6}>
            {checking ? 'Checking…' : 'Verify'}
          </button>
        </form>

        {checkResult && (
          <div className={`alert ${checkResult.serviceable ? 'alert-success' : 'alert-info'}`}>
            {checkResult.serviceable && checkResult.zone ? (
              <span>
                Delivery available in <strong>{checkResult.zone.area}, {checkResult.zone.city}</strong> (~
                {checkResult.zone.estimated_minutes} mins). Location updated!
              </span>
            ) : (
              <span>
                Pincode {pincode} is outside our preset demo delivery zones. You can still select one of the active zones below for demo checkout.
              </span>
            )}
          </div>
        )}

        <div>
          <p style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.6rem', color: 'var(--color-text-muted)' }}>
            Active Demo Kitchen Zones
          </p>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {zones.map((z) => {
              const selected = location.pincode === z.pincode;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setLocation({
                      city: z.city,
                      area: z.area,
                      pincode: z.pincode,
                      estimated_minutes: z.estimated_minutes,
                    });
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 0.95rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${selected ? 'var(--color-red)' : 'var(--border-subtle)'}`,
                    background: selected ? 'var(--color-red-tint)' : 'var(--color-white)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <MapPin size={17} color={selected ? 'var(--color-red)' : 'var(--color-text-muted)'} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {z.area}, {z.city}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        Pincode {z.pincode} · Est. {z.estimated_minutes} mins
                      </div>
                    </div>
                  </div>
                  {selected && <CheckCircle2 size={18} color="var(--color-red)" />}
                </button>
              );
            })}
          </div>
        </div>

        <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Navigation size={13} />
          Demo notice: Delivery zones and ETAs are simulated locally without external GPS/maps APIs.
        </p>
      </div>
    </NativeDialog>
  );
}
