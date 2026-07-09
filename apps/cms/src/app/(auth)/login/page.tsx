import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-lg border-t-4 border-t-green-600 border-x border-b bg-white p-8 shadow-sm">
        <h1 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
          <span aria-hidden>🌿</span> Sign in to FamilyPlate
        </h1>
        <LoginForm />
      </div>
    </main>
  )
}
