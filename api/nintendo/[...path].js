export default async function handler(req, res) {
  try {
    const rawPath = req.query.path;
    const pathSegments = Array.isArray(rawPath)
      ? rawPath
      : rawPath
      ? [rawPath]
      : ['pt', 'select'];

    const targetUrl = new URL(
      `https://searching.nintendo-europe.com/${pathSegments.join('/')}`
    );

    for (const [key, value] of Object.entries(req.query)) {
      if (key === 'path') continue;
      if (Array.isArray(value)) {
        value.forEach((v) => targetUrl.searchParams.append(key, v));
      } else if (value !== undefined) {
        targetUrl.searchParams.set(key, String(value));
      }
    }

    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; SwitchBoxd/1.0)',
      },
    });

    const text = await upstream.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(upstream.status).send(text);
  } catch (error) {
    res.status(502).json({
      error: 'Falha ao consultar catálogo oficial da Nintendo',
      details: error instanceof Error ? error.message : String(error),
    });
  }
}
