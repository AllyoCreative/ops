export interface Organization {
  id: string
  name: string
  slug: string
  memberRole?: 'OWNER' | 'ADMIN' | 'MEMBER' | string
}

export interface User {
  id: string
  name: string
  email: string
  role: string
  avatar?: string | null
  avatarUrl?: string | null
  avatarInitials?: string
  avatarColor?: string
  jobTitle?: string | null
}
