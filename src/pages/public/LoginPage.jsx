import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import Logo from '../../components/ui/Logo';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { EASE_OUT, PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardHomeByRole } from '../../components/auth/ProtectedRoute';

const AUTH_PHOTO =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80';

export default function LoginPage() {
  const { signIn, resetPassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn({ email: email.trim(), password });
      toast.success('Signed in successfully');
      const roleHome = getDashboardHomeByRole(result.profile?.role);
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : roleHome, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Invalid email or password.';
      setErrorMsg(msg);
      toast.error(msg, 'Authentication Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg('Please enter the email associated with your account.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setResetSent(true);
      toast.success('Password reset link sent to your email.');
    } catch (err) {
      const msg = err?.message || 'Unable to send reset email right now.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="foodloop-card overflow-hidden grid lg:grid-cols-12 min-h-[600px]">
          {/* Left Visual Panel */}
          <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-[#105C40] p-8 text-white">
            <img
              src={AUTH_PHOTO}
              alt="Fresh meals prepared for sharing"
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#105C40] via-[#105C40]/75 to-[#105C40]/55" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-[#F2A65A]" />
                Trusted Food Rescue Network
              </div>
            </div>

            <div className="relative z-10 space-y-4">
              <h2 className="text-3xl font-extrabold leading-tight">
                Good food belongs on plates, not in landfills.
              </h2>
              <p className="text-sm text-[#E8F5EC]/90 leading-relaxed">
                Sign in to publish surplus meals, coordinate volunteer pickups, or manage verified
                community food deliveries.
              </p>
              <div className="pt-2 space-y-2 text-xs text-[#E8F5EC]">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#F2A65A]" />
                  Real-time request &amp; pickup alerts
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#F2A65A]" />
                  QR-verified collection handoffs
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-10 lg:p-12 bg-white">
            <div className="mx-auto w-full max-w-md">
              <Logo />

              <AnimatePresence mode="wait">
                {mode === 'login' ? (
                  <motion.div
                    key="login-mode"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="mt-6"
                  >
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#182B22]">
                      Welcome Back
                    </h1>
                    <p className="mt-1.5 text-sm text-[#718078]">
                      Sign in to access your Donor, Receiver, Volunteer, or Admin workspace.
                    </p>

                    {errorMsg && (
                      <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                        {errorMsg}
                      </div>
                    )}

                    <form onSubmit={handleLogin} className="mt-6 space-y-4">
                      <Input
                        label="Email Address"
                        type="email"
                        icon={Mail}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@organization.org"
                        required
                      />

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-[#182B22]">Password</label>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg('');
                              setResetSent(false);
                              setMode('forgot');
                            }}
                            className="text-xs font-semibold text-[#16865B] hover:text-[#105C40] cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <Input
                          type="password"
                          icon={Lock}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          required
                        />
                      </div>

                      <Button
                        type="submit"
                        loading={submitting}
                        icon={LogIn}
                        className="w-full py-3"
                      >
                        {submitting ? 'Signing In...' : 'Sign In'}
                      </Button>
                    </form>

                    <p className="mt-6 text-center text-xs text-[#718078]">
                      New to FoodLoop?{' '}
                      <Link
                        to="/register"
                        className="font-semibold text-[#16865B] hover:text-[#105C40]"
                      >
                        Create an account
                      </Link>
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="forgot-mode"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="mt-6"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setMode('login');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#718078] hover:text-[#16865B] mb-4 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Sign In
                    </button>

                    <h1 className="text-2xl font-extrabold text-[#182B22]">Reset Your Password</h1>
                    <p className="mt-1.5 text-sm text-[#718078]">
                      Enter your account email and we will send a secure reset link.
                    </p>

                    {errorMsg && (
                      <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                        {errorMsg}
                      </div>
                    )}

                    {resetSent ? (
                      <div className="mt-6 rounded-2xl border border-[#16865B]/25 bg-[#E8F5EC] p-5 text-xs text-[#105C40] space-y-2">
                        <p className="font-bold text-sm">Check your inbox</p>
                        <p>
                          If an account exists for <strong>{email}</strong>, a password reset link
                          has been sent.
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
                        <Input
                          label="Email Address"
                          type="email"
                          icon={Mail}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@organization.org"
                          required
                        />
                        <Button
                          type="submit"
                          loading={submitting}
                          icon={KeyRound}
                          className="w-full py-3"
                        >
                          {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
                        </Button>
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
