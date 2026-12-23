import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { submitContactMessage } from '../../services/foodService';
import { useToast } from '../../context/ToastContext';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.message.trim().length < 10) {
      toast.error('Please write a message of at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      toast.success('Message sent! Our team will respond shortly.');
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message || 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <span className="inline-block rounded-full border border-[#16865B]/20 bg-[#E8F5EC] px-3 py-1 text-xs font-semibold text-[#105C40]">
                Contact FoodLoop
              </span>
              <h1 className="mt-3 text-3xl font-extrabold text-[#182B22]">Get in Touch</h1>
              <p className="mt-2 text-sm text-[#718078] leading-relaxed">
                Questions about onboarding your restaurant, verifying your NGO, or reporting a safety
                concern? Reach out directly.
              </p>
            </div>

            <div className="foodloop-card p-5 space-y-4 text-sm text-[#718078]">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-[#16865B] shrink-0" />
                <div>
                  <p className="font-semibold text-[#182B22]">Email</p>
                  <p>support@foodloop.org</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-[#16865B] shrink-0" />
                <div>
                  <p className="font-semibold text-[#182B22]">Helpline</p>
                  <p>+1 (800) 555-FOOD</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#16865B] shrink-0" />
                <div>
                  <p className="font-semibold text-[#182B22]">Operations Center</p>
                  <p>Community Food Hub, Green Ave</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="foodloop-card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#182B22]">Send Us a Message</h2>
              {sent && (
                <div className="mt-4 rounded-xl border border-[#16865B]/25 bg-[#E8F5EC] px-4 py-3 text-xs font-medium text-[#105C40]">
                  Thank you for reaching out. Your message has been recorded in our support queue.
                </div>
              )}
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Name *"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your name"
                  />
                  <Input
                    label="Email *"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                  />
                </div>

                <Input
                  label="Subject *"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="NGO verification / Donor onboarding / Support"
                />

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="How can we help?"
                    className="foodloop-input p-3.5 text-sm"
                  />
                </div>

                <Button type="submit" loading={submitting} icon={Send}>
                  {submitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
