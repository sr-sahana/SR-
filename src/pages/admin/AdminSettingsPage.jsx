import { useEffect, useState } from 'react';
import { Save, AlertCircle } from 'lucide-react';
import { settingsService } from '../../services/marketingAndSettingsService';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, LoadingState, PageHeader } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export function AdminSettingsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [taxId, setTaxId] = useState(null);
  const [tax, setTax] = useState({
    is_gst_enabled: false,
    gst_registration_status: 'unconfirmed',
    gstin: '',
    legal_business_name: '',
    origin_state: '',
    origin_state_code: '',
    default_gst_rate: 0,
    cgst_rate: 0,
    sgst_rate: 0,
    igst_rate: 0,
    tax_inclusive_pricing: true,
    invoice_prefix: 'SR-INV-',
    receipt_prefix: 'SR-RCP-',
    receipt_footer_note: '',
  });

  const [storeProfile, setStoreProfile] = useState({
    brand_name: 'SR Clothing',
    tagline: '',
    location: 'India',
    currency: 'INR',
    currency_symbol: '₹',
    support_email: '',
    support_phone: '',
    address: '',
  });

  const [returnPolicy, setReturnPolicy] = useState({
    returns_enabled: false,
    return_window_days: 0,
    exchange_enabled: false,
    condition_requirements: '',
    refund_process: '',
  });

  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    facebook: '',
    youtube: '',
    whatsapp: '',
  });

  const [visibility, setVisibility] = useState({
    store_profile: true,
    return_policy: true,
    social_links: true,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [taxRow, bizMap] = await Promise.all([
          settingsService.getTaxSettings(),
          settingsService.getBusinessSettings(),
        ]);
        if (!active) return;
        if (taxRow) {
          setTaxId(taxRow.id);
          setTax({
            is_gst_enabled: Boolean(taxRow.is_gst_enabled),
            gst_registration_status: taxRow.gst_registration_status || 'unconfirmed',
            gstin: taxRow.gstin || '',
            legal_business_name: taxRow.legal_business_name || '',
            origin_state: taxRow.origin_state || '',
            origin_state_code: taxRow.origin_state_code || '',
            default_gst_rate: taxRow.default_gst_rate ?? 0,
            cgst_rate: taxRow.cgst_rate ?? 0,
            sgst_rate: taxRow.sgst_rate ?? 0,
            igst_rate: taxRow.igst_rate ?? 0,
            tax_inclusive_pricing: Boolean(taxRow.tax_inclusive_pricing),
            invoice_prefix: taxRow.invoice_prefix || 'SR-INV-',
            receipt_prefix: taxRow.receipt_prefix || 'SR-RCP-',
            receipt_footer_note: taxRow.receipt_footer_note || '',
          });
        }
        if (bizMap.store_profile) setStoreProfile((p) => ({ ...p, ...bizMap.store_profile }));
        if (bizMap.return_policy) setReturnPolicy((p) => ({ ...p, ...bizMap.return_policy }));
        if (bizMap.social_links) setSocialLinks((p) => ({ ...p, ...bizMap.social_links }));
        if (bizMap._visibility) setVisibility((v) => ({ ...v, ...bizMap._visibility }));
      } catch (err) {
        if (active) toast.error(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const handleSaveTax = async (e) => {
    e.preventDefault();
    if (tax.is_gst_enabled && !tax.gstin.trim()) {
      toast.error('Please enter a verified GSTIN before enabling GST Tax Invoices.');
      return;
    }
    setSaving(true);
    try {
      const saved = await settingsService.saveTaxSettings(taxId, {
        ...tax,
        gstin: tax.gstin.trim().toUpperCase() || null,
        legal_business_name: tax.legal_business_name.trim() || null,
        default_gst_rate: Number(tax.default_gst_rate || 0),
        cgst_rate: Number(tax.cgst_rate || 0),
        sgst_rate: Number(tax.sgst_rate || 0),
        igst_rate: Number(tax.igst_rate || 0),
      });
      setTaxId(saved.id);
      toast.success('GST / Tax configuration saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        settingsService.saveBusinessSetting('store_profile', storeProfile, visibility.store_profile),
        settingsService.saveBusinessSetting('return_policy', {
          ...returnPolicy,
          return_window_days: Number(returnPolicy.return_window_days || 0),
        }, visibility.return_policy),
        settingsService.saveBusinessSetting('social_links', socialLinks, visibility.social_links),
      ]);
      toast.success('Website & business settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="GST, Tax & Website Settings"
        description="Configure SR Clothing store identity, GST/CGST/SGST/IGST rules, public/private visibility, and return policies."
      />

      {/* GST Configuration */}
      <Card className="p-6">
        <h2 className="font-serif text-xl text-ed-primary mb-2">GST, CGST, SGST & IGST Configuration</h2>
        <div className="rounded-xl bg-ed-surface-raised border border-ed-border-strong p-3.5 text-xs text-ed-secondary flex gap-2.5 mb-5">
          <AlertCircle className="w-4 h-4 text-ed-accent-light shrink-0 mt-0.5" />
          <div>
            GST registration is currently <strong className="text-ed-primary">{tax.gst_registration_status}</strong>. While GST is disabled or unconfirmed, generated documents are labelled <strong className="text-ed-primary">Order Receipt</strong> rather than a GST Tax Invoice. Never enter unverified GST numbers.
          </div>
        </div>

        <form onSubmit={handleSaveTax} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-ed-secondary">
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#C99A58]"
                checked={tax.is_gst_enabled}
                onChange={(e) => setTax((p) => ({ ...p, is_gst_enabled: e.target.checked }))}
              />
              Enable GST Tax Invoices
            </label>
            <Select
              label="Registration Status"
              value={tax.gst_registration_status}
              onChange={(e) => setTax((p) => ({ ...p, gst_registration_status: e.target.value }))}
            >
              <option value="unconfirmed">Unconfirmed / Not Registered</option>
              <option value="registered">Registered (Regular GST)</option>
              <option value="composition">Composition Scheme</option>
              <option value="exempt">Exempt</option>
            </Select>
            <label className="flex items-center gap-2 text-sm mt-5 cursor-pointer">
              <input
                type="checkbox"
                className="accent-[#C99A58]"
                checked={tax.tax_inclusive_pricing}
                onChange={(e) => setTax((p) => ({ ...p, tax_inclusive_pricing: e.target.checked }))}
              />
              Catalog Prices Inclusive of Tax
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input label="GSTIN (When Confirmed)" placeholder="Enter verified GSTIN" value={tax.gstin} onChange={(e) => setTax((p) => ({ ...p, gstin: e.target.value }))} />
            <Input label="Legal Business Name" value={tax.legal_business_name} onChange={(e) => setTax((p) => ({ ...p, legal_business_name: e.target.value }))} />
            <Input label="Origin State (Intra-state)" placeholder="e.g. Karnataka" value={tax.origin_state} onChange={(e) => setTax((p) => ({ ...p, origin_state: e.target.value }))} />
            <Input label="State Code" placeholder="e.g. 29" value={tax.origin_state_code} onChange={(e) => setTax((p) => ({ ...p, origin_state_code: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input label="Default Total GST %" type="number" step="0.01" min="0" max="100" value={tax.default_gst_rate} onChange={(e) => {
              const total = Number(e.target.value || 0);
              setTax((p) => ({ ...p, default_gst_rate: e.target.value, cgst_rate: total / 2, sgst_rate: total / 2, igst_rate: total }));
            }} />
            <Input label="CGST % (Intra-state)" type="number" step="0.01" min="0" max="100" value={tax.cgst_rate} onChange={(e) => setTax((p) => ({ ...p, cgst_rate: e.target.value }))} />
            <Input label="SGST % (Intra-state)" type="number" step="0.01" min="0" max="100" value={tax.sgst_rate} onChange={(e) => setTax((p) => ({ ...p, sgst_rate: e.target.value }))} />
            <Input label="IGST % (Inter-state)" type="number" step="0.01" min="0" max="100" value={tax.igst_rate} onChange={(e) => setTax((p) => ({ ...p, igst_rate: e.target.value }))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Tax Invoice Prefix" value={tax.invoice_prefix} onChange={(e) => setTax((p) => ({ ...p, invoice_prefix: e.target.value }))} />
            <Input label="Non-GST Receipt Prefix" value={tax.receipt_prefix} onChange={(e) => setTax((p) => ({ ...p, receipt_prefix: e.target.value }))} />
            <Input label="Document Footer Note" value={tax.receipt_footer_note} onChange={(e) => setTax((p) => ({ ...p, receipt_footer_note: e.target.value }))} />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="w-4 h-4" /> Save GST Settings
            </Button>
          </div>
        </form>
      </Card>

      {/* Website & Business Settings */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-serif text-xl text-ed-primary">Website, Contact & Return Policy Settings</h2>
          <Badge tone="gold">Protected via RLS is_public</Badge>
        </div>
        <form onSubmit={handleSaveBusiness} className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-ed-primary">Store Profile</h3>
              <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[#C99A58]"
                  checked={visibility.store_profile}
                  onChange={(e) => setVisibility((v) => ({ ...v, store_profile: e.target.checked }))}
                />
                Publicly readable on storefront
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Brand Name" value={storeProfile.brand_name} onChange={(e) => setStoreProfile((p) => ({ ...p, brand_name: e.target.value }))} />
              <Input label="Tagline / Slogan" placeholder="Confirm final slogan" value={storeProfile.tagline} onChange={(e) => setStoreProfile((p) => ({ ...p, tagline: e.target.value }))} />
              <Input label="Business Location" placeholder="City, State, India" value={storeProfile.location} onChange={(e) => setStoreProfile((p) => ({ ...p, location: e.target.value }))} />
              <Input label="Support Email" type="email" value={storeProfile.support_email} onChange={(e) => setStoreProfile((p) => ({ ...p, support_email: e.target.value }))} />
              <Input label="Support Phone" value={storeProfile.support_phone} onChange={(e) => setStoreProfile((p) => ({ ...p, support_phone: e.target.value }))} />
              <Input label="Store Address" value={storeProfile.address} onChange={(e) => setStoreProfile((p) => ({ ...p, address: e.target.value }))} />
            </div>
          </div>

          <div className="border-t border-ed-border pt-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-ed-primary">Return & Exchange Configuration</h3>
              <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[#C99A58]"
                  checked={visibility.return_policy}
                  onChange={(e) => setVisibility((v) => ({ ...v, return_policy: e.target.checked }))}
                />
                Publicly readable on storefront
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-ed-secondary">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="accent-[#C99A58]" checked={returnPolicy.returns_enabled} onChange={(e) => setReturnPolicy((p) => ({ ...p, returns_enabled: e.target.checked }))} />
                Enable Returns
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="accent-[#C99A58]" checked={returnPolicy.exchange_enabled} onChange={(e) => setReturnPolicy((p) => ({ ...p, exchange_enabled: e.target.checked }))} />
                Enable Size/Colour Exchanges
              </label>
              <Input label="Return Window (Days)" type="number" min="0" value={returnPolicy.return_window_days} onChange={(e) => setReturnPolicy((p) => ({ ...p, return_window_days: e.target.value }))} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Textarea label="Product Condition Requirements" value={returnPolicy.condition_requirements} onChange={(e) => setReturnPolicy((p) => ({ ...p, condition_requirements: e.target.value }))} />
              <Textarea label="Refund Process Details" value={returnPolicy.refund_process} onChange={(e) => setReturnPolicy((p) => ({ ...p, refund_process: e.target.value }))} />
            </div>
          </div>

          <div className="border-t border-ed-border pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-ed-primary">Social Links</h3>
              <label className="flex items-center gap-2 text-xs text-ed-secondary cursor-pointer">
                <input
                  type="checkbox"
                  className="accent-[#C99A58]"
                  checked={visibility.social_links}
                  onChange={(e) => setVisibility((v) => ({ ...v, social_links: e.target.checked }))}
                />
                Publicly readable on storefront
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Instagram URL" value={socialLinks.instagram} onChange={(e) => setSocialLinks((p) => ({ ...p, instagram: e.target.value }))} />
              <Input label="Facebook URL" value={socialLinks.facebook} onChange={(e) => setSocialLinks((p) => ({ ...p, facebook: e.target.value }))} />
              <Input label="YouTube URL" value={socialLinks.youtube} onChange={(e) => setSocialLinks((p) => ({ ...p, youtube: e.target.value }))} />
              <Input label="WhatsApp Contact" value={socialLinks.whatsapp} onChange={(e) => setSocialLinks((p) => ({ ...p, whatsapp: e.target.value }))} />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="gold" loading={saving}>
              <Save className="w-4 h-4" /> Save Website Settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
