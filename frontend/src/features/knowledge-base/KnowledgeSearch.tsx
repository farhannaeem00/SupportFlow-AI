import { useState } from 'react'
import type { FormEvent } from 'react'
import { Search } from 'lucide-react'
import api from '../../lib/api'
import { errorMessage } from '../workspace/workspaceApi'
import { Empty, Panel } from '../workspace/ui'
interface Result {
  text: string
  source: string | null
  document_id: string
  chunk_index: number
  distance: number
}
export default function KnowledgeSearch({ id }: { id: string }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function search(event: FormEvent) {
    event.preventDefault()
    if (!query.trim() || busy) return
    setBusy(true)
    setError('')
    setResults(null)
    try {
      const { data } = await api.post<{ results: Result[]; total: number }>(
        '/knowledge-bases/' + id + '/search',
        { query: query.trim(), limit: 5 },
      )
      setResults(data.results)
    } catch (err) {
      setError(errorMessage(err, 'Unable to search this knowledge base.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Panel
      title="Test knowledge retrieval"
      description="Preview the document chunks retrieved for a support question."
    >
      <form className="sf-form" onSubmit={search}>
        <label className="sf-field">
          Question
          <input
            required
            maxLength={2000}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="How do I reset my password?"
          />
        </label>
        <div>
          <button
            className="sf-button sf-primary"
            disabled={busy || !query.trim()}
          >
            <Search size={15} />
            {busy ? 'Searching…' : 'Search knowledge'}
          </button>
        </div>
      </form>
      {error && (
        <div role="alert" className="sf-error">
          {error}
        </div>
      )}
      {results &&
        (results.length ? (
          <div className="sf-form">
            {results.map((item) => (
              <article
                className="sf-panel"
                key={item.document_id + ':' + item.chunk_index}
              >
                <h3>
                  {item.source ?? 'Document'} · chunk {item.chunk_index}
                </h3>
                <p>{item.text}</p>
                <small className="sf-muted">
                  Retrieval distance: {item.distance.toFixed(3)} (lower is
                  closer)
                </small>
              </article>
            ))}
          </div>
        ) : (
          <Empty>No matching document chunks.</Empty>
        ))}
    </Panel>
  )
}
