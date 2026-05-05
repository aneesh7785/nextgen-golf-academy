import Link from 'next/link';
import { ArrowRight, Brain, Target, TrendingUp, Award, ChevronDown } from 'lucide-react';

export default function HomePage() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="relative min-h-screen grass-gradient flex items-center overflow-hidden">
        {/* Background decorative circles */}
        <div className="absolute top-1/4 right-10 w-64 h-64 rounded-full bg-green-400/10 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 left-10 w-48 h-48 rounded-full bg-gold/10 blur-2xl animate-pulse-slow animate-delay-300" />

        {/* Golf ball decorative */}
        <div className="absolute top-1/3 right-16 w-24 h-24 rounded-full border-2 border-cream/10 animate-float hidden lg:block" />
        <div className="absolute bottom-1/3 right-32 w-10 h-10 rounded-full border border-green-400/30 animate-float animate-delay-300 hidden lg:block" />

        <div className="container-max section-pad w-full">
          <div className="max-w-3xl">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-cream/10 backdrop-blur-sm border border-cream/20 rounded-full px-4 py-2 mb-8 animate-fade-up">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-cream/80 text-sm font-medium">AI Researcher & Golf Coach</span>
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold text-cream leading-[1.05] mb-6 animate-fade-up animate-delay-100">
              Where AI Meets
              <br />
              <span className="text-green-400">the Perfect Swing</span>
            </h1>

            <p className="text-cream/70 text-lg sm:text-xl leading-relaxed mb-10 max-w-xl animate-fade-up animate-delay-200">
              Hi, I'm <strong className="text-cream">Aneesh Dwarsala</strong> — I built an AI system that analyzes your golf swing in real-time using computer vision. Combining my passion for the game with machine learning.
            </p>

            <div className="flex flex-wrap gap-4 animate-fade-up animate-delay-300">
              <Link href="/try-app" className="btn-gold">
                Try the AI App <ArrowRight size={16} />
              </Link>
              <Link href="/project" className="inline-flex items-center gap-2 border-2 border-cream/30 text-cream px-6 py-3 rounded-full font-semibold text-sm tracking-wide transition-all duration-300 hover:border-cream hover:bg-cream/10">
                See the Project <ArrowRight size={16} />
              </Link>
            </div>

            {/* Stats */}
            <div className="flex gap-8 mt-16 pt-8 border-t border-cream/10 animate-fade-up animate-delay-400">
              {[
                ['95%', 'Pose Accuracy'],
                ['3+', 'AI Models'],
                ['Real-time', 'Analysis'],
              ].map(([val, label]) => (
                <div key={label}>
                  <div className="font-display text-2xl font-bold text-green-400">{val}</div>
                  <div className="text-cream/50 text-xs mt-1">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-cream/40 animate-bounce">
          <ChevronDown size={24} />
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Text */}
            <div>
              <span className="tag mb-4">About Me</span>
              <h2 className="font-display text-4xl lg:text-5xl font-bold text-fairway leading-tight mb-6">
                Passionate about <span className="text-fairway-light">both code</span> and courses
              </h2>
              <p className="text-fairway/70 leading-relaxed mb-4">
                I'm Aneesh Dwarsala, an AI researcher with a deep love for golf. I've spent years on the course understanding the mechanics of a great swing — and years in the lab building machine learning systems.
              </p>
              <p className="text-fairway/70 leading-relaxed mb-8">
                My Golf Swing AI project brings both worlds together: a computer vision pipeline that gives amateur golfers the kind of biomechanical feedback only professionals used to get.
              </p>
              <Link href="/project" className="btn-primary">
                Read my story <ArrowRight size={16} />
              </Link>
            </div>

            {/* Visual card */}
            <div className="relative">
              <div className="grass-gradient rounded-3xl p-8 text-cream relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-green-400/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
                <div className="relative">
                  <div className="w-20 h-20 rounded-full bg-green-400/20 border-2 border-green-400/40 flex items-center justify-center mb-6">
                    <span className="font-display font-bold text-3xl text-green-400">AD</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-cream mb-2">Aneesh Dwarsala</h3>
                  <p className="text-cream/60 text-sm mb-6">AI Researcher · Golf Enthusiast · Coach</p>
                  <div className="space-y-3">
                    {['Computer Vision & Pose Estimation', 'Machine Learning & Deep Learning', 'Golf Biomechanics & Coaching'].map(skill => (
                      <div key={skill} className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                        <span className="text-cream/70 text-sm">{skill}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PASSIONS ── */}
      <section className="section-pad bg-white">
        <div className="container-max">
          <div className="text-center mb-14">
            <span className="tag mb-4">Passions</span>
            <h2 className="font-display text-4xl font-bold text-fairway">What drives me</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Brain, title: 'Artificial Intelligence', desc: 'Building systems that see, understand, and make decisions.' },
              { icon: Target, title: 'Golf Precision', desc: 'Every millimeter of swing mechanics matters. I study both.' },
              { icon: TrendingUp, title: 'Performance Science', desc: 'Using data to push athletic performance further.' },
              { icon: Award, title: 'Coaching & Teaching', desc: 'Sharing insights to help others improve faster.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card text-center group">
                <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center mx-auto mb-4 group-hover:bg-fairway group-hover:text-cream transition-all duration-300">
                  <Icon size={24} className="text-fairway-light group-hover:text-cream transition-colors" />
                </div>
                <h3 className="font-semibold text-fairway mb-2">{title}</h3>
                <p className="text-fairway/60 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED PROJECT ── */}
      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="grass-gradient rounded-3xl overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* Content */}
              <div className="p-10 lg:p-14 flex flex-col justify-center">
                <span className="tag bg-green-400/20 text-green-400 border-0 mb-6">Featured Project</span>
                <h2 className="font-display text-4xl font-bold text-cream leading-tight mb-4">
                  Golf Swing AI
                </h2>
                <p className="text-cream/70 leading-relaxed mb-8">
                  A real-time computer vision system that analyzes golf swings using MediaPipe pose estimation and custom ML models to deliver actionable biomechanical feedback.
                </p>
                <div className="flex flex-wrap gap-2 mb-8">
                  {['MediaPipe', 'TensorFlow', 'OpenCV', 'Python', 'Streamlit'].map(tech => (
                    <span key={tech} className="bg-cream/10 text-cream/70 border border-cream/20 text-xs px-3 py-1 rounded-full">{tech}</span>
                  ))}
                </div>
                <div className="flex gap-4">
                  <Link href="/project" className="btn-gold">
                    Learn More <ArrowRight size={16} />
                  </Link>
                  <Link href="/try-app" className="inline-flex items-center gap-2 border-2 border-cream/30 text-cream px-6 py-3 rounded-full font-semibold text-sm hover:border-cream hover:bg-cream/10 transition-all">
                    Try It Live
                  </Link>
                </div>
              </div>

              {/* Visual */}
              <div className="p-10 lg:p-14 flex items-center justify-center">
                <div className="relative w-full max-w-xs">
                  <div className="aspect-square rounded-2xl bg-cream/5 border border-cream/10 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-7xl mb-4">⛳</div>
                      <div className="text-cream/60 text-sm">AI Swing Analysis</div>
                      <div className="mt-4 space-y-2">
                        {['Pose Detection', 'Angle Analysis', 'Feedback Generation'].map((f, i) => (
                          <div key={f} className="flex items-center gap-2 text-xs text-cream/50">
                            <div className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                            {f}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="section-pad bg-white text-center">
        <div className="container-max max-w-2xl">
          <span className="tag mb-4">Get Started</span>
          <h2 className="font-display text-4xl font-bold text-fairway mb-4">
            Ready to transform your swing?
          </h2>
          <p className="text-fairway/60 mb-8 leading-relaxed">
            Book a 1-on-1 coaching session and get personalized AI-powered analysis of your golf swing.
          </p>
          <Link href="/book" className="btn-primary text-base px-8 py-4">
            Book a Session <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
