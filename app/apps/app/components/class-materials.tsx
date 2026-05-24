'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * ClassMaterials — shared materials in a class. Members see the list and can
 * share one of their own documents. Sharer/owner can remove.
 */
export function ClassMaterials({
  classId,
  isOwner,
}: {
  classId: string
  isOwner: boolean
}) {
  const utils = trpc.useUtils()
  const [picking, setPicking] = useState(false)

  const listQuery = trpc.class.listMaterials.useQuery({ classId })
  const myDocsQuery = trpc.document.list.useQuery(undefined, { enabled: picking })

  const share = trpc.class.shareMaterial.useMutation({
    onSuccess: () => {
      toast.success('Material ulashildi')
      utils.class.listMaterials.invalidate({ classId })
      setPicking(false)
    },
    onError: (e) => toast.error(e.message),
  })
  const unshare = trpc.class.unshareMaterial.useMutation({
    onSuccess: () => {
      utils.class.listMaterials.invalidate({ classId })
    },
    onError: (e) => toast.error(e.message),
  })

  const materials = listQuery.data ?? []

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-[20px] text-ink">Materiallar</h2>
        <Button variant="ghost" onClick={() => setPicking((p) => !p)}>
          {picking ? 'Yopish' : '+ Ulashish'}
        </Button>
      </div>

      {/* Picker */}
      {picking ? (
        <div className="mb-5 rounded-2xl border border-border bg-cream p-4">
          <p className="mb-3 text-[13px] text-ink-muted">
            O'z materiallaringizdan birini sinf bilan ulashing:
          </p>
          {myDocsQuery.isLoading ? (
            <div className="ilmmate-skeleton h-10 rounded-lg" />
          ) : (myDocsQuery.data?.length ?? 0) === 0 ? (
            <p className="text-[13px] text-ink-soft">
              Sizda hali material yo'q.{' '}
              <Link href="/materials" className="text-green-mid">
                Material qo'shing
              </Link>
            </p>
          ) : (
            <ul className="space-y-1.5">
              {myDocsQuery.data!.map((d) => (
                <li key={d.id}>
                  <button
                    onClick={() =>
                      share.mutate({ classId, documentId: d.id })
                    }
                    disabled={share.isPending}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-3 py-2 text-left text-[13px] text-ink transition-colors hover:border-green-mid"
                  >
                    <span className="truncate">{d.title}</span>
                    <span className="ml-2 shrink-0 font-mono text-[10px] uppercase text-ink-soft">
                      Ulashish
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* List */}
      {listQuery.isLoading ? (
        <div className="space-y-2">
          <div className="ilmmate-skeleton h-16 rounded-xl" />
          <div className="ilmmate-skeleton h-16 rounded-xl" />
        </div>
      ) : materials.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-ink-soft">
          Hali material ulashilmagan.
        </p>
      ) : (
        <ul className="space-y-2">
          {materials.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-cream px-4 py-3"
            >
              <Link
                href={`/materials/${m.documentId}`}
                className="min-w-0 flex-1 no-underline"
              >
                <p className="truncate text-[14px] text-ink">{m.title}</p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                  {m.sharedByName} ulashgan · {m.sourceType}
                </p>
              </Link>
              {(isOwner || m.sharedById) ? (
                <button
                  onClick={() =>
                    unshare.mutate({ classId, materialId: m.id })
                  }
                  className="shrink-0 font-mono text-[10px] uppercase tracking-wide text-ink-soft hover:text-ink"
                >
                  Olib tashlash
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
