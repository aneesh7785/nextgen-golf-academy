import Link from 'next/link';
import { Github, Linkedin, Mail } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-fairway text-cream/70">
      <div className="container-max px-4 sm:px-8 lg:px-16 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-green-400 flex items-center justify-center text-fairway font-display font-bold text-sm">
                A
              </div>
              <span className="font-display font-bold text-cream text-lg">Aneesh Dwarsala</span>
            </div>
            <p className="text-sm leading-relaxed">
              AI researcher & golf enthusiast building tools that merge technology with sport.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-cream font-semibold mb-4 text-sm tracking-wider uppercase">Navigation</h4>
            <ul className="space-y-2 text-sm">
              {[['/', 'Home'], ['/project', 'Project'], ['/try-app', 'Try App'], ['/book', 'Book a Session'], ['/contact', 'Contact']].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-green-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social */}
          <div>
            <h4 className="text-cream font-semibold mb-4 text-sm tracking-wider uppercase">Connect</h4>
            <div className="flex gap-3">
              <a href="https://github.com" target="_blank" rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-cream/20 flex items-center justify-center hover:border-green-400 hover:text-green-400 transition-all">
                <Github size={16} />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-cream/20 flex items-center justify-center hover:border-green-400 hover:text-green-400 transition-all">
                <Linkedin size={16} />
              </a>
              <a href="mailto:aneesh@example.com"
                className="w-10 h-10 rounded-full border border-cream/20 flex items-center justify-center hover:border-green-400 hover:text-green-400 transition-all">
                <Mail size={16} />
              </a>
            </div>
            <p className="text-xs mt-6 text-cream/40">
              © {new Date().getFullYear()} Aneesh Dwarsala. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
