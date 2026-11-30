import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Dumbbell, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  ['/classes', 'Classes'], ['/membership', 'Membership'], ['/trainers', 'Trainers'],
  ['/programs', 'Programs'], ['/nutrition', 'Nutrition'], ['/about', 'About'], ['/contact', 'Contact'],
];

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2 font-display text-3xl font-black tracking-tight text-white">
    <span className="grid h-8 w-8 place-items-center rounded-lg bg-flare"><Dumbbell className="h-5 w-5" /></span>
    FitZone
  </Link>
);

export default function Navbar() {
  const { session, user, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  const logout = async () => {
    await signOut(); setOpen(false); toast.success('You have been logged out.'); nav('/');
  };
  const linkCls = ({ isActive }) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition ${isActive ? 'bg-white text-black' : 'text-zinc-300 hover:text-white'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {session ? (
            <>
              {isAdmin && <Link to="/admin" className="btn btn-sm border border-white/30 text-white hover:bg-white/10"><ShieldCheck className="h-4 w-4" />Admin</Link>}
              <Link to="/dashboard" className="btn btn-sm btn-light">{user?.full_name?.split(' ')[0] || 'Dashboard'}</Link>
              <button onClick={logout} className="btn btn-sm text-zinc-300 hover:bg-white/10" aria-label="Log out"><LogOut className="h-4 w-4" /></button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-sm text-white hover:bg-white/10">Log in</Link>
              <Link to="/signup" className="btn btn-sm btn-primary">Join now</Link>
            </>
          )}
        </div>
        <button className="rounded-full p-2 text-white lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 bg-black lg:hidden">
          <nav className="container-x flex flex-col gap-1 py-4" aria-label="Mobile">
            {LINKS.map(([to, label]) => (
              <NavLink key={to} to={to} onClick={() => setOpen(false)} className={linkCls}>{label}</NavLink>
            ))}
            <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
              {session ? (
                <>
                  <Link to="/dashboard" onClick={() => setOpen(false)} className="btn btn-light">My dashboard</Link>
                  {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="btn btn-primary">Admin</Link>}
                  <button onClick={logout} className="btn text-white hover:bg-white/10">Log out</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn btn-light">Log in</Link>
                  <Link to="/signup" onClick={() => setOpen(false)} className="btn btn-primary">Join now</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
