interface SitesEnvironment {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

const app = {
  async fetch(request: Request, environment: SitesEnvironment): Promise<Response> {
    const response = await environment.ASSETS.fetch(request);
    const acceptsHtml = request.headers.get('accept')?.includes('text/html') ?? false;
    const canUseSpaFallback = request.method === 'GET' || request.method === 'HEAD';

    if (response.status !== 404 || !acceptsHtml || !canUseSpaFallback) {
      return response;
    }

    const fallbackUrl = new URL('/index.html', request.url);
    return environment.ASSETS.fetch(new Request(fallbackUrl, request));
  },
};

export default app;
