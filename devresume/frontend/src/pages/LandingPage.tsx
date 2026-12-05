import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Braces, FileText, PencilLine, ScanText, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import deskImage from '@/assets/resume-desk.webp'

const tools = [
  { title: 'Pass the first scan', description: 'See what a hiring system can read and which keywords are missing.', icon: ScanText, color: 'yellow' },
  { title: 'Make projects count', description: 'Turn a list of things you built into a clear story about what changed.', icon: Braces, color: 'pink' },
  { title: 'Aim for a role', description: 'Paste a job posting to see where your experience lines up and where it falls short.', icon: Target, color: 'mint' },
]

export default function LandingPage() {
  return (
    <div className="landing">
      <section className="site-width landing-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="editorial-label"><span className="label-rule" /> THE DEVELOPER RESUME REVIEW</div>
          <h1 id="hero-title">Good work.<br /><em>Better on paper.</em></h1>
          <p>Get a second pair of eyes on your developer resume. Find the gaps, sharpen your project stories, and send a draft you feel good about.</p>
          <div className="hero-actions">
            <Link className="ink-button" to="/analyze">Review my resume <ArrowUpRight size={19} /></Link>
            <Link className="text-link" to="/analysis?sample">See a sample <ArrowRight size={17} /></Link>
          </div>
        </div>
        <figure className="hero-art">
          <img src={deskImage} alt="A marked-up software engineer resume with a pencil and a handwritten note to show the impact" width="1000" height="1000" fetchPriority="high" />
          <figcaption><PencilLine size={15} /> Riley Chen · Sample resume</figcaption>
        </figure>
      </section>

      <div className="site-width">
        <div className="workflow-strip" id="how-it-works">
          <span><FileText size={20} /> Drop in a draft</span>
          <ArrowRight className="workflow-arrow" size={18} aria-hidden="true" />
          <span><PencilLine size={20} /> Read the notes</span>
          <ArrowRight className="workflow-arrow" size={18} aria-hidden="true" />
          <span><ArrowUpRight size={20} /> Revise and send</span>
        </div>
      </div>

      <section className="site-width landing-tools" aria-labelledby="tools-title">
        <div className="section-heading">
          <h2 id="tools-title">What we look for</h2>
          <ArrowDownRight size={36} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="tool-grid">
          {tools.map(({ title, description, icon: Icon, color }) => (
            <article key={title} className={`tool-note note-${color}`}>
              <Icon size={28} strokeWidth={1.7} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="site-width landing-example" aria-labelledby="example-title">
        <div>
          <h2 id="example-title">Small edit.<br />Big difference.</h2>
          <p>Show what your work changed. Give the reader a detail they can remember.</p>
          <Link className="text-link" to="/analysis?sample">Explore the sample review <ArrowRight size={17} /></Link>
        </div>
        <div className="edit-example">
          <div><span className="editorial-label">BEFORE</span><p>Improved the checkout page.</p></div>
          <ArrowDown size={21} aria-hidden="true" />
          <div><span className="editorial-label">AFTER</span><p>Cut checkout load time by <mark>42%</mark> by caching pricing requests and removing duplicate API calls.</p></div>
        </div>
      </section>

      <footer className="site-width landing-footer">
        <Link className="brand" to="/"><span className="brand-mark"><Braces size={18} /></span> DevResume</Link>
        <Link className="text-link" to="/company">Check company fit <ArrowUpRight size={17} /></Link>
      </footer>
    </div>
  )
}
