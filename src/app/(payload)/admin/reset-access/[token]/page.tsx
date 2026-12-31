import AdminPasswordResetForm from './ResetForm'

type ResetPageProps = {
  params: Promise<{ token: string }>
}

export default async function AdminPasswordResetPage({ params }: ResetPageProps) {
  const { token } = await params

  return (
    <main className="mx-auto grid min-h-[70vh] w-full max-w-xl content-center gap-5 px-5 py-12">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-[#096b68]">NEEDO admin</p>
        <h1 className="mt-2 text-3xl font-black text-[#17221f]">Set a new password</h1>
        <p className="mt-2 text-[#60706b]">Enter and confirm your new admin password. Use Show password to check what you typed.</p>
      </div>
      <AdminPasswordResetForm token={token} />
    </main>
  )
}
