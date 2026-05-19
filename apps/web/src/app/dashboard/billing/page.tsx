'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';

const plans = [
  { name: 'STARTER', label: 'Starter', price: '$19/mo', tokens: '50K tokens' },
  { name: 'PRO', label: 'Pro', price: '$49/mo', tokens: '200K tokens' },
  { name: 'ENTERPRISE', label: 'Enterprise', price: 'Custom', tokens: '1M+ tokens' },
];

export default function BillingPage() {
  const { data: subscription, isLoading } = useQuery({
    queryKey: ['subscription'],
    queryFn: async () => {
      const res = await api.get('/billing/subscription');
      return res.data.data;
    },
  });

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string) => {
      const res = await api.post('/billing/checkout', { plan });
      return res.data.data;
    },
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/billing/portal');
      return res.data.data;
    },
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const tokenPercent = subscription ? Math.round((subscription.tokenUsage / subscription.tokenLimit) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold">Billing</h1>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>Manage your subscription</CardDescription>
            </div>
            <Badge variant={subscription?.plan === 'FREE' ? 'secondary' : 'default'}>
              {subscription?.plan || 'FREE'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Token Usage</span>
              <span>{subscription?.tokenUsage?.toLocaleString()} / {subscription?.tokenLimit?.toLocaleString()}</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(tokenPercent, 100)}%` }} />
            </div>
          </div>
          <div className="flex gap-2">
            <p className="text-sm text-muted-foreground">
              Projects: {subscription?.projectCount || 0} / {subscription?.projectLimit || 3}
            </p>
          </div>
          {subscription?.stripeCustomerId && (
            <Button variant="outline" onClick={() => portalMutation.mutate()}>
              Manage Billing
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.name} className={subscription?.plan === plan.name ? 'border-primary' : ''}>
            <CardHeader>
              <CardTitle>{plan.label}</CardTitle>
              <p className="text-2xl font-bold">{plan.price}</p>
              <p className="text-sm text-muted-foreground">{plan.tokens}</p>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                variant={subscription?.plan === plan.name ? 'outline' : 'default'}
                disabled={subscription?.plan === plan.name || upgradeMutation.isPending}
                onClick={() => upgradeMutation.mutate(plan.name)}
              >
                {subscription?.plan === plan.name ? 'Current Plan' : 'Upgrade'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {subscription?.invoices?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Invoice History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {subscription.invoices.map((invoice: { id: string; amount: number; status: string; paidAt: string; pdfUrl: string }) => (
                <div key={invoice.id} className="flex items-center justify-between rounded border p-3">
                  <div>
                    <p className="text-sm font-medium">${(invoice.amount / 100).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(invoice.paidAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>{invoice.status}</Badge>
                    {invoice.pdfUrl && <a href={invoice.pdfUrl} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">Download</a>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
