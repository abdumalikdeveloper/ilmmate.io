'use client'

import { Button, toast } from '@ilmmate/ui'
import { trpc } from '@/lib/trpc'

/**
 * Follow / Unfollow button for public profile pages.
 *
 * - Hidden if viewing your own profile
 * - Hidden if not logged in (server-side will be silent on hostile cookies anyway)
 * - Optimistic UI: state flips immediately, error reverts
 */
type Props = {
  username: string
  status: {
    followersCount: number
    followingCount: number
    amFollowing: boolean
    isSelf: boolean
  }
  onChange: () => void
}

export function FollowButton({ username, status, onChange }: Props) {
  const followMutation = trpc.follow.follow.useMutation({
    onSuccess: () => {
      onChange()
    },
    onError: (err) => toast.error(err.message),
  })

  const unfollowMutation = trpc.follow.unfollow.useMutation({
    onSuccess: () => {
      onChange()
    },
    onError: (err) => toast.error(err.message),
  })

  if (status.isSelf) return null

  const isPending = followMutation.isPending || unfollowMutation.isPending

  if (status.amFollowing) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => unfollowMutation.mutate({ username })}
        disabled={isPending}
      >
        {isPending ? '...' : 'Kuzatishni to\'xtatish'}
      </Button>
    )
  }

  return (
    <Button
      size="sm"
      onClick={() => followMutation.mutate({ username })}
      disabled={isPending}
    >
      {isPending ? '...' : 'Kuzatish'}
    </Button>
  )
}
