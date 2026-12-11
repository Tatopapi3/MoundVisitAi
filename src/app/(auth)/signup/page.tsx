import { redirect } from 'next/navigation'

// With magic links, signing up and signing in are the same step.
export default function SignupPage() {
  redirect('/login')
}
