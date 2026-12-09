import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Library, RefreshCw, Sparkles, X } from 'lucide-react'
import { shayaris as curatedShayaris } from './data/shayaris'
import { generateShayari } from './utils/generateShayari'

const STORAGE_KEY = 'sher-e-mehfil-generated-shayaris'

function loadGeneratedShayaris() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function randomIndex(pool, previousIndex = -1) {
  if (!pool.length) return -1
  const alternatives = pool.filter((index) => index !== previousIndex)
  const choices = alternatives.length ? alternatives : pool
  return choices[Math.floor(Math.random() * choices.length)]
}

export default function App() {
  const [generatedShayaris, setGeneratedShayaris] = useState(loadGeneratedShayaris)
  const allShayaris = [...curatedShayaris, ...generatedShayaris]
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * allShayaris.length))
  const [openEnglish, setOpenEnglish] = useState(false)
  const [openGlossary, setOpenGlossary] = useState(false)
  const [activeWord, setActiveWord] = useState(null)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [activePoet, setActivePoet] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationMessage, setGenerationMessage] = useState('')
  const seenByView = useRef(new Map())
  const wordRefs = useRef([])
  const shayari = allShayaris[currentIndex] || allShayaris[0]

  const poetNames = [...new Set(allShayaris.map((item) => item.poetEnglish))]

  useEffect(() => {
    wordRefs.current = []
  }, [currentIndex])

  const poolForView = (poet = activePoet) => {
    const pool = poet
      ? allShayaris.map((item, index) => item.poetEnglish === poet ? index : -1).filter((index) => index !== -1)
      : allShayaris.map((_, index) => index)
    return pool
  }

  const refresh = () => {
    const viewKey = activePoet || 'all'
    const pool = poolForView(activePoet)
    let seen = seenByView.current.get(viewKey) || new Set()

    if (!seen.has(currentIndex)) seen.add(currentIndex)

    let unseen = pool.filter((index) => !seen.has(index))
    if (!unseen.length) {
      seen = new Set([currentIndex])
      unseen = pool.filter((index) => index !== currentIndex)
    }

    seenByView.current.set(viewKey, seen)
    const nextIndex = randomIndex(unseen.length ? unseen : pool, currentIndex)
    setCurrentIndex(nextIndex)
    setOpenEnglish(false)
    setOpenGlossary(false)
    setActiveWord(null)
  }

  const selectPoet = (poetEnglish) => {
    setActivePoet(poetEnglish)
    seenByView.current.set(poetEnglish || 'all', new Set())
    const pool = poolForView(poetEnglish)
    setCurrentIndex(randomIndex(pool, currentIndex))
    setOpenEnglish(false)
    setOpenGlossary(false)
    setActiveWord(null)
    setLibraryOpen(false)
  }

  const generateNew = async () => {
    setIsGenerating(true)
    setGenerationMessage('')
    try {
      const result = await generateShayari(activePoet)
      if (!result?.shayari) throw new Error('Could not create a shayari')

      const newShayari = {
        ...result.shayari,
        id: `generated-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      }
      const updated = [...generatedShayaris, newShayari]
      setGeneratedShayaris(updated)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))

      const mergedIndex = curatedShayaris.length + updated.length - 1
      setCurrentIndex(mergedIndex)
      seenByView.current.set(activePoet || 'all', new Set([mergedIndex]))
      setOpenEnglish(false)
      setOpenGlossary(false)
      setActiveWord(null)
      setGenerationMessage(result.message || 'A fresh shayari has been added to your collection.')
    } catch (error) {
      setGenerationMessage(error.message || 'Unable to generate a new shayari.')
    } finally {
      setIsGenerating(false)
    }
  }

  const toggleWord = (lineIndex, wordIndex, meaning) => {
    const key = `${lineIndex}-${wordIndex}`
    setActiveWord((current) => current?.key === key ? null : { key, meaning })
  }

  return (
    <main className="page-shell">
      <section className="poetry-card" aria-live="polite">
        <header className="card-header">
          <div className="brand-mark"><Sparkles size={14} strokeWidth={1.8} /></div>
          <p>Sher-e-Mehfil</p>
          <button className="library-button" onClick={() => setLibraryOpen(true)} aria-label="Open shayar library">
            <Library size={14} /><span>Library</span>
          </button>
        </header>

        {activePoet && <div className="active-poet-badge">Viewing: {activePoet}</div>}

        {shayari && <article className="shayari-content">
          <div className="poet-heading">
            <h1>{shayari.poetUrdu}</h1>
            <p>{shayari.poetEnglish}</p>
            {shayari.dateLabel && <span className="date-label">{shayari.dateLabel}</span>}
          </div>

          <div className="couplet">
            {shayari.lines.map((line, lineIndex) => (
              <div className="urdu-line" key={`${currentIndex}-${lineIndex}`} dir="rtl">
                {line.words.map((word, wordIndex) => (
                  <span
                    ref={(element) => { wordRefs.current[`${lineIndex}-${wordIndex}`] = element }}
                    className={`urdu-word ${activeWord?.key === `${lineIndex}-${wordIndex}` ? 'active' : ''}`}
                    key={`${word.urdu}-${wordIndex}`}
                    onMouseEnter={() => setActiveWord({ key: `${lineIndex}-${wordIndex}`, meaning: word.meaning })}
                    onMouseLeave={() => setActiveWord((current) => current?.key === `${lineIndex}-${wordIndex}` ? null : current)}
                    onClick={(event) => { event.stopPropagation(); toggleWord(lineIndex, wordIndex, word.meaning) }}
                    tabIndex="0"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault(); toggleWord(lineIndex, wordIndex, word.meaning)
                      }
                    }}
                  >{word.urdu}</span>
                ))}
              </div>
            ))}
          </div>

          {activeWord && <div className="word-tooltip" role="tooltip">{activeWord.meaning}</div>}

          <div className="translations">
            {shayari.lines.map((line, index) => <p key={`roman-${index}`} className="roman-line">{line.roman}</p>)}
            {shayari.lines.map((line, index) => <p key={`english-${index}`} className="english-line">“{line.english}”</p>)}
          </div>

          <div className="expandable-area">
            <button className={`pill-button ${openEnglish ? 'open' : ''}`} onClick={() => { setOpenEnglish((value) => !value); setOpenGlossary(false) }} aria-expanded={openEnglish}>
              READ ENGLISH MEANING <ChevronDown size={15} />
            </button>
            {openEnglish && <div className="meaning-panel"><p>{shayari.poeticMeaning}</p></div>}

            <button className={`pill-button ${openGlossary ? 'open' : ''}`} onClick={() => { setOpenGlossary((value) => !value); setOpenEnglish(false) }} aria-expanded={openGlossary}>
              LITERAL WORD MEANINGS <ChevronDown size={15} />
            </button>
            {openGlossary && <div className="glossary-grid">
              {shayari.lines.flatMap((line, lineIndex) => line.words.map((word, wordIndex) => (
                <div className="glossary-item" key={`${lineIndex}-${wordIndex}`}>
                  <strong dir="rtl">{word.urdu}</strong><span>{word.meaning}</span>
                </div>
              )))}
            </div>}
          </div>
        </article>}

        <div className="action-row">
          <button className="refresh-button" onClick={refresh}><RefreshCw size={16} />Refresh Shayari</button>
          <button className="generate-button" onClick={generateNew} disabled={isGenerating}><Sparkles size={15} />{isGenerating ? 'Generating…' : 'Generate New'}</button>
        </div>
        {generationMessage && <p className="generation-message" role="status">{generationMessage}</p>}

        {libraryOpen && <div className="library-overlay" role="dialog" aria-modal="true" aria-label="Shayar Library">
          <div className="library-panel">
            <div className="library-header">
              <div><span className="library-kicker">SHAYAR COLLECTION</span><h2>Library</h2></div>
              <button className="library-close" onClick={() => setLibraryOpen(false)} aria-label="Close library"><X size={18} /></button>
            </div>

            <button className="all-shayars-card" onClick={() => selectPoet(null)}>
              <div className="all-shayars-icon"><Sparkles size={18} /></div>
              <div><strong>All Shayars</strong><span>Random Mix · {allShayaris.length} couplets</span></div>
            </button>

            <div className="poet-grid">
              {poetNames.map((poetEnglish) => {
                const first = allShayaris.find((item) => item.poetEnglish === poetEnglish)
                const count = allShayaris.filter((item) => item.poetEnglish === poetEnglish).length
                return <button className={`poet-card ${activePoet === poetEnglish ? 'selected' : ''}`} key={poetEnglish} onClick={() => selectPoet(poetEnglish)}>
                  <h3 dir="rtl">{first.poetUrdu}</h3><p>{poetEnglish}</p><span>{count} couplets</span>
                </button>
              })}
            </div>
          </div>
        </div>}
      </section>
    </main>
  )
}
