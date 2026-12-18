import { Link } from 'react-router-dom';
import { Clock, Flame, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-brand-black text-brand-cream border-t border-white/10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <span className="w-10 h-10 rounded-2xl bg-brand-orange text-white flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </span>
              <span className="font-display font-bold text-2xl tracking-tight text-white">
                PIZZORA
              </span>
            </Link>
            <p className="text-sm text-brand-cream/70 leading-relaxed mb-5">
              48-hour cold-fermented sourdough crusts, Italian San Marzano tomatoes, and real-time wood-fired kitchen tracking from oven to doorstep.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="PIZZORA Instagram"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-orange flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="#twitter"
                onClick={(e) => e.preventDefault()}
                aria-label="PIZZORA Twitter"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-orange flex items-center justify-center transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="#youtube"
                onClick={(e) => e.preventDefault()}
                aria-label="PIZZORA YouTube"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-orange flex items-center justify-center transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-base text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-brand-cream/75">
              <li>
                <Link to="/" className="hover:text-brand-orange transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-brand-orange transition-colors">
                  Pizza Menu
                </Link>
              </li>
              <li>
                <Link to="/build-pizza" className="hover:text-brand-orange transition-colors">
                  Build Your Pizza
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-orange transition-colors">
                  Our Craft &amp; Story
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-orange transition-colors">
                  Contact &amp; Catering
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-base text-white mb-4">Contact Kitchen</h3>
            <ul className="space-y-3 text-sm text-brand-cream/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>42 Artisan Oven Lane, Indiranagar, Bengaluru 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-orange shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-orange shrink-0" />
                <span>hello@pizzora.in</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-base text-white mb-4">Oven Hours</h3>
            <ul className="space-y-2.5 text-sm text-brand-cream/75">
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Mon – Thu</p>
                  <p>11:00 AM – 11:00 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Fri – Sun</p>
                  <p>11:00 AM – 01:00 AM</p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-brand-cream/60">
          <p>© {new Date().getFullYear()} PIZZORA Kitchen Platform. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/menu" className="hover:text-white transition-colors">
              Order Online
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              Customer Account
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
