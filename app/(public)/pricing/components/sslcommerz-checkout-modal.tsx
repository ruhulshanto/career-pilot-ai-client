"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { useAuthStore } from "@/shared/store/auth-store";
import { useToast } from "@/shared/hooks/use-toast";

export type PricingBillingCycle = "monthly" | "annual";
export type PricingCurrency = "BDT" | "USD";

export type SslCommerzInitPreviewPayload = {
  provider: "sslcommerz";
  planCode: "pro_accelerator";
  billingCycle: PricingBillingCycle;
  durationDays: 30 | 365;
  currency: PricingCurrency;
  totalAmount: number;
  customer: {
    name: string;
    email: string;
    phone: string;
    city: string;
  };
};

const pricingAmounts: Record<
  PricingCurrency,
  {
    symbol: string;
    monthly: number;
    annualTotal: number;
    annualMonthlyEq: number;
    annualSavings: number;
  }
> = {
  BDT: {
    symbol: "৳",
    monthly: 2400,
    annualTotal: 23040,
    annualMonthlyEq: 1920,
    annualSavings: 5760,
  },
  USD: {
    symbol: "$",
    monthly: 20,
    annualTotal: 192,
    annualMonthlyEq: 16,
    annualSavings: 48,
  },
};

const formatMoney = (currency: PricingCurrency, amount: number) => {
  const symbol = pricingAmounts[currency].symbol;
  return `${symbol}${amount.toLocaleString("en-US")}`;
};

const sslChannels = [
  "bKash",
  "Nagad",
  "Rocket",
  "Visa / Mastercard",
  "AMEX",
  "DBBL / Net Banking",
];

export function SslCommerzCheckoutModal({
  billingCycle,
  currency,
  onChangeCycle,
  onChangeCurrency,
  onClose,
}: {
  billingCycle: PricingBillingCycle;
  currency: PricingCurrency;
  onChangeCycle: (cycle: PricingBillingCycle) => void;
  onChangeCurrency: (currency: PricingCurrency) => void;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const { user, accessToken, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);

  const defaultName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.name ||
    "";

  const [customerName, setCustomerName] = useState(defaultName);
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("Dhaka");

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const rates = pricingAmounts[currency];
  const isAnnual = billingCycle === "annual";
  const payableAmount = isAnnual ? rates.annualTotal : rates.monthly;
  const durationDays: 30 | 365 = isAnnual ? 365 : 30;

  const handleCheckoutPreview = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      toast({
        variant: "destructive",
        title: "Customer details required",
        description: "Name, email, and phone number are required by SSLCommerz.",
      });
      return;
    }

    const payload: SslCommerzInitPreviewPayload = {
      provider: "sslcommerz",
      planCode: "pro_accelerator",
      billingCycle,
      durationDays,
      currency,
      totalAmount: payableAmount,
      customer: {
        name: customerName.trim(),
        email: customerEmail.trim(),
        phone: customerPhone.trim(),
        city: customerCity.trim() || "Dhaka",
      },
    };

    // Ready to wire directly to POST /api/v1/payments/sslcommerz/init once backend keys are configured
    console.info("SSLCommerz init payload prepared:", payload);

    toast({
      title: "SSLCommerz gateway not connected yet",
      description: `Prepared ${formatMoney(currency, payableAmount)} (${isAnnual ? "365 days" : "30 days"}) checkout payload. Connect your SSLCommerz Store ID & backend init route to redirect live.`,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sslcommerz-checkout-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <CreditCard className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="sslcommerz-checkout-title"
                className="mb-0 text-base font-bold text-foreground"
              >
                Pro Accelerator · SSLCommerz Checkout
              </h2>
              <p className="mb-0 text-[11px] text-muted-foreground">
                One-time gateway payment for {durationDays}-day pass (no surprise auto-debit)
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close checkout modal"
            className="h-8 w-8 rounded-xl"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleCheckoutPreview} className="space-y-6 p-6">
          {/* Cycle & Currency Switchers */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Billing Pass
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border/80 bg-muted/35 p-1">
                {(["monthly", "annual"] as const).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => onChangeCycle(cycle)}
                    className={cn(
                      "rounded-lg px-3 py-2 text-xs font-semibold capitalize transition-all",
                      billingCycle === cycle
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {cycle === "annual" ? "Annual (-20%)" : "Monthly"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                SSLCommerz Currency
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border/80 bg-muted/35 p-1">
                {(["BDT", "USD"] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => onChangeCurrency(curr)}
                    className={cn(
                      "rounded-lg px-3 py-2 text-xs font-semibold transition-all",
                      currency === curr
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {curr === "BDT" ? "BDT (৳)" : "USD ($)"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Exact Payable Summary */}
          <div className="rounded-2xl border border-primary/25 bg-primary/[0.05] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="mb-0 text-xs font-semibold text-foreground">
                  {isAnnual ? "Annual Pass (365 Days)" : "Monthly Pass (30 Days)"}
                </p>
                <p className="mb-0 mt-0.5 text-[11px] text-muted-foreground">
                  {isAnnual
                    ? `Effective ${formatMoney(currency, rates.annualMonthlyEq)}/mo · Save ${formatMoney(currency, rates.annualSavings)} vs monthly`
                    : "Single 30-day access charge via SSLCommerz"}
                </p>
              </div>
              <div className="text-right">
                <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Due Today
                </p>
                <p className="mb-0 text-2xl font-bold text-primary tabular-nums">
                  {formatMoney(currency, payableAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* Required SSLCommerz Customer Details */}
          <div className="space-y-3">
            <p className="mb-0 text-xs font-bold text-foreground">
              Customer Billing Details (for SSLCommerz Gateway)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Full Name *
                </label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="h-10 rounded-xl bg-background text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Email Address *
                </label>
                <Input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 rounded-xl bg-background text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Phone Number *
                </label>
                <Input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+880 1XXX-XXXXXX"
                  className="h-10 rounded-xl bg-background text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  City
                </label>
                <Input
                  value={customerCity}
                  onChange={(e) => setCustomerCity(e.target.value)}
                  placeholder="Dhaka"
                  className="h-10 rounded-xl bg-background text-xs"
                />
              </div>
            </div>
          </div>

          {/* Supported SSLCommerz Payment Channels */}
          <div className="rounded-2xl border border-border/75 bg-muted/25 p-4">
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5 text-primary" />
              <span>Supported SSLCommerz Channels</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sslChannels.map((channel) => (
                <span
                  key={channel}
                  className="rounded-lg border border-border/70 bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground"
                >
                  {channel}
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 border-t border-border/60 pt-4">
            {!isAuthenticated ? (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:flex-row">
                <p className="mb-0 text-xs font-medium text-foreground">
                  Sign in first so your subscription activates directly on your account.
                </p>
                <Button asChild size="sm" className="h-9 shrink-0 rounded-xl px-4 text-xs">
                  <Link href="/login">
                    Sign In to Subscribe
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Lock className="h-3.5 w-3.5 text-primary" />
                  <span>Redirects to SSLCommerz hosted checkout once API is wired</span>
                </div>

                <Button
                  type="submit"
                  className="h-11 rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90"
                >
                  Pay {formatMoney(currency, payableAmount)} via SSLCommerz
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Need help testing or integrating? <CheckCircle2 className="inline h-3 w-3 text-emerald-500" /> Sandbox &amp; Live store credentials plug cleanly into the backend billing module.
              </span>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
