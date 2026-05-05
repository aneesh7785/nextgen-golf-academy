'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { CheckCircle, Loader2, Mail, Linkedin, Github } from 'lucide-react';

type FormData = {
  name: string;
  email: string;
  message: string;
};

export default function ContactPage() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>();

  const onSubmit = async (data: FormData) => {
    setStatus('loading');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) { setStatus('success'); reset(); }
      else setStatus('error');
    } catch {
      setStatus('error');
    }
  };

  return (
    <>
      <section className="grass-gradient pt-32 pb-20 px-4 sm:px-8 lg:px-16">
        <div className="container-max">
          <span className="tag bg-green-400/20 text-green-400 border-0 mb-6">Get in Touch</span>
          <h1 className="font-display text-5xl lg:text-6xl font-bold text-cream leading-tight mb-6">Contact</h1>
          <p className="text-cream/70 text-xl max-w-xl">Questions, collaborations, or just want to talk golf? I'd love to hear from you.</p>
        </div>
      </section>

      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Left: info */}
            <div>
              <h2 className="font-display text-3xl font-bold text-fairway mb-6">Let's connect</h2>
              <p className="text-fairway/70 leading-relaxed mb-10">
                Whether you're curious about the Golf Swing AI project, looking to collaborate, or interested in coaching — my inbox is open.
              </p>
              <div className="space-y-4">
                <a href="mailto:aneesh@example.com" className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-green-100 hover:border-green-400 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-fairway transition-colors">
                    <Mail size={18} className="text-fairway-light group-hover:text-cream transition-colors" />
                  </div>
                  <div>
                    <div className="text-xs text-fairway/50 font-medium">Email</div>
                    <div className="text-fairway font-semibold text-sm">aneesh@example.com</div>
                  </div>
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-green-100 hover:border-green-400 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-fairway transition-colors">
                    <Linkedin size={18} className="text-fairway-light group-hover:text-cream transition-colors" />
                  </div>
                  <div>
                    <div className="text-xs text-fairway/50 font-medium">LinkedIn</div>
                    <div className="text-fairway font-semibold text-sm">linkedin.com/in/aneesh</div>
                  </div>
                </a>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-green-100 hover:border-green-400 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center group-hover:bg-fairway transition-colors">
                    <Github size={18} className="text-fairway-light group-hover:text-cream transition-colors" />
                  </div>
                  <div>
                    <div className="text-xs text-fairway/50 font-medium">GitHub</div>
                    <div className="text-fairway font-semibold text-sm">github.com/aneesh</div>
                  </div>
                </a>
              </div>
            </div>

            {/* Right: form */}
            <div className="card p-8">
              <h3 className="font-display text-xl font-bold text-fairway mb-6">Send a message</h3>

              {status === 'success' ? (
                <div className="text-center py-10">
                  <CheckCircle size={40} className="text-green-500 mx-auto mb-4" />
                  <h4 className="font-semibold text-fairway mb-1">Message sent!</h4>
                  <p className="text-fairway/50 text-sm">I'll get back to you soon.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="form-label">Name *</label>
                    <input {...register('name', { required: 'Name required' })} placeholder="Your name" className="form-input" />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="form-label">Email *</label>
                    <input type="email" {...register('email', { required: 'Email required' })} placeholder="your@email.com" className="form-input" />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="form-label">Message *</label>
                    <textarea {...register('message', { required: 'Message required' })} rows={5} placeholder="What's on your mind?" className="form-input resize-none" />
                    {errors.message && <p className="text-red-500 text-xs mt-1">{errors.message.message}</p>}
                  </div>
                  {status === 'error' && <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-3">Something went wrong. Please try again.</p>}
                  <button type="submit" disabled={status === 'loading'} className="btn-primary w-full justify-center py-4 disabled:opacity-60">
                    {status === 'loading' ? <><Loader2 size={16} className="animate-spin" /> Sending...</> : 'Send Message'}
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
