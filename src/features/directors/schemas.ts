import { z } from 'zod'

// 48, 2, 3, 4 ve 6 sütuna tam bölünür.
export const PAGE_SIZE = 48

const personHrefSchema = z.string().regex(/^\/(?:en\/)?person\/[a-z0-9]+(?:-[a-z0-9]+)*$/)
const tmdbPathSchema = z.string().regex(/^\/[A-Za-z0-9_-]+\.(?:jpg|png)$/)

export const directorCardSchema = z.object({
  name: z.string().min(1),
  href: personHrefSchema,
  profilePath: tmdbPathSchema.nullable(),
  note: z.string(),
})
export const directorCardsSchema = z.array(directorCardSchema)
export type DirectorGridCard = z.infer<typeof directorCardSchema>
