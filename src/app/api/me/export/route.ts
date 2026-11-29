import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { collectExport, type ExportDb } from '@/lib/export'

/** GDPR Art. 15/20: everything the user has stored, as one JSON download. */
export async function GET(req: Request) {
  const s = await getSession()
  if (!s) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  let tables: Record<string, unknown[]>
  try {
    // untyped access: tables beyond the generated subset
    tables = await collectExport(s.supabase as unknown as ExportDb, s.user.id)
  } catch (e) {
    console.error('[export] failed', e instanceof Error ? e.message : e)
    // the download is a plain link from settings: go back there with a message rather than show raw JSON
    return NextResponse.redirect(new URL('/settings?export=error', req.url), 303)
  }
  const out = {
    exported_at: new Date().toISOString(),
    user: { id: s.user.id, email: s.user.email },
    ...tables,
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="blwb-export-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store',
    },
  })
}
