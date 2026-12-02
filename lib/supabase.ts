import { createClient } from '@supabase/supabase-js'

// Clé service_role : jamais exposée au navigateur (pas de préfixe NEXT_PUBLIC_).
// Elle contourne RLS, donc ce module ne doit être importé que par des routes API.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
)
