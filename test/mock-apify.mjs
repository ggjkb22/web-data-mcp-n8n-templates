// Preloaded only by the test MCP subprocess. No Actor calls leave the process.
globalThis.fetch = async (url, options) => {
  const input = JSON.parse(options.body);
  switch (input.queries?.[0]) {
    case 'empty': return Response.json([]);
    case 'malformed': return new Response('invalid');
    case 'unexpected': return Response.json({ error: 'no dataset' });
    case 'failed': return new Response('unavailable', { status: 503 });
  }
  return Response.json([{
    url, input, method: options.method,
    authenticated: options.headers.Authorization === 'Bearer offline-test',
  }]);
};
