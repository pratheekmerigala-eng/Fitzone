import { Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Protected from './components/RouteGuards';
import { isConfigured } from './lib/supabase';
import Home from './pages/Home';
import Classes from './pages/Classes';
import Membership from './pages/Membership';
import Trainers from './pages/Trainers';
import Programs from './pages/Programs';
import Nutrition from './pages/Nutrition';
import About from './pages/About';
import Contact from './pages/Contact';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Admin from './pages/admin/Admin';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const isAdminRoute = useLocation().pathname.startsWith('/admin');
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      {!isConfigured && (
        <div className="bg-flare px-4 py-2 text-center text-sm font-semibold text-white">
          Supabase is not configured. Copy frontend/.env.example to frontend/.env, add your keys and restart Vite.
        </div>
      )}
      {!isAdminRoute && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/classes" element={<Classes />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/trainers" element={<Trainers />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/nutrition" element={<Nutrition />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
          <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
}
