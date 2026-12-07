import { formatDate, formatINR } from './formatters';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openPrintableInvoice({ order, items = [], payments = [], storeProfile = {}, taxSettings = {} }) {
  const isGst = Boolean(order.is_gst_invoice && taxSettings.is_gst_enabled && taxSettings.gstin);
  const docTitle = isGst ? 'TAX INVOICE' : 'ORDER RECEIPT';
  const docNumber = order.invoice_number || `${isGst ? (taxSettings.invoice_prefix || 'SR-INV-') : (taxSettings.receipt_prefix || 'SR-RCP-')}${order.order_number}`;
  const addr = order.shipping_address_snapshot || {};
  const payment = payments[0];

  const rowsHtml = items
    .map(
      (item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>
          <strong>${escapeHtml(item.product_name)}</strong>
          <div class="meta">SKU: ${escapeHtml(item.sku)} | Size: ${escapeHtml(item.size_label)} | Colour: ${escapeHtml(item.colour_name)}</div>
          ${item.hsn_code_snapshot ? `<div class="meta">HSN: ${escapeHtml(item.hsn_code_snapshot)}</div>` : ''}
        </td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatINR(item.unit_price)}</td>
        ${isGst ? `<td class="num">${Number(item.tax_rate_snapshot || 0).toFixed(2)}%</td>` : ''}
        <td class="num">${formatINR(item.line_total)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)} - ${escapeHtml(order.order_number)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #171717; margin: 32px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #171717; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: bold; letter-spacing: 1px; }
    .badge { display: inline-block; border: 1px solid #D6B76A; padding: 4px 10px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th, td { border-bottom: 1px solid #E5DFD5; padding: 10px 8px; text-align: left; vertical-align: top; }
    th { background: #F7F4EF; font-weight: bold; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .meta { font-size: 11px; color: #66635E; }
    .totals { width: 320px; margin-left: auto; font-size: 13px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals-grand { border-top: 2px solid #171717; margin-top: 8px; padding-top: 8px; font-weight: bold; font-size: 15px; }
    .footer { margin-top: 32px; border-top: 1px solid #E5DFD5; padding-top: 12px; font-size: 11px; color: #66635E; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(storeProfile.brand_name || 'SR Clothing')}</div>
      <div class="meta">${escapeHtml(storeProfile.address || storeProfile.location || 'Udupi, Karnataka, India')}</div>
      ${storeProfile.support_email ? `<div class="meta">${escapeHtml(storeProfile.support_email)}</div>` : ''}
      ${isGst ? `<div class="meta">GSTIN: ${escapeHtml(taxSettings.gstin)} (${escapeHtml(taxSettings.legal_business_name || '')})</div>` : ''}
    </div>
    <div style="text-align:right">
      <div class="badge">${escapeHtml(docTitle)}</div>
      <div style="margin-top:8px;font-size:13px;"><strong>Doc #:</strong> ${escapeHtml(docNumber)}</div>
      <div class="meta">Order #: ${escapeHtml(order.order_number)}</div>
      <div class="meta">Date: ${escapeHtml(formatDate(order.created_at, true))}</div>
    </div>
  </div>

  <div class="grid">
    <div>
      <strong>Billed / Shipped To</strong>
      <div>${escapeHtml(addr.full_name || order.customer_name || 'Customer')}</div>
      <div>${escapeHtml(addr.address_line1 || '')} ${escapeHtml(addr.address_line2 || '')}</div>
      <div>${escapeHtml(addr.city || '')}${addr.city && addr.state ? ', ' : ''}${escapeHtml(addr.state || '')} ${escapeHtml(addr.postal_code || '')}</div>
      <div>${escapeHtml(addr.phone || '')}</div>
    </div>
    <div>
      <strong>Order & Payment Summary</strong>
      <div>Order Status: ${escapeHtml(order.order_status)}</div>
      <div>Shipping: ${escapeHtml(order.shipping_method_name || 'Standard')}</div>
      ${payment ? `<div>Payment: ${escapeHtml(payment.payment_method)} (${escapeHtml(payment.status)})${payment.is_simulated ? ' [SIMULATED TEST]' : ''}</div>` : ''}
      ${payment?.gateway_payment_id ? `<div class="meta">Transaction ID: ${escapeHtml(payment.gateway_payment_id)}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Item Description</th>
        <th class="num">Qty</th>
        <th class="num">Unit Price</th>
        ${isGst ? '<th class="num">GST %</th>' : ''}
        <th class="num">Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="totals">
    <div class="totals-row"><span>Subtotal</span><span>${formatINR(order.subtotal)}</span></div>
    ${Number(order.discount_amount) > 0 ? `<div class="totals-row"><span>Discount ${order.coupon_code ? `(${escapeHtml(order.coupon_code)})` : ''}</span><span>-${formatINR(order.discount_amount)}</span></div>` : ''}
    <div class="totals-row"><span>Shipping</span><span>${formatINR(order.shipping_charge)}</span></div>
    ${Number(order.cgst_amount) > 0 ? `<div class="totals-row"><span>CGST</span><span>${formatINR(order.cgst_amount)}</span></div>` : ''}
    ${Number(order.sgst_amount) > 0 ? `<div class="totals-row"><span>SGST</span><span>${formatINR(order.sgst_amount)}</span></div>` : ''}
    ${Number(order.igst_amount) > 0 ? `<div class="totals-row"><span>IGST</span><span>${formatINR(order.igst_amount)}</span></div>` : ''}
    <div class="totals-row totals-grand"><span>Total</span><span>${formatINR(order.total_amount)}</span></div>
  </div>

  <div class="footer">
    ${escapeHtml(taxSettings.receipt_footer_note || 'Thank you for shopping with SR Clothing.')}
    ${!isGst ? '<br/>Note: This is an Order Receipt, not a GST Tax Invoice.' : ''}
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'noopener,noreferrer');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
