import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquareQuote, Star, Trash2, XCircle } from 'lucide-react';
import { reviewsAdminService } from '../../services/adminExtendedService';
import { formatDate, titleCase } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/ui/Display';
import { Button } from '../../components/ui/Button';

export function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await reviewsAdminService.listReviews();
      setReviews(list || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = {
    total: reviews.length,
    pending: reviews.filter((r) => r.moderation_status === 'pending').length,
    approved: reviews.filter((r) => r.moderation_status === 'approved').length,
    rejected: reviews.filter((r) => r.moderation_status === 'rejected').length,
  };

  const filtered = reviews.filter((r) => {
    const matchStatus = statusFilter === 'all' || r.moderation_status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (r.product?.name || '').toLowerCase().includes(q) ||
      (r.user?.full_name || '').toLowerCase().includes(q) ||
      (r.user?.email || '').toLowerCase().includes(q) ||
      (r.title || '').toLowerCase().includes(q) ||
      (r.comment || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const handleModerate = async (id, status) => {
    try {
      await reviewsAdminService.moderateReview(id, status);
      toast.success(`Review marked ${status}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this customer review?')) return;
    try {
      await reviewsAdminService.deleteReview(id);
      toast.success('Review deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Reviews Moderation"
        description="Approve, reject, or remove customer product ratings before they appear on storefront product pages."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Reviews" value={counts.total} icon={MessageSquareQuote} />
        <StatCard label="Pending Review" value={counts.pending} icon={Star} tone="warning" />
        <StatCard label="Approved" value={counts.approved} icon={CheckCircle2} tone="success" />
        <StatCard label="Rejected" value={counts.rejected} icon={XCircle} />
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((st) => (
            <Button
              key={st}
              variant={statusFilter === st ? 'gold' : 'secondary'}
              size="sm"
              onClick={() => setStatusFilter(st)}
            >
              {titleCase(st)} ({st === 'all' ? counts.total : counts[st]})
            </Button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search product, customer, or comment..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-ed-border bg-ed-surface-raised px-3.5 py-2 text-sm text-ed-primary placeholder:text-ed-muted focus:border-ed-accent-light focus:outline-none sm:w-72"
        />
      </Card>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquareQuote}
          title="No reviews match this filter"
          description="Customer product reviews submitted on storefront product pages will appear here for moderation."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <Card key={rev.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={rev.moderation_status} />
                  {rev.is_verified_purchase && <Badge tone="gold">Verified Purchase</Badge>}
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-ed-accent-light">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < rev.rating ? 'fill-current text-ed-accent-light' : 'text-ed-border'
                        }`}
                      />
                    ))}
                    <span className="ml-1 tabular-nums">{rev.rating}/5</span>
                  </span>
                  <span className="text-xs text-ed-muted">{formatDate(rev.created_at, true)}</span>
                </div>

                <div>
                  <div className="text-xs text-ed-muted">
                    Product: <strong className="text-ed-primary">{rev.product?.name || 'Product'}</strong>
                    {rev.product?.base_sku ? ` (${rev.product.base_sku})` : ''} · By{' '}
                    <span className="text-ed-secondary">{rev.user?.full_name || rev.user?.email || 'Customer'}</span>
                  </div>
                  {rev.title && <h3 className="font-serif text-base text-ed-primary mt-1">{rev.title}</h3>}
                  <p className="text-sm text-ed-secondary mt-1">{rev.comment}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {rev.moderation_status !== 'approved' && (
                  <Button variant="primary" size="sm" onClick={() => handleModerate(rev.id, 'approved')}>
                    <CheckCircle2 className="w-4 h-4" /> Approve
                  </Button>
                )}
                {rev.moderation_status !== 'rejected' && (
                  <Button variant="secondary" size="sm" onClick={() => handleModerate(rev.id, 'rejected')}>
                    <XCircle className="w-4 h-4" /> Reject
                  </Button>
                )}
                <Button variant="danger" size="sm" onClick={() => handleDelete(rev.id)} title="Delete Review">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
