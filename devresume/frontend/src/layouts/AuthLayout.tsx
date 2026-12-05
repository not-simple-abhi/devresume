import { Outlet } from 'react-router-dom'
import { FileStack } from 'lucide-react'

export default function AuthLayout() {
  return (
    <section className="site-width auth-layout">
      <div className="auth-note">
        <FileStack size={40} strokeWidth={1.5} aria-hidden="true" />
        <h2>Every draft<br />gets better.</h2>
        <p>Save your reviews and see what changed from one version to the next.</p>
      </div>
      <div className="paper-card auth-card">
        <Outlet />
      </div>
    </section>
  )
}
