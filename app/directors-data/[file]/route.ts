import { directorsDataBody, directorsDataFiles } from '@/features/directors/directors-data'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => directorsDataFiles().map((file) => ({ file }))

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  return Response.json(directorsDataBody(file))
}
