'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * /c/[code] — direct join link.
 *
 * When a teacher shares "app.ilmmate.io/c/ABCDEF", clicking it
 * triggers a join attempt immediately. If not logged in, the auth
 * middleware kicks in (since this route is inside the auth-protected
 * area when matching general patterns... but /c/ is OUTSIDE the (app)
 * group on purpose — we want this URL to be shareable. Auth is checked
 * inside the mutation via protectedProcedure.
 *
 * On success: redirect to /classes/[id]
 * On failure: redirect to /classes with toast
 */
export default function JoinByCodePage() {
  const params = useParams<{ code: string }>()
  const router = useRouter()

  const joinMutation = trpc.class.join.useMutation({
    onSuccess: (res) => {
      toast.success(
        res.alreadyMember
          ? `"${res.name}" sinfida allaqachon a'zosiz`
          : `"${res.name}" sinfiga qo'shildingiz!`,
      )
      router.replace(`/classes/${res.classId}`)
    },
    onError: (err) => {
      // If unauthenticated, tRPC returns UNAUTHORIZED — bounce to signup with redirect
      if (err.data?.code === 'UNAUTHORIZED') {
        router.replace(`/signup?next=/c/${params.code}`)
        return
      }
      toast.error(err.message)
      router.replace('/classes')
    },
  })

  useEffect(() => {
    const code = params.code?.toUpperCase()
    if (code && code.length === 6) {
      joinMutation.mutate({ code })
    } else {
      toast.error('Kod noto\'g\'ri')
      router.replace('/classes')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.code])

  return (
    <main className="mx-auto max-w-md px-6 py-20 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft mb-4">
        Sinfga qo'shilmoqdamiz…
      </p>
      <p className="font-display text-[24px] text-ink tabular-nums tracking-[0.2em]">
        {params.code?.toUpperCase() ?? '...'}
      </p>
    </main>
  )
}
