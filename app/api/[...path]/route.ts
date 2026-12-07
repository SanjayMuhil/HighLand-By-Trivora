import { NextRequest, NextResponse } from 'next/server';

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  if (IS_DEMO_MODE) {
    return NextResponse.json(
      { error: 'Demo mode is enabled; API routes run in browser storage.' },
      { status: 404 }
    );
  }

  const apiBase = (process.env.API_BASE_URL || '').replace(/\/$/, '');
  if (!apiBase) {
    return NextResponse.json(
      { error: 'API service base URL is not configured.' },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  const targetPath = path.join('/');
  const search = req.nextUrl.search || '';
  const targetUrl = `${apiBase}/api/${targetPath}${search}`;

  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const cookie = req.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);

  const methodHasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
  const body = methodHasBody ? await req.arrayBuffer() : undefined;

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
    });

    const responseHeaders = new Headers();
    const upstreamType = upstreamRes.headers.get('content-type');
    if (upstreamType) responseHeaders.set('content-type', upstreamType);
    const disposition = upstreamRes.headers.get('content-disposition');
    if (disposition) responseHeaders.set('content-disposition', disposition);
    const setCookies = upstreamRes.headers.getSetCookie ? upstreamRes.headers.getSetCookie() : [];
    for (const sc of setCookies) {
      responseHeaders.append('set-cookie', sc);
    }

    const resBody = await upstreamRes.arrayBuffer();
    return new NextResponse(resBody, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to complete the service request right now.' },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
