import { useDropzone } from 'react-dropzone'
import { FileText, Paperclip, X } from 'lucide-react'
import { formatFileSize } from '@/lib/utils'

interface ResumeDropzoneProps {
  file: File | null
  onChange: (file: File | null) => void
  onError: (message: string) => void
  disabled?: boolean
}

export default function ResumeDropzone({ file, onChange, onError, disabled }: ResumeDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive, isDragReject, open } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxSize: 5 * 1024 * 1024,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled,
    onDropAccepted: ([accepted]) => onChange(accepted),
    onDropRejected: () => onError('Choose one PDF, DOCX, TXT, Markdown, JPG, or PNG file up to 5 MB.'),
  })

  return (
    <div {...getRootProps({ className: 'resume-dropzone', 'data-dragging': isDragActive, 'data-rejected': isDragReject })}>
      <input {...getInputProps({ 'aria-label': 'Resume file' })} />
      {file ? (
        <div className="file-line">
          <span className="paper-icon"><FileText size={22} /></span>
          <div className="min-w-0 flex-1">
            <p className="break-all font-bold">{file.name}</p>
            <p className="text-sm text-[var(--text-secondary)]">{formatFileSize(file.size)}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Remove resume" onClick={() => onChange(null)} disabled={disabled}><X size={20} /></button>
        </div>
      ) : (
        <button type="button" className="drop-trigger" onClick={open} disabled={disabled}>
          <span className="paper-icon"><Paperclip size={24} /></span>
          <strong>{isDragActive ? 'Drop your resume here' : 'Drop your resume or browse files'}</strong>
          <span>PDF, DOCX, TXT, Markdown, JPG, or PNG · Up to 5 MB</span>
        </button>
      )}
    </div>
  )
}
