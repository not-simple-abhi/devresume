import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth.api'
import { useAuthStore } from '@/store/auth.store'
import Button from '@/components/ui/Button'
import { useState } from 'react'

const schema = z.object({
  name:            z.string().min(2, 'Name must be at least 2 characters'),
  email:           z.string().email('Enter a valid email'),
  password:        z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})
type FormData = z.infer<typeof schema>

const inputBase =
  'w-full px-3 py-2 text-sm border rounded-lg outline-none transition-colors ' +
  'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ' +
  'placeholder:text-gray-400 dark:placeholder:text-gray-500'

const inputNormal = `${inputBase} border-gray-200 dark:border-gray-700 focus:border-blue-400 dark:focus:border-blue-500`
const inputError  = `${inputBase} border-red-300 dark:border-red-700 focus:border-red-400 bg-red-50 dark:bg-red-950/40`

const Field = ({
    label, name, type = 'text', placeholder, error, registration, autoComplete,
  }: {
    label: string
    name: keyof FormData
    type?: string
    placeholder: string
    error?: string
    registration: UseFormRegisterReturn
    autoComplete: string
  }) => (
    <div>
      <label htmlFor={name} className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input
        {...registration}
        id={name}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        type={type}
        placeholder={placeholder}
        className={error ? inputError : inputNormal}
      />
      {error && <p id={`${name}-error`} className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )


export default function SignupPage() {
  const { login }  = useAuthStore()
  const navigate   = useNavigate()
  const [serverErr, setServerErr] = useState('')

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setServerErr('')
    try {
      await authApi.signup({ name: data.name, email: data.email, password: data.password })
      const res = await authApi.login({ email: data.email, password: data.password })
      login(res)
      navigate('/', { replace: true })
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
      setServerErr(msg ?? 'Sign up failed. Please try again.')
    }
  }


  return (
    <>
      <h1 className="mb-2">Create your account</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Save your reviews and compare drafts.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Full name"        name="name" registration={register('name')} autoComplete="name"            placeholder="John Doe"            error={errors.name?.message} />
        <Field label="Email"            name="email" registration={register('email')} autoComplete="email"           type="email"    placeholder="you@example.com"   error={errors.email?.message} />
        <Field label="Password"         name="password" registration={register('password')} autoComplete="new-password"        type="password" placeholder="Min. 8 characters" error={errors.password?.message} />
        <Field label="Confirm password" name="confirmPassword" registration={register('confirmPassword')} autoComplete="new-password" type="password" placeholder="Repeat password"   error={errors.confirmPassword?.message} />

        {serverErr && (
          <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            {serverErr}
          </div>
        )}

        <Button type="submit" fullWidth loading={isSubmitting} className="mt-2">
          Create account
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-gray-500 dark:text-gray-400">
        Already have an account?{' '}
        <Link to="/login" className="text-blue-600 dark:text-blue-400 font-medium hover:text-blue-700 dark:hover:text-blue-300">
          Sign in
        </Link>
      </p>
    </>
  )
}
