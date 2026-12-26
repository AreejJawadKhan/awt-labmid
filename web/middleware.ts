import { getToken } from 'next-auth/jwt';
import { NextResponse, type NextRequest } from 'next/server';
import { apiTokenExpired } from './lib/expiry';
import { CORRELATION_HEADER, requestLogger } from './lib/logger';

export async function middleware(req: NextRequest) {
  // Accept the caller's id only if it is short and plain, otherwise make one
  const incoming = req.headers.get(CORRELATION_HEADER);
  const correlationId = incoming && /^[\w./:-]{1,100}$/.test(incoming) ? incoming : crypto.randomUUID();
  const log = requestLogger(correlationId);
  const { pathname } = req.nextUrl;
  log.info({ method: req.method, path: pathname }, 'request received');

  const respond = (res: NextResponse) => {
    res.headers.set(CORRELATION_HEADER, correlationId);
    return res;
  };

  const isStaffPage = pathname === '/staff' || pathname.startsWith('/staff/');
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  if (isStaffPage || isDashboard) {
    const token = await getToken({ req });
    if (!token || apiTokenExpired(token)) {
      const login = new URL('/login', req.url);
      login.searchParams.set('callbackUrl', pathname + req.nextUrl.search);
      log.warn({ path: pathname }, 'not logged in, redirecting to login');
      return respond(NextResponse.redirect(login));
    }
    if (isStaffPage && token.role !== 'staff') {
      log.warn({ path: pathname, role: token.role }, 'staff only, redirecting');
      return respond(NextResponse.redirect(new URL('/dashboard', req.url)));
    }
  }

  // Pass the id on to Route Handlers and Server Components
  const headers = new Headers(req.headers);
  headers.set(CORRELATION_HEADER, correlationId);
  return respond(NextResponse.next({ request: { headers } }));
}

export const config = {
  runtime: 'nodejs', // pino needs Node, not the Edge runtime
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
