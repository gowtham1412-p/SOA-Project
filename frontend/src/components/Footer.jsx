import React from 'react';
import { Sparkles, MapPin, Phone, Mail, Clock, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-[#050914] text-slate-400 border-t border-amber-500/20 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-amber-200 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Sparkles className="w-5 h-5 text-slate-950 fill-slate-950" />
              </div>
              <span className="font-serif text-2xl font-bold text-white tracking-wide">
                Starlight Stays
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Curating unforgettable moments with world-class hospitality, ocean vistas, and refined architectural elegance.
            </p>
            <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-400/30 px-3 py-1.5 rounded-lg w-fit shadow-sm">
              <Shield className="w-3.5 h-3.5" />
              <span>Spring Cloud Microservices Secured</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-serif font-semibold text-base mb-4 tracking-wider uppercase text-xs">
              Resort Navigation
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-amber-400 transition">
                  Home & Overview
                </Link>
              </li>
              <li>
                <Link to="/rooms" className="hover:text-amber-400 transition">
                  Suites & Villas
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-amber-400 transition">
                  Manage Reservations
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-amber-400 transition">
                  Guest Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Amenities & Experience */}
          <div>
            <h4 className="text-white font-serif font-semibold text-base mb-4 tracking-wider uppercase text-xs">
              Experience
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li className="hover:text-white transition">Private Beachfront Cabanas</li>
              <li className="hover:text-white transition">Michelin-Star Dining Experience</li>
              <li className="hover:text-white transition">Starlight Wellness Spa</li>
              <li className="hover:text-white transition">24/7 Concierge & Chauffeur</li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="text-white font-serif font-semibold text-base mb-4 tracking-wider uppercase text-xs">
              Contact & Location
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>1000 Starlight Bay Boulevard, Coastal Haven</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <span>+1 (800) 555-STAR</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <span>concierge@starlightstays.com</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Check-in: 3:00 PM | Check-out: 11:00 AM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-10 mt-10 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Starlight Stays & Resorts. All rights reserved.</p>
          <p className="mt-2 sm:mt-0 text-slate-400">
            Connected to API Gateway on <span className="text-amber-400 font-mono">http://localhost:8080</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
