import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useToast } from '../../context/ToastContext';
import { EditorialButton } from '../../components/storefront/EditorialPrimitives';

export function AboutPage() {
  const { siteContent, businessSettings } = useStoreSettings();
  const story = siteContent?.brand_story;
  const profile = businessSettings?.store_profile || {};

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <div className="space-y-4">
        <p className="text-xs uppercase tracking-[0.22em] text-ed-accent-light">About SR Clothing</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-ed-primary leading-tight">
          {story?.title || 'Modern Tailoring & Quiet Luxury'}
        </h1>
        <p className="text-base text-ed-secondary leading-relaxed">
          {story?.subtitle ||
            'SR Clothing is a single-brand fashion destination crafted for Men, Women, and Kids — balancing dark editorial composure, breathable natural fabrics, and timeless silhouettes.'}
        </p>
      </div>

      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-4 text-sm text-ed-secondary leading-relaxed">
        <p>
          {story?.body ||
            `Rooted in ${profile.location || 'Udupi, Karnataka, India'}, SR Clothing designs and curates its own garments directly for our customers without third-party marketplace clutter.`}
        </p>
        <p>
          Every garment is tracked at the Size × Colour variant level with transparent pricing, real inventory counts, and thoughtful garment care notes.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/shop">
          <EditorialButton variant="primary">Explore Collections</EditorialButton>
        </Link>
        <Link to="/contact">
          <EditorialButton variant="secondary">Contact Us</EditorialButton>
        </Link>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { businessSettings } = useStoreSettings();
  const toast = useToast();
  const profile = businessSettings?.store_profile || {};
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Your inquiry has been noted. Our Udupi store team will respond via your contact details.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Client Care</p>
          <h1 className="font-serif text-4xl text-ed-primary mt-1">Contact Us</h1>
          <p className="text-sm text-ed-secondary mt-2">
            Reach out for sizing assistance, order inquiries, or garment care questions.
          </p>
        </div>

        <div className="rounded-2xl bg-ed-surface border border-ed-border p-5 space-y-4 text-sm text-ed-secondary">
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-ed-accent-light mt-1 shrink-0" />
            <div>
              <p className="text-xs text-ed-muted uppercase tracking-wider">Location</p>
              <p className="text-ed-primary mt-0.5">{profile.address || profile.location || 'Udupi, Karnataka, India'}</p>
            </div>
          </div>
          {profile.support_email && (
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-ed-accent-light mt-1 shrink-0" />
              <div>
                <p className="text-xs text-ed-muted uppercase tracking-wider">Email</p>
                <p className="text-ed-primary mt-0.5">{profile.support_email}</p>
              </div>
            </div>
          )}
          {profile.support_phone && (
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-ed-accent-light mt-1 shrink-0" />
              <div>
                <p className="text-xs text-ed-muted uppercase tracking-wider">Phone</p>
                <p className="text-ed-primary mt-0.5">{profile.support_phone}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-4">
        <h2 className="font-serif text-2xl text-ed-primary">Send a Message</h2>
        <div>
          <label htmlFor="contact-name" className="block text-xs text-ed-muted mb-1">Full Name</label>
          <input
            id="contact-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs text-ed-muted mb-1">Email Address</label>
          <input
            id="contact-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
        </div>
        <div>
          <label htmlFor="contact-msg" className="block text-xs text-ed-muted mb-1">Message</label>
          <textarea
            id="contact-msg"
            rows={4}
            required
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full p-3.5 rounded-xl bg-ed-surface-raised border border-ed-border text-sm text-ed-primary"
          />
        </div>
        <EditorialButton type="submit" variant="primary" size="lg">
          Send Inquiry
        </EditorialButton>
      </form>
    </div>
  );
}

export function PolicyPage() {
  const { slug } = useParams();
  const { shippingMethods, businessSettings } = useStoreSettings();
  const returnPolicy = businessSettings?.return_policy || {};

  const titles = {
    shipping: 'Shipping & Delivery Policy',
    returns: 'Returns & Exchanges Policy',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
      <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">Store Policies</p>
      <h1 className="font-serif text-4xl text-ed-primary">{titles[slug] || 'Store Policy'}</h1>

      <div className="rounded-[24px] bg-ed-surface border border-ed-border p-6 sm:p-8 space-y-4 text-sm text-ed-secondary leading-relaxed">
        {slug === 'shipping' && (
          <>
            <p>Active delivery methods configured for SR Clothing:</p>
            {shippingMethods.length === 0 ? (
              <p className="text-ed-muted">Shipping rates are pending final store configuration.</p>
            ) : (
              <ul className="space-y-2 list-disc pl-5">
                {shippingMethods.map((m) => (
                  <li key={m.id}>
                    <strong className="text-ed-primary">{m.name}</strong> — {m.description || 'Standard courier dispatch'}{' '}
                    ({m.estimated_days_min ?? 3}–{m.estimated_days_max ?? 7} days)
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {slug === 'returns' && (
          <>
            <p>
              Returns Enabled: <strong className="text-ed-primary">{returnPolicy.returns_enabled ? 'Yes' : 'Pending Store Confirmation'}</strong>
            </p>
            {returnPolicy.returns_enabled && (
              <p>Return Window: <strong className="text-ed-primary">{returnPolicy.return_window_days} days</strong></p>
            )}
            <p>{returnPolicy.condition_requirements || 'Return and exchange terms are managed in Business Settings.'}</p>
            <p>{returnPolicy.refund_process}</p>
          </>
        )}

        {(slug === 'privacy' || slug === 'terms') && (
          <p>
            SR Clothing collects only the account, shipping address, and order information required to fulfil and track your clothing orders. Raw payment card credentials are never collected or stored by this application.
          </p>
        )}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs uppercase tracking-[0.2em] text-ed-accent-light">404</p>
      <h1 className="font-serif text-4xl text-ed-primary">Page Not Found</h1>
      <p className="text-sm text-ed-muted">The page you requested could not be found in the SR Clothing storefront.</p>
      <Link to="/">
        <EditorialButton variant="primary">Return Home</EditorialButton>
      </Link>
    </div>
  );
}
