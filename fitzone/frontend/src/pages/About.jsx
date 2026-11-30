import { Link } from 'react-router-dom';
import { CalendarCheck, HeartPulse, Users } from 'lucide-react';
import { PageHeader } from '../components/ui';

const VALUES = [
  [Users, 'Coaches first', 'Every trainer is certified and teaches the class they are best at. Small groups mean real feedback.'],
  [CalendarCheck, 'No-friction booking', 'See live availability, reserve in two taps and cancel any time before class starts.'],
  [HeartPulse, 'Progress you can see', 'Log workouts and body measurements so you know what is working.'],
];

export default function About() {
  return (
    <>
      <PageHeader title="Built for people who show up" sub="FitZone started in a single Mumbai studio with one idea: fitness sticks when it is social, structured and easy to book." />
      <div className="container-x grid gap-10 py-16 lg:grid-cols-2">
        <div className="space-y-4 text-lg text-zinc-700">
          <p>We run group classes across strength, yoga, HIIT, boxing, Pilates, cycling and dance. Our programs and nutrition guides give you something to follow on the days you are not in the studio.</p>
          <p>Whether it is your first week or your fiftieth marathon, there is a class and a coach for where you are right now.</p>
          <Link to="/classes" className="btn btn-primary mt-2">Explore classes</Link>
        </div>
        <div className="grid gap-4">
          {VALUES.map(([Icon, title, text]) => (
            <div key={title} className="flex gap-4 rounded-3xl bg-zinc-100 p-5">
              <Icon className="mt-1 h-6 w-6 shrink-0 text-flare" />
              <div><h2 className="text-3xl">{title}</h2><p className="mt-1 text-sm text-zinc-700">{text}</p></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
