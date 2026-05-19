import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PlanTier } from '@prisma/client';

const PLAN_PRICES: Record<string, { priceId: string; tokenLimit: number; projectLimit: number }> = {
  STARTER: { priceId: 'price_starter', tokenLimit: 50000, projectLimit: 10 },
  PRO: { priceId: 'price_pro', tokenLimit: 200000, projectLimit: 50 },
  ENTERPRISE: { priceId: 'price_enterprise', tokenLimit: 1000000, projectLimit: 500 },
};

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY', ''),
      { apiVersion: '2024-04-10' as Stripe.LatestApiVersion },
    );
  }

  async createCheckoutSession(userId: string, plan: PlanTier) {
    const planConfig = PLAN_PRICES[plan];
    if (!planConfig) throw new BadRequestException('Invalid plan');

    let sub = await this.prisma.subscription.findUnique({ where: { userId } });

    if (!sub) {
      sub = await this.prisma.subscription.create({
        data: { userId, plan: 'FREE', status: 'ACTIVE' },
      });
    }

    let customerId = sub.stripeCustomerId;

    if (!customerId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      const customer = await this.stripe.customers.create({
        email: user?.email,
        metadata: { userId },
      });
      customerId = customer.id;

      await this.prisma.subscription.update({
        where: { userId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: planConfig.priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${this.configService.get('APP_URL')}/dashboard/billing?success=true`,
      cancel_url: `${this.configService.get('APP_URL')}/dashboard/billing?canceled=true`,
      metadata: { userId, plan },
    });

    return { sessionId: session.id, url: session.url };
  }

  async createBillingPortalSession(userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { userId } });
    if (!sub?.stripeCustomerId) {
      throw new BadRequestException('No billing account found');
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: `${this.configService.get('APP_URL')}/dashboard/billing`,
    });

    return { url: session.url };
  }

  async getSubscription(userId: string) {
    const sub = await this.prisma.subscription.findUnique({
      where: { userId },
      include: {
        invoices: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    return sub || { plan: 'FREE', status: 'ACTIVE', tokenUsage: 0, tokenLimit: 10000 };
  }

  async handleWebhook(body: Buffer, signature: string) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET', '');

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutComplete(event.data.object as Stripe.Checkout.Session);
        break;
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      case 'invoice.paid':
        await this.handleInvoicePaid(event.data.object as Stripe.Invoice);
        break;
      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  private async handleCheckoutComplete(session: Stripe.Checkout.Session) {
    const userId = session.metadata?.userId;
    const plan = session.metadata?.plan as PlanTier;
    if (!userId || !plan) return;

    const planConfig = PLAN_PRICES[plan];
    if (!planConfig) return;

    await this.prisma.subscription.update({
      where: { userId },
      data: {
        plan,
        status: 'ACTIVE',
        stripeSubscriptionId: session.subscription as string,
        tokenLimit: planConfig.tokenLimit,
        projectLimit: planConfig.projectLimit,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  private async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const sub = await this.prisma.subscription.findFirst({
      where: { stripeSubscriptionId: subscription.id },
    });
    if (!sub) return;

    const statusMap: Record<string, string> = {
      active: 'ACTIVE',
      past_due: 'PAST_DUE',
      canceled: 'CANCELED',
      trialing: 'TRIALING',
      paused: 'PAUSED',
    };

    await this.prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: (statusMap[subscription.status] || 'ACTIVE') as 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING' | 'PAUSED',
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      },
    });
  }

  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: {
        status: 'CANCELED',
        plan: 'FREE',
        tokenLimit: 10000,
        projectLimit: 3,
      },
    });
  }

  private async handleInvoicePaid(invoice: Stripe.Invoice) {
    const sub = await this.prisma.subscription.findFirst({
      where: { stripeCustomerId: invoice.customer as string },
    });
    if (!sub) return;

    await this.prisma.invoice.create({
      data: {
        subscriptionId: sub.id,
        stripeInvoiceId: invoice.id,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'paid',
        pdfUrl: invoice.invoice_pdf,
        paidAt: new Date(),
      },
    });
  }
}
