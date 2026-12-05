import { FileQuestion } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title: string
  description?: string
  action?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

export default function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('paper-card empty-notes flex flex-col items-center justify-center px-5 py-12 text-center', className)}>
      <div className="paper-icon mb-4">
        {icon ?? <FileQuestion size={24} />}
      </div>
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--text-secondary)] max-w-xs mb-4">{description}</p>
      )}
      {action}
    </div>
  )
}
