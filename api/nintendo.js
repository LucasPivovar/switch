export default async function handler(req, res) {
  try {
    const incoming = new URL(req.url || '/api/nintendo', 'https://localhost');
    const targetUrl = new URL('https://searching.nintendo-europe.com/pt/select');

    incoming.searchParams.forEach((value, key) => {
      targetUrl.searchParams.append(key, value);
    });

    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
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
