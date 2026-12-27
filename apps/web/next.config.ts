import { withEve } from 'eve/next'
import type { NextConfig } from 'next'

const config: NextConfig = {
  transpilePackages: ['@goiaba/ui', '@goiaba/regras', '@goiaba/api', '@goiaba/auth', '@goiaba/db'],
  serverExternalPackages: ['pg'],
  devIndicators: false,
  poweredByHeader: false,
}
export default withEve(config)
