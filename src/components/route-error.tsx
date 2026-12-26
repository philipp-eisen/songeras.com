import { Link, useRouter } from '@tanstack/react-router'
import { Notice } from '@/components/notice'
import { Page } from '@/components/page'
import { Button, buttonVariants } from '@/components/ui/button'

export function RouteError() {
  const router = useRouter()
  return (
    <Page>
      <Notice
        title="The record skipped"
        description="We could not load this page. Check your connection and try again."
      >
        <div className="flex gap-3">
          <Button onClick={() => void router.invalidate()}>Try again</Button>
          <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
            Home
          </Link>
        </div>
      </Notice>
    </Page>
  )
}

export function RouteNotFound() {
  return (
    <Page>
      <Notice
        title="Nothing here"
        description="This page does not exist, or it moved."
      >
        <Link to="/" className={buttonVariants()}>
          Home
        </Link>
      </Notice>
    </Page>
  )
}
