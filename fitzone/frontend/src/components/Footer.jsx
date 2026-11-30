import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Navbar';

export default function Footer() {
  return (
    <footer className="bg-black text-zinc-400">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm">Group classes, expert trainers and tools that keep you consistent. Train at the studio, track everything here.</p>
        </div>
        <div>
          <h3 className="mb-3 text-xl text-white">Explore</h3>
          <ul className="space-y-2 text-sm">
            {[['/classes', 'Classes'], ['/membership', 'Memberships'], ['/trainers', 'Trainers'], ['/programs', 'Workout programs'], ['/nutrition', 'Nutrition']].map(([to, l]) => (
              <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xl text-white">Get in touch</h3>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-flare" />Linking Road, Bandra West, Mumbai 400050</li>
            <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-flare" />+91 98200 00000</li>
            <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-flare" />hello@fitzone.example</li>
            <li><Link className="hover:text-white" to="/contact">Send us a message</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">&copy; {new Date().getFullYear()} FitZone. All rights reserved.</div>
    </footer>
  );
}
