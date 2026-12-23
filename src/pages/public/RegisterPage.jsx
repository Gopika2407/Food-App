import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Phone,
  Truck,
  User,
  UserPlus,
  Utensils,
} from 'lucide-react';
import Logo from '../../components/ui/Logo';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardHomeByRole } from '../../components/auth/ProtectedRoute';

const REGISTER_PHOTO =
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80';

const ALLOWED_SIGNUP_ROLES = [
  {
    value: 'donor',
    label: 'Food Donor',
    icon: Utensils,
    hint: 'Share surplus meals from kitchens, events, or homes.',
  },
  {
    value: 'receiver',
    label: 'Food Receiver / NGO',
    icon: HeartHandshake,
    hint: 'Discover & request nearby surplus food.',
  },
  {
    value: 'volunteer',
    label: 'Pickup Volunteer',
    icon: Truck,
    hint: 'Deliver verified food pickups in your neighborhood.',
  },
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = ['donor', 'receiver', 'volunteer'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'donor';

  const { signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: initialRole,
    fullName: '',
    organizationName: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [emailConfirmationNotice, setEmailConfirmationNotice] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (form.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUp({
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        role: form.role,
        organizationName: form.organizationName.trim(),
        address: form.address.trim(),
      });

      if (data.session) {
        toast.success('Welcome to FoodLoop! Your account is ready.');
        navigate(getDashboardHomeByRole(form.role), { replace: true });
      } else {
        setEmailConfirmationNotice(true);
        toast.success('Registration successful! Check your email to confirm your account.');
      }
    } catch (err) {
      const msg = err?.message || 'Registration failed. Please check your details.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (emailConfirmationNotice) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="foodloop-card p-8 text-center space-y-4">
            <div className="flex justify-center">
              <Logo />
            </div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5EC] text-[#16865B]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-[#182B22]">Confirm Your Email</h1>
            <p className="text-sm text-[#718078] leading-relaxed">
              We sent a confirmation link to <strong className="text-[#182B22]">{form.email}</strong>.
              Click the link in your inbox to activate your account, then sign in.
            </p>
            <Link
              to="/login"
              className="inline-block rounded-xl bg-[#16865B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40]"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="foodloop-card overflow-hidden grid lg:grid-cols-12">
          {/* Left Visual Panel */}
          <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-[#105C40] p-8 text-white">
            <img
              src={REGISTER_PHOTO}
              alt="Fresh food dishes ready to be shared"
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#105C40] via-[#105C40]/80 to-[#105C40]/55" />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                Join the Movement
              </span>
            </div>

            <div className="relative z-10 space-y-4">
              <h2 className="text-3xl font-extrabold leading-tight">
                Share more. Waste less. Feed hope together.
              </h2>
              <p className="text-sm text-[#E8F5EC]/90 leading-relaxed">
                Whether you represent a restaurant, community kitchen, NGO, or volunteer driver,
                your account gives you instant access to real-time food sharing.
              </p>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-[#E8F5EC] backdrop-blur-xs space-y-1">
                <p className="font-bold text-white">Role-Based Workspaces</p>
                <p>
                  Choose your role on the right. Every workspace is tailored to your workflow with
                  strict database privacy.
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10 bg-white">
            <div className="max-w-xl mx-auto">
              <Logo />
              <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
                Create Your FoodLoop Account
              </h1>
              <p className="mt-1 text-sm text-[#718078]">
                Select your role and complete your profile details.
              </p>

              {errorMsg && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Role Selection */}
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#182B22]">
                    Select Role
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {ALLOWED_SIGNUP_ROLES.map((r) => {
                      const selected = form.role === r.value;
                      const Icon = r.icon;
                      return (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, role: r.value }))}
                          className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-[#16865B] bg-[#E8F5EC]/65 ring-2 ring-[#16865B]/20'
                              : 'border-[#E4EAE5] bg-[#F7F9F6] hover:border-[#16865B]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <Icon
                              className={`h-4 w-4 ${
                                selected ? 'text-[#16865B]' : 'text-[#718078]'
                              }`}
                            />
                            {selected && (
                              <span className="h-2 w-2 rounded-full bg-[#16865B]" />
                            )}
                          </div>
                          <p className="mt-2 text-xs font-bold text-[#182B22]">{r.label}</p>
                          <p className="mt-1 text-[11px] text-[#718078] leading-snug">{r.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name *"
                    type="text"
                    icon={User}
                    value={form.fullName}
                    onChange={handleChange('fullName')}
                    required
                    placeholder="Alex Rivera"
                  />
                  <Input
                    label="Organization / Kitchen (Optional)"
                    type="text"
                    icon={Building2}
                    value={form.organizationName}
                    onChange={handleChange('organizationName')}
                    placeholder="GreenBite / Hope NGO"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Email *"
                    type="email"
                    icon={Mail}
                    value={form.email}
                    onChange={handleChange('email')}
                    required
                    placeholder="name@example.com"
                  />
                  <Input
                    label="Phone"
                    type="tel"
                    icon={Phone}
                    value={form.phone}
                    onChange={handleChange('phone')}
                    placeholder="+1 555 234 5678"
                  />
                </div>

                <Input
                  label="Address"
                  type="text"
                  icon={MapPin}
                  value={form.address}
                  onChange={handleChange('address')}
                  placeholder="Street, Neighborhood, City"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Password *"
                    type="password"
                    icon={Lock}
                    value={form.password}
                    onChange={handleChange('password')}
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                  />
                  <Input
                    label="Confirm Password *"
                    type="password"
                    icon={Lock}
                    value={form.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                    required
                    placeholder="Repeat password"
                  />
                </div>

                <Button
                  type="submit"
                  loading={submitting}
                  icon={UserPlus}
                  className="w-full py-3"
                >
                  {submitting ? 'Creating Account...' : 'Create Account'}
                </Button>
              </form>

              <p className="mt-5 text-center text-xs text-[#718078]">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-[#16865B] hover:text-[#105C40]">
                  Sign in here
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
