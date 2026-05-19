import Link from 'next/link';
import { Button } from '@/components/ui/button';

const features = [
  { title: 'AI Website Generation', description: 'Describe your vision and watch AI create a stunning website in seconds.', icon: '🤖' },
  { title: 'Visual Editor', description: 'Drag-and-drop sections, inline editing, and responsive breakpoints.', icon: '🎨' },
  { title: 'One-Click Deploy', description: 'Publish your website instantly with custom domain support.', icon: '🚀' },
  { title: 'Team Collaboration', description: 'Invite members, set permissions, and work together in real-time.', icon: '👥' },
  { title: 'Version History', description: 'Track changes and rollback to any previous version.', icon: '📜' },
  { title: 'Analytics', description: 'Monitor your website performance with built-in analytics.', icon: '📊' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <nav className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="text-2xl font-bold text-primary">E-Learn</Link>
          <div className="flex items-center gap-4">
            <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground">Pricing</Link>
            <Link href="/auth/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link href="/auth/signup"><Button size="sm">Get Started</Button></Link>
          </div>
        </div>
      </nav>

      <section className="container mx-auto px-4 py-24 text-center">
        <h1 className="mx-auto max-w-4xl text-5xl font-bold tracking-tight sm:text-7xl">
          Build websites with{' '}
          <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            AI superpowers
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          The AI-powered website builder that turns your ideas into stunning, production-ready websites. 
          No coding required.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link href="/auth/signup"><Button size="lg" className="px-8">Start Building Free</Button></Link>
          <Link href="/pricing"><Button variant="outline" size="lg">View Pricing</Button></Link>
        </div>
      </section>

      <section className="container mx-auto px-4 py-24">
        <h2 className="text-center text-3xl font-bold">Everything you need to build the web</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground">
          Powerful features that make website creation effortless.
        </p>
        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-lg border p-6 transition-shadow hover:shadow-lg">
              <div className="text-4xl">{feature.icon}</div>
              <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/50 py-24">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold">Ready to build your next website?</h2>
          <p className="mt-4 text-muted-foreground">Join thousands of creators using AI to build stunning websites.</p>
          <Link href="/auth/signup"><Button size="lg" className="mt-8 px-8">Get Started for Free</Button></Link>
        </div>
      </section>

      <footer className="border-t py-12">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row">
          <p className="text-sm text-muted-foreground">&copy; 2024 E-Learn. All rights reserved.</p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/about" className="hover:text-foreground">About</Link>
            <a href="#" className="hover:text-foreground">Privacy</a>
            <a href="#" className="hover:text-foreground">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
