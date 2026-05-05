'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle, Loader2, Calendar, Clock, Video } from 'lucide-react';

type FormData = {
  name: string;
  email: string;
  skillLevel: string;
  sessionType: string;
  details: string;
};

const services = [
  { icon: Video, title: 'AI Swing Analysis', desc: '60-min deep dive using AI tools', price: '$60' },
  { icon: Calendar, title: 'Weekly Coaching', desc: 'Monthly 4-session package', price: '$200/mo' },
  { icon: Clock, title: 'Quick Review', desc: '30-min focused session', price: '$35' },
];

export default function BookPage() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>();

  const onSubmit = async (data: FormData) => {
    setStatus('loading');
    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setStatus('success');
        reset();
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <>
      {/* Header */}
      <section className="grass-gradient pt-32 pb-20 px-4 sm:px-8 lg:px-16">
        <div className="container-max">
          <span className="tag bg-green-400/20 text-green-400 border-0 mb-6">Coaching</span>
          <h1 className="font-display text-5xl lg:text-6xl font-bold text-cream leading-tight mb-6">
            Book a Session
          </h1>
          <p className="text-cream/70 text-xl max-w-xl leading-relaxed">
            Work 1-on-1 with Aneesh for personalized golf swing coaching powered by AI analysis.
          </p>
        </div>
      </section>

      {/* Services */}
      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="text-center mb-14">
            <span className="tag mb-4">Services</span>
            <h2 className="font-display text-3xl font-bold text-fairway">Choose your session</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {services.map(({ icon: Icon, title, desc, price }) => (
              <div key={title} className="card text-center group hover:border-green-400">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-fairway transition-colors">
                  <Icon size={20} className="text-fairway-light group-hover:text-cream transition-colors" />
                </div>
                <h3 className="font-semibold text-fairway mb-1">{title}</h3>
                <p className="text-fairway/50 text-sm mb-3">{desc}</p>
                <span className="font-display text-2xl font-bold text-fairway-light">{price}</span>
              </div>
            ))}
          </div>

          {/* Booking Form */}
          <div className="max-w-2xl mx-auto">
            <div className="card p-8 sm:p-10">
              <h2 className="font-display text-2xl font-bold text-fairway mb-2">Request a Session</h2>
              <p className="text-fairway/50 text-sm mb-8">Fill in the form and Aneesh will get back to you within 24 hours.</p>

              {status === 'success' ? (
                <div className="text-center py-10">
                  <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
                  <h3 className="font-display text-2xl font-bold text-fairway mb-2">You're booked in!</h3>
                  <p className="text-fairway/60 text-sm">Aneesh will reach out to confirm your session details shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="form-label">Full Name *</label>
                      <input
                        {...register('name', { required: 'Name is required' })}
                        placeholder="Your name"
                        className="form-input"
                      />
                      {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                    </div>
                    <div>
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })}
                        placeholder="your@email.com"
                        className="form-input"
                      />
                      {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="form-label">Skill Level *</label>
                    <select {...register('skillLevel', { required: true })} className="form-input">
                      <option value="">Select your level</option>
                      <option value="beginner">Beginner (0–5 handicap experience)</option>
                      <option value="intermediate">Intermediate (some coaching experience)</option>
                      <option value="advanced">Advanced (single-digit handicap)</option>
                    </select>
                    {errors.skillLevel && <p className="text-red-500 text-xs mt-1">Please select your skill level</p>}
                  </div>

                  <div>
                    <label className="form-label">Session Type *</label>
                    <select {...register('sessionType', { required: true })} className="form-input">
                      <option value="">Select a session</option>
                      <option value="ai-analysis">AI Swing Analysis ($60)</option>
                      <option value="quick-review">Quick Review ($35)</option>
                      <option value="weekly">Weekly Coaching ($200/mo)</option>
                    </select>
                    {errors.sessionType && <p className="text-red-500 text-xs mt-1">Please select a session type</p>}
                  </div>

                  <div>
                    <label className="form-label">What would you like to work on?</label>
                    <textarea
                      {...register('details')}
                      rows={4}
                      placeholder="Describe your swing issues, goals, or anything you'd like to focus on..."
                      className="form-input resize-none"
                    />
                  </div>

                  {status === 'error' && (
                    <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-3">
                      Something went wrong. Please try again or email directly.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="btn-primary w-full justify-center py-4 disabled:opacity-60"
                  >
                    {status === 'loading' ? (
                      <><Loader2 size={18} className="animate-spin" /> Sending...</>
                    ) : (
                      'Request Session'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
