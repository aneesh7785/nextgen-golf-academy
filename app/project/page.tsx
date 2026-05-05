import Link from 'next/link';
import { ArrowRight, CheckCircle, Code2, Eye, Zap, Users } from 'lucide-react';

export const metadata = {
  title: 'Golf Swing AI Project — Aneesh Dwarsala',
  description: 'Deep dive into the Golf Swing AI project: problem, solution, features, and tech stack.',
};

const features = [
  { icon: Eye, title: 'Real-time Pose Detection', desc: 'MediaPipe detects 33 body landmarks at 30+ FPS for live swing analysis.' },
  { icon: Zap, title: 'Instant Feedback', desc: 'Biomechanical scores and correction tips appear within milliseconds of each swing.' },
  { icon: Code2, title: 'Custom ML Models', desc: 'Fine-tuned classifiers identify swing phases: address, backswing, impact, follow-through.' },
  { icon: Users, title: 'Skill-Level Aware', desc: 'Adaptive feedback calibrated to beginner, intermediate, and advanced golfers.' },
];

const techStack = [
  { category: 'Vision & AI', items: ['MediaPipe', 'TensorFlow / Keras', 'OpenCV', 'NumPy', 'scikit-learn'] },
  { category: 'App Layer', items: ['Python 3.11', 'Streamlit', 'FastAPI (optional backend)'] },
  { category: 'Data & Analytics', items: ['Pandas', 'Matplotlib', 'Seaborn'] },
  { category: 'Deployment', items: ['Streamlit Cloud', 'Docker', 'GitHub Actions'] },
];

export default function ProjectPage() {
  return (
    <>
      {/* Header */}
      <section className="grass-gradient pt-32 pb-20 px-4 sm:px-8 lg:px-16">
        <div className="container-max">
          <span className="tag bg-green-400/20 text-green-400 border-0 mb-6">Project Deep Dive</span>
          <h1 className="font-display text-5xl lg:text-6xl font-bold text-cream leading-tight mb-6 max-w-3xl">
            Golf Swing AI
          </h1>
          <p className="text-cream/70 text-xl max-w-2xl leading-relaxed">
            A computer vision system that brings professional-grade biomechanical analysis to every golfer's pocket.
          </p>
        </div>
      </section>

      {/* Overview */}
      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2">
              <h2 className="font-display text-3xl font-bold text-fairway mb-4">Overview</h2>
              <p className="text-fairway/70 leading-relaxed mb-4">
                Golf Swing AI is a full-stack machine learning application that captures video of a golfer's swing and delivers real-time pose analysis and correction feedback. It bridges the gap between expensive professional coaching and the self-taught amateur golfer.
              </p>
              <p className="text-fairway/70 leading-relaxed">
                The system processes video frames through a MediaPipe pipeline to extract 3D skeleton coordinates, computes joint angles, classifies swing phase, and compares biomechanical signatures against a dataset of professional swings to generate prioritized correction recommendations.
              </p>
            </div>
            <div className="space-y-4">
              {[['Status', 'Live & deployed'], ['Tech', 'Python · MediaPipe · TF'], ['Interface', 'Streamlit Web App'], ['Type', 'Computer Vision / ML']].map(([k, v]) => (
                <div key={k} className="flex justify-between items-center py-3 border-b border-green-100">
                  <span className="text-fairway/50 text-sm font-medium">{k}</span>
                  <span className="text-fairway font-semibold text-sm">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="section-pad bg-white">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-red-50 rounded-3xl p-8 border border-red-100">
              <h2 className="font-display text-2xl font-bold text-fairway mb-4">The Problem</h2>
              <ul className="space-y-3">
                {[
                  'Professional swing coaching costs $100–$300 per session',
                  'Amateur golfers lack access to biomechanical feedback',
                  'Video review requires trained professionals to interpret',
                  'Generic tips don\'t address individual mechanics',
                ].map(p => (
                  <li key={p} className="flex items-start gap-3 text-fairway/70 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-green-50 rounded-3xl p-8 border border-green-100">
              <h2 className="font-display text-2xl font-bold text-fairway mb-4">The Solution</h2>
              <ul className="space-y-3">
                {[
                  'Free, instant AI analysis accessible from any device',
                  'Pose estimation extracts precise joint angles automatically',
                  'ML models compare against professional swing patterns',
                  'Personalized, prioritized corrections based on skill level',
                ].map(s => (
                  <li key={s} className="flex items-start gap-3 text-fairway/70 text-sm">
                    <CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section-pad bg-cream">
        <div className="container-max">
          <div className="text-center mb-14">
            <span className="tag mb-4">Features</span>
            <h2 className="font-display text-4xl font-bold text-fairway">What it does</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center mb-4">
                  <Icon size={22} className="text-fairway-light" />
                </div>
                <h3 className="font-semibold text-fairway mb-2 text-sm">{title}</h3>
                <p className="text-fairway/60 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="section-pad bg-white">
        <div className="container-max">
          <div className="text-center mb-14">
            <span className="tag mb-4">Tech Stack</span>
            <h2 className="font-display text-4xl font-bold text-fairway">Built with</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {techStack.map(({ category, items }) => (
              <div key={category} className="card">
                <h3 className="font-semibold text-fairway mb-4 text-sm uppercase tracking-wider">{category}</h3>
                <ul className="space-y-2">
                  {items.map(item => (
                    <li key={item} className="flex items-center gap-2 text-sm text-fairway/70">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Aneesh's Contribution */}
      <section className="section-pad bg-cream">
        <div className="container-max max-w-3xl text-center">
          <span className="tag mb-4">My Contribution</span>
          <h2 className="font-display text-4xl font-bold text-fairway mb-6">Built end-to-end by Aneesh</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left mt-10">
            {['Designed the full ML pipeline from data collection to deployment', 'Built and tuned the pose estimation + swing classification models', 'Developed the Streamlit web interface and deployed to cloud'].map(c => (
              <div key={c} className="card">
                <CheckCircle size={20} className="text-green-500 mb-3" />
                <p className="text-sm text-fairway/70">{c}</p>
              </div>
            ))}
          </div>
          <Link href="/try-app" className="btn-primary mt-10 inline-flex">
            Try the App <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
