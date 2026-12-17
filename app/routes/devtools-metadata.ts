export function loader() {
  return Response.json({}, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
