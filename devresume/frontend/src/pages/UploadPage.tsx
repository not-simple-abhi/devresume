import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ChevronDown, PencilLine } from 'lucide-react'
import { useAuthStore } from '@/store/auth.store'
import { useReviewStore } from '@/store/review.store'
import { useAnalyzeGuest, useAnalyzeAndSave } from '@/hooks/useReview'
import Button from '@/components/ui/Button'
import ResumeDropzone from '@/components/ui/ResumeDropzone'

const examplePosting = 'We’re hiring an operations coordinator to support a community program.\nRequired skills: budget tracking, vendor coordination, event scheduling.\nPreferred skills: volunteer onboarding, grant reporting.'

export default function UploadPage() {
  const { isAuthenticated } = useAuthStore()
  const { setActiveReport } = useReviewStore()
  const navigate = useNavigate()
  const mounted = useRef(false)
  const [file, setFile] = useState<File | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [error, setError] = useState('')
  const guestMutation = useAnalyzeGuest()
  const saveMutation = useAnalyzeAndSave()
  const mutation = isAuthenticated ? saveMutation : guestMutation
  const pending = guestMutation.isPending || saveMutation.isPending

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const handleAnalyze = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file || pending) return

    const description = jobDescription.trim()
    if (description && description.length <= 50) {
      setError('Add at least 51 characters from the job posting, or leave it blank for a general review.')
      return
    }

    setError('')
    try {
      const report = await mutation.mutateAsync({ file, jobDescription: description || undefined })
      if (!mounted.current) return
      setActiveReport(report, file.name)
      navigate('/analysis')
    } catch (e: unknown) {
      if (!mounted.current) return
      const message = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(message ?? 'Couldn’t finish the review. Try again in a moment.')
    }
  }

  return (
    <section className="site-width work-page">
      <header className="page-heading">
        <div className="editorial-label"><span className="label-rule" /> RESUME REVIEW</div>
        <h1>Let’s see your draft.</h1>
        <p>Upload your resume for feedback on formatting, skills, and how you describe your work.</p>
      </header>

      <div className="work-grid">
        <form className="paper-card upload-form" onSubmit={handleAnalyze} aria-busy={pending}>
          <h2>Your resume</h2>
          <ResumeDropzone file={file} disabled={pending} onError={setError} onChange={(next) => { setFile(next); setError('') }} />

          <p className="text-sm text-[var(--text-secondary)]">Scans and photos are sent to an AI provider for text extraction.</p>

          <details className="posting-details">
            <summary><span>Target a specific job <small>Optional</small></span><ChevronDown size={18} /></summary>
            <div className="posting-content">
              <label htmlFor="job-description">Job description</label>
              <textarea id="job-description" rows={5} maxLength={12000} value={jobDescription} disabled={pending} placeholder="Paste the responsibilities and requirements from the job posting…" onChange={(e) => { setJobDescription(e.target.value); setError('') }} />
              <button type="button" className="text-link" disabled={pending} onClick={() => { setJobDescription(examplePosting); setError('') }}>Use an example posting <ArrowRight size={15} /></button>
            </div>
          </details>

          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" loading={pending} disabled={!file} icon={<ArrowUpRight size={18} />}>
            {pending ? 'Reading your resume…' : 'Get my feedback'}
          </Button>
          {pending && <p className="text-sm text-[var(--text-secondary)]" role="status">Your review may take a moment.</p>}
        </form>

        <aside className="draft-note note-yellow">
          <PencilLine size={30} strokeWidth={1.6} aria-hidden="true" />
          <h2>Curious what you’ll get?</h2>
          <p>Open Riley’s sample review to see a score breakdown, project feedback, and specific edits you can make.</p>
          <Link className="text-link" to="/analysis?sample">Open the sample <ArrowRight size={17} /></Link>
        </aside>
      </div>
    </section>
  )
}
