import { NextResponse } from 'next/server'
import { createClient } from '../../../lib/supabase/server'
import { resolveCallbackPath } from '../../../lib/utils/auth-redirect'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // `next` is intentionally ignored (issue #52); only allowlisted `intent` is used.
  const targetPath = resolveCallbackPath(searchParams.get('intent'))

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${targetPath}`)
    } else {
      return NextResponse.redirect(`${origin}/login?message=${encodeURIComponent(error.message)}`)
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?message=Invalid+or+missing+auth+code`)
}
