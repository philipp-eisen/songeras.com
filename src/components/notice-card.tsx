import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { ReactNode } from 'react'

interface NoticeCardProps {
  title: string
  description: string
  /** What the user can do next */
  children: ReactNode
}

export function NoticeCard({ title, description, children }: NoticeCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
