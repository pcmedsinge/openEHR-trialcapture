const EHRBASE_BASE = '/ehrbase/rest/openehr/v1'

export async function ehrbaseFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = `${EHRBASE_BASE}${path}`
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`EHRbase ${response.status}: ${text}`)
  }
  return response
}
