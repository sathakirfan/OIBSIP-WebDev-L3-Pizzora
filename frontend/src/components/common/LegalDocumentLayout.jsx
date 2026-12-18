import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Mail, MapPin, Phone } from 'lucide-react';
import { scrollToSection } from '../../utils/scroll';

export function LegalDocumentLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  icon: HeaderIcon,
  sections,
  alternateLink,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10"
    >
      {/* Editorial Header */}
      <header className="bg-brand-surface rounded-[2rem] border border-brand-black/10 p-6 sm:p-10 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-orange/10 text-brand-orange text-xs font-semibold uppercase tracking-wider">
            {HeaderIcon && <HeaderIcon className="w-3.5 h-3.5" />}
            {eyebrow}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-muted">
            <Calendar className="w-3.5 h-3.5 text-brand-orange" />
            Effective: {lastUpdated}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-black leading-tight">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-brand-muted leading-relaxed mt-3 max-w-3xl">
          {subtitle}
        </p>

        {alternateLink && (
          <div className="mt-5 pt-5 border-t border-brand-black/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-brand-muted">
              Looking for our {alternateLink.label}?
            </span>
            <Link
              to={alternateLink.to}
              className="font-semibold text-brand-orange hover:underline"
            >
              Read {alternateLink.label} →
            </Link>
          </div>
        )}
      </header>

      {/* Content + Sticky Table of Contents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-brand-surface rounded-3xl border border-brand-black/10 p-6 shadow-card space-y-4">
          <h2 className="font-display text-lg font-bold text-brand-black">
            Quick Navigation
          </h2>
          <nav aria-label={`${title} sections`} className="space-y-1.5">
            {sections.map((section, index) => (
              <button
                key={section.id}
                type="button"
                onClick={() => scrollToSection(section.id)}
                className="w-full text-left px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-brand-text hover:bg-brand-orange/10 hover:text-brand-orange transition-colors flex items-center gap-2.5"
              >
                <span className="w-5 h-5 rounded-md bg-brand-cream border border-brand-black/10 text-[11px] font-bold text-brand-black flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <span className="truncate">{section.title}</span>
              </button>
            ))}
          </nav>

          <div className="pt-4 border-t border-brand-black/10 space-y-2.5 text-xs text-brand-muted">
            <p className="font-semibold text-brand-black">Legal &amp; Support Desk</p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-brand-orange shrink-0" />
              <span>hello@pizzora.in</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-brand-orange shrink-0" />
              <span>+91 98765 43210</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
              <span>42 Artisan Oven Lane, Indiranagar, Bengaluru 560038</span>
            </p>
          </div>
        </aside>

        <div className="lg:col-span-8 space-y-6">
          {sections.map((section, index) => {
            const SectionIcon = section.icon;
            return (
              <section
                key={section.id}
                id={section.id}
                className="bg-brand-surface rounded-3xl border border-brand-black/10 p-6 sm:p-8 shadow-card scroll-mt-24 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-brand-orange/15 text-brand-orange flex items-center justify-center shrink-0">
                    {SectionIcon ? (
                      <SectionIcon className="w-5 h-5" />
                    ) : (
                      <span className="font-display font-bold text-sm">{index + 1}</span>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-brand-black">
                    {index + 1}. {section.title}
                  </h2>
                </div>

                <div className="space-y-3 text-sm sm:text-[15px] text-brand-muted leading-relaxed">
                  {section.paragraphs?.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}

                  {section.bullets && (
                    <ul className="space-y-2 pt-1">
                      {section.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-orange shrink-0 mt-2" />
                          <span>
                            {bullet.label && (
                              <strong className="text-brand-black font-semibold">
                                {bullet.label}:{' '}
                              </strong>
                            )}
                            {bullet.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
