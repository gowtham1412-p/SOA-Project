import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Compass, CalendarCheck, ShieldCheck, LogOut, LogIn, UserPlus, Menu, X, User } from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClasses = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm font-medium tracking-wide transition-all flex items-center gap-1.5 ${
      isActive
        ? 'text-amber-300 bg-amber-400/15 border border-amber-400/30 font-semibold shadow-[0_0_15px_rgba(212,175,55,0.2)]'
        : 'text-slate-200 hover:text-amber-300 hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-50 glass-nav border-b border-amber-400/25 text-white shadow-xl shadow-black/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-amber-200 flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
              <Sparkles className="w-6 h-6 text-slate-950 fill-slate-950" />
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white block leading-none group-hover:text-amber-300 transition-colors">
                Starlight
              </span>
              <span className="text-[10px] font-bold tracking-[0.28em] text-amber-300 uppercase block mt-1">
                Stays & Resorts
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" className={navLinkClasses}>
              Home
            </NavLink>
            <NavLink to="/rooms" className={navLinkClasses}>
              <Compass className="w-4 h-4" />
              Rooms & Suites
            </NavLink>

            {isAuthenticated && (
              <NavLink to="/my-bookings" className={navLinkClasses}>
                <CalendarCheck className="w-4 h-4" />
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'text-amber-300 bg-amber-500/20 font-semibold border border-amber-400/40'
                      : 'text-amber-300/90 hover:text-amber-200 hover:bg-amber-500/10 border border-amber-500/20'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Dashboard
              </NavLink>
            )}
          </nav>

          {/* Desktop User Account Actions */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3 pl-3 border-l border-white/10">
                {/* User Info Badge */}
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-slate-800 border border-amber-400/30 flex items-center justify-center text-amber-300 font-semibold text-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || <User className="w-4 h-4" />}
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-semibold text-white truncate max-w-[120px]">
                      {user?.name || user?.email}
                    </p>
                    <span
                      className={`inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                        isAdmin
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {isAdmin ? 'Admin' : 'Guest'}
                    </span>
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-rose-400 bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-400/30 rounded-xl transition flex items-center gap-1.5"
                  title="Log out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 rounded-xl transition flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-bold text-slate-950 btn-gold-luxury rounded-xl transition flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-slate-950/95 px-4 pt-3 pb-6 space-y-2 backdrop-blur-xl">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-200 hover:text-white hover:bg-white/10"
          >
            Home
          </Link>
          <Link
            to="/rooms"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-200 hover:text-white hover:bg-white/10"
          >
            Rooms & Suites
          </Link>

          {isAuthenticated && (
            <Link
              to="/my-bookings"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-slate-200 hover:text-white hover:bg-white/10"
            >
              My Bookings
            </Link>
          )}

          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-amber-300 hover:bg-amber-500/10"
            >
              Admin Dashboard
            </Link>
          )}

          <div className="pt-4 border-t border-white/10">
            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="px-3 py-1">
                  <p className="text-sm font-semibold text-white">{user?.name}</p>
                  <p className="text-xs text-slate-400">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-base font-medium text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-200 bg-white/5 border border-white/10"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
