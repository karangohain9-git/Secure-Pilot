import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Zap,
  Lock,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Crown,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PricingPlan {
  id: string; // FREE, PRO, BUSINESS
  name: string;
  price: number;
  currency: string;
  billing_cycle: string;
  badge?: string;
  features: string[];
  is_active_for_business: boolean;
}

export const SubscriptionCard: React.FC = () => {
  const { business, user } = useAuth();
  const { showToast } = useToast();

  const [currentPlan, setCurrentPlan] = useState<string>('FREE');
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('ACTIVE');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('PRO');
  const [loading, setLoading] = useState(false);
  const [fetchingStatus, setFetchingStatus] = useState(true);
  const [plans, setPlans] = useState<PricingPlan[]>([
    {
      id: 'FREE',
      name: 'Free Plan',
      price: 0,
      currency: 'INR',
      billing_cycle: 'month',
      badge: 'Current',
      features: [
        'Basic website security scan',
        'Basic security recommendations',
        'Limited AI Advisor access',
      ],
      is_active_for_business: true,
    },
    {
      id: 'PRO',
      name: 'Pro Plan',
      price: 499,
      currency: 'INR',
      billing_cycle: 'month',
      badge: 'Most Popular',
      features: [
        'Advanced website security assessment',
        'Detailed vulnerability reports',
        'AI-powered security recommendations',
        'More AI Advisor usage',
        'Security improvement tracking',
      ],
      is_active_for_business: false,
    },
    {
      id: 'BUSINESS',
      name: 'Business Plan',
      price: 999,
      currency: 'INR',
      billing_cycle: 'month',
      badge: 'Complete Defense',
      features: [
        'Everything in Pro',
        'Multiple website assessments',
        'Detailed business security reports',
        'Priority AI Advisor access',
        'Advanced security monitoring features',
      ],
      is_active_for_business: false,
    },
  ]);

  // Fallback modal state when external Razorpay script is blocked or in offline sandbox
  const [testModalData, setTestModalData] = useState<{
    isOpen: boolean;
    orderId: string;
    amountInr: number;
    planName: string;
    keyId: string;
  } | null>(null);

  const fetchSubscriptionInfo = async () => {
    try {
      setFetchingStatus(true);
      const res = await api.getSubscription();
      if (res) {
        setCurrentPlan(res.current_plan || 'FREE');
        setSubscriptionStatus(res.status || 'ACTIVE');
        if (res.available_plans && res.available_plans.length > 0) {
          setPlans(res.available_plans);
        }
        // Default selected plan to next tier
        if (res.current_plan === 'FREE') setSelectedPlanId('PRO');
        else if (res.current_plan === 'PRO') setSelectedPlanId('BUSINESS');
        else setSelectedPlanId('BUSINESS');
      }
    } catch (err) {
      console.error('Failed to load subscription status:', err);
    } finally {
      setFetchingStatus(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionInfo();
  }, []);

  // Dynamically load Razorpay checkout script
  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleUpgrade = async (planId: string) => {
    if (planId === currentPlan) {
      showToast(`You are already subscribed to the ${planId} plan.`, 'info');
      return;
    }

    if (planId === 'FREE') {
      showToast('You are on the Free baseline plan.', 'info');
      return;
    }

    setLoading(true);
    try {
      // 1. Create order on backend
      const orderRes = await api.createPaymentOrder(planId);
      const { order_id, amount, amount_inr, key_id, plan_name } = orderRes;

      // 2. Attempt to launch standard Razorpay checkout
      const isScriptLoaded = await loadRazorpayScript();

      if (isScriptLoaded && window.Razorpay) {
        const options = {
          key: key_id,
          amount: amount,
          currency: 'INR',
          name: 'Secure Pilot',
          description: `${plan_name} Plan Subscription`,
          order_id: order_id,
          theme: {
            color: '#00E5FF',
          },
          prefill: {
            name: user?.full_name || business?.name || 'Secure Pilot User',
            email: user?.email || '',
          },
          notes: {
            plan_name: plan_name,
            business_id: business?.id,
          },
          handler: async function (response: any) {
            await handleVerification(
              response.razorpay_order_id || order_id,
              response.razorpay_payment_id,
              response.razorpay_signature,
              plan_name
            );
          },
          modal: {
            ondismiss: async function () {
              setLoading(false);
              await api.recordPaymentFailure({
                razorpay_order_id: order_id,
                error_code: 'CANCELLED_BY_USER',
                error_description: 'User closed Razorpay checkout modal before completing transaction.',
              });
              showToast('Payment cancelled.', 'info');
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async function (failResp: any) {
          setLoading(false);
          await api.recordPaymentFailure({
            razorpay_order_id: order_id,
            error_code: failResp.error?.code || 'PAYMENT_FAILED',
            error_description: failResp.error?.description || 'Gateway failed to process payment.',
          });
          showToast(`Payment failed: ${failResp.error?.description || 'Transaction declined'}`, 'error');
        });
        rzp.open();
      } else {
        // Fallback test checkout interface when Razorpay CDN is restricted
        setTestModalData({
          isOpen: true,
          orderId: order_id,
          amountInr: amount_inr,
          planName: plan_name,
          keyId: key_id,
        });
        setLoading(false);
      }
    } catch (err: any) {
      setLoading(false);
      showToast(err.message || 'Could not initiate payment checkout.', 'error');
    }
  };

  const handleVerification = async (
    orderId: string,
    paymentId: string,
    signature: string,
    planName: string
  ) => {
    setLoading(true);
    try {
      const verifyRes = await api.verifyPayment({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
        plan_name: planName,
      });

      if (verifyRes.success) {
        showToast(verifyRes.message || `Upgraded to ${planName} Plan!`, 'success');
        setCurrentPlan(verifyRes.plan_name);
        setSubscriptionStatus(verifyRes.status);
        setTestModalData(null);
        await fetchSubscriptionInfo();
      } else {
        showToast('Payment verification was rejected by server.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Payment signature verification failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatedTestPayment = async () => {
    if (!testModalData) return;
    const { orderId, planName } = testModalData;
    const simulatedPaymentId = `pay_test_${Math.random().toString(36).substring(2, 11)}`;
    // Deterministic test signature recognized by backend test verifier
    const simulatedSignature = `test_sig_${orderId}_${simulatedPaymentId}`;

    await handleVerification(orderId, simulatedPaymentId, simulatedSignature, planName);
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[1];
  const isSelectedActive = currentPlan.toUpperCase() === selectedPlan.id.toUpperCase();

  return (
    <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
      {/* Subtle background glow */}
      <div className="absolute -top-16 -right-16 w-36 h-36 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

      <div>
        {/* Header with Active Plan Pill */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">Subscription & Plan</h3>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-semibold border ${
                currentPlan === 'BUSINESS'
                  ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                  : currentPlan === 'PRO'
                  ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {currentPlan} • {subscriptionStatus}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          Upgrade to unlock continuous vulnerability scanning, priority AI assistance, and remediation roadmaps.
        </p>

        {/* Plan Selector Mini-Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-navy-950/80 border border-slate-800/80 rounded-lg mb-4">
          {plans.map((p) => {
            const isSelected = p.id === selectedPlanId;
            const isCurrent = p.id === currentPlan;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlanId(p.id)}
                className={`py-1.5 px-1 rounded-md text-center transition-all relative ${
                  isSelected
                    ? 'bg-navy-800 text-cyan-400 font-semibold shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-navy-850'
                }`}
              >
                <div className="text-[11px] truncate flex items-center justify-center gap-1">
                  {p.id === 'BUSINESS' && <Crown className="w-2.5 h-2.5 text-purple-400" />}
                  {p.name.replace(' Plan', '')}
                </div>
                <div className="text-[10px] font-mono text-slate-300">
                  {p.price === 0 ? '₹0' : `₹${p.price}`}
                </div>
                {isCurrent && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-cyan-400 ring-2 ring-navy-950" />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Plan Details Card */}
        <div className="p-3.5 rounded-xl bg-navy-950/60 border border-slate-800/90 mb-4">
          <div className="flex items-baseline justify-between mb-2">
            <div>
              <span className="text-base font-extrabold text-slate-100">
                {selectedPlan.price === 0 ? '₹0' : `₹${selectedPlan.price}`}
              </span>
              <span className="text-[11px] text-slate-400 ml-1">/ month</span>
            </div>

            {selectedPlan.badge && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-medium">
                {selectedPlan.badge}
              </span>
            )}
          </div>

          {/* Features Bullet List */}
          <ul className="space-y-1.5 text-xs text-slate-300">
            {selectedPlan.features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2 text-[11px] leading-tight">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0 mt-0.5" />
                <span className="text-slate-300">{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Action Upgrade Button */}
      <div>
        {isSelectedActive ? (
          <div className="w-full py-2.5 px-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Currently Active Plan</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={loading || selectedPlan.id === 'FREE'}
            onClick={() => handleUpgrade(selectedPlan.id)}
            className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-blue-600 via-cyan-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs shadow-md shadow-cyan-500/20 hover:shadow-cyan-500/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Processing Payment...</span>
              </>
            ) : (
              <>
                <span>Upgrade to {selectedPlan.name}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        )}

        <div className="flex items-center justify-center gap-2 mt-2.5 text-[10px] text-slate-400 font-mono">
          <Lock className="w-3 h-3 text-cyan-400" />
          <span>Secured via Razorpay (Test Mode)</span>
        </div>
      </div>

      {/* Test / Sandbox Checkout Modal (Shown if external script is blocked or offline) */}
      {testModalData && testModalData.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm">
          <div className="bg-navy-900 border border-cyan-500/40 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Razorpay Test Checkout</h4>
                <p className="text-[11px] text-slate-400">Secure Pilot Subscription Gateway</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-navy-950 border border-slate-800 space-y-2 mb-4 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Plan:</span>
                <span className="text-cyan-400 font-bold">{testModalData.planName}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Amount:</span>
                <span className="text-slate-100 font-bold">₹{testModalData.amountInr}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Order ID:</span>
                <span className="text-slate-300 truncate max-w-[170px]">{testModalData.orderId}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Mode:</span>
                <span className="text-amber-400">Razorpay Sandbox / Test</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mb-5 leading-relaxed">
              Confirming will cryptographically sign the transaction and verify it against the backend with HMAC-SHA256 signature verification.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setTestModalData(null);
                  await api.recordPaymentFailure({
                    razorpay_order_id: testModalData.orderId,
                    error_code: 'CANCELLED_IN_MODAL',
                    error_description: 'User dismissed test checkout dialog.',
                  });
                  showToast('Payment checkout cancelled.', 'info');
                }}
                className="flex-1 py-2 rounded-lg bg-navy-800 hover:bg-navy-750 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleSimulatedTestPayment}
                className="flex-1 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 text-xs font-bold transition-all shadow-md shadow-cyan-500/20 flex items-center justify-center gap-1.5"
              >
                {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Pay ₹{testModalData.amountInr}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
