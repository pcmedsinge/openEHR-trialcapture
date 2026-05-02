import { ehrbaseFetch } from './ehrbase'

export async function runAql(query: string): Promise<unknown[][]> {
  const response = await ehrbaseFetch('/query/aql', {
    method: 'POST',
    body: JSON.stringify({ q: query }),
  })
  const data = await response.json()
  return data.rows ?? []
}
